#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_two_v2.py — два листа A4 «про заведение и ради заведения».
Стр. 1: четыре причины, по которым люди ищут такое место (вопрос к ИИ + слова гостей).
Стр. 2: опрос гостей по QR, возврат гостя, если что-то не так, что каждый месяц, ответ.
Стиль и проверка слов из gen_two_v1. Данные места только в TWO2[slug].
Цитаты дословные, без имён сотрудников; критику не печатаем.

Запуск: python3 gen_two_v2.py <slug>   -> ~/Downloads/08-<slug>-two.pdf
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

TWO2 = {
 "east-west-shoreditch": {
  "name": "East West", "word": "EASTWEST", "for": "For the team at East West Shoreditch",
  "area": "Shoreditch",
  "h1": "People don't only search for pizza.<br><i>They search for <u>a good night out</u>.</i>",
  "lede": "Some ask AI for the best pizza nearby. Others ask where to meet friends, or simply for a place that feels good. "
          "Your guests already describe East West in all of these ways. <b>We make sure AI reads it.</b>",
  "intents": [
    ("Pizza, any pizza", "Best pizza in Shoreditch?",
     ["Best dough ever.", "Outrageously good pizza, I had the fickle pickle and no regrets."]),
    ("Somewhere to meet friends", "Where can we go for a birthday dinner with friends in Shoreditch?",
     ["super accommodating about bringing out a birthday cake we prepared for a friend",
      "Little £5 negronis and awesome service"]),
    ("A nice place to be", "A friendly, relaxed restaurant in Shoreditch?",
     ["Honestly some of the kindest staff members I've ever met living in London",
      "The staff was extremely kind and welcoming"]),
    ("The vibe, more than the food", "Somewhere with a good vibe for a Friday night in Shoreditch?",
     ["The food, the music, the vibes.. love the vibes here.", "10/10 pizza and vibes."]),
  ],
  "key": "When someone asks any of these four questions, <u>East West deserves to be in the answer.</u>",
  "details": "okra fries, the arancini, £5 negronis, desserts worth saving room for, and a very dog-friendly welcome",
  "came_for": ["The pizza", "Friends", "The atmosphere", "A celebration"],
  "close_for": "for pizza, for friends and for a good night out",
 },
}

CSS2 = """<style>
  .intents{display:grid;grid-template-columns:1fr 1fr;border:1.6px solid var(--ink);}
  .it{padding:4mm 4.6mm 4.2mm;border-right:1px solid var(--ink);border-bottom:1px solid var(--ink);}
  .it:nth-child(2n){border-right:0;}
  .it:nth-last-child(-n+2){border-bottom:0;}
  .it .t{font-weight:700;font-size:13.6px;}
  .it .t span{font-weight:400;color:var(--mute);margin-right:1.6mm;}
  .it .ask{font-family:var(--serif);font-style:italic;font-size:18px;line-height:1.22;margin:1.6mm 0 2.4mm;}
  .it .g{font-size:11px;color:var(--mute);margin-bottom:.6mm;}
  .it .qq{font-family:var(--serif);font-size:13.4px;line-height:1.3;padding-left:3mm;border-left:2px solid var(--ink);margin-top:1.4mm;}
  .key{font-family:var(--serif);font-size:20px;line-height:1.3;margin-top:4.4mm;}
  .key u{text-decoration-thickness:2px;text-underline-offset:3.5px;}
  .det{font-size:13px;margin-top:3mm;}
  .page > p.lede2{font-size:15.5px;line-height:1.45;margin-top:4mm;}
  .survey{display:grid;grid-template-columns:1.05fr 1fr;gap:8mm;margin-top:1mm;}
  .card{border:1.6px solid var(--ink);padding:4.4mm 5mm;}
  .card .h{font-weight:700;font-size:13.4px;margin-bottom:2mm;}
  .card ol{padding-left:5mm;font-size:14px;line-height:1.45;}
  .card ol li{margin-bottom:2.4mm;}
  .card ol li span{color:var(--mute);font-size:11.6px;display:block;}
  .winback{border:2.4px solid var(--ink);padding:5mm 6mm;margin-top:7mm;display:grid;grid-template-columns:44mm 1fr;gap:6mm;align-items:center;}
  .winback .wh{font-family:var(--serif);font-weight:600;font-size:22px;line-height:1.15;}
  .winback p{font-size:14px;line-height:1.5;}
  .flow{display:flex;gap:2mm;flex-wrap:wrap;margin-top:2.4mm;font-size:12px;font-weight:600;}
  .flow span{border-bottom:2px solid var(--ink);padding-bottom:.4mm;}
  .flow i{font-style:normal;color:var(--mute);font-weight:400;}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    its = "".join(
        f'<div class="it"><div class="t"><span>{i}</span>{t}</div><div class="ask">“{a}”</div>'
        f'<div class="g">Your guests already wrote:</div>'
        + "".join(f'<div class="qq">“{q}”</div>' for q in qs) + "</div>"
        for i, (t, a, qs) in enumerate(d["intents"], 1))
    p1 = f"""
