#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_start_v1.py — одна страница A4 «с чего мы начнём»: первый месяц по неделям
(что делаю я, что нужно от вас), что будет в конце месяца, цена, что нужно для старта.
Для владельца, который уже получил книжку и письмо. Стиль из gen_two_v1.

Запуск: python3 gen_start_v1.py <slug>   -> ~/Downloads/08-<slug>-start.pdf
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

START = {
 "crispy-town-w11": {
  "name": "Crispy Town", "word": "CRISPY", "for": "For Ali at Crispy Town &middot; Portobello Road W11",
  "lede": "AI already sends people to Crispy Town for a burger or a quick bite. "
          "The first month keeps it that way and builds on it.",
  "weeks": [
    ("Week 1", "One set of hours everywhere",
     "I check your opening hours on Google, Just Eat, your website and Tripadvisor, "
     "so AI gives guests the same hours you do.",
     "Confirm the right hours"),
    ("Week 2", "Listen",
     "A QR survey card on the counter. Happy guests are invited to leave a Google review; anyone less happy "
     "leaves a contact, so you can make it right.",
     "Put the card on the counter"),
    ("Week 3", "Check",
     "I ask ChatGPT, Gemini and Claude the everyday questions, in English and in Italian: a smash burger on Portobello Road, "
     "a halal chicken wrap near the market, a quick bite that is good value.",
     "Nothing, I bring the results"),
    ("Week 4", "First fixes",
     "Your facts in one place: halal, smash burgers, crispy chicken, wraps made to order. Ready-to-use wording for Google, "
     "Just Eat and your website.",
     "Approve, or paste what only you can reach"),
  ],
  "after": ["The same opening hours on every site AI reads",
            "The survey running, and fresh reviews coming in",
            "A clear picture of what AI says, in English and in Italian",
            "The first fixes live, and the starting numbers"],
  "cost": "Setup £149, once: the first check and analysis. Then £139 a month.",
  "need": ["Your yes", "Who looks after Google, Just Eat and the website",
           "A good day for me to bring the survey cards"],
 },
 "jajo-chiswick-w4": {
  "name": "JAJO", "word": "JAJO", "for": "For Kevin at JAJO Chiswick",
  "lede": "Your guests already love the coffee, the brunch and the garden. "
          "The first month turns what they say into what AI says.",
  "weeks": [
    ("Week 1", "Listen",
     "I set up the guest survey: a small QR card on the table. What people love, why they came, what's missing. "
     "I read every review and sort it by theme.",
     "Put the cards on the tables"),
    ("Week 2", "Check",
     "I ask ChatGPT, Gemini and Claude the everyday Chiswick questions, in English and in Spanish: the best coffee, "
     "brunch in a garden, gluten-free pancakes, somewhere to celebrate. Where JAJO is named, and which websites AI uses.",
     "Nothing, I bring the results"),
    ("Week 3", "Choose the focus",
     "One short chat to pick where we start: coffee for your regulars, brunch, the garden, the gluten-free menu or events.",
     "A little of your time"),
    ("Week 4", "First fixes",
     "Ready-to-use wording for Google and your website, and a step-by-step list. If any photos are missing, I come by with a camera.",
     "Paste or approve"),
  ],
  "after": ["The guest survey running, and the first answers in",
            "A clear picture of what AI says about JAJO today",
            "The focus we agreed, and the first fixes live",
            "The starting numbers, to compare every month"],
  "cost": "Setup £149, once: the first check and analysis. Then £139 a month.",
  "need": ["Your yes", "Who updates Google and the website: you, or someone on your team",
           "A good day for me to bring the survey cards"],
 },
}

CSS5 = """<style>
  .wk{border:1.6px solid var(--ink);margin-top:5mm;}
  .wk .r{display:grid;grid-template-columns:24mm 1fr 40mm;border-bottom:1px solid var(--rule);}
  .wk .r:last-child{border-bottom:0;}
  .wk .r>div{padding:3mm 4mm;}
  .wk .hd{border-bottom:1px solid var(--ink);font-weight:700;font-size:11.6px;}
  .wk .hd>div{padding:2.2mm 4mm;}
  .wk .when{font-weight:700;font-size:13px;}
  .wk .t{font-family:var(--serif);font-weight:600;font-size:17px;line-height:1.15;margin-bottom:.8mm;}
  .wk p{font-size:12.6px;line-height:1.45;}
  .wk .you{border-left:1px solid var(--rule);font-size:12.4px;color:var(--ink);}
  .two{display:grid;grid-template-columns:1.25fr 1fr;gap:8mm;}
  .need{counter-reset:n;}
  .need li{list-style:none;position:relative;padding-left:7mm;font-size:13px;margin-bottom:2mm;}
  .need li::before{counter-increment:n;content:counter(n);position:absolute;left:0;top:-.4mm;font-family:var(--serif);font-weight:600;font-size:16px;}
  .cost{font-size:13px;margin-top:3mm;padding-top:2.4mm;border-top:1px solid var(--rule);}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    rows = "".join(f'<div class="r"><div class="when">{a}</div><div><div class="t">{b}</div><p>{c}</p></div>'
                   f'<div class="you">{y}</div></div>' for a, b, c, y in d["weeks"])
    after = "".join(f"<li>{x}</li>" for x in d["after"])
    need = "".join(f"<li>{x}</li>" for x in d["need"])
    page = f"""
<section class="page">
  {top}
  <h1 style="margin-top:9mm">Where we start with {nm}.<br><i>The first month, week by week.</i></h1>
  <p class="lede">{d['lede']}</p>

  <div class="wk">
    <div class="r hd"><div>When</div><div>What I do</div><div>From you</div></div>
    {rows}
  </div>

  <div class="two">
    <div><h2>After the first month</h2><ul class="gives" style="grid-template-columns:1fr;gap:2.4mm">{after}</ul></div>
    <div><h2>To start, I need</h2><ol class="need">{need}</ol>
      <p class="cost">{d['cost']}</p></div>
  </div>

  <div class="reply" style="margin-top:auto">
    <div class="txt"><div class="big">We can't do everything at once, <u>but we can start this week.</u></div>
      <p>Reply “Let's start” on WhatsApp, or tell me a day that suits you and I'll pop in. </p>
      <p style="margin-top:2mm"><span style="font-family:var(--serif);font-size:17px">Kirill</span>, founder of 08 &middot; WhatsApp {t1.PHONE} &middot; {t1.START}</p></div>
    <div class="qr"><img src="data:image/png;base64,{t1._qr(f'https://wa.me/{t1.WA}?text={w}')}">WhatsApp</div>
  </div>

</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS5 + "</head><body>" + page + "</body></html>"


if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "jajo-chiswick-w4"
    html = build(START[slug])
    t1.lint(html)
    hp = os.path.join(HERE, f"{slug}-start.html")
    open(hp, "w").write(html)
    pdf = os.path.join(os.path.expanduser("~/Downloads"), f"08-{slug}-start.pdf")
    t1.g4._print_pdf(hp, pdf)
    print("->", pdf)
