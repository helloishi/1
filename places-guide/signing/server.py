#!/usr/bin/env python3
"""Owner signing server (prototype, standard library only).
Run:  python3 -I signing/server.py [--port 8780]     Issue links with:  python3 -I signing/cli.py issue <slug>
For production, put it behind HTTPS (a reverse proxy) and keep signing/private/ off the public web root."""
import json, secrets, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import store  # noqa: E402

PAGE = (Path(__file__).resolve().parent / "page.html").read_text()
MAX_BODY = 1_500_000
FAILS = {}  # ip -> [timestamps]; in-memory brute-force guard on unknown tokens


def too_many(ip):
    t = time.time()
    FAILS[ip] = [x for x in FAILS.get(ip, []) if t - x < 60]
    return len(FAILS[ip]) >= 20


class H(BaseHTTPRequestHandler):
    server_version = "impacs-sign"

    def log_message(self, fmt, *a):  # never log the URL (it contains the token)
        sys.stderr.write("%s /%s\n" % (self.command, self.path.split("/")[1]))

    def _send(self, code, body, ctype="text/html; charset=utf-8", nonce=None):
        b = body if isinstance(body, bytes) else body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        csp = "default-src 'none'; img-src 'self' data:; connect-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
        csp += f"; script-src 'nonce-{nonce}'" if nonce else ""
        self.send_header("Content-Security-Policy", csp)
        self.end_headers()
        self.wfile.write(b)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False), "application/json")

    def _err_page(self, e):
        self._send(e.status, f'<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link problem</title>'
                             f'<body style="font:16px/1.5 system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem"><h1 style="color:#113082">Sorry</h1><p>{e}</p><p>Contact the person who sent you the link.</p></body>')

    def _token(self):
        parts = self.path.split("?")[0].strip("/").split("/")
        if len(parts) >= 2 and parts[0] == "s" and 20 <= len(parts[1]) <= 100:
            return parts[1], parts[2:]
        return None, None

    def do_GET(self):
        if self.path == "/healthz":
            return self._json(200, {"ok": True})
        tok, rest = self._token()
        ip = self.client_address[0]
        if tok is None:
            return self._send(404, "Not found", "text/plain")
        if too_many(ip):
            return self._send(429, "Too many attempts", "text/plain")
        try:
            if rest == []:
                store.get_request(tok)
                nonce = secrets.token_urlsafe(12)
                return self._send(200, PAGE.replace("__NONCE__", nonce), nonce=nonce)
            if rest == ["data.json"]:
                return self._json(200, store.page_data(tok))
        except store.SigningError as e:
            if e.status == 404:
                FAILS.setdefault(ip, []).append(time.time())
            return self._err_page(e) if rest == [] else self._json(e.status, {"error": str(e)})
        self._send(404, "Not found", "text/plain")

    def do_POST(self):
        tok, rest = self._token()
        ip = self.client_address[0]
        if tok is None or rest != ["sign"]:
            return self._send(404, "Not found", "text/plain")
        if too_many(ip):
            return self._send(429, "Too many attempts", "text/plain")
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not (0 < n <= MAX_BODY):
                raise store.SigningError("Request too large.", 413)
            if "application/json" not in self.headers.get("Content-Type", ""):
                raise store.SigningError("Bad content type.", 415)
            body = json.loads(self.rfile.read(n))
            if not isinstance(body, dict):
                raise store.SigningError("Bad request.")
            self._json(200, store.sign(tok, body))
        except store.SigningError as e:
            if e.status == 404:
                FAILS.setdefault(ip, []).append(time.time())
            self._json(e.status, {"error": str(e)})
        except (ValueError, UnicodeDecodeError):
            self._json(400, {"error": "Bad request."})


def main():
    port = int(sys.argv[sys.argv.index("--port") + 1]) if "--port" in sys.argv else 8780
    host = "0.0.0.0" if "--public" in sys.argv else "127.0.0.1"
    print(f"signing server on http://{host}:{port}  (links: python3 -I signing/cli.py issue <slug>)")
    ThreadingHTTPServer((host, port), H).serve_forever()


if __name__ == "__main__":
    main()
