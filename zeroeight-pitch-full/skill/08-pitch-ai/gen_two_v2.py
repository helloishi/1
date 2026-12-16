#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_two_v2.py — два листа A4 «про заведение и ради заведения».
Стр. 1: четыре причины, по которым люди ищут такое место (вопрос к ИИ + слова гостей).
Стр. 2: опрос гостей по QR, возврат гостя, если что-то не так, что каждый месяц, ответ.
Стиль и проверка слов из gen_two_v1. Данные места — в venues/<slug>.json.
Цитаты дословные, без имён сотрудников; критику не печатаем.

Запуск только через make_doc.py (формат why).
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)


CSS2 = """<style>
  /* строки, как «What guests love»: слева повод и вопрос, справа слова гостей */
  .intents{border-top:1px solid var(--ink);}
  .it{display:grid;grid-template-columns:70mm 1fr;gap:6mm;padding:2.6mm 0 2.8mm;border-bottom:1px solid var(--rule);}
  .it .t{font-weight:700;font-size:13.6px;}
  .it .ask{font-family:var(--serif);font-style:italic;font-size:17px;line-height:1.22;margin-top:1mm;}
  .it .g{font-size:11px;color:#222;margin-bottom:.4mm;}
  .it .qq{font-family:var(--serif);font-size:13.4px;line-height:1.3;padding-left:3mm;border-left:2px solid var(--ink);margin-top:1.4mm;}
  .key{font-family:var(--serif);font-size:20px;line-height:1.3;margin-top:4.4mm;}
  .key u{text-decoration-thickness:2px;text-underline-offset:3.5px;}
  .det{font-size:13px;margin-top:3mm;}
  .page > p.lede2{font-size:15.5px;line-height:1.45;margin-top:4mm;}
  .survey{display:grid;grid-template-columns:1.05fr 1fr;gap:8mm;margin-top:1mm;}
  .card{border-top:1px solid var(--ink);padding:3mm 0 0;}
  .card .h{font-weight:700;font-size:13.4px;margin-bottom:2mm;}
  .card ol{padding-left:5mm;font-size:14px;line-height:1.45;}
  .card ol li{margin-bottom:2.4mm;}
  .card ol li span{color:#222;font-size:11.6px;display:block;}
  .winback{border-top:1px solid var(--ink);border-bottom:1px solid var(--ink);padding:4mm 0;margin-top:7mm;display:grid;grid-template-columns:44mm 1fr;gap:6mm;align-items:center;}
  .winback .wh{font-family:var(--serif);font-weight:600;font-size:22px;line-height:1.15;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3.5px;}
  .winback p{font-size:14px;line-height:1.5;}
  .flow{display:flex;gap:2mm;flex-wrap:wrap;margin-top:2.4mm;font-size:12px;font-weight:600;}
  .flow span{border-bottom:2px solid var(--ink);padding-bottom:.4mm;}
  .flow i{font-style:normal;color:var(--mute);font-weight:400;}
  .page > .close{border:0;padding:0 0 1mm;font-style:italic;}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    its = "".join(
        f'<div class="it"><div><div class="t">{t}</div><div class="ask">“{a}”</div></div>'
        f'<div><div class="g">Your guests already wrote:</div>'
        + "".join(f'<div class="qq">“{q}”</div>' for q in qs) + "</div></div>"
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
    <div><div class="who">Kirill</div></div>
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
</div>
  </div>

  <h2>Every month</h2>
  <p>On WhatsApp or on your dashboard: what AI says about {nm}, what guests told you, and the next steps. Clear and short.</p>

  <div class="close" style="margin-top:auto">We don't control what AI says. But working in the right direction together,
  <b>{nm} can come up more often {d['close_for']}.</b></div>

  <div class="reply" style="margin-top:5mm">
    <div class="txt"><div class="big">One word on WhatsApp is enough.</div>
      <p>What would you most like more guests to come to {nm} for? I'll check what AI tells them and send you what I find.
      Scan the code or send the word <b>{w}</b> to {t1.PHONE}.</p></div>
    <a class="qr" href="{t1.wa_link(w)}"><img src="data:image/png;base64,{t1._qr(t1.wa_link(w))}">WhatsApp</a>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS2 + "</head><body>" + p1 + p2 + "</body></html>"
