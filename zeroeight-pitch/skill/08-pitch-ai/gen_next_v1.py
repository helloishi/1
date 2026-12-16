#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_next_v1.py — второй контакт после книжки: два листа A4 «следующие шаги».
Стр. 1: первая правка по шагам (кто что делает) + «одно имя везде».
Стр. 2: сайт глазами гостя и ИИ + «с радостью помогу с сайтом» + что дальше + ответ.
Стиль и проверка слов из gen_two_v1. Данные места только в NEXT[slug].

Запуск: python3 gen_next_v1.py <slug>   -> ~/Downloads/08-<slug>-next.pdf
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

NEXT = {
 "taq-w11": {
  "name": "TAQ", "word": "TAQ", "for": "For the team at TAQ &middot; Westbourne Grove W11",
  "good": "AI already knows TAQ well: the new name, the menu and the Michelin listing. "
          "For tacos in Notting Hill you are in the top two everywhere. Here is the one thing that makes those answers even stronger.",
  "shown": ("3.8", "Tripadvisor, an older profile", "shown inside ChatGPT's answer today"),
  "real": ("4.6", "Google, your guests today", "what we want the answer to show"),
  "steps": [
    ("Claim the Tripadvisor listing as the owner.", "You, with our step-by-step guide"),
    ("Bring it up to date as TAQ: the name, “formerly Taqueria”, photos, menu, opening hours, the Michelin listing.", "We write it, you approve"),
    ("Invite happy guests to review on Tripadvisor too, with a small card that comes with the bill.", "We design the card"),
    ("Reply to recent reviews, warmly and briefly.", "We draft, you send"),
    ("Ask ChatGPT the same questions again and compare.", "We do it and show you"),
  ],
  "oldname": "AI still finds old Taqueria listings and older ratings. We list every place the old name lives "
             "(maps, booking and delivery sites, guides) and help you update each one or link it to TAQ.",
  "site": [
    ("Your name and story in one line on the home page",
     "For example: “TAQ, formerly Taqueria, on Westbourne Grove. Listed in the Michelin Guide.”"),
    ("The menu as text on the page",
     "Not only a PDF or a photo, so AI can read the tacos, the handmade tortillas, the coconut margarita."),
    ("A page for celebrations",
     "Birthdays and engagement dinners, the set menu for groups, how to book."),
    ("The same address, hours and booking link as Google",
     "When every source agrees, AI repeats it with confidence."),
    ("A few lines in Spanish",
     "For Spanish-speaking guests who ask AI in their own language."),
    ("The markup AI reads behind the scenes",
     "Invisible to guests: it tells AI what is the menu, the address, the rating. We add it for you."),
  ],
  "next": [("This week", "the Tripadvisor fix, together"),
           ("Month 1", "the full plan, website included"),
           ("Every month", "the same questions, numbers side by side")],
 },
}

CSS3 = """<style>
  .cmp{display:grid;grid-template-columns:1fr 1fr;border:1.6px solid var(--ink);margin-top:6mm;}
  .cmp>div{padding:4.4mm 5.4mm;}
  .cmp>div+div{border-left:1px solid var(--ink);}
  .cmp .num{font-family:var(--serif);font-size:54px;line-height:1;font-weight:500;}
  .cmp .hi .num{font-weight:600;}
  .cmp .hi .num u{text-decoration-thickness:3px;text-underline-offset:6px;}
  .cmp .src{font-weight:700;font-size:13.4px;margin-top:2mm;}
  .cmp .what{font-size:12px;color:var(--mute);}
  .cmpnote{font-family:var(--serif);font-size:18px;line-height:1.3;margin-top:3.4mm;}
  .steps2{counter-reset:s;border-top:1px solid var(--ink);}
  .steps2 li{list-style:none;display:grid;grid-template-columns:9mm 1fr 46mm;gap:3mm;padding:3mm 0;border-bottom:1px solid var(--rule);align-items:baseline;}
  .steps2 li::before{counter-increment:s;content:counter(s);font-family:var(--serif);font-size:20px;font-weight:600;line-height:1;}
  .steps2 .w{font-size:13.6px;line-height:1.4;}
  .steps2 .who{font-size:11.6px;color:var(--mute);text-align:right;}
  .site{display:grid;grid-template-columns:1fr 1fr;gap:4.4mm 8mm;}
  .site .it{padding-left:7mm;position:relative;}
  .site .it::before{content:"";position:absolute;left:0;top:.6mm;width:3.6mm;height:3.6mm;border:1.4px solid var(--ink);}
  .site .t{font-weight:700;font-size:13.4px;line-height:1.3;}
  .site p{font-size:12.4px;line-height:1.42;margin-top:.6mm;}
  .help{border:2.4px solid var(--ink);padding:5mm 6mm;margin-top:8mm;}
  .help .h{font-family:var(--serif);font-weight:600;font-size:23px;line-height:1.2;}
  .help .h u{text-decoration-thickness:2px;text-underline-offset:3.5px;}
  .help p{font-size:13.6px;line-height:1.5;margin-top:2mm;}
  .nx{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm;}
  .nx .t{font-weight:700;font-size:13.4px;border-bottom:2px solid var(--ink);padding-bottom:1mm;margin-bottom:1.4mm;display:inline-block;}
  .nx p{font-size:13px;}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    s, r = d["shown"], d["real"]
    steps = "".join(f'<li><div class="w">{a}</div><div class="who">{b}</div></li>' for a, b in d["steps"])
    p1 = f"""
