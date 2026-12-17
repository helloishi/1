"""Signing store: one-time links, snapshots, attestations. Standard library only.

Private data (signer name, role, signature strokes and image, owner notes) lives under signing/private/ and is
git-ignored. The public passport record gets only: owner-layer facts, a minimal attestation
{id, signed_at, facts_hash_sha256, verification_method}, and the owner_confirmed_at fact.
"""
import base64, hashlib, json, os, secrets, sqlite3, sys, threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import validate_passport as vp  # noqa: E402  (registry, spec and value checks live there)

PRIVATE = Path(os.environ.get("SIGNING_PRIVATE", ROOT / "signing/private"))
REAL = Path(os.environ.get("SIGNING_RECORDS", ROOT / "data/real"))
CONSENT_VERSION = "consent-v0-draft"
ROLES = ("Owner", "Manager", "Authorised staff")
METHOD = "magic_link_email"
LOCK = threading.Lock()


class SigningError(Exception):
    def __init__(self, msg, status=400):
        super().__init__(msg)
        self.status = status


def now():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def facts_hash(venue_id, attestation_id, signed_at, facts):
    """SHA-256 over canonical JSON of what the venue confirmed. Recomputable from the public record."""
    return hashlib.sha256(canonical({"venue_id": venue_id, "attestation_id": attestation_id, "signed_at": signed_at, "facts": facts})).hexdigest()


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def db():
    PRIVATE.mkdir(parents=True, exist_ok=True)
    (PRIVATE / "strokes").mkdir(exist_ok=True)
    (PRIVATE / "records-before").mkdir(exist_ok=True)
    c = sqlite3.connect(PRIVATE / "signing.db")
    c.row_factory = sqlite3.Row
    c.executescript("""
    CREATE TABLE IF NOT EXISTS requests(
      token_hash TEXT PRIMARY KEY, venue_id TEXT, slug TEXT, snapshot TEXT, snapshot_hash TEXT,
      created_at TEXT, expires_at TEXT, used_at TEXT, revoked INTEGER DEFAULT 0, note TEXT);
    CREATE TABLE IF NOT EXISTS attestations(
      id TEXT PRIMARY KEY, token_hash TEXT, venue_id TEXT, signer_name TEXT, signer_role TEXT, signed_at TEXT,
      facts_hash TEXT, method TEXT, signature_mode TEXT, strokes_ref TEXT, owner_note TEXT, consent_version TEXT);
    """)
    return c


@contextmanager
def session():
    c = db()
    try:
        yield c
        c.commit()
    finally:
        c.close()


def record_path(slug):
    if not vp.SLUG.match(slug):
        raise SigningError("bad slug")
    return REAL / f"{slug}.json"


def load_record(slug):
    p = record_path(slug)
    if not p.exists():
        raise SigningError("record not found: " + slug, 404)
    return json.loads(p.read_text())


def signable_facts(rec):
    """Facts the venue is asked to confirm: every content fact (not meta). Earlier owner facts are re-confirmed too,
    so one attestation always covers all owner-layer facts."""
    return {k: f for k, f in rec["facts"].items() if k in vp.REG and vp.REG[k]["group"] != "meta"}


def issue(slug, days=7, note=""):
    """Create a one-time signing link for a record. Returns (token, expires_at)."""
    rec = load_record(slug)
    if rec.get("demo"):
        raise SigningError("demo records cannot be sent for signature")
    errs, _, _ = vp.validate(rec, slug)
    if errs:
        raise SigningError("record is invalid; fix it first:\n  " + "\n  ".join(errs))
    snap = signable_facts(rec)
    if not snap:
        raise SigningError("nothing to confirm: the record has no facts")
    token = secrets.token_urlsafe(32)
    exp = now() + timedelta(days=days)
    with LOCK, session() as c:
        c.execute("INSERT INTO requests VALUES(?,?,?,?,?,?,?,?,?,?)",
                  (token_hash(token), rec["id"], slug, json.dumps(snap), hashlib.sha256(canonical(snap)).hexdigest(),
                   iso(now()), iso(exp), None, 0, note))
    return token, iso(exp)


