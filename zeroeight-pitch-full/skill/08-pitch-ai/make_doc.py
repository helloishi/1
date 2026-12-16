#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
make_doc.py — один вход для коротких документов 08. Данные места лежат в JSON,
формат выбирается ключом "format" в файле (или вторым аргументом).

  python3 make_doc.py venues/<slug>.json            -> ~/Downloads/08-<slug>-<format>.pdf
  python3 make_doc.py venues/<slug>.json four       (формат явно)
  python3 make_doc.py --list                        все форматы и их файлы-образцы
  --out <папка>   PDF не в ~/Downloads (пробные сборки), то же: ZE_OUT_DIR=<папка>
  --force         перезаписать уже существующий PDF (только черновик!)
HTML ложится рядом с PDF; перелив (fit.js) проверяется сам до печати.

Форматы (подробно о полях: FORMATS.md, образцы: examples/):
  intro   2 стр.  на визите: польза + вопросы владельцу о сильных сторонах        gen_two_v1
  why     2 стр.  «ищут не только еду»: 4 причины с цитатами + опрос и возврат гостя gen_two_v2
  langs   1 стр.  12 ответов (3 ИИ x 4 языка) + пример в цифрах «малая доля = победа» gen_lang_v1
  next    2 стр.  после книжки: первая правка по шагам + сайт («с радостью помогу»)   gen_next_v1
  start   1 стр.  с чего начнём: первый месяц по неделям, что нужно от владельца     gen_start_v1
  kickoff 2 стр.  с чего начнём + анкета владельцу (галочки, факты, «рядом с кем звучать») gen_kickoff_v1
  four    4 стр.  презентация без технических данных: польза, гости, опрос+ИИ, старт gen_four_v1
  offer   1 стр.  ответ «пришлите подробности»: находка, как исправить, первый месяц, как выйти gen_offer_v1
  short   2–4 стр. после визита: находка, ответы ИИ, что делает 08, что дальше; PDF + панель
                  с переводом и 4 сообщениями (SHORT.md)                                    gen_short_v1
  --pages 2|3|4   только для short: сколько листов (по умолчанию из JSON или 4)
