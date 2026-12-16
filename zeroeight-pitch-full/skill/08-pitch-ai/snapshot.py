#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
snapshot.py — страховка от тихих изменений вида документов.

Собирает HTML всех образцов (examples/*.json) и всех книжек (AI_CHECKS) без Chrome
и сравнивает отпечатки (sha256) с сохранёнными в snapshots.json.

  python3 snapshot.py            сверить: OK или список изменившихся документов
  python3 snapshot.py --update   записать новые отпечатки (после того, как
                                 изменение посмотрели глазами и оно задумано)

Запускать перед каждым коммитом, который трогает генераторы.
"""
import glob, hashlib, json, os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(HERE, "snapshots.json")
sys.path.insert(0, HERE)


def _load(fn):
    sp = importlib.util.spec_from_file_location(fn[:-3], os.path.join(HERE, fn))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return m


def collect():
    import make_doc
    out = {}
    for f in sorted(glob.glob(os.path.join(HERE, "examples", "*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        fn = make_doc.FORMATS[d["format"]][0]
        html = _load(fn).build(d)
        out["examples/" + os.path.basename(f)] = hashlib.sha256(html.encode("utf-8")).hexdigest()
    bk = _load("gen_booklet_v1.py")
    for slug, ai in sorted(bk.g4.AI_CHECKS.items()):
        v = bk.g4.find_venue(slug)
        if not v:
            continue
        for mode in ("read", "print"):
            html = bk.build(v, ai, mode)
            out[f"booklet/{slug}/{mode}"] = hashlib.sha256(html.encode("utf-8")).hexdigest()
    return out


def main():
    now = collect()
    if "--update" in sys.argv:
        json.dump(now, open(SNAP, "w", encoding="utf-8"), indent=1, sort_keys=True)
        print(f"записано {len(now)} отпечатков -> {SNAP}")
        return
    if not os.path.exists(SNAP):
        sys.exit("нет snapshots.json: сначала python3 snapshot.py --update")
    old = json.load(open(SNAP, encoding="utf-8"))
    changed = [k for k in now if k in old and now[k] != old[k]]
    new = [k for k in now if k not in old]
    gone = [k for k in old if k not in now]
    for k in changed:
        print(f"ИЗМЕНИЛСЯ  {k}")
    for k in new:
        print(f"НОВЫЙ      {k}")
    for k in gone:
        print(f"ПРОПАЛ     {k}")
    if changed or new or gone:
        sys.exit("!! вид документов изменился. Посмотри PDF глазами; если так и задумано: --update")
    print(f"OK: {len(now)} документов без изменений")


if __name__ == "__main__":
    main()
