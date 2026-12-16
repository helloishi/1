#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_lang_v1.py — одна страница A4: как отвечают разные ИИ на разных языках
(один вопрос = 3 ассистента x 4 языка = 12 ответов) и пример в круглых цифрах,
почему малая доля поисков уже много. Цифры помечены как пример, не прогноз.

Запуск: python3 gen_lang_v1.py <slug>
  -> ~/Downloads/08-<slug>-languages.pdf         (одна страница)
  -> ~/Downloads/08-<slug>-two-plus.pdf          (если есть 08-<slug>-two.pdf: стр.1 + эта + стр.2)
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

LANG = {
 "east-west-shoreditch": {
  "name": "East West", "for": "For the team at East West Shoreditch", "area": "East London",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "rows": [("English", "Best pizza in Shoreditch?", ""),
           ("Hindi", "शोरडिच में सबसे अच्छा पिज़्ज़ा कहाँ मिलेगा?", "hi"),
           ("Spanish", "¿Dónde comer la mejor pizza en Shoreditch?", ""),
           ("French", "Où manger une bonne pizza à Shoreditch ?", "")],
  "lang_why": "Hindi for the many guests from India who already love East West; Spanish and French for visitors to Shoreditch.",
  "sources": "Google, Tripadvisor, guides, Instagram, your website",
  "searches": 3000, "table": 50,
  "steps": [("Start", 1), ("A few months in", 3), ("Growing", 5)],
 },
}

CSS4 = """<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600&display=swap" rel="stylesheet">
<style>
  .mx{border:1.6px solid var(--ink);margin-top:5mm;}
  .mx table{width:100%;border-collapse:collapse;}
  .mx th{font-weight:700;font-size:12.6px;text-align:left;padding:2.6mm 3.4mm;border-bottom:1px solid var(--ink);}
  .mx td{padding:2mm 3.4mm;border-bottom:1px solid var(--rule);vertical-align:middle;}
  .mx tr:last-child td{border-bottom:0;}
  .mx td.qc{width:46%;border-right:1px solid var(--ink);}
  .mx .lg{font-size:11px;color:var(--mute);}
  .mx .qt{font-family:var(--serif);font-style:italic;font-size:15.5px;line-height:1.2;}
  .mx .qt.hi{font-family:'Noto Sans Devanagari','FreeSans',sans-serif;font-style:normal;font-size:13.4px;}
  .mx .ans{display:flex;align-items:center;gap:1.8mm;font-size:11.4px;color:var(--mute);}
  .mx .ans b{font-family:var(--serif);font-size:16px;color:var(--ink);font-weight:600;min-width:5mm;}
  .mx .ans .bx{width:3.4mm;height:3.4mm;border:1.2px solid var(--ink);}
  .mxnote{font-size:12.6px;margin-top:2.6mm;}
  .calc{display:grid;grid-template-columns:52mm 1fr;gap:7mm;align-items:start;margin-top:1mm;}
  .big{font-family:var(--serif);font-size:46px;line-height:1;font-weight:500;}
  .big small{display:block;font-family:var(--sans);font-size:12.4px;line-height:1.4;margin-top:2mm;color:var(--ink);}
  .bars .r{display:grid;grid-template-columns:30mm 1fr 34mm;gap:3mm;align-items:center;margin-bottom:3.2mm;}
  .bars .l{font-weight:700;font-size:12.6px;line-height:1.2;}
  .bars .l span{display:block;font-weight:400;color:var(--mute);font-size:11px;}
  .bars .b{height:7mm;border:1.4px solid var(--ink);position:relative;}
  .bars .b i{position:absolute;left:0;top:0;bottom:0;background:var(--ink);}
  .bars .v{font-size:12.6px;line-height:1.25;}
  .bars .v b{font-family:var(--serif);font-size:17px;font-weight:600;}
  .fine{font-size:11px;color:var(--mute);margin-top:1mm;}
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
            cells += f'<td><div class="ans"><b>{k}</b><span class="bx"></span>named?</div></td>'
        rows += (f'<tr><td class="qc"><div class="lg">{lg}</div><div class="qt {cls}">{q}</div></td>{cells}</tr>')
    S, T = d["searches"], d["table"]
    mx = max(p for _, p in d["steps"])
    bars = ""
    for lab, p in d["steps"]:
        tables = S * p // 100
        bars += (f'<div class="r"><div class="l">{lab}<span>{p}% of searches</span></div>'
                 f'<div class="b"><i style="width:{p / mx * 100:.0f}%"></i></div>'
                 f'<div class="v"><b>{tables}</b> tables a month<br>about £{tables * T:,}</div></div>')
    words = {6: "Six", 8: "Eight", 9: "Nine", 12: "Twelve", 15: "Fifteen", 16: "Sixteen"}.get(n, str(n))
    page = f"""
<section class="page">
  {top}
  <h1 style="font-size:35px;margin-top:9mm">One question.<br><i>{words} different answers.</i></h1>
  <p class="lede">Ask ChatGPT, Gemini and Claude the same thing and each gives its own list of places.
  Ask in another language and the list changes again. <b>Every answer is a chance for {nm} to be named.</b></p>

  <div class="mx"><table>{head}{rows}</table></div>
  <p class="mxnote">Each assistant reads different sources ({d['sources']}), so the answers differ.
  We check all {n.__str__()} every month and count how many name {nm}. {d['lang_why']}</p>

  <h2>Why a small share is already a win</h2>
  <div class="calc">
    <div class="big">{S:,}<small>questions a month in {d['area']} that fit {nm}: {d['fits']}. More than 800 million people use ChatGPT every week (OpenAI, 2025).</small></div>
    <div class="bars">{bars}
      <div class="fine">An example with round numbers, not a forecast: one search in a hundred becomes a table of two,
      at about £{T // 2} a head. The guest survey asks every guest how they found you, so we measure the real numbers together.</div>
    </div>
  </div>

  <div class="win">Start small, then grow. <b>Each month more answers name {nm}, and more of the people asking
  come through the door.</b></div>

  <div class="sign">
    <div><div class="who">Kirill</div>Founder, 08</div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS4 + "</head><body>" + page + "</body></html>"


if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "east-west-shoreditch"
    html = build(LANG[slug])
    t1.lint(html)
    hp = os.path.join(HERE, f"{slug}-languages.html")
    open(hp, "w").write(html)
    dl = os.path.expanduser("~/Downloads")
    pdf = os.path.join(dl, f"08-{slug}-languages.pdf")
    t1.g4._print_pdf(hp, pdf)
    print("->", pdf)
    two = os.path.join(dl, f"08-{slug}-two.pdf")
    if os.path.exists(two):
        from pypdf import PdfReader, PdfWriter
        a, b, wr = PdfReader(two), PdfReader(pdf), PdfWriter()
        for pg in (a.pages[0], b.pages[0], a.pages[1]):
            wr.add_page(pg)
        out = os.path.join(dl, f"08-{slug}-two-plus.pdf")
        wr.write(out)
        print("->", out)
