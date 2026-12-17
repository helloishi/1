#!/usr/bin/env python3
"""Verify that owner-confirmed facts still match the hash signed by the venue. Standard library only.
Usage: python3 -I tools/verify_attestation.py data/real/*.json
Exit 1 if any owner fact was changed after signing (it must then fall back to another layer)."""
import hashlib, json, sys
from pathlib import Path


def canonical(o):
    return json.dumps(o, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def verify(rec):
    att = rec.get("attestation")
    owner = {k: f for k, f in rec.get("facts", {}).items() if f.get("layer") == "owner"}
    if not owner:
        return "none", "no owner-layer facts"
    if not att:
        return "FAIL", "owner facts without an attestation block"
    ids = {f.get("attestation_id") for f in owner.values()}
    if ids != {att["id"]}:
        return "FAIL", f"owner facts reference {sorted(map(str, ids))}, attestation is {att['id']}"
    # owner_confirmed_at is metadata written alongside; it is part of the signed set only via its attestation id.
    vals = {k: f["value"] for k, f in owner.items() if k != "owner_confirmed_at"}
    h = hashlib.sha256(canonical({"venue_id": rec["id"], "attestation_id": att["id"], "signed_at": att["signed_at"], "facts": vals})).hexdigest()
    if h != att["facts_hash_sha256"]:
        return "FAIL", "facts differ from what was signed (changed, added or removed after signing)"
    return "ok", f"{len(vals)} facts match the signed hash {h[:12]}…"


def main(argv):
    bad = 0
    for fn in argv:
        status, msg = verify(json.loads(Path(fn).read_text()))
        print(f"{status:5} {Path(fn).name}: {msg}")
        bad += status == "FAIL"
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