<section class="page">
  {top}
  <h1>{d['h1']}</h1>
  <p class="lede2">{d['lede']}</p>

  <h2>Four ways people look for a place like {nm}</h2>
  <div class="intents">{its}</div>
  <div class="key">{d['key']}</div>
  <p class="det">AI picks up the details guests love, like {d['details']}, once they are written where it reads.</p>

  <h2>What we do for {nm}</h2>
  <ul class="gives">
    <li><b>We check</b> what AI says to these questions today</li>
    <li><b>We write</b> how {nm} is described where AI reads</li>
    <li><b>We lead with</b> {d['lead_with']}</li>
    <li><b>We measure again</b> every month</li>
  </ul>

  <div class="sign" style="margin-top:auto">
    <div><div class="who">Kirill</div>Founder, 08</div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div>
  </div>
</section>"""

    cf = " / ".join(d["came_for"]).lower()
    p2 = f"""
<section class="page">
  {top}
  <h1 style="font-size:33px;margin-top:8mm">Hear from every guest,<br><i>not only the ones who write reviews.</i></h1>
  <p class="lede2">A small QR card {d.get('card_place', 'on the table or with the bill')}. A few taps on the phone, no app.
  Your guests tell you what they came for, and how they found you.</p>

  <h2>How the survey works</h2>
  <div class="survey">
    <div class="card"><div class="h">What guests answer</div>
      <ol>
        <li>How did you find us?<span>AI, Google, friends, Instagram, walking past</span></li>
        <li>{d.get('came_q', 'What did you come for today?')}<span>{cf}</span></li>
        <li>What did you love most?</li>
        <li>Anything we could do better?</li>
      </ol></div>
    <div><div class="h" style="font-weight:700;font-size:13.4px;margin-bottom:2mm">What it gives {nm}</div>
      <ul class="gives" style="grid-template-columns:1fr;gap:2.6mm">
        <li><b>Which searches bring guests,</b> AI included</li>
        <li><b>What people really come for,</b> so we lead with it</li>
        <li><b>Fresh words for AI:</b> your guests' own words shape how it describes you</li>
      </ul></div>
  </div>

  <div class="winback">
    <div class="wh">If something wasn't quite right</div>
    <div><p>The guest can leave their name and number. You hear about it the same day, privately,
      while there is still time to make it right. You reply and invite them back.</p>
      <div class="flow"><span>Guest tells you</span><i>&rarr;</i><span>you reply</span><i>&rarr;</i><span>they come back</span></div></div>
  </div>

  <h2>Every month</h2>
  <p>On WhatsApp or on your dashboard: what AI says about {nm}, what guests told you, and the next steps. Clear and short.</p>

  <div class="close" style="margin-top:auto">We don't control what AI says. But working in the right direction together,
  <b>{nm} can come up more often {d['close_for']}.</b></div>

  <div class="reply" style="margin-top:5mm">
    <div class="txt"><div class="big">One word on WhatsApp is enough.</div>
      <p>What would you most like more guests to come to {nm} for? I'll check what AI tells them and send you what I find.
      Kirill, {t1.PHONE}</p></div>
    <div class="qr"><img src="data:image/png;base64,{t1._qr(f'https://wa.me/{t1.WA}?text={w}')}">WhatsApp</div>
    <div class="qr"><img src="data:image/png;base64,{t1._qr('https://' + t1.START)}">{t1.START}</div>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS2 + "</head><body>" + p1 + p2 + "</body></html>"


if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "east-west-shoreditch"
    html = build(TWO2[slug])
    t1.lint(html)
    hp = os.path.join(HERE, f"{slug}-two.html")
    open(hp, "w").write(html)
    pdf = os.path.join(os.path.expanduser("~/Downloads"), f"08-{slug}-two.pdf")
    os.makedirs(os.path.dirname(pdf), exist_ok=True)
    t1.g4._print_pdf(hp, pdf)
    print("->", pdf)
