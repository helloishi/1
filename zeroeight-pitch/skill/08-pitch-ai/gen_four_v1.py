#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_four_v1.py — презентация на 4 листа A4 без технических данных
(без счёта N из 15, полос, сетки ответов, доменов). Опрос гостей + видимость в ИИ.
  1 обложка: польза        2 что уже написали гости + кто ищет
  3 как работает: опрос, возврат гостя, видимость в ИИ, паспорт фактов
  4 первый месяц, что получите, цена, ответ
Стиль и проверка слов из gen_two_v1. Цитаты дословные, без имён сотрудников, критику не печатаем.

Запуск: python3 gen_four_v1.py <slug>   -> ~/Downloads/08-<slug>-four.pdf
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name, fn):
    sp = importlib.util.spec_from_file_location(name, os.path.join(HERE, fn))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return m


t1 = _load("t1", "gen_two_v1.py")
t2 = _load("t2", "gen_two_v2.py")
ts = _load("ts", "gen_start_v1.py")

FOUR = {
 "junkies-e1": {
  "name": "Junkies", "word": "JUNKIES", "for": "For Eoin at Junkies &middot; Hanbury Street, Spitalfields",
  "h1": "People ask AI for something sweet near Brick Lane.<br><i>Let's make sure it <u>names Junkies</u>.</i>",
  "lede": "Your guests already say it: one thing, done brilliantly, and worth coming back for. "
          "We help more people hear it at the moment they ask ChatGPT, Gemini and Claude where to go.",
  "tracking": "We already follow what AI says about Junkies. The next step brings in your guests' voice, "
              "and the work that helps AI name Junkies more often.",
  "gets": [("More people finding Junkies", "when they ask AI for a sweet treat in Spitalfields, in English and in French"),
           ("Your guests' voice, every week", "what they loved, how they found you, and who came back for a box"),
           ("A clear picture", "of what AI says about Junkies and why"),
           ("The work itself", "ready wording for Google, your website and the sites AI reads")],
  "themes": [
    ("One thing, done brilliantly", "I love that there's no menu and they just do one thing.",
     "Guests love the focus: the choux, and only the choux."),
    ("Better than in France", "much better than the ones I had in France, and stay crispy for much longer",
     "French visitors and choux lovers say it again and again."),
    ("One is never enough", "I literally came back right after to buy a whole box!",
     "“Had to go back for more”, “three to four times in the last month”."),
    ("The smell from across the road", "The smell of this place literally drew me in from across the road",
     "Passers-by on Brick Lane walk in without knowing what is sold."),
    ("Made by hand, right there", "everything made in house, melts in your mouth",
     "And “a lovely duo behind the counter”."),
  ],
  "asks": [("Someone walking down Brick Lane", "Something sweet near Brick Lane?"),
           ("A visitor from Paris, in French", "Une bonne pâtisserie près de Brick Lane ?"),
           ("Friends on a night out", "A dessert to grab in Spitalfields tonight?"),
           ("Someone planning a visit", "Where can I get the best choux in London?")],
  "survey_q": [("How did you find us?", "walking past, a friend, Instagram, Google, AI"),
               ("First visit, or back again?", "and how many came back for a box"),
               ("What did you love most?", "the crunch, the cream, the limited edition"),
               ("Anything we could do better?", "")],
  "passport": [("Choux, made by hand in the shop", "from your reviews"),
               ("Baked fresh every hour", "from your replies, to confirm"),
               ("A box of four for £7", "from your reviews"),
               ("Limited editions, like matcha", "from your replies, to confirm")],
  "weeks": [
    ("Week 1", "Listen", "The survey card goes on the counter and in the box. I read every review and sort it by theme.",
     "Put the cards out"),
    ("Week 2", "Check", "I ask ChatGPT, Gemini and Claude what people ask, in English and in French: something sweet near "
     "Brick Lane, the best choux in London, a dessert to take away.", "Nothing, I bring the results"),
    ("Week 3", "Choose the focus", "One short chat: the choux itself, the box to take home, the limited editions, or the visitors from France.",
     "A little of your time"),
    ("Week 4", "First fixes", "Your facts in one place, and ready wording for Google, your website and the sites AI reads.",
     "Approve"),
  ],
  "cost": "Setup £149, once: the first check and analysis. Then £139 a month.",
  "need": ["Your yes", "Who looks after Google, Instagram and the website", "A good day for me to bring the cards"],
 },
}

