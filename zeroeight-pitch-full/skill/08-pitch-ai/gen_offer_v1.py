#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_offer_v1.py — один лист A4 «offer»: ответ на «пришлите подробности».

Порядок (решение Кирилла 05.12.2026): находка → как исправить → первый месяц →
(как выйти, по выбору) → следующий шаг. Без цены: цена называется, только если владелец спросил.
Переключатели в JSON: "stop": true (или свой текст) — строка «How to stop»; "price_ask": true —
«Ask me about the price any time».
Вёрстка как письмо: одна рамка с находкой, строки вместо карточек, рамка ответа с QR.

Запуск только через make_doc.py (формат offer). Поля: FORMATS.md, образец
examples/taq-w11.offer.json.
"""
import os, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "gen_two_v1.py"))
t1 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(t1)

# подарок отдельно от платного: находка и её исправление — владельцу в любом случае (решение 05.12.2026)
FIX_NOTE = "This fix is yours, whatever you decide next."
STOP_DEFAULT = ("Month by month. To stop, one message on WhatsApp is enough. "
                "Your Google profile, website and accounts stay yours.")

CSS8 = """<style>
  .found{border:1.6px solid var(--ink);padding:4mm 5.4mm;margin-top:5mm;}
  .found .k{font-weight:700;font-size:11.6px;}
  .found .t{font-family:var(--serif);font-weight:600;font-size:21px;line-height:1.25;margin-top:1.4mm;}
  .found .proof{font-size:11.6px;color:var(--mute);margin-top:2.4mm;}
  .found .sees{font-size:13px;line-height:1.45;margin-top:2.4mm;}
  .fix{margin-top:2mm;}
  .fix li{list-style:none;display:grid;grid-template-columns:7mm 1fr;padding:1.8mm 0;border-bottom:1px solid var(--rule);
          font-size:13.2px;line-height:1.42;}
  .fix li span{font-weight:700;}
  .mo .r{display:grid;grid-template-columns:24mm 1fr;gap:3mm;padding:1.8mm 0;border-bottom:1px solid var(--rule);
         align-items:baseline;}
  .mo .w{font-weight:700;font-size:12.6px;}
  .mo .t{font-size:13.2px;line-height:1.42;}
  .mo .t b{font-family:var(--serif);font-weight:600;font-size:16px;}
  .stop{font-size:13px;line-height:1.45;margin-top:4mm;}
  .gift{font-size:13px;font-style:italic;margin-top:2mm;}
  .offer h2{margin:5mm 0 1.4mm;}
  .offer .lede{font-size:15px;}
</style>"""


def build(d):
    nm, w = d["name"], d["word"]
    f = d["finding"]
    top = (f'<div class="top"><span><span class="brand">08</span> Zero Eight, London</span>'
           f'<span>{d["for"]}</span></div>')
    fix = "".join(f"<li><span>{i}.</span><div>{x}</div></li>" for i, x in enumerate(d["fix"], 1))
    weeks = "".join(f'<div class="r"><div class="w">{a}</div><div class="t"><b>{b}</b> {c}</div></div>'
                    for a, b, c in d["weeks"])
    sees = f'<div class="sees">{f["guest_sees"]}</div>' if f.get("guest_sees") else ""
    # строки по выбору Кирилла при сборке (решение 05.12.2026): «как выйти» и «спросите про цену»
    st = d.get("stop")
    lines = []
    if st:
        lines.append(f'<b>How to stop.</b> {st if isinstance(st, str) else STOP_DEFAULT}')
    if d.get("price_ask"):
        lines.append("Ask me about the price any time.")
    stop = f'<p class="stop">{" ".join(lines)}</p>' if lines else ""
    page = f"""
<section class="page offer">
  {top}
  <h1 style="margin-top:6mm">What I found at {nm},<br><i>and <u>what we do next</u>.</i></h1>
  <p class="lede">{d['lede']}</p>

  <div class="found">
    <div class="k">What I found</div>
    <div class="t">{f['text']}</div>
    {sees}
    <div class="proof">{f['proof']}</div>
  </div>

  <h2>How to fix it</h2>
  <ol class="fix">{fix}</ol>
  <p class="gift">{d.get('fix_note') or FIX_NOTE}</p>

  <h2>The first month</h2>
  <div class="mo">{weeks}</div>

  {stop}

  <div class="reply" style="margin-top:auto">
    <div class="txt"><div class="big">{d['next']}</div>
      <p>Scan the code or send the word <b>{w}</b> to {t1.PHONE}.</p></div>
    <a class="qr" href="{t1.wa_link(w)}"><img src="data:image/png;base64,{t1._qr(t1.wa_link(w))}">WhatsApp</a>
  </div>

  <div class="sign">
    <div><div class="who">Kirill</div></div>
    <div style="text-align:right">WhatsApp {t1.PHONE}<br>{t1.START}</div>
  </div>
</section>"""
    return t1.HEAD.replace("__NAME__", nm) + t1.CSS + CSS8 + "</head><body>" + page + "</body></html>"
