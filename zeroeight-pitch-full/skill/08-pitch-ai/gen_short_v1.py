#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_short_v1.py — короткая презентация после визита: 2, 3 или 4 листа 150×200 мм (3:4), английский + перевод в панели.

Сценарий (решения 06.12.2026): Кирилл зашёл в заведение и рассказал о сервисе, владелец дал WhatsApp
или почту. Материал идёт в тот же день. Только самое важное:
  found    что ИИ говорит гостям о месте сейчас: одна находка с датой, ассистентом и как на самом деле
  answers  вопросы гостей × ChatGPT / Gemini / Claude, итог «X из N» (только живые ответы: "answers_live")
  service  что делает 08 и что нужно от владельца, подарок: готовое исправление находки
  next     что будет и что может быть, цена одной строкой (show_price), ответ «yes» в WhatsApp
Листов: 4 = found · answers · service · next; 3 = found · answers · next (кратко про 08 на последнем);
2 = found (+ ответы, если живые) · next. Нет живых ответов — answers не печатается.
Русский текст — только в панели, рядом с английским, для проверки Кириллом.

Запуск только через make_doc.py (формат short). Поля: FORMATS.md, образец examples/demo-kitchen-e8.short.json.
"""
import os, re, base64, importlib.util, html as H

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

AIS = ("ChatGPT", "Gemini", "Claude")
MARK = {"yes": "&#9632;", "no": "&#9633;", "wrong": "&times;", "na": "&middot;"}   # чёрный квадрат / пустой / крест / не проверяли

T = {
 "en": {
  "top": "For the team at {name}",
  "h_found": "What AI tells guests<br><i>about <u>{name}</u>.</i>",
  "h_info": "What AI reads<br><i>about <u>{name}</u>.</i>",
  "on_info": "On {where}",
  "says_info": "Now it says",
  "truth_info": "It should say",
  "proof_info": "AI assistants read pages like this to answer guests. Checked {date}.",
  "k_found": "What I found",
  "asks": "A guest asks {ai}:",
  "says": "{ai} says",
  "truth": "In fact",
  "proof": "{ai} with web search &middot; {date}",
  "proof_g": "Google search &middot; {date}",
  "shot_k": "The answer, as {ai} showed it",
  "mini": "{q} guest questions in ChatGPT, Gemini and Claude, with web search, {date}.",
  "h_answers": "What AI answers<br><i>when guests <u>ask</u>.</i>",
  "lede_answers": "Your guests' questions ({n}), checked {date} with web search.",
  "legend": "&#9632; names {name} &nbsp; &#9633; doesn't &nbsp; &times; names you with wrong facts",
  "legend_na": " &nbsp; &middot; not checked",
  "total": "{name} is named in <u>{x} of {n}</u> answers.",
  "q": "Guest question",
  "h_service": "What 08 does<br><i>for <u>{name}</u>.</i>",
  "steps": [("Check", "I ask ChatGPT, Gemini, Claude and Google what your guests ask, and write down every mistake."),
            ("Fix", "I fix what AI reads: your Google profile, your website text, your listings. I write, you approve."),
            ("Check again", "The same questions again. I show you before and after.")],
  "need": "What I need from you",
  "gift_k": "A fix you can use now",
  "gift_note": "It's yours, whatever you decide.",
  "h_next": "What happens next",
  "will_k": "What will happen",
  "will": [("You reply “yes”", "One word on WhatsApp is enough."),
           ("This week", "I fix what AI reads about {name}. You approve each change."),
           ("Then", "I ask the same questions again and show you before and after.")],
  "can_k": "What can happen",
  "can": "We don't control what AI says. But working in the right direction together, "
         "<b>{name} can come up more often, and that brings more guests through the door.</b>",
  "can_off": "We don't control what AI says. <b>We check it and show you what changed.</b>",
  "price": {"month": "<b>From £99 a month to start.</b> Other plans if you want more.",
            "once": "<b>£99 one-off:</b> the full check in ChatGPT, Gemini, Claude and Google, and every fix."},
  "reply_big": "Reply “yes” on WhatsApp and I'll do the rest.",
  "after_yes": "Then I send you the list of changes to approve.",
  "scan": "Tap the button, scan the code, or send <b>{w}</b> to {phone}.",
  "brief_k": "What 08 does",
  "brief": "I check what ChatGPT, Gemini, Claude and Google tell your guests, fix what AI reads and check again.",
 },
 "ru": {
  "top": "Для команды {name}",
  "h_found": "Что ИИ говорит гостям<br><i>о <u>{name}</u>.</i>",
  "h_info": "Что читает ИИ<br><i>о <u>{name}</u>.</i>",
  "on_info": "Где: {where}",
  "says_info": "Сейчас там",
  "truth_info": "Должно быть",
  "proof_info": "ИИ-ассистенты читают такие страницы, чтобы отвечать гостям. Проверено {date}.",
  "k_found": "Что я нашёл",
  "asks": "Гость спрашивает {ai}:",
  "says": "{ai} отвечает",
  "truth": "На самом деле",
  "proof": "{ai} с поиском в интернете &middot; {date}",
  "proof_g": "Поиск Google &middot; {date}",
  "shot_k": "Ответ, как его показал {ai}",
  "mini": "Вопросы гостей ({q}) в ChatGPT, Gemini и Claude, с поиском, {date}.",
  "h_answers": "Что отвечает ИИ,<br><i>когда гости <u>спрашивают</u>.</i>",
  "lede_answers": "Вопросы ваших гостей ({n}), проверено {date}, с поиском в интернете.",
  "legend": "&#9632; называет {name} &nbsp; &#9633; не называет &nbsp; &times; называет с ошибкой в фактах",
  "legend_na": " &nbsp; &middot; не проверяли",
  "total": "{name} называют в <u>{x} из {n}</u> ответов.",
  "q": "Вопрос гостя",
  "h_service": "Что делает 08<br><i>для <u>{name}</u>.</i>",
  "steps": [("Проверка", "Задаю ChatGPT, Gemini, Claude и Google вопросы ваших гостей и записываю каждую ошибку."),
            ("Исправление", "Правлю то, что читает ИИ: профиль Google, текст сайта, площадки. Пишу я, вы утверждаете."),
            ("Повторная проверка", "Те же вопросы ещё раз. Показываю было и стало.")],
  "need": "Что нужно от вас",
  "gift_k": "Исправление, которое можно взять сразу",
  "gift_note": "Оно ваше, что бы вы ни решили.",
  "h_next": "Что дальше",
  "will_k": "Что будет",
  "will": [("Вы отвечаете «да»", "Одного слова в WhatsApp достаточно."),
           ("На этой неделе", "Исправляю то, что ИИ читает о {name}. Каждую правку вы утверждаете."),
           ("Потом", "Задаю те же вопросы и показываю было и стало.")],
  "can_k": "Что может быть",
  "can": "Мы не управляем тем, что говорит ИИ. Но работая вместе в правильную сторону, "
         "<b>{name} может звучать чаще, а это приводит больше гостей.</b>",
  "can_off": "Мы не управляем тем, что говорит ИИ. <b>Мы проверяем и показываем, что изменилось.</b>",
  "price": {"month": "<b>Старт от £99 в месяц.</b> Есть и другие планы, если нужно больше.",
            "once": "<b>£99 разово:</b> полная проверка в ChatGPT, Gemini, Claude и Google и все исправления."},
  "reply_big": "Ответьте «да» в WhatsApp, остальное сделаю я.",
  "after_yes": "Потом пришлю список правок вам на утверждение.",
  "scan": "Нажмите кнопку, отсканируйте код или отправьте <b>{w}</b> на {phone}.",
  "brief_k": "Что делает 08",
  "brief": "Проверяю, что ChatGPT, Gemini, Claude и Google говорят вашим гостям, правлю то, что читает ИИ, и проверяю снова.",
 },
}

CSS9 = """<style>
  /* 3:4 — читается на телефоне без увеличения, на ноутбуке как вертикальный слайд */
  @page{size:150mm 200mm;margin:0;}
  .page.short{width:150mm;height:200mm;padding:9mm 10mm 8mm;}
  .short .top{font-size:9px;padding-bottom:2mm;}
  .short .top .brand{font-size:15px;}
  .short h1{font-size:29px;line-height:1.12;margin-top:6mm;}
  .short .lede{font-size:14px;line-height:1.42;margin-top:3mm;}
  .short .sign{margin-top:auto;padding-top:2mm;font-size:9px;}
  .short .sign .who{font-size:15px;}
  .short .reply{margin-top:auto;padding:3mm 4mm;gap:4mm;}
  .short .reply + .sign{margin-top:4mm;}
  .short .reply .big{font-size:15px;}
  .short .reply p{font-size:11px;}
  .short .qr img{width:19mm;height:19mm;}
  .short .path>div{grid-template-columns:29mm 1fr;gap:3mm;padding:2.2mm 0;}
  .short .path p{font-size:13.4px;line-height:1.4;}
  .short .path .st{font-size:12.6px;}
  .found{border:1.5px solid var(--ink);padding:3.6mm 4.6mm;margin-top:6mm;}
  .found .k{font-weight:700;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;}
  .found .ask{font-size:12.4px;color:var(--mute);margin-top:1.6mm;}
  .found .qq{font-family:var(--serif);font-style:italic;font-size:18px;line-height:1.25;}
  .found .row{display:grid;grid-template-columns:26mm 1fr;gap:3mm;padding:2.4mm 0;border-bottom:1px solid var(--rule);align-items:baseline;}
  .found .row:last-of-type{border-bottom:none;}
  .found .row .l{font-weight:700;font-size:11.6px;}
  .found .row .v{font-family:var(--serif);font-size:19px;line-height:1.28;}
  .found .proof{font-size:10.5px;color:var(--mute);margin-top:1.6mm;}
  .found .sees{font-size:13.4px;line-height:1.42;margin-top:1.6mm;}
  .shot{margin:4mm 0 3mm;text-align:center;flex:1;min-height:0;display:flex;justify-content:center;}
  .shot img{max-width:100%;max-height:100%;object-fit:contain;border:1px solid var(--rule);}
  table.ans{width:100%;border-collapse:collapse;margin-top:4mm;}
  table.ans th{font-size:11px;text-align:center;font-weight:700;padding:1.6mm 1mm;border-bottom:1.4px solid var(--ink);}
  table.ans th:first-child{text-align:left;}
  table.ans td{padding:2.6mm 1mm;border-bottom:1px solid var(--rule);text-align:center;font-size:16px;}
  table.ans td:first-child{text-align:left;font-family:var(--serif);font-style:italic;font-size:15.5px;line-height:1.22;width:52%;}
  .legend{font-size:10.5px;color:var(--mute);margin-top:1.6mm;}
  .total{font-family:var(--serif);font-size:22px;margin-top:5mm;}
  .note{font-size:13.4px;line-height:1.42;margin-top:2mm;}
  .note b{font-weight:700;}
  .gift{border:1.5px solid var(--ink);padding:3.6mm 4.6mm;margin-top:6mm;}
  .gift .k{font-weight:700;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;}
  .gift .t{font-size:13.6px;line-height:1.45;margin-top:1.4mm;}
  .gift .n{font-size:11.6px;font-style:italic;margin-top:1.6mm;color:var(--mute);}
  .kk{font-weight:700;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;margin-top:4.2mm;margin-bottom:1mm;}
  .can{font-family:var(--serif);font-size:15.5px;line-height:1.36;margin-top:1mm;}
  .price{font-size:13.6px;margin-top:3.4mm;padding-top:2.2mm;border-top:1px solid var(--rule);margin-bottom:3mm;}
  .short .can{margin-bottom:3mm;}
  .short h1 + .kk{margin-top:4mm;}
  .foot{margin-top:auto;display:flex;justify-content:space-between;border-top:1px solid var(--rule);
        padding-top:2mm;font-size:9px;color:var(--mute);}
  .short .reply a.big{display:block;color:var(--ink);text-decoration:none;}
  .short.p1 .found{margin-top:8mm;padding:4.6mm 5.4mm;}
  .short.p1 .found .qq{font-size:20px;}
  .short.p1 .found .row .v{font-size:22px;}
  .short.p1 .found .row{padding:3.2mm 0;}
  .short.p1 .found .sees{font-size:14.4px;}