def get_request(token):
    with session() as c:
        r = c.execute("SELECT * FROM requests WHERE token_hash=?", (token_hash(token),)).fetchone()
    if not r:
        raise SigningError("This link is not valid.", 404)
    if r["revoked"]:
        raise SigningError("This link has been cancelled.", 410)
    if r["used_at"]:
        raise SigningError("This link has already been used.", 410)
    if r["expires_at"] < iso(now()):
        raise SigningError("This link has expired. Ask us for a new one.", 410)
    return r


def display(key, v):
    if isinstance(v, bool):
        return "Yes" if v else "No"
    if v in ("yes", "no", "partial") and vp.REG[key]["type"] == "b":
        return {"yes": "Yes", "no": "No", "partial": "Partly"}[v]
    if isinstance(v, list):
        if key == "menu_items":
            return "; ".join(f"{i['name']}" + (f" £{i['price']:.2f}" if isinstance(i.get("price"), (int, float)) else "") for i in v)
        return "; ".join(str(x) for x in v)
    if vp.REG[key]["type"] == "m":
        return f"£{v}"
    return str(v).replace("_", " ") if vp.REG[key]["type"] == "e" else str(v)


GL = dict(identity="Identity", location="Location", hours="Opening hours", money="Money", menu="Menu", diet="Dietary and allergens",
          work="Working and laptops", atmosphere="Atmosphere", access="Access", events="Events and hire", services="Services",
          sustain="Sustainability", house="House rules")
SRC = {"owner": "", "visit": "From our visit", "external": "From another source, not yet confirmed"}


def page_data(token):
    r = get_request(token)
    rec = load_record(r["slug"])
    snap = json.loads(r["snapshot"])
    name = rec["facts"].get("name", {}).get("value", r["slug"])
    facts = []
    for k, f in snap.items():
        spec = vp.SPEC.get(k, {})
        facts.append(dict(key=k, group=GL.get(vp.REG[k]["group"], vp.REG[k]["group"]), label=spec.get("question") or vp.REG[k]["label"],
                          type=vp.REG[k]["type"], options=spec.get("options", []), value=f["value"], display=display(k, f["value"]),
                          layer=f["layer"], source=f.get("source") or ("Confirmed by the venue" if f["layer"] == "owner" else ""), date=f["date"]))
    return dict(venue=name, expires_at=r["expires_at"], facts=facts, consent_version=CONSENT_VERSION, roles=list(ROLES))


def _png_ok(b):
    return b[:8] == b"\x89PNG\r\n\x1a\n" and 100 < len(b) < 600_000


