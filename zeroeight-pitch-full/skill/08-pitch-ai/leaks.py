#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
leaks.py — правило «один бизнес — один набор данных».

В документе одного места не должно быть ничего из данных другого места:
  ОШИБКА  имя, короткое имя, слово-триггер, имя владельца другого места;
  ОШИБКА  строка от 20 символов из данных другого места (цитата, вопрос, улица,
          формулировка) — признак того, что образец скопировали и не переписали.

Откуда берутся «другие места»: examples/*.json, venues/*.json и места книжек
(VENUES_AI, AI_CHECKS в gen_ai_v4.py). Одно и то же место в разных файлах
(crispy-town-w11 в start и kickoff, TAQ и Taqueria Notting Hill) — своё, не чужое.

Общие фразы шаблона, которые законно повторяются у разных мест, не ловятся:
строка, которая встречается у двух и больше других мест, считается шаблонной.
Если фраза встречается только у одного другого места, но она действительно общая,
её можно разрешить строкой в shared_phrases.txt (одна фраза на строку).

  python3 leaks.py venues/<slug>.json     проверить данные места без сборки
"""
import glob, html as H, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MIN_LEN = 20
NGRAM = 6          # столько слов подряд из чужой фразы = утечка
NAME_KEYS = ("name", "short")          # без учёта регистра
EXACT_KEYS = ("word", "owner")         # с учётом регистра (TURIE, Morgan)


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


def _plain(s):
    """текст без тегов, с раскрытыми &…; и сжатыми пробелами"""
    s = re.sub(r"<style.*?</style>", " ", s, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", H.unescape(s)).strip()


def _venues():
    """[(slug, данные)] всех известных мест из всех источников"""
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, "examples", "*.json")) +
                    glob.glob(os.path.join(HERE, "venues", "*.json"))):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        out.append((d.get("slug") or os.path.basename(f).split(".")[0], d))
    try:
        import importlib.util
        sp = importlib.util.spec_from_file_location("g4_leaks", os.path.join(HERE, "gen_ai_v4.py"))
        g4 = importlib.util.module_from_spec(sp); sp.loader.exec_module(g4)
        for v in g4.VENUES_AI:
            d = dict(v); d.update({"check": g4.AI_CHECKS.get(v["slug"], {})})
            out.append((v["slug"], d))
        for slug, ai in g4.AI_CHECKS.items():
            if not any(s == slug for s, _ in out):
                v = g4.find_venue(slug) or {"slug": slug}
                d = dict(v); d.update({"check": ai})
                out.append((slug, d))
    except SystemExit:
        pass
    return out


def _names(d):
    return [d[k] for k in NAME_KEYS if isinstance(d.get(k), str) and d[k].strip()]


def _same(a_slug, a, b_slug, b):
    """одно ли это место: тот же slug или имя одного начинается с имени другого"""
    if a_slug == b_slug:
        return True
    for x in _names(a):
        for y in _names(b):
            x2, y2 = x.lower().strip(), y.lower().strip()
            if len(min(x2, y2, key=len)) >= 3 and (x2.startswith(y2) or y2.startswith(x2)):
                return True
    return False


def _allowed():
    p = os.path.join(HERE, "shared_phrases.txt")
    if not os.path.exists(p):
        return set()
    return {l.strip().lower() for l in open(p, encoding="utf-8") if l.strip() and not l.startswith("#")}


_STOP = set("where what which when best near with that this there have from they your their good great place "
             "places london find open about would could should some them very really just also into the and for "
             "can get you are our was were here".split())


def _meaty(g):
    """в куске минимум два содержательных слова: «where can i get the best» — общий вопрос, не цитата"""
    return sum(1 for w in g.split() if len(w) >= 4 and w not in _STOP) >= 2


def check(text, own):
    """text — готовый HTML или текст документа; own — данные этого места (dict).
    Возвращает список ошибок (пустой = чисто)."""
    plain = _plain(text)
    low = plain.lower()
    own_slug = own.get("slug", "")
    others = [(s, d) for s, d in _venues() if not _same(own_slug, own, s, d)]
    errs = []
    # 1. имена и слова других мест
    for s, d in others:
        for nm in _names(d):
            if len(nm) >= 3 and re.search(r"(?<!\w)" + re.escape(nm.lower()) + r"(?!\w)", low):
                errs.append(f"имя другого места «{nm}» ({s})")
        for k in EXACT_KEYS:
            w = d.get(k)
            if isinstance(w, str) and len(w) >= 3 and re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", plain):
                errs.append(f"{'слово-триггер' if k == 'word' else 'имя владельца'} другого места «{w}» ({s})")
    # 2. длинные строки из данных других мест (кроме шаблонных)
    seen = {}
    for s, d in others:
        for x in set(_plain(t) for t in _strings(d)):
            if len(x) >= MIN_LEN:
                seen.setdefault(x.lower(), set()).add(s)
    allowed = _allowed()
    for x, owners in seen.items():
        if len(owners) == 1 and x not in allowed and x in low:
            errs.append(f"фраза другого места ({next(iter(owners))}): «{x[:70]}»")
    # 3. кусок чужой фразы: 6 слов подряд (цитату обрезали или вставили в свою фразу)
    words = lambda t: re.findall(r"[\w’']+", t.lower())
    mine = words(low)
    my_grams = {" ".join(mine[i:i + NGRAM]) for i in range(len(mine) - NGRAM + 1)}
    allowed_grams = set()
    for a in allowed:
        w = words(a)
        allowed_grams |= {" ".join(w[i:i + NGRAM]) for i in range(len(w) - NGRAM + 1)}
    gram_owner = {}
    quoted = {}
    for x, owners in seen.items():      # только цитаты гостей и вопросы: текст в кавычках
        for q in re.findall(r"[“\"]([^”\"]{20,})[”\"]", x):
            quoted.setdefault(q, set()).update(owners)
    for s, d in others:                 # и поля-цитаты целиком (themes, asks, quotes, q)
        for k in ("themes", "asks", "quotes", "quote", "q", "questions"):
            for t in _strings(d.get(k, [])):
                if len(_plain(t)) >= MIN_LEN:
                    quoted.setdefault(_plain(t).lower(), set()).add(s)
    for x, owners in quoted.items():
        w = words(x)
        for i in range(len(w) - NGRAM + 1):
            gram_owner.setdefault(" ".join(w[i:i + NGRAM]), set()).update(owners)
    hit = {}
    for g, owners in gram_owner.items():
        if len(owners) == 1 and g in my_grams and g not in allowed_grams and _meaty(g):
            hit.setdefault(next(iter(owners)), g)
    for o, g in hit.items():
        if not any(o in e for e in errs):
            errs.append(f"кусок фразы другого места ({o}): «…{g}…»")
    return sorted(set(errs))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    d = json.load(open(sys.argv[1], encoding="utf-8"))
    e = check(" | ".join(_plain(t) for t in _strings(d)), d)
    for x in e:
        print("ОШИБКА ", x)
    print("чисто" if not e else f"!! {len(e)} совпадений с другими местами")
