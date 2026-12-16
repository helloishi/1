#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check_venue.py — проверка письма перед печатью: каждый документ «с нуля».

Что ловит (ОШИБКА = печатать нельзя, ВНИМАНИЕ = посмотреть глазами):
  1. Полнота: все поля, которые относятся к месту, заполнены своими данными.
     Дефолты по типу для них запрещены, иначе два разных места получат
     одинаковые фразы («A neighbour asks, in English»).
  2. Арифметика: ответов в каждой строке столько же, сколько ассистентов;
     «you» в лидерах = числу «y» в сетке; gap не больше числа ответов;
     лидеры по убыванию; дата только месяцем.
  3. Анонимность: конкуренты только «Café A», «Salon B», «Bar C»...
  4. Чужие данные: в тексте этого письма нет имён, улиц, вопросов, цитат и
     фактов ДРУГИХ мест из AI_CHECKS и VENUES_AI. Совпадающие фразы между
     местами тоже ловятся.
  5. Язык типа: в салоне нет «guest», «coffee», «menu»; в баре нет
     «haircut»... (таблица FOREIGN из v5 плюс guest/client). Цитаты гостей
     в кавычках не проверяются: гость вправе написать что угодно.
  6. Правда в тексте: при 0 из N на листе нет «AI already knows you».
  7. Запреты: promise, guarantee, длинное тире; штамп SAMPLE.

