"""Run: python3 -I signing/test_signing.py   (uses temp dirs; touches nothing real)"""
import json, os, shutil, sqlite3, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TMP = Path(tempfile.mkdtemp())
os.environ["SIGNING_PRIVATE"] = str(TMP / "private")
os.environ["SIGNING_RECORDS"] = str(TMP / "records")
(TMP / "records").mkdir()
sys.path.insert(0, str(ROOT / "signing"))
sys.path.insert(0, str(ROOT / "tools"))
import store, verify_attestation as va, validate_passport as vp  # noqa: E402

def base_record(slug="test-cafe", demo=False):
    f = lambda v, layer="external": {"value": v, "layer": layer, "date": "2026-12-10", "source": "test listing, accessed 10 Dec 2026"}
    return {"id": "pl_" + slug, "slug": slug, "passport_version": 1, "status": "external", "modified": "2026-12-10", "demo": demo,
            "facts": {"name": f("Test Cafe"), "type": f("CafeOrCoffeeShop"), "postcode": f("EC1M 6AN"), "hours_mon": f("08:00–17:00"),
                      "oat_milk": f("yes"), "sockets": f("few"), "menu_items": f([{"name": "Flat white", "price": 3.8}])}}

def write(rec):
    (TMP / "records" / f"{rec['slug']}.json").write_text(json.dumps(rec, indent=2, ensure_ascii=False))

def decisions(rec, **over):
    d = {k: {"action": "confirm"} for k in store.signable_facts(rec)}
    d.update(over)
    return d

PNG = "data:image/png;base64," + "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
import base64
PNG_PAD = "data:image/png;base64," + base64.b64encode(b"not an image " * 20).decode()  # only used to test rejection

def body(rec, **o):
    b = {"decisions": decisions(rec), "signer_name": "Test Signer", "signer_role": "Owner", "consent": True, "mode": "typed"}
    b.update(o)
    return b

class T(unittest.TestCase):
    def setUp(self):
        for p in (TMP / "records").glob("*"): p.unlink()
        shutil.rmtree(TMP / "private", ignore_errors=True)

    def test_demo_cannot_be_issued(self):
        write(base_record(demo=True))
        with self.assertRaises(store.SigningError): store.issue("test-cafe")

    def test_full_flow_and_verify(self):
        rec = base_record(); write(rec)
        tok, _ = store.issue("test-cafe")
        d = store.page_data(tok)
        self.assertEqual(len(d["facts"]), 7)
        out = store.sign(tok, body(rec, decisions=decisions(rec, oat_milk={"action": "change", "value": "no"}, sockets={"action": "remove"})))
        self.assertEqual((out["confirmed"], out["changed"], out["removed"]), (6, 1, 1))
        new = json.loads((TMP / "records/test-cafe.json").read_text())
        self.assertEqual(new["status"], "owner"); self.assertEqual(new["passport_version"], 2)
        self.assertNotIn("sockets", new["facts"]); self.assertEqual(new["facts"]["oat_milk"]["value"], "no")
        self.assertEqual(new["facts"]["oat_milk"]["note"], "Corrected by the venue")
        self.assertTrue(all(f["layer"] == "owner" for f in new["facts"].values()))
        self.assertNotIn("signer_name", json.dumps(new))          # privacy: no signer details in the public record
        self.assertEqual(vp.validate(new, "x")[0], [])
        self.assertEqual(va.verify(new)[0], "ok")
        # tamper after signing is detected
        new["facts"]["hours_mon"]["value"] = "00:00–23:59"
        self.assertEqual(va.verify(new)[0], "FAIL")
        # private store has the signer
        c = sqlite3.connect(TMP / "private/signing.db"); row = c.execute("select signer_name,signer_role from attestations").fetchone()
        self.assertEqual(row, ("Test Signer", "Owner"))

    def test_one_use(self):
        rec = base_record(); write(rec); tok, _ = store.issue("test-cafe")
        store.sign(tok, body(rec))
        with self.assertRaises(store.SigningError) as e: store.sign(tok, body(rec))
        self.assertEqual(e.exception.status, 410)

    def test_unknown_expired_revoked(self):
        with self.assertRaises(store.SigningError) as e: store.get_request("x" * 43)
        self.assertEqual(e.exception.status, 404)
        rec = base_record(); write(rec); tok, _ = store.issue("test-cafe")
        c = sqlite3.connect(TMP / "private/signing.db"); c.execute("update requests set expires_at='2000-01-01T00:00:00Z'"); c.commit()
        with self.assertRaises(store.SigningError) as e: store.get_request(tok)
        self.assertEqual(e.exception.status, 410)
        tok2, _ = store.issue("test-cafe"); self.assertEqual(store.revoke("test-cafe"), 2)
        with self.assertRaises(store.SigningError) as e: store.get_request(tok2)
        self.assertEqual(e.exception.status, 410)

    def test_tampered_requests_rejected(self):
        rec = base_record(); write(rec); tok, _ = store.issue("test-cafe")
        d = decisions(rec); d.pop("sockets")
        for bad in (body(rec, decisions=d),
                    body(rec, decisions={**decisions(rec), "evil_key": {"action": "confirm"}}),
                    body(rec, decisions=decisions(rec, oat_milk={"action": "change", "value": "maybe"})),
                    body(rec, decisions=decisions(rec, hours_mon={"action": "change", "value": "8-5"})),
                    body(rec, decisions=decisions(rec, oat_milk={"action": "nope"})),
                    body(rec, signer_name=" "), body(rec, signer_role="Cleaner"), body(rec, consent=False), body(rec, mode="draw"),
                    body(rec, mode="draw", strokes=[[[1, 1, 1]] * 20], png=PNG_PAD)):
            with self.assertRaises(store.SigningError): store.sign(tok, bad)
        # a rejected attempt must not burn the link
        self.assertEqual(store.sign(tok, body(rec))["confirmed"], 7)

    def test_record_changed_after_issue(self):
        rec = base_record(); write(rec); tok, _ = store.issue("test-cafe")
        rec["facts"]["oat_milk"]["value"] = "no"; write(rec)
        with self.assertRaises(store.SigningError) as e: store.sign(tok, body(rec))
        self.assertEqual(e.exception.status, 409)

    def test_all_removed_rejected(self):
        rec = base_record(); write(rec); tok, _ = store.issue("test-cafe")
        with self.assertRaises(store.SigningError): store.sign(tok, body(rec, decisions={k: {"action": "remove"} for k in store.signable_facts(rec)}))

    def test_resign_keeps_single_consistent_attestation(self):
        rec = base_record(); write(rec); t1, _ = store.issue("test-cafe"); store.sign(t1, body(rec))
        cur = json.loads((TMP / "records/test-cafe.json").read_text())
        t2, _ = store.issue("test-cafe"); store.sign(t2, body(cur, decisions=decisions(cur, oat_milk={"action": "change", "value": "partial"})))
        new = json.loads((TMP / "records/test-cafe.json").read_text())
        self.assertEqual(va.verify(new)[0], "ok"); self.assertEqual(new["passport_version"], 3)
        self.assertEqual(new["facts"]["oat_milk"]["value"], "partial")

if __name__ == "__main__":
    unittest.main(verbosity=2)
