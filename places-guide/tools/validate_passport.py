#!/usr/bin/env python3
"""Validate passport records (data/real/*.json) against the registry and the MVP spec. No dependencies.

Usage:  python3 -I tools/validate_passport.py data/real/*.json [--require-publishable]
Exit 1 on any error. Without --require-publishable, missing 'must' fields are reported but do not fail
(a draft is allowed to be incomplete; unknown is never turned into 'no').
"""
import json, re, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def load_registry():
    reg = {}
    for line in (ROOT / "data/registry.txt").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            g, k, t, label, sch = line.split("|")
            reg[k] = dict(group=g, type=t, label=label)
    return reg

def load_spec():
    spec = {}
    for line in (ROOT / "data/mvp-form.txt").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            k, tier, vis, q, help_, opts = line.split("|")
            spec[k] = dict(tier=tier, visit_ok=(vis == "y"), question=q, help=help_, options=[o for o in opts.split(";") if o])
    return spec

REG, SPEC = load_registry(), load_spec()
HOURS = re.compile(r"^(closed|\d{2}:\d{2}[–-]\d{2}:\d{2}(, ?\d{2}:\d{2}[–-]\d{2}:\d{2})*)$")
POSTCODE = re.compile(r"^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$")
SLUG = re.compile(r"^[a-z0-9-]+$")
TRI = {"yes", "no", "partial"}
LAYERS = {"owner", "visit", "external"}
ORDER = ["owner", "visit", "external"]

def is_date(s):
    try:
        date.fromisoformat(s)
        return isinstance(s, str) and len(s) == 10
    except Exception:
        return False

def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)

def check_value(key, val):
    """Return an error string or None for one fact value."""
    t = REG[key]["type"]
    opts = SPEC.get(key, {}).get("options", [])
    if t == "b":
        return None if val in TRI else f"must be one of {sorted(TRI)} (not blank: leave the fact out if unknown)"
    if t == "e":
        if opts and val not in opts:
            return f"must be one of {opts}"
        return None if isinstance(val, str) and val else "must be a non-empty string"
    if t in ("n", "m"):
        return None if is_num(val) and val >= 0 or (key in ("lng",) and is_num(val)) else "must be a number"
    if t == "d":
        return None if is_date(val) else "must be YYYY-MM-DD"
    if t == "u":
        return None if isinstance(val, str) and re.match(r"^https?://\S+$", val) else "must be an http(s) URL"
    if t == "h":
        return None if isinstance(val, str) and HOURS.match(val) else "must look like 08:00–17:00, or closed"
    if t == "l":
        if key == "menu_items":
            if not isinstance(val, list):
                return "must be a list of items"
            for i, it in enumerate(val):
                if not (isinstance(it, dict) and isinstance(it.get("name"), str) and it["name"].strip()):
                    return f"item {i + 1} needs a name"
                if "price" in it and it["price"] is not None and not is_num(it["price"]):
                    return f"item {i + 1}: price must be a number"
            return None
        return None if isinstance(val, list) and all(isinstance(x, str) and x.strip() for x in val) else "must be a list of non-empty strings"
    return None if isinstance(val, str) and val.strip() else "must be a non-empty string"