CSS6 = """<style>
  .gets4{display:grid;grid-template-columns:1fr 1fr;gap:7mm 10mm;margin-top:2mm;}
  .gets4 .t{font-weight:700;font-size:15.5px;line-height:1.3;}
  .gets4 p{font-size:14px;line-height:1.45;margin-top:.6mm;}
  .three{font-family:var(--serif);font-size:23px;line-height:1.45;margin-top:10mm;}
  .track{border:1.6px solid var(--ink);padding:5mm 6mm;font-family:var(--serif);font-size:17px;line-height:1.5;margin-top:auto;}
  .themes .th{display:grid;grid-template-columns:50mm 1fr;gap:6mm;padding:4.2mm 0;border-bottom:1px solid var(--rule);}
  .themes .th:first-child{border-top:1.6px solid var(--ink);}
  .themes .tt{font-weight:700;font-size:13.6px;line-height:1.3;}
  .themes .qt{font-family:var(--serif);font-style:italic;font-size:19px;line-height:1.28;}
  .themes .why{font-size:12.8px;color:var(--mute);margin-top:1mm;}
  .asks4{display:grid;grid-template-columns:1fr 1fr;border:1.6px solid var(--ink);}
  .asks4>div{padding:4.4mm 4.8mm;border-bottom:1px solid var(--rule);}
  .asks4>div:nth-child(odd){border-right:1px solid var(--rule);}
  .asks4>div:nth-last-child(-n+2){border-bottom:0;}
  .asks4 .who{font-size:11.6px;color:var(--mute);}
  .asks4 .q{font-family:var(--serif);font-style:italic;font-size:18.5px;line-height:1.25;margin-top:.8mm;}
  .part{font-family:var(--serif);font-weight:600;font-size:22px;margin:7mm 0 2.4mm;}
  .part span{font-family:var(--sans);font-weight:700;font-size:12px;border:1.4px solid var(--ink);padding:.4mm 2mm;margin-right:2.4mm;vertical-align:middle;}
  .pp{border-top:1px solid var(--ink);}
  .pp .r{display:flex;justify-content:space-between;align-items:baseline;padding:2.4mm 0;border-bottom:1px solid var(--rule);}
  .pp .f{font-family:var(--serif);font-size:16px;font-weight:600;}
  .pp .s{font-size:11.6px;color:var(--mute);}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    gets = "".join(f'<div><div class="t">{a}</div><p>{b}</p></div>' for a, b in d["gets"])
    p1 = f"""
<section class="page">
  {top}
  <h1 style="font-size:40px;margin-top:16mm">{d['h1']}</h1>
  <p class="lede" style="font-size:16px;margin-top:6mm">{d['lede']}</p>
  <div class="three">What your guests already wrote.<br>What people ask AI.<br>How we help {nm} be the answer.</div>
  <h2 style="margin-top:16mm">What it gives {nm}</h2>
  <div class="gets4">{gets}</div>
  <div class="track">{d['tracking']}</div>
  <div class="sign"><div><div class="who">Kirill</div>Founder, 08</div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div></div>
</section>"""

    th = "".join(f'<div class="th"><div class="tt">{a}</div><div><div class="qt">“{q}”</div><div class="why">{y}</div></div></div>'
                 for a, q, y in d["themes"])
    asks = "".join(f'<div><div class="who">{a}</div><div class="q">“{q}”</div></div>' for a, q in d["asks"])
    p2 = f"""
<section class="page">
  {top}
  <h1 style="font-size:32px;margin-top:10mm">Your guests already wrote<br><i>the answer.</i></h1>
  <p class="lede">This is what people say about {nm} in their reviews. It is exactly what AI should say too.</p>
  <h2>What guests love</h2>
  <div class="themes">{th}</div>
  <h2>Who is asking AI, and how</h2>
  <div class="asks4">{asks}</div>
  <div class="key" style="margin-top:auto">When someone asks any of these, <u>{nm} deserves to be in the answer.</u></div>