</style>"""


def _img(path, base):
    p = path if os.path.isabs(path) else os.path.join(base or HERE, path)
    ext = os.path.splitext(p)[1].lower().lstrip(".")
    mime = {"jpg": "jpeg", "jpeg": "jpeg", "png": "png", "webp": "webp"}.get(ext)
    if not mime or not os.path.exists(p):
        raise ValueError(f"скриншот не найден или не картинка: {p}")
    return f"data:image/{mime};base64," + base64.b64encode(open(p, "rb").read()).decode()


def plan(d, pages=None):
    """какие листы печатать: список ключей"""
    try:
        n = int(pages or d.get("pages") or 4)
    except (TypeError, ValueError):
        raise ValueError(f"pages: 2, 3 или 4, а не {pages or d.get('pages')!r}")
    if n not in (2, 3, 4):
        raise ValueError(f"pages: 2, 3 или 4, а не {n}")
    live = bool(d.get("answers_live")) and bool(d.get("answers"))
    if n == 4:
        out = ["found", "answers", "service", "next"]
    elif n == 3:
        out = ["found", "answers", "next"] if live else ["found", "service", "next"]
    else:
        out = ["found", "next"]
    return [p for p in out if p != "answers" or live]


def wa_number(x):
    """номер WhatsApp владельца: только цифры, 07… -> 447…; иначе отказ"""
    n = re.sub(r"\D", "", str(x))
    if n.startswith("0"):
        n = "44" + n[1:]
    if not (10 <= len(n) <= 15):
        raise ValueError(f"owner_whatsapp: не похоже на номер: {x!r} (нужно +44 7… или 07…)")
    return n


def sheets(d, pages=None):
    """листы с учётом скриншота: он занимает одно из мест (4 -> 3 + скриншот); на 2 листах не печатается"""
    keys = plan(d, pages)
    if d.get("shot") and len(keys) > 2:
        n = len(keys)
        keys = plan(d, n - 1)
        keys = keys[:1] + ["shot"] + keys[1:]
    return keys


def _check(d, lang):
    L = d.get(lang)
    if not isinstance(L, dict):
        raise ValueError(f"нет блока «{lang}» с текстами на этом языке")
    for k in ("met", "found", "need", "gift", "ideas"):
        if not L.get(k):
            raise ValueError(f"{lang}: нет поля «{k}»")
    if not isinstance(L["found"], dict):
        raise ValueError(f"{lang}.found: должен быть объект с question, says, truth")
    for k in ("question", "says", "truth"):
        if not L["found"].get(k):
            raise ValueError(f"{lang}.found: нет поля «{k}»")
    ideas = L["ideas"]
    if not isinstance(ideas, list) or len(ideas) < 3 or not all(isinstance(x, str) and x.strip() for x in ideas):
        raise ValueError(f"{lang}.ideas: список из трёх вопросов")
    if d.get("found_kind") not in (None, "ai", "info"):
        raise ValueError(f"found_kind: \"ai\" или \"info\", а не {d.get('found_kind')!r}")
    if d.get("show_price") not in (None, False, "month", "once"):
        raise ValueError(f"show_price: \"month\", \"once\" или false, а не {d.get('show_price')!r}")
    if d.get("owner_whatsapp"):
        wa_number(d.get("owner_whatsapp"))
    em = d.get("owner_email")
    if em and not re.fullmatch(r"[^@\s\"'<>]+@[^@\s\"'<>]+\.[a-zA-Z]{2,}", em):
        raise ValueError(f"owner_email: не похоже на почту: {em!r}")
    if d.get("answers_live"):
        qs, A = L.get("questions") or [], d.get("answers") or []
        if not A:
            raise ValueError("answers_live: true, но answers пуст: добавь строки или поставь false")
        if len(qs) != len(A):
            raise ValueError(f"{lang}.questions: столько же вопросов, сколько строк в answers ({len(A)})")
        for row in A:
            if len(row) != 3 or any(c not in MARK for c in row):
                raise ValueError("answers: каждая строка — три значения yes / no / wrong / na (ChatGPT, Gemini, Claude)")
    return L


def build(d, lang="en", pages=None):
    L = _check(d, lang)
    t = T[lang]
    nm, w = d["name"], d["word"]
    wl = t1.wa_link(H.unescape(w))
    phone = t1.PHONE.replace(" ", "&nbsp;")
    ai = d.get("found_ai") or "ChatGPT"
    date = d["checked"] if lang == "en" else (d.get("checked_ru") or d.get("checked"))
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{t["top"].format(name=nm)} &middot; {d["area"]}</span></div>')
    sign = (f'<div class="sign"><div><div class="who">Kirill</div></div>'
            f'<div style="text-align:right">WhatsApp {phone}<br>{t1.START}</div></div>')
    f = L["found"]
    keys = sheets(d, pages)               # настоящий скриншот — своим листом сразу за находкой
    out = []
    foot = lambda i: f'<div class="foot"><span>08 &middot; {nm}</span><span>{i} / {len(keys)}</span></div>'

    # 1. находка
    sees = f'<div class="sees">{f["guest_sees"]}</div>' if f.get("guest_sees") else ""
    shot = ""
    A = d.get("answers") or []
    mini = ""
    if "answers" not in keys and d.get("answers_live") and A and not shot:
        x = sum(r.count("yes") for r in A); n = sum(3 - r.count("na") for r in A)
        mini = (f'<p class="total" style="font-size:19px;margin-top:4mm">{t["total"].format(name=nm, x=x, n=n)}</p>'
                f'<p class="note" style="font-size:11px;color:var(--mute);margin-top:1mm">{t["mini"].format(q=len(A), date=date)}</p>')
    info = d.get("found_kind") == "info"     # нет настоящего ответа ИИ: страница про то, что ИИ читает (карточка, сайт)
    proof = t["proof_info"] if info else t["proof_g"] if ai == "Google" else t["proof"]
    ask1 = (f'<div class="ask">{t["on_info"].format(where=f["question"])}</div>' if info else
            f'<div class="ask">{t["asks"].format(ai=ai)}</div><div class="qq">“{f["question"]}”</div>')
    out.append(f"""
