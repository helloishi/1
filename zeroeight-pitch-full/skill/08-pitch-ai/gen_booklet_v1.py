#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_booklet_v1.py — то же письмо, но КНИЖКОЙ A5: два листа A4, сложенных пополам.

Идея Кирилла (2026-10-28): A4 в руки это старомодно. Печатаем горизонтально,
складываем как книгу: обложка, развороты, задняя обложка с оффером.

8 страниц A5 (два вложенных листа A4, дуплекс):
  p1  обложка: находка-заголовок, «Be the answer», месяц
  p2  письмо: боль, кто пишет; экран ChatGPT            ┐ разворот 1
  p3  табло «2 of 12» + лидеры; гости написали, ИИ нет  ┘ «что ИИ говорит сегодня»
  p4  01-04 как на сайте (2x2); что от вас / что стоит  ┐ разворот 2
  p5  первый месяц; почему сейчас; что вы получаете      ┘ «как стать ответом»
  p6  паспорт со штампами + совет на вечер; сетка ответов ┐ разворот 3
  p7  что измеряем; честная строка; подпись; P.S.        ┘ «доказательства и человек»
  p8  задняя обложка: оффер, QR, CTA, контакты

Два PDF:
  08-<slug>-booklet-read.pdf   разворотами, как книга на столе: для экрана и емейла
  08-<slug>-booklet-print.pdf  спуск полос: 4 стороны A4 landscape, печатать дуплексом
                               с переворотом по КОРОТКОЙ стороне, сложить, скрепить.
  Порядок полос: лист 1 лицо [8|1], оборот [2|7]; лист 2 лицо [6|3], оборот [4|5].

