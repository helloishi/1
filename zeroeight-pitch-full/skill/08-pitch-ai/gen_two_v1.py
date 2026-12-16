#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_two_v1.py — короткий документ 08 на два листа A4 (одна страница с двух сторон).
Стр. 1: что это даст месту и как работает. Стр. 2: вопросы владельцу о сильных
сторонах (галочки + строки), ответ фото в WhatsApp или по ссылке.
Без цен, без ИИ-сетки: первый контакт. Тексты места — в venues/<slug>.json.

Запуск только через make_doc.py (формат intro).
"""
import os, sys, io, base64, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("g4", os.path.join(HERE, "gen_ai_v4.py"))
g4 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(g4)

WA = "447586533390"
PHONE = "07586 533390"
START = "zeroeight.app/start"


HEAD = """<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>08 · __NAME__</title>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">"""

CSS = """
<style>
  :root{--ink:#111;--mute:#555;--rule:#bdbdbd;
    --serif:'EB Garamond',Georgia,serif;--sans:'Source Sans 3',Arial,sans-serif;}
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#dcdcdc;color:var(--ink);font-family:var(--sans);font-size:12px;line-height:1.5;-webkit-font-smoothing:antialiased;}
  b{font-weight:600;}
  .page{width:210mm;height:297mm;margin:14px auto;background:#fff;padding:15mm 18mm 14mm;
        display:flex;flex-direction:column;overflow:hidden;box-shadow:0 4px 22px rgba(0,0,0,.18);}
  @page{size:A4;margin:0;}
  @media print{body{background:#fff;}.page{margin:0;box-shadow:none;break-after:page;}}
  .top{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:3mm;border-bottom:1px solid var(--rule);
       font-size:10.5px;color:var(--mute);}
  .top .brand{font-family:var(--serif);font-size:19px;font-weight:600;color:var(--ink);margin-right:2mm;}
  h1{font-family:var(--serif);font-weight:500;font-size:38px;line-height:1.12;margin-top:10mm;}
  h2{font-family:var(--serif);font-weight:600;font-size:22px;line-height:1.2;margin:8mm 0 2.8mm;}
  .lede{font-size:14.5px;line-height:1.5;margin-top:4.5mm;}
  .cols{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7mm;}
  .cols2{display:grid;grid-template-columns:1fr 1fr;gap:4mm 9mm;}
  .cols p, .cols2 p{font-size:14px;line-height:1.5;}
  .page > p{font-size:14px;}
  .page > p.lede{font-size:16.5px;line-height:1.45;}
  .q{font-family:var(--serif);font-style:italic;font-size:14.5px;line-height:1.3;display:block;margin-top:1mm;}
  .close{font-size:14px;line-height:1.5;margin-top:auto;}
  .sign{margin-top:6mm;display:flex;justify-content:space-between;align-items:flex-end;
        border-top:1px solid var(--rule);padding-top:3mm;font-size:10.5px;color:var(--mute);}
  .sign .who{font-family:var(--serif);font-size:18px;color:var(--ink);line-height:1.1;}
  /* стр. 2 */
  .intro{font-size:13px;line-height:1.5;}
  .qb{margin-top:6mm;}
  .qt{font-family:var(--serif);font-weight:600;font-size:16px;line-height:1.25;}
  .qt span{font-family:var(--sans);font-weight:400;font-size:11px;color:var(--mute);margin-left:1.6mm;}
  .ticks{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm 4mm;margin-top:2.4mm;}
  .tick{display:flex;align-items:center;gap:2.2mm;font-size:12px;}
  .box{width:3.4mm;height:3.4mm;border:1px solid var(--ink);flex:none;}
  .tick.other{grid-column:span 2;}
  .tick.other .ln{flex:1;border-bottom:1px solid #222;height:4mm;}
  .lines div{border-bottom:1px solid #222;height:8.6mm;}
  .eg{font-size:11px;color:var(--mute);margin-top:.6mm;}
  .reply{margin-top:auto;border:1.6px solid var(--ink);padding:4mm 5mm;display:flex;gap:6mm;align-items:center;}
  .reply .txt{flex:1;}
  .reply .big{font-family:var(--serif);font-weight:600;font-size:17px;line-height:1.25;}
  .reply p{font-size:12px;margin-top:1.2mm;}
  .qr{display:block;text-align:center;font-size:9.5px;color:var(--mute);text-decoration:none;}
  .qr img{width:24mm;height:24mm;display:block;margin-bottom:.6mm;}
  /* три строки вместо сетки-карточек: слева шаг, справа что происходит */
  .path{border-top:1px solid var(--ink);}
  .path>div{display:grid;grid-template-columns:46mm 1fr;gap:5mm;padding:2.8mm 0;border-bottom:1px solid var(--rule);align-items:baseline;}
  .path .st{font-weight:700;font-size:13.4px;}
  .path .q{font-family:var(--serif);font-style:italic;font-size:19px;line-height:1.25;}
  .path p{font-size:14px;line-height:1.45;}
  .hl{font-weight:600;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:2.5px;}
  h1 u{text-decoration-thickness:2.5px;text-underline-offset:5px;}
  .gives{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:3.4mm 9mm;}
  .gives li{font-size:14px;padding-left:5mm;position:relative;}
  .gives li::before{content:"";position:absolute;left:0;top:2.1mm;width:2mm;height:2mm;background:var(--ink);}
  .close{margin-top:auto;border:1.6px solid var(--ink);padding:4.4mm 6mm;font-family:var(--serif);font-size:19px;line-height:1.35;}
  .close b{font-weight:600;}
</style>"""