Запуск:  python3 check_venue.py <slug> [<slug> ...]      или   --all
"""
import re, sys, html as H, importlib.util, os

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("g4", os.path.join(HERE, "gen_ai_v4.py"))
g4 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g4)
gl = g4.gl

REQUIRED = ["date", "assistants", "langs", "questions", "leaders", "closeup", "scene_place",
            "scene_q", "job", "first_fix", "who_asks", "gap", "passport"]
# поля, текст которых уникален для места: по ним ищем пересечения между местами
OWN_FIELDS = ["scene_place", "scene_q", "job", "first_fix", "tonight", "who_asks", "cover_title", "ps_owner"]
ANON = r"(Caf&eacute;|Café|Cafe|Bar|Pub|Salon|Barber|Hotel|Shop|Studio|Bakery|Restaurant|Place|Spa|Gym|Venue|Clinic) [A-Z]"
EXTRA_FOREIGN = {  # слова, которые выдают шаблон другой отрасли
    "salon": ["guest"], "barber": ["guest", "caf&eacute;", "café"], "fitness": ["guest"],
    "service": ["guest"], "shop": ["breakfast", "brunch"], "stay": ["haircut"],
    "club": ["breakfast", "haircut"], "theatre": ["haircut"],
}


def _text(html):
    t = re.sub(r"<style.*?</style>", " ", html, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", H.unescape(t))


def _strings(x):
    if isinstance(x, str):
        return [x]
    if isinstance(x, (list, tuple)):
        return [s for i in x for s in _strings(i)]
    return []


def _own_strings(slug, ai):
    """фразы и имена, которые принадлежат только этому месту"""
    v = g4.find_venue(slug) or {}
    out = [v.get("name", ""), v.get("short", ""), v.get("word", "")]
    for f in OWN_FIELDS:
        out += _strings(ai.get(f))
    out += [q for q, _, _ in ai.get("questions", [])]
    out += [q for _, q, _, _ in ai.get("gap", [])]
    out += [f for f, _, _ in ai.get("passport", [])]
    out += [said for _, said, _ in (ai.get("closeup") or ("", "", [], []))[2]]
    return [H.unescape(re.sub(r"<[^>]+>", "", s)).strip() for s in out if s and len(_plain(s)) >= 8]


def _plain(s):
    return H.unescape(re.sub(r"<[^>]+>", "", s))


def check(slug, checks=None):
    checks = checks if checks is not None else g4.AI_CHECKS
    err, warn = [], []
    v = g4.find_venue(slug)
    ai = checks.get(slug)
    if not v:
        return [f"нет места {slug} ни в VENUES_AI, ни в VENUES_V5"], warn
    if not ai:
        return [f"нет ИИ-проверки для {slug}"], warn
    kind = v.get("kind")
    if not kind:
        err.append("у места нет kind: тексты типа не подберутся")

    # 0. незаполненные заготовки из new_venue.py
    for blob, where in ((repr(v), "в VENUES_AI"), (repr(ai), "в AI_CHECKS")):
        if "TODO" in blob:
            err.append(f"{where} остались TODO: заготовка не заполнена")

    # 1. полнота
    for f in REQUIRED:
        if not ai.get(f):
            err.append(f"не заполнено поле {f!r}: подставится шаблон, общий для всех мест")

    # 2. арифметика
    A = ai.get("assistants", [])
    named = total = 0
    for q, _, row in ai.get("questions", []):
        if len(row) != len(A):
            err.append(f"вопрос «{_plain(q)[:40]}»: ответов {len(row)}, ассистентов {len(A)}")
        for k, _ in row:
            total += 1
            named += k == "y"
    if not 3 <= len(ai.get("questions", [])) <= 5:
        warn.append(f"вопросов {len(ai.get('questions', []))}: на листе лучше 3-5")
    you = [c for n, c, *f in ai.get("leaders", []) if f]
    if len(you) != 1:
        err.append("в leaders должно быть ровно одно своё место с пометкой 'you'")
    elif you[0] != named:
        err.append(f"в лидерах своё место {you[0]} раз, а в сетке назван {named} раз")
    counts = [c for _, c, *_ in ai.get("leaders", [])]
    if counts != sorted(counts, reverse=True):
        err.append("лидеры не по убыванию")
    if len(counts) > 6:
        warn.append("лидеров больше 6: в книжке печатаются первые шесть (своё место всегда остаётся)")
    for th, q, n, why in ai.get("gap", []):
        if n > total:
            err.append(f"gap «{_plain(th)[:30]}»: {n} из {total}?")
    if re.search(r"\b\d{1,2}\s+[A-Z][a-z]+\s+\d{4}", ai.get("date", "")):
        err.append("в дате есть число: пишем только месяц и год")

    # 3. анонимность конкурентов
    for n, c, *f in ai.get("leaders", []):
        if not f and not re.fullmatch(ANON, n):
            err.append(f"конкурент «{_plain(n)}» назван по имени: только «Café A», «Salon B»...")
    for q, _, row in ai.get("questions", []):
        for k, val in row:
            if k == "n":
                for nm in re.split(r",\s*", val):
                    if nm and not re.fullmatch(ANON + r"|[A-Z]", nm):
                        err.append(f"в сетке конкурент «{_plain(nm)}» не анонимен")

    # рендер: проверяем именно то, что попадёт на бумагу
    html = g4.build_letter(v, ai)
    try:
        bk = importlib.util.spec_from_file_location("bk", os.path.join(HERE, "gen_booklet_v1.py"))
        bkm = importlib.util.module_from_spec(bk); bk.loader.exec_module(bkm)
        html += bkm.build(v, ai, "read")
    except SystemExit as e:
        err.append(f"книжка не собирается: {e}")
    text = _text(html)
    text_noq = re.sub(r"“[^”]*”", " ", text)   # без цитат гостей

    # 4. чужие данные
    mine = set(_own_strings(slug, ai))
    for other, oai in checks.items():
        if other == slug:
            continue
        for s in _own_strings(other, oai):
            mine_txt = " ".join(mine)
            if s in mine or s in mine_txt:
                # общий ориентир (улица, станция) у двух мест рядом: смотреть глазами
                warn.append(f"фраза совпадает с местом {other}: «{s[:60]}»")
            elif re.search(r"(?<!\w)" + re.escape(s) + r"(?!\w)", text):
                err.append(f"в письме данные места {other}: «{s[:60]}»")
    for ov in g4.VENUES_AI:
        if ov["slug"] != slug and ov["name"] in text:
            err.append(f"в письме имя другого места: {ov['name']}")

    # 5. язык типа
    bad = list(gl.FOREIGN.get(kind, [])) + EXTRA_FOREIGN.get(kind, [])
    if v.get("guests") == "clients":
        bad.append("guest")
    for w in sorted(set(bad)):
        m = re.search(r"\b" + re.escape(H.unescape(w)) + r"s?\b", text_noq, re.I)
        if m:
            ctx = text_noq[max(0, m.start() - 40):m.end() + 40].strip()
            err.append(f"слово не для типа «{kind}»: {w!r} … {ctx} …")

    # 6. правда при нуле
    if named == 0 and re.search(r"already knows|said .{0,40}(once|twice)", text):
        err.append("при 0 из N на листе фраза «AI already knows you exist» или «said … once/twice»")

    # 6b. бесплатное и минуты: в шаблоне запрещены (gen_ai_v4), в данных места предупреждаем
    if re.search(r"(?<!gluten[ -])(?<!dairy[ -])(?<!sugar[ -])(?<!nut[ -])\bfree\b", text, re.I):
        warn.append("слово free в данных места: бесплатное только на сайте, проверь, что это цитата или ответ ИИ")
    if re.search(r"\b(ten minutes|\d+ ?min)\b", text_noq, re.I):
        warn.append("минуты в данных места: мы пишем «a little of your time»")
    # 6c. второй язык проверки должен быть обоснован отзывами (lang_evidence)
    if len(ai.get("langs", [])) > 1 and not ai.get("lang_evidence"):
        warn.append(f"второй язык «{ai['langs'][1]}»: нет lang_evidence (сколько отзывов на нём или турпоток района)")

    # 6d. тон: ничего плохого о месте и никаких страшилок (цитаты гостей не проверяем)
    for w in ["never", "wrong", "instead", "nowhere", "losing", "lose", "missing", "invisible", "behind", "fail", "problem", "worse"]:
        m = re.search(r"\b" + w + r"\b", text_noq, re.I)
        if m:
            warn.append(f"тон: «{w}» … {text_noq[max(0, m.start() - 40):m.end() + 40].strip()} …")

    # 7. запреты и штамп
    if re.search(r"\b(promise|guarantee)", text, re.I) or "—" in text:
        err.append("promise / guarantee / длинное тире в тексте")
    if ai.get("sample"):
        warn.append("SAMPLE: ответы ИИ не живые, такой лист не печатаем")
    return err, warn


def main(slugs, checks=None):
    bad = 0
    for s in slugs:
        e, w = check(s, checks)
        print(f"\n== {s}: {'OK' if not e else str(len(e)) + ' ошибок'}" + (f", {len(w)} внимание" if w else ""))
        for x in e:
            print("  ОШИБКА  ", x)
        for x in w:
            print("  внимание", x)
        bad += bool(e)
    return bad


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    sys.exit(main(list(g4.AI_CHECKS) if a == ["--all"] else a))