Все тексты, данные и блоки берутся из gen_ai_v4.py: правки делаются там.
Запуск: python3 gen_booklet_v1.py pitfield-coffee-n1
"""
import os, re, sys, importlib.util, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("g4", os.path.join(HERE, "gen_ai_v4.py"))
g4 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g4)
gl = g4.gl

PDF_DIR = g4.PDF_DIR
_sp = importlib.util.spec_from_file_location("leaks", os.path.join(HERE, "leaks.py"))
_leaks = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(_leaks)
_sp = importlib.util.spec_from_file_location("lint", os.path.join(HERE, "lint.py"))
_lint = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(_lint)

BOOK_CSS = """
<style>
  @page{size:A4 landscape;margin:0;}
  @page single{size:148.5mm 210mm;margin:0;}
  .sheet.single{width:148.5mm;page:single;}
  body{background:#cfcfcf;}
  /* лист A4 горизонтально = две страницы A5 рядом */
  .sheet{width:297mm;height:210mm;background:#fff;margin:10px auto;position:relative;display:flex;
         box-shadow:0 4px 22px rgba(0,0,0,.18);break-after:page;overflow:hidden;}
  .sheet:last-child{break-after:auto;}
  @media print{ body{background:#fff;} .sheet{margin:0;box-shadow:none;} }
  .pg{width:148.5mm;height:210mm;position:relative;display:flex;flex-direction:column;
     padding:10mm 10mm 12mm 10mm;}
  .pg > *{flex-shrink:0;}
  .in{display:flex;flex-direction:column;flex:1;min-height:0;}
  .in > *{flex-shrink:0;}
  .back .offerbox{flex:0 0 auto;}
  .nextbox{flex:0 0 auto;}
  .pg.verso{padding-right:12mm;}   /* внутреннее поле у корешка */
  .pg.recto{padding-left:12mm;}
  .pg.blank{background-image:var(--stiplite);background-size:6.5px 6.5px;
           -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  /* метки сгиба только на печатном спуске: вверху и внизу по центру листа */
  .sheet.print::before,.sheet.print::after{content:"";position:absolute;left:calc(50% - .25px);width:0;
         border-left:.5px solid #777;height:4mm;}
  .sheet.print::before{top:4mm;} .sheet.print::after{bottom:4mm;}
  .folio{position:absolute;bottom:6mm;font-family:var(--mono);font-size:7px;letter-spacing:.08em;color:var(--mute);}
  .verso .folio{left:10mm;} .recto .folio{right:10mm;}
  .pg .act{margin-top:2.6mm;}
  .pg .act:first-of-type{margin-top:0;}
  /* штамп SAMPLE своей строкой: в узкой колонке A5 он сжимал заголовок акта */
  .pg .act{flex-wrap:wrap;}
  .pg .act .act-t{flex:1 1 0;min-width:0;line-height:1.3;}
  .pg .act .sample{flex-basis:auto;order:3;margin:1mm 0 0 auto;}

  /* ── обложка ── */
  .cv-kick{font-family:var(--mono);font-size:9px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-top:12mm;}
  .cv-glance{display:grid;grid-template-columns:1fr 1fr;gap:2.6mm 3mm;margin-top:7mm;}
  .cv-glance .gc{border-top:var(--w1) solid var(--ink);padding-top:1.4mm;}
  .cv-glance .gc.wide{grid-column:1 / -1;}
  .cv-glance .gk{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);}
  .cv-glance .gv{font-family:var(--serif);font-size:12.6px;line-height:1.3;margin-top:.6mm;}
  .cv-brand .b1{font-family:var(--serif);font-size:12.5px;line-height:1.2;}
  .cv-brand .b2{font-family:var(--mono);font-size:7.4px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin-top:1mm;}
  .whobox{border:var(--w1) solid var(--ink);padding:2mm 3mm 2.2mm;margin-top:3mm;}
  .whobox .fk{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:.6mm;}
  .rail2.one{grid-template-columns:1fr;}
  .langbox{border:var(--w2) solid var(--ink);padding:2.6mm 3.2mm;margin-top:1mm;}
  .langbox .lb1{font-family:var(--serif);font-size:12px;line-height:1.36;}
  .langbox .lck{font-family:var(--mono);font-size:7px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin:2.4mm 0 1mm;}
  .langbox .lcs{display:flex;flex-wrap:wrap;gap:1.2mm;}
  .langbox .lc{border:1px solid #999;border-radius:2mm;padding:.2mm 2mm;font-family:var(--mono);font-size:7.6px;color:#333;}
  .langbox .lc.on{border:1.4px solid var(--ink);color:var(--ink);font-weight:700;}
  .cover .rail{border-bottom:var(--w1) solid var(--ink);}
  .cv-find{font-family:var(--serif);font-weight:500;font-size:33px;line-height:1.12;letter-spacing:-.006em;margin-top:5mm;}
  .cv-find b{font-weight:600;border-bottom:var(--w2) solid var(--ink);}
  .cv-sub{font-family:var(--serif);font-size:15px;line-height:1.4;margin-top:7mm;max-width:118mm;color:#111;}
  .cv-foot{margin-top:auto;border-top:var(--w3) solid var(--ink);padding-top:3mm;display:flex;align-items:center;gap:4mm;}
  .cv-08{font-family:var(--mono);font-weight:700;font-size:30px;line-height:1;letter-spacing:.02em;}
  .cv-be{font-family:var(--serif);font-style:italic;font-size:17px;line-height:1.1;}
  .cv-meta{margin-left:auto;font-family:var(--mono);font-size:8px;line-height:1.5;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);text-align:right;}
  .cv-stamp{position:absolute;top:17mm;right:10mm;border:1px dashed var(--ink);padding:.6mm 2mm;font-family:var(--mono);
            font-size:7px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;}

  /* ── узкие колонки A5: переопределения блоков v4 ── */
  .lede{font-size:12px;line-height:1.3;margin-top:2.2mm;}
  .sender{font-size:9.6px;line-height:1.4;}
  .chat{margin-top:2.6mm;}
  .bub{font-size:12px;max-width:88%;}
  .opt2{font-size:9.2px;}
  .board .big{font-size:34px;}
  .lb{grid-template-columns:22mm 1fr 6mm;}
  .gh,.gr{grid-template-columns:1fr 40mm;}
  .gan{font-size:7.2px;}
  .gapline{font-size:11.4px;margin-top:1.8mm;}
  .f4{grid-template-columns:1fr 1fr;gap:4mm 3.4mm;margin-top:3.4mm;}
  .f4 .hlink{display:none;}
  .fc{padding:3.6mm 2.4mm 1.8mm;}
  .fc .t{font-size:14.5px;}
  .fc .b{font-size:8.8px;}
  .howline{font-size:7.6px;line-height:1.5;}
  .rail2{grid-template-columns:1fr;margin-top:4mm;}
  .rail2 .c4 + .c4{border-left:none;border-top:var(--w1) solid var(--ink);margin-top:3.6mm;}
  .rail2 .c4 + .c4::after{display:none;}
  .rail2 .c4{padding:4mm 3.2mm 2mm;}
  .c4 .a{font-size:9.8px;}
  .mh,.mr2{grid-template-columns:15mm 1fr 33mm;}
  .mr2 .wk{font-size:7.6px;}
  .mr2 .we{font-size:9.6px;}
  .mr2 .yo{font-size:9px;}
  .fixbox,.nextbox{margin-top:3mm;}
  .fixbox .ft2{font-size:12.4px;}
  .fixbox .fb,.whoasks li,.nextbox li{font-size:9.2px;}
  .pass{margin-top:1mm;}
  .pf2 .ft{font-size:11.6px;}
  .bg2wrap{margin-top:2.6mm;}
  .bg2{grid-template-columns:1fr repeat(var(--n),11.5mm);}
  .bg2 .q{font-size:9.2px;}
  .trk{margin-top:1mm;}
  .trkr .tl{font-size:8.8px;}
  .trkh,.trkr{grid-template-columns:1fr 13mm 13mm 13mm 13mm;}
  .trkx{grid-template-columns:1fr 52mm;}
  .bg2h .lg{font-size:6.8px;}
  .honest{font-size:11px;margin-top:3.4mm;}
  .sig{margin-top:2.4mm;font-size:11px;}
  .ps2{font-size:11px;}

  /* ── задняя обложка ── */
  .back .offerbox{padding:2.4mm 3.4mm;}
  .back .offerbox .pf{font-size:20px;}
  .back .offerbox .sub{font-size:11.2px;line-height:1.45;}
  .bk-qr{margin-top:3mm;display:flex;align-items:center;gap:5mm;border:var(--w2) solid var(--ink);padding:2.4mm 3.4mm;}
  .bk-qr img{width:26mm;height:26mm;display:block;flex:none;}
  .bk-qr .t1{font-family:var(--mono);font-weight:700;font-size:11px;line-height:1.35;}
  .bk-qr .t1 b{font-weight:700;}
  .bk-qr .t2{font-size:9.4px;line-height:1.4;margin-top:1mm;color:#161616;}
  .bk-solo{margin-top:40mm;flex-direction:column;align-items:flex-start;gap:4mm;padding:5mm;}
  .bk-solo img{width:42mm;height:42mm;}
  .bk-solo .t1{font-size:13px;}
  .closebox{border:var(--w3) solid var(--ink);padding:3mm 3.4mm 2.6mm;margin-top:3mm;}
  .closebox .ck{font-family:var(--mono);font-size:7.4px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:1.6mm;}
  .closebox ol{list-style:none;counter-reset:c;}
  .closebox li{counter-increment:c;position:relative;padding-left:6.4mm;font-family:var(--serif);font-size:11.8px;line-height:1.32;margin-bottom:1.4mm;}
  .closebox li::before{content:counter(c);position:absolute;left:0;top:.2mm;font-family:var(--mono);font-weight:700;font-size:7.6px;
                       border:var(--w1) solid var(--ink);border-radius:50%;width:4.4mm;height:4.4mm;display:flex;align-items:center;justify-content:center;}
  .bk-brand{margin:auto 0;text-align:center;}
  .bk-brand .b08{font-family:var(--mono);font-weight:700;font-size:64px;line-height:1;letter-spacing:.02em;}
  .bk-brand .bbe{font-family:var(--serif);font-style:italic;font-size:22px;margin-top:4mm;}
  .bk-foot{margin-top:auto;border-top:var(--w1) solid var(--ink);padding-top:2mm;font-family:var(--mono);font-size:8.6px;line-height:1.6;}
  .bk-be{font-family:var(--serif);font-style:italic;font-size:15px;margin-top:3mm;}
</style>
"""


def pages(v, ai):
    """восемь страниц A5 в порядке чтения: (html, zoom). zoom подбирает кегль под объём страницы"""
    ctx = g4._context(v, ai)
    L = g4._L(ai.get("lang", "en"), ctx)
    word = ctx["word"]
    qr = g4._qr_png_b64(f"https://wa.me/{g4.PHONE_WA}?text=" + urllib.parse.quote(word))
    sample = f'<span class="sample">{L("sample")}</span>' if ai.get("sample") else ""
    asks = "".join(f"<li>{a}</li>" for a in g4._kd(v, ai, "who_asks"))
    pilot = g4.KD.get(v.get("kind") or "_", {}).get("pilot")
    offer_pf = pilot.format(short=v["short"]) if pilot else L("offer_pf")
    if ai.get("show_price"):          # цена только по просьбе владельца (rules.md PRICE)
        offer_pf += " " + g4.PRICES_SHORT
    ps = ""   # P.S. в шаблоне больше не печатаем (решение Кирилла, 2026-11-02)
    stamp = f'<div class="cv-stamp">{L("sample")}</div>' if ai.get("sample") else ""
    n = iter(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"])   # сквозная нумерация
    act = lambda title, extra="": f'<div class="act"><span class="act-n">{next(n)}</span><span class="act-t">{title}</span>{extra}</div>'
    glance_price = "" if (ai.get("no_offer") or not ai.get("show_price")) else f'<div class="gc"><div class="gk">{L("gl_price_k")}</div><div class="gv">{L("gl_price")}</div></div>'
    lang_chips = "".join(f'<span class="lc{" on" if c in ai["langs"] else ""}">{c}</span>' for c in L.raw("lang_chips"))

    p1 = (f"""
  <div class="rail">For the owner and team of {v['short']} &middot; {ctx['kicker']}</div>{stamp}
  <div class="cv-kick">{L('cover_kick')}</div>
  <div class="cv-find">{ai.get('cover_title') or L('finding')}</div>
  <div class="cv-sub">{"<br>".join(L('cover_sub'))}</div>
  <div class="cv-glance">
    <div class="gc wide"><div class="gk">{L('gl_why_k')}</div><div class="gv">{L('gl_why')}</div></div>
    {glance_price}
    <div class="gc"><div class="gk">{L('gl_time_k')}</div><div class="gv">{L('gl_time')}</div></div>
    <div class="gc wide"><div class="gk">{L('gl_get_k')}</div><div class="gv">{L('gl_get')}</div></div></div>
  <div class="cv-foot"><div class="cv-08">08</div>
    <div class="cv-brand"><div class="b1">{L('brand1')}</div><div class="b2">{L('brand2')}</div></div>
    <div class="cv-meta">Kirill &middot; zero eight &middot; London<br>{ai['date']}</div></div>""", 1.0)

    p2 = (f"""
  <p class="lede" style="margin-top:0">{L('lede1')}</p>
  <p class="lede">{L('lede2')}</p>
  {'' if ai.get('no_sender') else f'<p class="sender">{L("sender")}</p>'}
  {act(L('act1'))}
  {g4._closeup(L, v, ai)}
  <div class="fixbox"><div class="fk">why now</div><div class="ft2">{L('why_t')}</div><div class="fb">{L('why_b').replace(' We asked the way your ' + ctx['G'] + ' would:', '')}</div></div>""", 1.2 + (0.15 if ai.get("no_sender") else 0))

    p3 = (f"""
  {act(L('act_num'), sample)}
  {g4._board(L, v, ai, limit=6)}
  <div class="whobox"><div class="fk">{L('who_k')}</div><ul class="whoasks">{asks}</ul></div>
  {act(L('act2'))}
  {g4._gap(L, v, ai)}
  <p class="gapline">{L('gapline')}</p>""", 1.08)

    p4 = (f"""
  {act(L('act_how'))}
  {g4._four(L, v, ai)}
  {act(L('get_k'))}
  <div class="nextbox"><ol><li>{L('get1')}</li><li>{L('get2')}</li><li>{L('get3')}</li></ol></div>
  <div class="rail2 one"><div class="c4"><span class="n">&#10003;</span><div class="q">{L('cA_q')}</div><div class="a">{L('cA')}</div></div></div>""", 1.14)

    p5 = (f"""
  {act(L('act3'))}
  {g4._month(L, v, ai)}
  {act(L('act4'))}
  {g4._passport(L, v, ai)}""", 1.32)

    p6 = (f"""
  {act(L('act5'), sample)}
  {g4._grid(L, v, ai)}
  {act(L('trk_h'))}
  {g4._track(L, v, ai)}""", 1.15)

    p7 = (f"""
  {act(L('lang_k'))}
  <div class="langbox"><div class="lb1">{L('lang_b')}</div>
    <div class="lck">{L('lang_chips_k')}</div><div class="lcs">{lang_chips}</div></div>
  <p class="honest">{L('honest')}</p>
  <div class="sig">{L('sig')}</div>
  {ps}""", 1.72)

    close = (f'<div class="closebox"><div class="ck">{L("close_k")}</div><ol>'
             + "".join(f"<li>{x}</li>" for x in L("close")) + "</ol></div>")
    if ai.get("no_offer"):
        # тихая задняя обложка: знак и девиз, без оффера, QR и номера
        back = f"""
  {close}
  <div class="bk-brand"><div class="b08">08</div><div class="bbe">{L('be')}</div></div>"""
    else:
        back = f"""
  {close}
  <div class="act"><span class="act-n">&nbsp;</span><span class="act-t">{L('offer_l')}</span></div>
  <div class="offerbox">
    <div class="pf">{offer_pf}</div>
    <div class="sub">{L('offer_sub')}</div>
  </div>
  <div class="bk-qr"><img src="data:image/png;base64,{qr}" alt="Scan to message Kirill on WhatsApp">
    <div><div class="t1">{L('contact_t')}</div><div class="t2">{L('contact_s')}</div></div></div>"""
    p8 = (f"""
  <div class="rail">{v['name']} &middot; 08</div>
  {back}
  {'' if ai.get('no_offer') else f'<div class="bk-be">{L("be")}</div>'}
  <div class="bk-foot">{'hello@zeroeight.app &middot; www.zeroeight.app' if ai.get('no_offer') else L('contacts')}<br>Kirill &middot; {ai['date']}</div>""", 1.12)
    return [p1, p2, p3, p4, p5, p6, p7, p8]


def _p(page, n, v):
    html, z = page
    side = "recto" if n % 2 == 1 else "verso"
    extra = " cover" if n == 1 else (" back" if n == 8 else "")
    folio = "" if n in (1, 8) else f'<div class="folio">{n} &middot; {v["short"]} &times; 08</div>'
    return f'<div class="pg {side}{extra}"><div class="in" style="zoom:{z}">{html}</div>{folio}</div>'


def _single(page):
    """один лист A5: обложка или задняя обложка в PDF разворотами, без пустой половины"""
    return f'<div class="sheet single">{page}</div>'


def _blank():
    return '<div class="pg blank"></div>'


def _sheet(left, right, print_mode=False):
    return f'<div class="sheet{" print" if print_mode else ""}">{left}{right}</div>'


def build(v, ai, mode):
    P = pages(v, ai)
    pg = {i + 1: _p(h, i + 1, v) for i, h in enumerate(P)}
    head = gl.HEAD.replace("__TITLE__", f"{v['name']} &times; 08 &middot; booklet") \
                  .replace("</head>", g4.EXTRA_CSS + BOOK_CSS + "</head>")
    if mode == "read":
        # как книга на столе: обложка, три разворота, задняя обложка
        sheets = [_single(pg[1]), _sheet(pg[2], pg[3]), _sheet(pg[4], pg[5]),
                  _sheet(pg[6], pg[7]), _single(pg[8])]
    else:
        # спуск полос для двух листов A4, дуплекс по короткой стороне
        sheets = [_sheet(pg[8], pg[1], True), _sheet(pg[2], pg[7], True),
                  _sheet(pg[6], pg[3], True), _sheet(pg[4], pg[5], True)]
    html = head + "\n".join(sheets) + "\n</body></html>"
    errs = _leaks.check(html, dict(v, slug=v.get("slug", "")))
    if errs:
        raise SystemExit("!! в книжке данные другого места:\n   " + "\n   ".join(errs))
    # запрещённые слова (lint.py): все правила — стоп; P.S. в книжке разрешён, цена — только с show_price
    errs = _lint.errors(html, ps_ok=True, money_ok=bool(ai.get("show_price")))
    if errs:
        raise SystemExit("!! в книжке запрещённое:\n   " + "\n   ".join(errs))
    return html


def _pdf_mixed(slug, v, ai, suf):
    """read-PDF из трёх частей разного размера (A5 + A4 landscape + A5), склейка pypdf.
    Нет pypdf -> обычный landscape-PDF с одиночными листами слева."""
    try:
        import pypdf
    except ImportError:
        return None
    P = pages(v, ai)
    pg = {i + 1: _p(h, i + 1, v) for i, h in enumerate(P)}
    head = gl.HEAD.replace("__TITLE__", f"{v['name']} &times; 08 &middot; booklet") \
                  .replace("</head>", g4.EXTRA_CSS + BOOK_CSS + "</head>")
    a5 = "<style>@page{size:148.5mm 210mm;margin:0;} .sheet{width:148.5mm;}</style>"
    parts = [(head + a5 + _sheet(pg[1], "") + "</body></html>", "cover"),
             (head + "\n".join([_sheet(pg[2], pg[3]), _sheet(pg[4], pg[5]), _sheet(pg[6], pg[7])]) + "</body></html>", "spreads"),
             (head + a5 + _sheet(pg[8], "") + "</body></html>", "back")]
    w = pypdf.PdfWriter()
    for html, nm in parts:
        hp = os.path.join(HERE, f"{slug}-booklet-{nm}.html"); pp = os.path.join(HERE, f"{slug}-booklet-{nm}.pdf")
        open(hp, "w", encoding="utf-8").write(html)
        g4._print_pdf(hp, pp)
        for page in pypdf.PdfReader(pp).pages:
            w.add_page(page)
        os.remove(hp); os.remove(pp)
    out = os.path.join(PDF_DIR, f"08-{slug}-booklet-read{suf}.pdf")
    with open(out, "wb") as f:
        w.write(f)
    return out


def render(slug):
    g4.gate(slug)
    v = g4.find_venue(slug)
    if not v:
        sys.exit(f"нет места {slug} в VENUES_V5")
    ai = g4.AI_CHECKS.get(slug)
    if not ai:
        sys.exit(f"нет ИИ-проверки для {slug}")
    suf = "-SAMPLE" if ai.get("sample") else ""
    os.makedirs(PDF_DIR, exist_ok=True)
    for mode in ("read", "print"):
        g4.guard_new(os.path.join(PDF_DIR, f"08-{slug}-booklet-{mode}{suf}.pdf"))
    for mode in ("read", "print"):
        build(v, ai, mode)      # все проверки (leaks, lint) до первой печати: упало — ни одного PDF
    out = {}
    mixed = _pdf_mixed(slug, v, ai, suf)
    for mode in (("print",) if mixed else ("read", "print")):
        html_path = os.path.join(PDF_DIR, f"08-{slug}-booklet-{mode}{suf}.html")   # HTML рядом со своим PDF
        pdf_path = os.path.join(PDF_DIR, f"08-{slug}-booklet-{mode}{suf}.pdf")
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(build(v, ai, mode))
        g4._print_pdf(html_path, pdf_path)
        n = len(re.findall(rb"/Type\s*/Page[^s]", open(pdf_path, "rb").read()))
        print(f"{slug:22s} {mode:5s} {n}pp  ->  {pdf_path}")
        out[mode] = pdf_path
    if mixed:
        # html разворотов для fit.js
        open(os.path.join(PDF_DIR, f"08-{slug}-booklet-read{suf}.html"), "w", encoding="utf-8").write(build(v, ai, "read"))
        n = len(pypdf_pages(mixed))
        print(f"{slug:22s} read  {n}pp  ->  {mixed}")
        out["read"] = mixed
    return out


def pypdf_pages(path):
    import pypdf
    return pypdf.PdfReader(path).pages


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit("укажи slug. Готовые проверки: " + ", ".join(g4.AI_CHECKS))
    for s in args:
        render(s)
