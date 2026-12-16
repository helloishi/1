#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_kickoff_v1.py — «с чего начнём» на 2 листа A4 (формат kickoff).
Стр. 1: быстрая польза первой недели, первый месяц одной строкой на неделю,
        что каждый месяц, как увидите результат, ваше время, ваши аккаунты, цена.
Стр. 2: «Help me aim the work» — анкета владельцу: в основном галочки, 1-2 строки,
        места «рядом с которыми хотите звучать», факты для ИИ, кто ведёт Google, день
        для карточек. Ответ: фото страницы в WhatsApp или заполнить вместе при визите.
Собрано по советам: владелец, эксперт по фоллоу-апам, редактор печатных анкет.

Запуск: python3 make_doc.py venues/<slug>.json  (format: kickoff)
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

FACTS = ["Halal", "Vegetarian options", "Vegan options", "Gluten-free options",
         "Serves alcohol", "Outdoor seating", "Step-free access", "Takes bookings"]
DELIVERY = ["Just Eat", "Deliveroo", "Uber Eats", "Own delivery"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

CSS7 = """<style>
  .sub{font-family:var(--serif);font-size:19px;line-height:1.35;margin-top:3mm;color:var(--ink);}
  .win1{border:2.4px solid var(--ink);padding:4.6mm 5.6mm;margin-top:7mm;}
  .win1 .k{font-size:12px;font-weight:700;}
  .win1 .t{font-family:var(--serif);font-weight:600;font-size:22px;line-height:1.2;margin:.8mm 0 1.4mm;}
  .win1 p{font-size:13.6px;line-height:1.5;}
  .mo{border-top:1.6px solid var(--ink);}
  .mo .r{display:grid;grid-template-columns:20mm 52mm 1fr;gap:3mm;padding:2.6mm 0;border-bottom:1px solid var(--rule);align-items:baseline;}
  .mo .w{font-weight:700;font-size:12.6px;}
  .mo .t{font-family:var(--serif);font-weight:600;font-size:16px;line-height:1.2;}
  .mo p{font-size:12.8px;line-height:1.4;}
  .cols2b{display:grid;grid-template-columns:1fr 1fr;gap:9mm;}
  .cols2b p{font-size:13.4px;line-height:1.5;}
  .facts3{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm 7mm;margin-top:7mm;padding-top:4mm;border-top:1px solid var(--rule);}
  .facts3 .t{font-weight:700;font-size:12.6px;}
  .facts3 p{font-size:12.4px;line-height:1.45;}
  .turn{font-family:var(--serif);font-size:18px;text-align:right;margin-top:3mm;}
  .turn u{text-decoration-thickness:2px;text-underline-offset:3.5px;}
  /* анкета: только чёрный, без серых линий: телефон теряет бледное */
  .form{--rule:#222;}
  .form .qb{margin-top:3.2mm;}
  .form .fq{display:flex;gap:2.6mm;align-items:baseline;font-family:var(--serif);font-weight:600;font-size:15px;line-height:1.25;}
  .form .fq .n{flex:none;width:6mm;font-family:var(--sans);
     font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;position:relative;top:-.4mm;}
  .form .fq .s{font-family:var(--sans);font-weight:400;font-size:11px;color:#444;}
  .form .ticks{grid-template-columns:repeat(4,1fr);gap:1.4mm 3mm;margin-top:1.6mm;padding-left:8.6mm;}
  .form .ticks.c3{grid-template-columns:repeat(3,1fr);}
  .form .tick{font-size:12px;}
  .form .box{width:4.4mm;height:4.4mm;border:1.4px solid var(--ink);}
  .form .tick.other{grid-column:span 2;}
  .form .lines{padding-left:8.6mm;}
  .form .lines div{height:8mm;border-bottom:1px solid #222;}
  .form .eg{padding-left:8.6mm;font-size:11px;color:#444;}
  .grid{margin:2mm 0 0 8.6mm;border-collapse:collapse;}
  .grid td,.grid th{border:1px solid #222;width:17mm;height:5.2mm;font-size:11px;text-align:center;}
  .grid th{font-weight:700;}
  .grid td.l{width:22mm;text-align:left;padding-left:2mm;font-weight:600;}
  .fl{padding-left:8.6mm;margin-top:1.6mm;font-size:12px;display:flex;gap:3mm;align-items:flex-end;}
  .fl .ln{flex:1;border-bottom:1px solid #222;height:5mm;}
  .three{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;padding-left:8.6mm;margin-top:1mm;}
  .three div{border-bottom:1px solid #222;height:7.6mm;font-size:11px;color:#444;padding-top:4.4mm;}
  .done{margin-top:auto;border:2.4px solid var(--ink);display:flex;gap:5mm;align-items:center;padding:3mm 4.6mm;}
  .done .txt{flex:1;}
  .done .big{font-family:var(--serif);font-weight:600;font-size:18px;line-height:1.2;}
  .done p{font-size:12px;margin-top:1.2mm;}
  .thanks{font-size:11.5px;text-align:center;margin-top:2.4mm;color:#333;}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    qw = d["quick_win"]
    mo = "".join(f'<div class="r"><div class="w">{a}</div><div class="t">{b}</div><p>{c}</p></div>' for a, b, c in d["weeks"])
    monthly = "".join(f"<li>{x}</li>" for x in d["monthly"])
    p1 = f"""
<section class="page">
  {top}
  <h1 style="font-size:36px;margin-top:10mm">Where we start with {nm}.</h1>
  <div class="sub">What you get, what it takes from you, and how you'll see it.</div>

  <div class="win1"><div class="k">{qw[0]}</div><div class="t">{qw[1]}</div><p>{qw[2]}</p></div>

  <h2>The first month</h2>
  <div class="mo">{mo}</div>

  <div class="cols2b">
    <div><h2>Every month you get</h2><ul class="gives" style="grid-template-columns:1fr;gap:2.4mm">{monthly}</ul></div>
    <div><h2>How you'll see it</h2><p>{d['see']}</p></div>
  </div>

  <div class="facts3">
    <div><div class="t">Your time</div><p>{d['time']}</p></div>
    <div><div class="t">Your accounts</div><p>{d.get('accounts', 'Your Google profile, website and accounts stay yours. Guest contacts from the survey are yours too, used only to reply.')}</p></div>
    {('<div><div class="t">The cost</div><p>' + d['cost'] + '</p></div>') if d.get('cost') else ''}
  </div>

  <div class="turn" style="margin-top:auto">Turn over: <u>help me aim the work.</u></div>
  <div class="sign"><div><div class="who">Kirill</div></div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div></div>
</section>"""

    def ticks(items, other=True, cls=""):
        h = "".join(f'<div class="tick"><span class="box"></span>{x}</div>' for x in items)
        if other:
            h += '<div class="tick other"><span class="box"></span>Other:<span class="ln"></span></div>'
        return f'<div class="ticks {cls}">{h}</div>'

    def q(n, t, s=""):
        return f'<div class="fq"><span class="n">{n}.</span><span>{t}{f" <span class=s>{s}</span>" if s else ""}</span></div>'

    slots = d.get("slots", ["Morning", "Lunch", "Evening"])
    grid = ("<table class='grid'><tr><th></th>" + "".join(f"<th>{x}</th>" for x in DAYS) + "</tr>"
            + "".join(f"<tr><td class='l'>{s}</td>" + "<td></td>" * 7 + "</tr>" for s in slots) + "</table>")
    lines = lambda n: '<div class="lines">' + "<div></div>" * n + "</div>"
    p2 = f"""
<section class="page form">
  {top}
  <h1 style="font-size:28px;margin-top:5mm">Help me aim the work.</h1>
  <p class="intro" style="margin-top:2mm">Tick what fits and add a few words where you like. It shows AI what matters most about {nm}.</p>

  <div class="qb">{q(1, d['q_come'], 'tick up to three')}{ticks(d['come_for'], other=False)}</div>
  <div class="qb">{q(2, 'What would you most like AI to say about you?', 'tick up to three, star the one that matters most')}{ticks(d['ai_say'], cls='c3')}</div>
  <div class="qb">{q(3, 'Who would you love to see more of?')}{ticks(d['guests'], other=False)}</div>
  <div class="qb">{q(4, 'When would you like to be busier?', 'circle the times')}{grid}</div>
  <div class="qb">{q(5, 'Facts AI should get right')}{ticks(d.get('facts', FACTS), other=False)}
    <div class="fl">Delivery: {''.join(f'<span class="tick"><span class="box"></span>{x}</span>' for x in d.get('delivery', DELIVERY))}</div>
    <div class="fl">Opening hours<span class="ln"></span>Languages your team or guests speak<span class="ln"></span></div></div>
  <div class="qb">{q(6, 'One thing guests always say about you?', 'a few words are plenty')}{lines(1)}</div>
  <div class="qb">{q(7, 'Which places nearby would you like to be recommended alongside?', 'up to three')}
    <div class="three"><div>1.</div><div>2.</div><div>3.</div></div></div>
  <div class="qb">{q(8, 'To start')}
    <div class="fl">Google and the website are looked after by <span class="tick"><span class="box"></span>me</span>
      <span class="tick"><span class="box"></span>someone else:</span><span class="ln"></span></div>
    <div class="fl">A good day for me to bring the cards: {''.join(f'<span class="tick"><span class="box"></span>{x}</span>' for x in DAYS)}</div></div>

  <div class="done" style="margin-top:auto">
    <div class="txt"><div class="big">A photo of this page on WhatsApp is enough to start. You can change your mind any time.</div>
      <p>Or send the word <b>{w}</b> to {t1.PHONE} and we'll fill it in together when I bring the cards.</p>
      <p>Thank you. What you tell me stays between us and goes into the work for {nm}.</p></div>
    <a class="qr" href="{t1.wa_link(w)}"><img src="data:image/png;base64,{t1._qr(t1.wa_link(w))}">WhatsApp</a>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS7 + "</head><body>" + p1 + p2 + "</body></html>"
