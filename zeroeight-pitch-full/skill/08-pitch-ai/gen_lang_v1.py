#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_lang_v1.py — одна страница A4: как отвечают разные ИИ на разных языках
(один вопрос = 3 ассистента x 4 языка = 12 ответов) и пример в круглых цифрах,
почему малая доля поисков уже много. Цифры помечены как пример, не прогноз.

Запуск только через make_doc.py (формат langs). Если рядом уже собран why этого
места (08-<slug>-why.pdf), make_doc склеит 08-<slug>-why-plus.pdf: стр.1 why + эта + стр.2 why.
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)


CSS4 = """<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600&display=swap" rel="stylesheet">
<style>
  .mx{border:1.6px solid var(--ink);margin-top:5mm;}
  .mx table{width:100%;border-collapse:collapse;}
  .mx th{font-weight:700;font-size:12.6px;text-align:left;padding:2.6mm 3.4mm;border-bottom:1px solid var(--ink);}
  .mx td{padding:2mm 3.4mm;border-bottom:1px solid var(--rule);vertical-align:middle;}
  .mx tr:last-child td{border-bottom:0;}
  .mx td.qc{width:46%;border-right:1px solid var(--ink);}
  .mx .lg{font-size:11px;color:var(--mute);}
  .mx .qt{font-family:var(--serif);font-size:15.5px;line-height:1.2;}
  .mx .qt.hi{font-family:'Noto Sans Devanagari','FreeSans',sans-serif;font-style:normal;font-size:13.4px;}
  .mx .ans{font-size:11.4px;color:#222;}
  .mxnote{font-size:12.6px;margin-top:2.6mm;}
  .calc{display:grid;grid-template-columns:52mm 1fr;gap:7mm;align-items:start;margin:1mm 0 5mm;}
  .big{font-family:var(--serif);font-size:46px;line-height:1;font-weight:500;}
  .big small{display:block;font-family:var(--sans);font-size:12.4px;line-height:1.4;margin-top:2mm;color:var(--ink);}
  .bars .r{display:grid;grid-template-columns:30mm 1fr 34mm;gap:3mm;align-items:center;margin-bottom:3.2mm;}
  .bars .l{font-weight:700;font-size:12.6px;line-height:1.2;}
  .bars .l span{display:block;font-weight:400;color:var(--mute);font-size:11px;}
  .bars .b{height:7mm;border:1.4px solid var(--ink);position:relative;}
  .bars .b i{position:absolute;left:0;top:0;bottom:0;background:var(--ink);}
  .bars .v{font-size:12.6px;line-height:1.25;}
  .bars .v b{font-family:var(--serif);font-size:17px;font-weight:600;}
  .fine{font-size:11.6px;color:#222;margin-top:1mm;}
  .win{border:2.4px solid var(--ink);padding:4.6mm 6mm;margin-top:auto;font-family:var(--serif);font-size:19px;line-height:1.35;}
  .win b{font-weight:600;}
</style>"""


def build(d):
    nm = d["name"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    A = d["assistants"]
    n = len(A) * len(d["rows"])
    head = "<tr><th>One question, in different languages</th>" + "".join(f"<th>{a}</th>" for a in A) + "</tr>"
    rows, k = "", 0
    for lg, q, cls in d["rows"]:
        cells = ""
        for _ in A:
            k += 1
            cells += f'<td><div class="ans">answer {k}</div></td>'
        rows += (f'<tr><td class="qc"><div class="lg">{lg}</div><div class="qt {cls}">{q}</div></td>{cells}</tr>')
    S, T = d["searches"], d["table"]
    # деньги в примере — только по выбору (решение 05.12.2026: по умолчанию столы, без фунтов)
    money = bool(d.get("show_money"))
    mx = max(p for _, p in d["steps"])
    bars = ""
    for lab, p in d["steps"]:
        tables = S * p // 100
        bars += (f'<div class="r"><div class="l">{lab}<span>{p}% of questions</span></div>'
                 f'<div class="b"><i style="width:{p / mx * 100:.0f}%"></i></div>'
                 f'<div class="v"><b>{tables}</b> tables a month' + (f'<br>about £{tables * T:,}' if money else '') + '</div></div>')
    words = {6: "Six", 8: "Eight", 9: "Nine", 12: "Twelve", 15: "Fifteen", 16: "Sixteen"}.get(n, str(n))
    page = f"""
<section class="page">
  {top}
  <h1 style="font-size:35px;margin-top:6mm">One question.<br><i>{words} different answers.</i></h1>
  <p class="lede">Ask ChatGPT, Gemini and Claude the same thing and each gives its own list of places.
  Ask in another language and the list changes again. <b>Every answer is a chance for {nm} to be named.</b></p>

  <div class="mx"><table>{head}{rows}</table></div>
  <p class="mxnote">Each assistant reads different sources ({d['sources']}), so the answers differ.
  We check all {n.__str__()} every month and count how many name {nm}. {d['lang_why']}</p>

  <h2>Why a small share is already a win: <i>an example with round numbers</i></h2>
  <div class="calc">
    <div class="big"><span style="font-size:20px">Say</span> {S:,}<small>questions a month in {d['area']} that fit {nm}: {d['fits']}. OpenAI said in October 2025 that 800 million people use ChatGPT every week.</small></div>
    <div class="bars">{bars}
      <div class="fine">Not a forecast: say one question in a hundred becomes a table of two{f', at about £{T // 2} a head' if money else ''}. The guest survey asks every guest how they found you, so we measure the real numbers together.</div>
    </div>
  </div>

  <div class="win">Start small, then grow. <b>The aim: more answers name {nm} each month,
  and we measure it together.</b></div>

  {f'<p class="mxnote">Questions? Send the word <b>{d["word"]}</b> to {t1.PHONE} on WhatsApp.</p>' if d.get('word') else ''}
  <div class="sign">
    <div><div class="who">Kirill</div></div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS4 + "</head><body>" + page + "</body></html>"