<section class="page short p1">
  {top}
  <h1>{t['h_info' if info else 'h_found'].format(name=nm)}</h1>
  <p class="lede">{L['met']}</p>
  <div class="found">
    <div class="k">{t['k_found']}</div>
    {ask1}
    <div class="row"><div class="l">{t['says_info'] if info else t['says'].format(ai=ai)}</div><div class="v">{f['says']}</div></div>
    <div class="row"><div class="l">{t['truth_info' if info else 'truth']}</div><div class="v"><b>{f['truth']}</b></div></div>
    {sees}
    <div class="proof">{f.get('proof') or proof.format(ai=ai, date=date)}</div>
  </div>
  {mini}
  {foot(1)}
</section>""")
    if "shot" in keys:
        out.append(f"""
<section class="page short">
  {top}
  <div class="kk" style="margin-top:4mm">{t['shot_k'].format(ai=ai)}</div>
  <div class="shot"><img src="{_img(d.get("shot"), d.get("_base"))}"></div>
  {foot(2)}
</section>""")

    # 2. ответы ИИ
    if "answers" in keys:
        rows = "".join(f"<tr><td>“{q}”</td>" + "".join(f"<td>{MARK[c]}</td>" for c in r) + "</tr>"
                       for q, r in zip(L["questions"], A))
        x = sum(r.count("yes") for r in A); n = sum(3 - r.count("na") for r in A)
        notes = "".join(f'<p class="note">{L[k]}</p>' for k in ("strong", "gap") if L.get(k))
        out.append(f"""