def wa_link(word):
    """ссылка WhatsApp со словом-триггером; слово кодируется (пробелы, &, не-латиница)"""
    import urllib.parse
    return f"https://wa.me/{WA}?text=" + urllib.parse.quote(word)


def _qr(text):
    return g4._qr_png_b64(text, scale=8, error="m")


def build(d):
    nm, w, c = d["name"], d["word"], d["chain"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>For {d["owner"]} at {nm}</span></div>')
    p1 = f"""
<section class="page">
  {top}
  <h1>{d.get('h1_top', 'People now ask AI where to eat.')}<br><i>Let's help AI <u>name {nm}</u>.</i></h1>
  <p class="lede">We help independent {d['kind_word']}s get recommended by ChatGPT, Gemini and Claude{',' + chr(10) + '  so more guests find their way to you' if d.get('promise_line', True) else ''}.</p>

  <h2>How it brings guests</h2>
  <div class="path">
    <div><div class="st">1. Someone asks</div><div class="q">“{c[0]}”</div></div>
    <div><div class="st">2. AI names a few places</div><p>{c[1]}</p></div>
    <div><div class="st">3. They come in</div><p>{c[2]}</p></div>
  </div>

  <h2>Why it matters now</h2>
  <div class="cols2">
    <p>People ask AI where to go, the way they once asked a friend, <span class="hl">and go where it says.</span></p>
    <p>AI recommends what it can read about clearly: your Google profile, menu, photos, reviews and website.
    Many great independents aren't described clearly enough yet.
    <span class="hl">That is what we help with.</span></p>
  </div>

  <h2>What it gives {nm}</h2>
  <ul class="gives">
    <li>{'<b>More guests</b> looking for what you do best' if d.get('promise_line', True) else '<b>Clear answers</b> for guests looking for what you do best'}</li>
    <li><b>A clear picture</b> of what AI says about {nm} today</li>
    <li><b>The work itself:</b> Google, your website, the sites AI reads</li>
    <li><b>What guests think</b> and how they found you, from a short QR survey {d.get('card_place', 'on the table')}</li>
  </ul>

  <h2>How we work</h2>
  <p>You tell us your best offers (overleaf). We check what AI says, improve how {nm} is described, and measure again.</p>

  <div class="close">{(f"We don't control what AI says. But working in the right direction together, "
                        f"<b>{nm} can come up more often, and that brings more guests through the door.</b>")
                       if d.get('promise_line', True) else
                       "We don't control what AI says. <b>We check it every month and tell you what changed.</b>"}</div>

  <div class="sign">
    <div><div class="who">Kirill</div></div>
    <div style="text-align:right">WhatsApp {PHONE}<br>{START}</div>
  </div>
</section>"""

    def ticks(items, other=True):
        h = "".join(f'<div class="tick"><span class="box"></span>{x}</div>' for x in items)
        if other:
            h += '<div class="tick other"><span class="box"></span>Other:<span class="ln"></span></div>'
        return f'<div class="ticks">{h}</div>'

    lines = lambda n: '<div class="lines">' + "<div></div>" * n + "</div>"
    p2 = f"""
<section class="page">
  {top}
  <h1 style="font-size:30px;margin-top:9mm">What should more guests come to <u>{nm}</u> for?</h1>
  <p class="intro" style="margin-top:3mm">We start with what you are proudest of. Tick or write a few words.</p>

  <div class="qb"><div class="qt">1. Your strongest offers right now<span>please star the one that matters most</span></div>
    {ticks(d['offers'])}</div>
  <div class="qb"><div class="qt">2. Who would you love to welcome more often?</div>
    {ticks(d['guests'])}</div>
  <div class="qb"><div class="qt">3. When would you like {nm} to be busier?</div>
    {ticks(d['times'], other=False)}</div>
  <div class="qb"><div class="qt">4. What do guests love about {nm} that other places nearby don't have?</div>
    {lines(3)}</div>
  <div class="qb"><div class="qt">5. Anything good that is easy to miss?</div>
    <div class="eg">For example {d['easy_miss']}.</div>{lines(2)}</div>
  <div class="qb"><div class="qt">6. Which languages do your guests speak, besides English?</div>
    {lines(2)}</div>

  <div class="reply">
    <div class="txt"><div class="big">Send a photo of this page, or just a few words, on WhatsApp.</div>
      <p>I'll check what AI tells people looking for your top offer and send you what I find. Scan the code or send the word <b>{w}</b> to {PHONE}.</p></div>
    <a class="qr" href="{wa_link(w)}"><img src="data:image/png;base64,{_qr(wa_link(w))}">WhatsApp</a>
  </div>
</section>"""
    return HEAD.replace("__NAME__", nm) + CSS + "</head><body>" + p1 + p2 + "</body></html>"


def lint(html, money_ok=False):
    """запрещённые слова: одна проверка для всех документов в lint.py"""
    _sp = importlib.util.spec_from_file_location("lint", os.path.join(HERE, "lint.py"))
    m = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(m)
    m.lint(html, money_ok=money_ok)
