#!/usr/bin/env python3
"""Admin commands for signing links. Run with -I.
  python3 -I signing/cli.py issue <slug> [--days 7] [--base https://host] [--note "sent to name@x by email"]
  python3 -I signing/cli.py list
  python3 -I signing/cli.py revoke <slug>
The link is printed once. Only a hash of the token is stored, so a lost link must be re-issued."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import store  # noqa: E402


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    cmd = sys.argv[1]
    try:
        if cmd == "issue":
            slug = sys.argv[2]
            tok, exp = store.issue(slug, int(opt("--days", 7)), opt("--note", ""))
            print(f"{opt('--base', 'http://127.0.0.1:8780').rstrip('/')}/s/{tok}\nexpires {exp}. One use. Send it only to the venue.")
        elif cmd == "list":
            for r in store.list_requests():
                st = "used" if r["used_at"] else "revoked" if r["revoked"] else "open"
                print(f"{r['slug']:40} {st:8} created {r['created_at']} expires {r['expires_at']} {r['note']}")
        elif cmd == "revoke":
            print(store.revoke(sys.argv[2]), "open link(s) revoked")
        else:
            print(__doc__)
            return 2
    except store.SigningError as e:
        print("ERROR:", e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