<section class="page short">
  {top}
  <h1>{t['h_answers']}</h1>
  <p class="lede">{t['lede_answers'].format(n=len(A), date=date)}</p>
  <table class="ans"><tr><th>{t['q']}</th>{''.join(f'<th>{a}</th>' for a in AIS)}</tr>{rows}</table>
  <div class="legend">{t['legend'].format(name=nm)}{t['legend_na'] if any("na" in r for r in A) else ""}</div>
  <p class="total">{t['total'].format(name=nm, x=x, n=n)}</p>
  {notes}
  {foot(keys.index("answers") + 1)}
</section>""")

    steps = "".join(f'<div><div class="st">{i}. {a}</div><p>{b}</p></div>' for i, (a, b) in enumerate(t["steps"], 1))
    gift = (f'<div class="gift"><div class="k">{t["gift_k"]}</div><div class="t">{L["gift"]}</div>'
            f'<div class="n">{t["gift_note"]}</div></div>')

    # 3. что делает 08
    if "service" in keys:
        out.append(f"""
<section class="page short">
  {top}
  <h1>{t['h_service'].format(name=nm)}</h1>
  <div class="path" style="margin-top:7mm">{steps}</div>
  <div class="kk">{t['need']}</div>
  <p class="note">{L['need']}</p>
  {gift}
  {foot(keys.index("service") + 1)}