def sign(token, body):
    """Apply a signature. body: {decisions:{key:{action:'confirm'|'change'|'remove', value?}}, signer_name, signer_role,
    consent:true, mode:'draw'|'typed', strokes?, png?, note?}. Only the server snapshot decides what can be signed."""
    with LOCK:
        r = get_request(token)
        snap = json.loads(r["snapshot"])
        rec = load_record(r["slug"])
        cur = signable_facts(rec)
        if hashlib.sha256(canonical(cur)).hexdigest() != r["snapshot_hash"]:
            raise SigningError("The record changed after this link was sent. Ask us for a new link.", 409)
        name = str(body.get("signer_name", "")).strip()
        role = body.get("signer_role")
        if not (2 <= len(name) <= 120):
            raise SigningError("Please type your full name.")
        if role not in ROLES:
            raise SigningError("Please choose your role.")
        if body.get("consent") is not True:
            raise SigningError("Please tick the confirmation box.")
        dec = body.get("decisions")
        if not isinstance(dec, dict) or set(dec) != set(snap):
            raise SigningError("Please decide on every fact (confirm, change or remove).")
        mode = body.get("mode")
        if mode not in ("draw", "typed"):
            raise SigningError("Bad signature mode.")
        strokes_blob = png = None
        if mode == "draw":
            st = body.get("strokes")
            pts = sum(len(s) for s in st) if isinstance(st, list) and all(isinstance(s, list) for s in st) else 0
            if not (isinstance(st, list) and 1 <= len(st) <= 200 and 15 <= pts <= 30000):
                raise SigningError("Please sign with your finger in the box.")
            try:
                png = base64.b64decode(str(body.get("png", "")).split(",")[-1], validate=True)
            except Exception:
                raise SigningError("Signature image is not valid.")
            if not _png_ok(png):
                raise SigningError("Signature image is not valid.")
            strokes_blob = json.dumps(st)
        confirmed, changed, removed = {}, [], []
        for k, d in dec.items():
            act = d.get("action") if isinstance(d, dict) else None
            if act == "confirm":
                confirmed[k] = snap[k]["value"]
            elif act == "change":
                v = d.get("value")
                msg = vp.check_value(k, v)
                if msg:
                    raise SigningError(f"{vp.SPEC.get(k, {}).get('question') or k}: {msg}")
                confirmed[k] = v
                changed.append(k)
            elif act == "remove":
                removed.append(k)
            else:
                raise SigningError("Bad decision for " + k)
        if not confirmed:
            raise SigningError("Nothing was confirmed. Remove or confirm at least one fact.")
        stamp = now()
        signed_at = iso(stamp)
        att_id = "att_" + secrets.token_hex(8)
        digest = facts_hash(rec["id"], att_id, signed_at, confirmed)
        sref = None
        if mode == "draw":
            base = PRIVATE / "strokes" / att_id
            (base.with_suffix(".json")).write_text(strokes_blob)
            (base.with_suffix(".png")).write_bytes(png)
            sref = att_id
        # back up the previous public record, then rewrite it
        (PRIVATE / "records-before" / f"{r['slug']}-{att_id}.json").write_text(json.dumps(rec, indent=2, ensure_ascii=False))
        day = signed_at[:10]
        for k in snap:
            rec["facts"].pop(k, None)
        for k, v in confirmed.items():
            f = {"value": v, "layer": "owner", "date": day, "attestation_id": att_id}
            if k in changed:
                f["note"] = "Corrected by the venue"
            rec["facts"][k] = f
        rec["facts"]["owner_confirmed_at"] = {"value": day, "layer": "owner", "date": day, "attestation_id": att_id}
        rec["status"] = "owner"
        rec["modified"] = day
        rec["passport_version"] = int(rec.get("passport_version", 1)) + 1
        rec["attestation"] = {"id": att_id, "signed_at": signed_at, "facts_hash_sha256": digest, "verification_method": METHOD}
        errs, _, _ = vp.validate(rec, r["slug"])
        if errs:  # never write a record that fails validation
            raise SigningError("Internal check failed: " + "; ".join(errs[:3]), 500)
        tmp = record_path(r["slug"]).with_suffix(".tmp")
        tmp.write_text(json.dumps(rec, indent=2, ensure_ascii=False) + "\n")
        os.replace(tmp, record_path(r["slug"]))
        with session() as c:
            c.execute("INSERT INTO attestations VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                      (att_id, r["token_hash"], rec["id"], name, role, signed_at, digest, METHOD, mode, sref,
                       str(body.get("note", ""))[:2000], CONSENT_VERSION))
            c.execute("UPDATE requests SET used_at=? WHERE token_hash=?", (signed_at, r["token_hash"]))
    return dict(attestation_id=att_id, signed_at=signed_at, facts_hash_sha256=digest, confirmed=len(confirmed), changed=len(changed), removed=len(removed))


def list_requests():
    with session() as c:
        return [dict(r) for r in c.execute("SELECT slug,created_at,expires_at,used_at,revoked,note FROM requests ORDER BY created_at")]


def revoke(slug):
    with LOCK, session() as c:
        n = c.execute("UPDATE requests SET revoked=1 WHERE slug=? AND used_at IS NULL", (slug,)).rowcount
    return n