def validate(rec, name):
    errs, warns = [], []
    E = lambda m: errs.append(f"{name}: {m}")
    W = lambda m: warns.append(f"{name}: {m}")
    for k in ("id", "slug", "passport_version", "facts", "modified"):
        if k not in rec:
            E(f"missing top-level '{k}'")
    if errs:
        return errs, warns, []
    if not (isinstance(rec["slug"], str) and SLUG.match(rec["slug"])):
        E("slug must match ^[a-z0-9-]+$")
    if not (isinstance(rec["passport_version"], int) and rec["passport_version"] >= 1):
        E("passport_version must be an integer >= 1")
    if not is_date(rec["modified"]):
        E("modified must be YYYY-MM-DD")
    if not isinstance(rec["facts"], dict):
        E("facts must be an object")
        return errs, warns, []
    blob = json.dumps(rec).lower()
    for bad in ("aggregaterating", "\"rating\"", "reviewbody", "\"reviews\""):
        if bad in blob:
            E(f"forbidden rating/review data found ({bad}); iMPACS never copies ratings or reviews")
    att = rec.get("attestation")
    seen_layers = set()
    for key, f in rec["facts"].items():
        if key not in REG:
            E(f"fact '{key}' is not in data/registry.txt")
            continue
        if not isinstance(f, dict) or "value" not in f:
            E(f"fact '{key}' must be an object with 'value', 'layer', 'date'")
            continue
        lay = f.get("layer")
        if lay not in LAYERS:
            E(f"fact '{key}': layer must be one of {sorted(LAYERS)}")
            continue
        seen_layers.add(lay)
        if not is_date(f.get("date", "")):
            E(f"fact '{key}': date must be YYYY-MM-DD")
        msg = check_value(key, f["value"])
        if msg:
            E(f"fact '{key}': {msg}")
        if lay in ("external", "visit") and not (isinstance(f.get("source"), str) and f["source"].strip()):
            E(f"fact '{key}': layer '{lay}' requires a 'source' note")
        if lay == "visit" and key in SPEC and not SPEC[key]["visit_ok"]:
            E(f"fact '{key}': cannot come from 'our visit' (venue or a cited public source only)")
        if lay == "visit" and key not in SPEC:
            W(f"fact '{key}': visit layer on a field outside the MVP spec; check it is observable")
        if lay == "owner":
            if not f.get("attestation_id"):
                E(f"fact '{key}': layer 'owner' requires 'attestation_id' (a signed confirmation)")
            elif not att or att.get("id") != f["attestation_id"]:
                E(f"fact '{key}': attestation_id does not match the record's attestation")
    if "lat" in rec["facts"] and "lng" in rec["facts"]:
        la, ln = rec["facts"]["lat"]["value"], rec["facts"]["lng"]["value"]
        if is_num(la) and is_num(ln) and not (51.2 <= la <= 51.8 and -0.6 <= ln <= 0.35):
            W("lat/lng are outside Greater London; check the sign of longitude")
    pc = rec["facts"].get("postcode", {}).get("value")
    if isinstance(pc, str) and not POSTCODE.match(pc):
        E("fact 'postcode': not a valid UK postcode format (e.g. EC1M 6AN)")
    # status must be the highest layer present
    if seen_layers and "status" in rec:
        top = next(l for l in ORDER if l in seen_layers)
        if rec["status"] != top:
            E(f"status is '{rec['status']}' but the highest layer present is '{top}'")
    if att and ("signer_name" in att or "signed_at" in att):
        W("attestation holds signer details; keep it in the private store, never in the public repository")
    missing = [k for k, s in SPEC.items() if s["tier"] == "must" and k not in rec["facts"]]
    if rec.get("demo"):
        W("demo record (fictional); will not be published")
    return errs, warns, missing

def main(argv):
    strict = "--require-publishable" in argv
    files = [a for a in argv if not a.startswith("--")]
    if not files:
        print(__doc__)
        return 2
    total_err = 0
    for fn in files:
        p = Path(fn)
        try:
            rec = json.loads(p.read_text())
        except Exception as e:
            print(f"ERROR {p.name}: not valid JSON ({e})")
            total_err += 1
            continue
        errs, warns, missing = validate(rec, p.name)
        for m in errs:
            print("ERROR", m)
        for m in warns:
            print("warn ", m)
        if missing:
            print(f"{'ERROR' if strict else 'info '} {p.name}: not publishable yet, missing {len(missing)} 'must' fields: {', '.join(missing)}")
            if strict:
                total_err += 1
        n = len(rec.get("facts", {})) if isinstance(rec, dict) else 0
        print(f"{'FAIL' if errs else 'ok  '} {p.name}: {n} facts, {len(errs)} errors, {len(warns)} warnings")
        total_err += len(errs)
    return 1 if total_err else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