</section>""")

    # 4. что дальше
    will = "".join(f'<div><div class="st">{a}</div><p>{b.format(name=nm)}</p></div>' for a, b in t["will"])
    brief = ""
    if "service" not in keys:
        brief = (f'<div class="kk">{t["brief_k"]}</div><p class="note">{t["brief"]}</p>'
                 f'<p class="note"><b>{t["need"]}:</b> {L["need"]}</p>')
    pr = d.get("show_price")
    price = f'<p class="price">{t["price"]["once" if pr == "once" else "month"]}</p>' if pr else ""
    can = (t["can"] if d.get("promise_line", True) else t["can_off"]).format(name=nm)
    out.append(f"""
<section class="page short">
  {top}
  <h1>{t['h_next']}</h1>
  {brief}
  <div class="kk">{t['will_k']}</div>
  <div class="path">{will}</div>
  <div class="kk">{t['can_k']}</div>
  <p class="can">{can}</p>
  {price}
  <div class="reply">
    <div class="txt"><a class="big" href="{wl}">{t['reply_big']}</a>
      <p>{L.get('after_yes') or t['after_yes']} {t['scan'].format(w=w, phone=phone)}</p></div>
    <a class="qr" href="{wl}"><img src="data:image/png;base64,{t1._qr(wl)}">WhatsApp</a>
  </div>
  {sign}