</section>"""

    sq = "".join(f'<li>{a}{f"<span>{b}</span>" if b else ""}</li>' for a, b in d["survey_q"])
    pp = "".join(f'<div class="r"><div class="f">{a}</div><div class="s">{b}</div></div>' for a, b in d["passport"])
    p3 = f"""
<section class="page">
  {top}
  <h1 style="font-size:32px;margin-top:10mm">How it works.<br><i>Two parts that feed each other.</i></h1>

  <div class="part"><span>1</span>The guest survey</div>
  <div class="survey">
    <div class="card"><div class="h">A QR card {d.get('card_place', 'on the counter')}</div>
      <ol>{sq}</ol></div>
    <div><ul class="gives" style="grid-template-columns:1fr;gap:2.8mm">
        <li><b>How people find {nm},</b> AI included</li>
        <li><b>Who comes back,</b> and what brings them</li>
        <li><b>Happy guests are invited to leave a Google review,</b> so the good words keep coming</li>
        <li><b>Fresh words for AI,</b> straight from your guests</li></ul></div>
  </div>
  <div class="winback" style="margin-top:5mm">
    <div class="wh">If something wasn't quite right</div>
    <div><p>The guest can leave their name and number. You hear about it privately, the same day, and can invite them back.</p></div>
  </div>

  <div class="part"><span>2</span>Visibility in AI</div>
  <p>Every month we ask ChatGPT, Gemini and Claude what your guests would ask, {d['langs_text']}, and see whether
  {nm} is named. Then we write the facts AI should repeat, and put them where it reads.</p>
  <div class="pp" style="margin-top:3.4mm">{pp}</div>
  <p class="det" style="margin-top:2.4mm">Your passport of facts. Nothing goes out without your yes.</p>
  <div class="close" style="margin-top:auto">We don't control what AI says. But working in the right direction together,
  <b>{nm} can come up more often, and more people will find their way to {d['close_place']}.</b></div>
</section>"""

    rows = "".join(f'<div class="r"><div class="when">{a}</div><div><div class="t">{b}</div><p>{c}</p></div>'
                   f'<div class="you">{y}</div></div>' for a, b, c, y in d["weeks"])
    need = "".join(f"<li>{x}</li>" for x in d["need"])
    p4 = f"""
<section class="page">
  {top}
  <h1 style="font-size:32px;margin-top:10mm">Where we start.<br><i>The first month, week by week.</i></h1>
  <div class="wk"><div class="r hd"><div>When</div><div>What I do</div><div>From you</div></div>{rows}</div>
  <div class="two">
    <div><h2>Every month after</h2><ul class="gives" style="grid-template-columns:1fr;gap:2.4mm">
      <li>What guests told you, in short</li><li>What AI says about {nm}</li>
      <li>The next fix, ready to use</li><li>On WhatsApp or your dashboard</li></ul></div>
    <div><h2>To start, I need</h2><ol class="need">{need}</ol><p class="cost">{d['cost']}</p></div>
  </div>
  <div class="reply" style="margin-top:auto">
    <div class="txt"><div class="big">We can start this week.</div>
      <p>Reply “Let's start” on WhatsApp, or tell me a day and I'll pop in with the cards.</p>
      <p style="margin-top:2mm"><span style="font-family:var(--serif);font-size:17px">Kirill</span>, founder of 08 &middot; WhatsApp {t1.PHONE} &middot; {t1.START}</p></div>
    <div class="qr"><img src="data:image/png;base64,{t1._qr(f'https://wa.me/{t1.WA}?text={w}')}">WhatsApp</div>
  </div>
</section>"""
    css = t1.CSS + t2.CSS2 + ts.CSS5 + CSS6
    return t1.HEAD.replace("__NAME__", nm) + css + "</head><body>" + p1 + p2 + p3 + p4 + "</body></html>"


if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "junkies-e1"
    html = build(FOUR[slug])
    t1.lint(html)
    hp = os.path.join(HERE, f"{slug}-four.html")
    open(hp, "w").write(html)
    pdf = os.path.join(os.path.expanduser("~/Downloads"), f"08-{slug}-four.pdf")
    t1.g4._print_pdf(hp, pdf)
    print("->", pdf)