<section class="page">
  {top}
  <h1>Your first fix,<br><i>ready to go.</i></h1>
  <p class="lede">{d['good']}</p>

  <div class="cmp">
    <div><div class="num">{s[0]}</div><div class="src">{s[1]}</div><div class="what">{s[2]}</div></div>
    <div class="hi"><div class="num"><u>{r[0]}</u></div><div class="src">{r[1]}</div><div class="what">{r[2]}</div></div>
  </div>
  <div class="cmpnote">Same restaurant, same food. <u style="text-decoration-thickness:2px;text-underline-offset:3.5px">The aim: AI shows the {nm} your guests know.</u></div>

  <h2>{ {3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven'}.get(len(d['steps']), len(d['steps'])) } steps</h2>
  <ol class="steps2">{steps}</ol>

  <h2>One name everywhere</h2>
  <p>{d['oldname']}</p>

  <div class="sign" style="margin-top:auto">
    <div><div class="who">Kirill</div>Founder, 08</div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div>
  </div>
</section>"""

    site = "".join(f'<div class="it"><div class="t">{a}</div><p>{b}</p></div>' for a, b in d["site"])
    nx = "".join(f'<div><div class="t">{a}</div><p>{b}</p></div>' for a, b in d["next"])
    p2 = f"""
<section class="page">
  {top}
  <h1 style="font-size:34px">Your website,<br><i>written for guests and for AI.</i></h1>
  <p class="lede">Your website is one of the first places AI reads. A few clear pages help it describe {nm}
  exactly the way your guests do.</p>

  <h2>What helps most</h2>
  <div class="site">{site}</div>

  <div class="help">
    <div class="h">I'd be <u>glad to help with your website.</u></div>
    <p>The wording, the menu page, the celebrations page and the markup AI reads behind the scenes.
    You approve every word, and nothing goes live without your yes.</p>
  </div>

  <h2>What happens next</h2>
  <div class="nx">{nx}</div>

  <div class="reply" style="margin-top:auto">
    <div class="txt"><div class="big">Shall we start with {d['first_fix']} this week?</div>
      <p>Reply on WhatsApp, or I'm happy to pop in and go through it together. Kirill, {t1.PHONE}</p></div>
    <div class="qr"><img src="data:image/png;base64,{t1._qr(f'https://wa.me/{t1.WA}?text={w}')}">WhatsApp</div>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS3 + "</head><body>" + p1 + p2 + "</body></html>"


if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "taq-w11"
    html = build(NEXT[slug])
    t1.lint(html)
    hp = os.path.join(HERE, f"{slug}-next.html")
    open(hp, "w").write(html)
    pdf = os.path.join(os.path.expanduser("~/Downloads"), f"08-{slug}-next.pdf")
    os.makedirs(os.path.dirname(pdf), exist_ok=True)
    t1.g4._print_pdf(hp, pdf)
    print("->", pdf)
