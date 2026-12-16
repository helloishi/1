#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_start_v1.py — одна страница A4 «с чего мы начнём»: первый месяц по неделям
(что делаю я, что нужно от вас), что будет в конце месяца, цена, что нужно для старта.
Для владельца, который уже получил книжку и письмо. Стиль из gen_two_v1.

Запуск только через make_doc.py (формат start).
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)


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
      {('<p class="cost">' + d['cost'] + '</p>') if d.get('cost') else ''}</div>
  </div>

  <div class="reply" style="margin-top:auto">
    <div class="txt"><div class="big">One step at a time, <u>and we can start this week.</u></div>
      <p>Send the word <b>{w}</b> on WhatsApp, or tell me a day that suits you and I'll come by.</p>
      <p style="margin-top:2mm"><span style="font-family:var(--serif);font-size:17px">Kirill</span> &middot; WhatsApp {t1.PHONE} &middot; {t1.START}</p></div>
    <a class="qr" href="{t1.wa_link(w)}"><img src="data:image/png;base64,{t1._qr(t1.wa_link(w))}">WhatsApp</a>
  </div>

</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS5 + "</head><body>" + page + "</body></html>"