Книжка A5 с проверкой ИИ (8 стр.) собирается отдельно: gen_booklet_v1.py (см. SKILL.md).
"""
import os, sys, json, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
FORMATS = {
    "intro": ("gen_two_v1.py", "two", "examples/turie-w1.intro.json"),
    "why": ("gen_two_v2.py", "why", "examples/east-west-shoreditch.why.json"),
    "langs": ("gen_lang_v1.py", "languages", "examples/east-west-shoreditch.langs.json"),
    "next": ("gen_next_v1.py", "next", "examples/taq-w11.next.json"),
    "start": ("gen_start_v1.py", "start", "examples/crispy-town-w11.start.json"),
    "four": ("gen_four_v1.py", "four", "examples/junkies-e1.four.json"),
    "kickoff": ("gen_kickoff_v1.py", "kickoff", "examples/crispy-town-w11.kickoff.json"),
    "offer": ("gen_offer_v1.py", "offer", "examples/taq-w11.offer.json"),
    "short": ("gen_short_v1.py", "short", "examples/demo-kitchen-e8.short.json"),
}


def _load(fn):
    sp = importlib.util.spec_from_file_location(fn[:-3], os.path.join(HERE, fn))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return m


def _leak(html, d):
    """один бизнес — один набор данных: ничего из других мест (leaks.py)"""
    errs = _load("leaks.py").check(html, d)
    if errs:
        sys.exit("!! в документе данные другого места:\n   " + "\n   ".join(errs) +
                 "\n   Перепиши эти поля своими данными (общую фразу шаблона можно внести в shared_phrases.txt).")


ALLOWED_TAGS = {"b", "i", "u", "br"}


def _validate(d, fmt, slug):
    """до сборки: slug, все поля образца на месте и не пустые, в тексте только b/i/u/br"""
    import re
    probs = []
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug or ""):
        probs.append(f"slug {slug!r}: только латиница в нижнем регистре, цифры и дефис (name-район)")
    ex = json.load(open(os.path.join(HERE, FORMATS[fmt][2]), encoding="utf-8"))
    # обязательные поля = те, что генератор берёт как d["…"] (d.get — необязательные)
    src = open(os.path.join(HERE, FORMATS[fmt][0]), encoding="utf-8").read()
    need = set(re.findall(r"\bd\[[\"']([\w-]+)[\"']\]", src))
    for k, v in ex.items():
        if k not in need:
            continue
        if k not in d:
            probs.append(f"нет поля «{k}»")
        elif isinstance(v, str) and isinstance(d[k], str) and not d[k].strip():
            probs.append(f"пустое поле «{k}»")
        elif isinstance(v, list) and isinstance(d[k], list) and not d[k]:
            probs.append(f"пустой список «{k}»")

    def walk(x, path):
        if isinstance(x, str):
            for t in re.findall(r"</?\s*([a-zA-Z][\w-]*)", x):
                if t.lower() not in ALLOWED_TAGS:
                    probs.append(f"«{path}»: тег <{t}> не разрешён (можно только b, i, u, br); "
                                 "символ < в тексте пишется как &lt;")
        elif isinstance(x, dict):
            for k, v in x.items():
                walk(v, k)
        elif isinstance(x, list):
            for i, v in enumerate(x):
                walk(v, f"{path}[{i}]")
    walk(d, "")

    def shape(e, x, path):
        """форма вложенных полей как в образце: словарь — те же обязательные ключи, список списков —
        та же длина строки, тип тот же"""
        if isinstance(e, dict):
            if not isinstance(x, dict):
                probs.append(f"«{path}»: должен быть объект, как в образце"); return
            for k, v in e.items():
                if k in need_nested and k not in x:
                    probs.append(f"нет поля «{path}.{k}»")
                elif k in x:
                    shape(v, x[k], f"{path}.{k}")
        elif isinstance(e, list):
            if not isinstance(x, list):
                probs.append(f"«{path}»: должен быть список, как в образце"); return
            if e and isinstance(e[0], list):
                for i, row in enumerate(x):
                    if not isinstance(row, list) or len(row) != len(e[0]):
                        probs.append(f"«{path}[{i}]»: нужно {len(e[0])} значения, как в образце")
            elif e and isinstance(e[0], dict):
                for i, row in enumerate(x):
                    shape(e[0], row, f"{path}[{i}]")
        elif isinstance(e, str):
            if not isinstance(x, str):
                probs.append(f"«{path}»: должна быть строка")
            elif not x.strip() and path.count(".") and path.split(".")[-1] in need_nested:
                probs.append(f"пустое поле «{path}»")
    # вложенные обязательные = берутся как f["…"] / x["…"] (не .get)
    need_nested = set(re.findall(r"\w\[[\"']([\w-]+)[\"']\]", src)) - need
    for k in ex:
        if k in d and k in need:
            shape(ex[k], d[k], k)
    if probs:
        sys.exit("!! проверь данные места:\n   " + "\n   ".join(dict.fromkeys(probs)))


def _amp(x):
    """голый & -> &amp; (сущности вида &middot; не трогаем)"""
    import re
    if isinstance(x, str):
        return re.sub(r"&(?!#?\w+;)", "&amp;", x)
    if isinstance(x, dict):
        return {k: _amp(v) for k, v in x.items()}
    if isinstance(x, list):
        return [_amp(v) for v in x]
    return x


def _fit(hp):
    """перелив до печати (fit.js). Нет node/playwright — предупреждение, не отказ."""
    import subprocess, shutil
    if not shutil.which("node") or not os.path.isdir(os.path.join(HERE, "node_modules", "playwright")):
        print("   внимание: перелив не проверен (нужен node и npm install в skill/08-pitch-ai)")
        return
    r = subprocess.run(["node", os.path.join(HERE, "fit.js"), hp, ".page"], cwd=HERE,
                       capture_output=True, text=True)
    if r.returncode == 2:
        sys.exit("!! текст не влезает в лист:\n   " + r.stdout.strip().replace("\n", "\n   ") +
                 "\n   Сократи поля этой страницы.")
    if r.returncode != 0:
        print("   внимание: fit.js не отработал: " + (r.stderr or r.stdout).strip()[:200])


def make(path, fmt=None, out_dir=None, pages=None):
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
    _validate(d, fmt, slug)
    d = _amp(d)
    out_dir = out_dir or os.environ.get("ZE_OUT_DIR") or os.path.expanduser("~/Downloads")
    os.makedirs(out_dir, exist_ok=True)
    if fmt == "short":
        d["_base"] = os.path.dirname(os.path.abspath(path))
        return _make_short(d, slug, out_dir, mod, t1, pages)
    pdf = os.path.join(out_dir, f"08-{slug}-{suffix}.pdf")
    t1.g4.guard_new(pdf)                # отправленное не трогаем: до любой записи
    try:
        html = mod.build(d)
    except (KeyError, IndexError, TypeError, ValueError) as e:
        sys.exit(f"!! данные не подходят к формату {fmt}: {type(e).__name__} {e}. "
                 f"Сверь поля с образцом {FORMATS[fmt][2]} и FORMATS.md.")
    t1.lint(html, money_ok=bool(d.get("show_price") or (fmt == "langs" and d.get("show_money"))))   # show_price: владелец спросил цену; free, minutes, promise, guarantee, P.S., contract, длинное тире, £, SAMPLE
    _leak(html, d)                      # имена других мест
    hp = os.path.abspath(os.path.join(out_dir, f"08-{slug}-{suffix}.html"))   # HTML рядом со своим PDF
    open(hp, "w", encoding="utf-8").write(html)
    _fit(hp)
    t1.g4._print_pdf(hp, pdf)
    print(f"-> {pdf}\n   html: {hp}")
    if fmt == "langs":
        _why_plus(out_dir, slug, pdf, t1.g4.guard_new)
    return hp, pdf


def _make_short(d, slug, out_dir, mod, t1, pages):
    """short: PDF владельцу (EN) + панель: перевод листов на русский рядом и 4 сообщения"""
    import re
    try:
        n = len(mod.sheets(d, pages))
        html = mod.build(d, "en", pages)
        mod.build(d, "ru", pages)       # перевод тоже должен собираться: он идёт в панель
        fu = "<p>" + "</p><p>".join(x[2] for x in mod.followups(d, "en")) + "</p>"
    except (KeyError, IndexError, TypeError, ValueError, AttributeError) as e:
        sys.exit(f"!! данные не подходят к формату short: {type(e).__name__} {e}. "
                 f"Сверь поля с образцом {FORMATS['short'][2]} и FORMATS.md.")
    base = os.path.join(out_dir, f"08-{slug}-short{n}")
    pdf = f"{base}.pdf"
    t1.g4.guard_new(pdf)                # отправленное не трогаем: до любой записи
    if not d.get("answers_live"):
        print("   ответов ИИ с поиском нет (answers_live): лист с таблицей не печатается")
    if d.get("shot") and "shot" not in mod.sheets(d, pages):
        print("   на 2 листах скриншот не печатается (нужно 3 или 4)")
    # цена: только строка шаблона <p class="price">; во всём остальном тексте денег быть не может
    t1.lint(re.sub(r'<p class="price">.*?</p>', " ", html, flags=re.S))
    t1.lint(html, money_ok=bool(d.get("show_price")))
    t1.lint(fu)                         # сообщения: те же запрещённые слова, без цены
    _leak(html + fu, d)                 # чужие данные: и в листах, и в сообщениях
    hp = os.path.abspath(f"{base}.html")
    open(hp, "w", encoding="utf-8").write(html)
    _fit(hp)
    t1.g4._print_pdf(hp, pdf)
    print(f"-> {pdf}")
    pn = os.path.abspath(f"{base}-panel.html")
    open(pn, "w", encoding="utf-8").write(mod.panel(d, [("PDF владельцу", pdf)], pages))
    print(f"   панель (перевод и сообщения): {pn}")
    return pn, pdf


def _why_plus(out_dir, slug, langs_pdf, guard_new):
    """langs внутрь why этого же места: стр.1 why + langs + стр.2 why (если why уже собран)."""
    why = os.path.join(out_dir, f"08-{slug}-why.pdf")
    if not os.path.exists(why):
        return
    from pypdf import PdfReader, PdfWriter
    out = os.path.join(out_dir, f"08-{slug}-why-plus.pdf")
    guard_new(out)
    a, b, wr = PdfReader(why), PdfReader(langs_pdf), PdfWriter()
    for pg in (a.pages[0], b.pages[0], a.pages[1]):
        wr.add_page(pg)
    wr.write(out)
    print(f"-> {out}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "--list":
        for k, (fn, suf, ex) in FORMATS.items():
            print(f"{k:6} {fn:16} образец: {ex}")
        sys.exit(0)
    out = None
    if "--force" in a:
        a.remove("--force"); os.environ["ZE_FORCE"] = "1"
    if "--out" in a:
        i = a.index("--out"); out = a[i + 1]; del a[i:i + 2]
    pg = None
    if "--pages" in a:
        i = a.index("--pages")
        if i + 1 >= len(a) or a[i + 1] not in ("2", "3", "4"):
            sys.exit("!! --pages: 2, 3 или 4")
        pg = int(a[i + 1]); del a[i:i + 2]
    make(a[0], a[1] if len(a) > 1 else None, out_dir=out, pages=pg)