</section>""")
    head = t1.HEAD.replace("__NAME__", nm)
    if lang == "ru":
        head = head.replace('<html lang="en">', '<html lang="ru">')
    return head + t1.CSS + CSS9 + "</head><body>" + "".join(out) + "</body></html>"


# ---------- сообщения после презентации (4 варианта, выбирает Кирилл) ----------
FU = {
 "en": [
  ("questions", "Questions and a meeting",
   "Hi{hi}, it's Kirill from 08. Here's the short presentation for {name} I mentioned when we met. "
   "Happy to answer any questions, or to meet again whenever suits you."),
  ("fix", "I found mistakes, I'll fix one",
   "Hi{hi}, it's Kirill from 08. Here's the short presentation for {name}. "
   "I found a few mistakes in what AI reads about you. Let me fix the first one and report back to you. That fix is yours, whatever you decide next."),
  ("ideas", "Ideas and questions, let's start",
   "Hi{hi}, it's Kirill from 08. Here's the short presentation for {name}. "
   "These are the questions I'd already ask AI about you:\n{ideas}\nShall we start?"),
  ("test", "Let's check together",
   "Hi{hi}, it's Kirill from 08. These are the questions I'd ask AI to see how it works for {name}:\n{ideas}\n"
   "What do you think?"),
 ],
 "ru": [
  ("questions", "Вопросы и встреча",
   "Привет{hi}, это Кирилл из 08. Вот короткая презентация для {name}, о которой я говорил при встрече. "
   "С радостью отвечу на любые вопросы или встречусь ещё раз, когда вам удобно."),
  ("fix", "Нашёл ошибки, исправлю одну",
   "Привет{hi}, это Кирилл из 08. Вот короткая презентация для {name}. "
   "Я нашёл несколько ошибок в том, что ИИ читает о вас. Давайте я исправлю первую и отчитаюсь. Это исправление ваше, что бы вы ни решили дальше."),
  ("ideas", "Идеи и вопросы, начнём",
   "Привет{hi}, это Кирилл из 08. Вот короткая презентация для {name}. "
   "Вот вопросы, которые я бы уже сейчас задал ИИ о вас:\n{ideas}\nНачнём?"),
  ("test", "Проверим вместе",
   "Привет{hi}, это Кирилл из 08. Вот вопросы, которые я бы задал ИИ, чтобы проверить, как это работает для {name}:\n"
   "{ideas}\nЧто скажете?"),
 ],
}


def followups(d, lang):
    L = d[lang]
    hi = (" " + d.get("owner_first")) if d.get("owner_first") else ""
    ideas = "\n".join(f"• {q}" for q in L["ideas"][:3])
    plain = lambda s: H.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", s)))
    return [(k, title, plain(txt.format(hi=hi, name=d["name"], ideas=ideas))) for k, title, txt in FU[lang]]


def page_texts(html):
    """текст каждого листа без тегов: для перевода рядом в панели"""
    import re
    out = []
    for sec in re.findall(r"<section.*?</section>", html, re.S):
        sec = re.sub(r'<div class="(?:top|sign|foot)".*?</div>\s*(?:</div>)?', " ", sec, flags=re.S)
        sec = re.sub(r"<img[^>]*>", " ", sec)
        sec = re.sub(r"</(?:div|p|h1|tr|li)>|<br\s*/?>", "\n", sec)
        sec = H.unescape(re.sub(r"<[^>]+>", " ", sec))
        lines = [re.sub(r"[ \t]+", " ", x).strip() for x in sec.splitlines()]
        out.append("\n".join(x for x in lines if x and x not in ("WhatsApp", "Kirill")))
    return out


def panel(d, files, pages=None):
    """страница для Кирилла: ссылка на PDF, текст листов EN | RU рядом, 4 сообщения с кнопками"""
    import urllib.parse
    wa = wa_number(d.get("owner_whatsapp")) if d.get("owner_whatsapp") else ""
    mail = H.escape(d.get("owner_email") or "", quote=True)
    subj = urllib.parse.quote(H.unescape(d["name"]) + " · 08")
    en, ru = followups(d, "en"), followups(d, "ru")
    cards = []
    for (k, title_en, te), (_, title_ru, tr) in zip(en, ru):
        q = urllib.parse.quote(te)
        links = []
        if wa:
            links.append(f'<a href="https://wa.me/{wa}?text={q}">Открыть в WhatsApp</a>')
        if mail:
            body = urllib.parse.quote(te.replace("\n", "\r\n"))
            links.append(f'<a href="mailto:{mail}?subject={subj}&amp;body={body}">Открыть письмо</a>')
        cards.append(f"""<div class="card"><h3>{title_ru}</h3>
  <pre id="m-{k}">{H.escape(te)}</pre>
  <div class="ru">{H.escape(tr)}</div>
  <div class="act"><button onclick="cp('m-{k}',this)">Скопировать EN</button>{' '.join(links)}</div></div>""")
    pdfs = "".join(f'<a class="pdf" href="{os.path.basename(p)}">{label}</a>' for label, p in files)
    pe, pr = page_texts(build(d, "en", pages)), page_texts(build(d, "ru", pages))
    sheets = "".join(f'<div class="sheet"><div class="n">Лист {i}</div><div class="two"><pre>{H.escape(a)}</pre>'
                     f'<pre class="ru">{H.escape(b)}</pre></div></div>' for i, (a, b) in enumerate(zip(pe, pr), 1))
    return f"""<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>08 · {d['name']} · панель</title>
