#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
make_doc.py — один вход для коротких документов 08. Данные места лежат в JSON,
формат выбирается ключом "format" в файле (или вторым аргументом).

  python3 make_doc.py venues/<slug>.json            -> ~/Downloads/08-<slug>-<format>.pdf
  python3 make_doc.py venues/<slug>.json four       (формат явно)
  python3 make_doc.py --list                        все форматы и их файлы-образцы

Форматы (подробно о полях: FORMATS.md, образцы: examples/):
  intro   2 стр.  первый контакт: польза + вопросы владельцу о сильных сторонах   gen_two_v1
  why     2 стр.  «ищут не только еду»: 4 причины с цитатами + опрос и возврат гостя gen_two_v2
  langs   1 стр.  12 ответов (3 ИИ x 4 языка) + пример в цифрах «малая доля = победа» gen_lang_v1
  next    2 стр.  после книжки: первая правка по шагам + сайт («с радостью помогу»)   gen_next_v1
  start   1 стр.  с чего начнём: первый месяц по неделям, что нужно, цена            gen_start_v1
  kickoff 2 стр.  с чего начнём + анкета владельцу (галочки, факты, «рядом с кем звучать») gen_kickoff_v1
  four    4 стр.  презентация без технических данных: польза, гости, опрос+ИИ, старт gen_four_v1
Книжка A5 с проверкой ИИ (8 стр.) собирается отдельно: gen_booklet_v1.py (см. SKILL.md).
"""
import os, sys, json, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
FORMATS = {
    "intro": ("gen_two_v1.py", "two", "examples/turie-w1.intro.json"),
    "why": ("gen_two_v2.py", "two", "examples/east-west-shoreditch.why.json"),
    "langs": ("gen_lang_v1.py", "languages", "examples/east-west-shoreditch.langs.json"),
    "next": ("gen_next_v1.py", "next", "examples/taq-w11.next.json"),
    "start": ("gen_start_v1.py", "start", "examples/crispy-town-w11.start.json"),
    "four": ("gen_four_v1.py", "four", "examples/junkies-e1.four.json"),
    "kickoff": ("gen_kickoff_v1.py", "kickoff", "examples/crispy-town-w11.kickoff.json"),
}


def _load(fn):
    sp = importlib.util.spec_from_file_location(fn[:-3], os.path.join(HERE, fn))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return m


def _leak(html, d):
    """имена других мест из examples/ не должны попасть в документ"""
    import re, glob
    text = re.sub(r"<[^>]+>", " ", re.sub(r"<style.*?</style>", " ", html, flags=re.S))
    own = d.get("name", "")
    for f in glob.glob(os.path.join(HERE, "examples", "*.json")):
        nm = json.load(open(f, encoding="utf-8")).get("name", "")
        if nm and nm != own and nm not in own and re.search(r"(?<!\w)" + re.escape(nm) + r"(?!\w)", text):
            sys.exit(f"!! в документе имя другого места: {nm} (из {os.path.basename(f)}). Перепиши поля.")


def make(path, fmt=None, out_dir=None):
    d = json.load(open(path, encoding="utf-8"))
    fmt = fmt or d.get("format")
    if fmt not in FORMATS:
        sys.exit(f"!! формат {fmt!r} не знаю. Есть: {', '.join(FORMATS)}")
    slug = d.get("slug") or os.path.basename(path).split(".")[0]
    fn, suffix, _ = FORMATS[fmt]
    mod = _load(fn)
    t1 = _load("gen_two_v1.py")
    if "TODO" in json.dumps(d, ensure_ascii=False):
        sys.exit("!! в JSON остались TODO: заполни все поля своими данными")
    html = mod.build(d)
    t1.lint(html)                       # free, minutes, promise, guarantee, P.S., contract, длинное тире
    _leak(html, d)                      # имена других мест
    hp = os.path.join(HERE, f"{slug}-{suffix}.html")
    open(hp, "w", encoding="utf-8").write(html)
    out_dir = out_dir or os.path.expanduser("~/Downloads")
    os.makedirs(out_dir, exist_ok=True)
    pdf = os.path.join(out_dir, f"08-{slug}-{suffix}.pdf")
    t1.g4._print_pdf(hp, pdf)
    print(f"-> {pdf}\n   html: {hp}")
    return hp, pdf


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "--list":
        for k, (fn, suf, ex) in FORMATS.items():
            print(f"{k:6} {fn:16} образец: {ex}")
        sys.exit(0)
    make(a[0], a[1] if len(a) > 1 else None)