<style>body{{font-family:-apple-system,Arial,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#111}}
h1{{font-size:22px}} .pdfs{{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 20px}}
.pdf{{border:1.5px solid #111;padding:8px 14px;text-decoration:none;color:#111;font-weight:600}}
.card{{border:1px solid #bbb;padding:12px 14px;margin:12px 0}} .card h3{{margin:0 0 8px;font-size:15px}}
pre{{white-space:pre-wrap;font-family:inherit;font-size:15px;margin:0}} .ru{{color:#666;font-size:13px;margin-top:8px;white-space:pre-wrap}}
.act{{margin-top:10px;display:flex;gap:12px;align-items:center}} button{{padding:6px 12px;cursor:pointer}}
.hint{{color:#666;font-size:13px}} h2{{font-size:17px;margin-top:26px}}
.sheet{{border-top:1px solid #bbb;padding:10px 0}} .sheet .n{{font-weight:700;font-size:13px;margin-bottom:6px}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:18px}} .two pre{{font-size:13.5px}}
.two pre.ru{{color:#555}}</style></head><body>
<h1>{d['name']} · короткая презентация</h1>
<div class="pdfs">{pdfs}</div>
<p class="hint">Сообщение: скопировать или открыть, потом приложить PDF.</p>
<h2>Сообщения</h2>
{''.join(cards)}
<h2>Текст презентации: английский и перевод</h2>
{sheets}
<script>function cp(id,b){{navigator.clipboard.writeText(document.getElementById(id).innerText).then(()=>{{b.textContent='Скопировано';setTimeout(()=>b.textContent='Скопировать EN',1500)}})}}</script>
</body></html>"""
