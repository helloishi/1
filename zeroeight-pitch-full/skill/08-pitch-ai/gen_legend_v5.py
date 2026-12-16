#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_legend_v5.py — «LEGEND-open» v5.1 для «08».

⚠️ ГЛАВНОЕ ПРАВИЛО ПРИ ДОБАВЛЕНИИ МЕСТА (v7.8, 2026-09-06):
  У КАЖДОГО места в VENUES_V5 обязателен ключ "kind" — тип бизнеса:
  food / stay / salon / fitness / shop / service / venue (таблица KINDS ниже).
  Мы питчим и отелям, и барам, и кофейням, и салонам: вопросы у всех общие
  (они про отношения с местом), а ЧИПСЫ И ТЕГИ — нет. Каждый раз проверять
  вручную, что варианты ответов звучат естественно именно для этого места:
  reason_chips · quiet_chips · love_chips · router_chips · first_chips · dyk.
  Полный чек-лист — скилл 08-pitch-kind (~/.claude/skills/08-pitch-kind/).
  И НИКОГДА не запускать этот файл без аргументов: перезапишет все PDF.

v5.1 (правки владельца 2026-08-13):
  · НИ ОДНОГО длинного тире (&mdash;) в тексте — главный «ИИ-след»
  · шрифты сменены с трендовых на классические: EB Garamond + Source Sans 3
  · верхняя строка «For ____, the owner» убрана (владельца не знаем)
  · серые заливки заменены на стипл — экономия тонера
  · веса линий снижены: 3px→2px, 2px→1.5px, 1px хвост
  · полоса 01-04 переписана на ценность, 03 = карточка/чек/смс-ссылка
  · мультитул: идеи+тренды / знания команды / отзывы + подписчики в соцсетях
  · убраны: абзац «It is £19.99 because…», строка «I'll come back on ___»,
    второе предложение P.S.
  · H1 без намёка на то, что владелец чего-то не делает

ЧЕСТНОСТЬ: каждая цитата, блюдо, улица и способ «как узнали» — только из
реальных Google-отзывов места. Не находишь — слот выпадает, выдумывать нельзя.
"""
import os, re, subprocess, sys

OUT_DIR = os.path.expanduser("~/zeroeight-main")
PDF_DIR = os.path.expanduser("~/Downloads")

QR = "iVBORw0KGgoAAAANSUhEUgAAAXIAAAFyCAAAAADNTw7VAAADl0lEQVR42u3aQW7DMAwEwPz/0+0HgsLUrmSnmT0GkG2OcqGo148czgsBcuSCHLkgRy7IkSMX5MgFOXJBjlyQI0cuyJELcuSCHDlyQY5ckCMX5MgFOXLkghy5IEcuEfmrkn1ve7f27yffVhty5MiRI0eOHDly5MiRI7+AsNDiBjAdwORb2i7IkSNHjhw5cuTIkSNHjnyVLSmz3bTPYdq1IUeOHDly5MiRI0eOHDnyTyPvjIfP1oYcOXLkyJEjR44cOXLkyJ9CPv/oNipy5MiRI0eOHDly5MiRI/8M8vbafYcAyai67YIcOXLkyJEjR44cOXLkyFfb7fnY95m/dWpDjhw5cuTIkSNHjhw5cuSr5O0kA+Co3Q6a+1LlyJEjR44cOXLkyJEjR458y6fe36BfXTs/6kCOHDly5MiRI0eOHDly5HvI5x84f0rS5ifvbX89cuTIkSNHjhw5cuTIkSNvNvzJp3aOEtrD6H1jaeTIkSNHjhw5cuTIkSNHfg7/6trOted9T0aOHDly5MiRI0eOHDly5HeQXy2zzZYcNCRt/sIK5MiRI0eOHDly5MiRI0c+evSJcW57u5J3JHUgR44cOXLkyJEjR44cOfLVhn8+sG2v7Vx23seLHDly5MiRI0eOHDly5MhXG/4TBXfeloygNx56IEeOHDly5MiRI0eOHDny1Sa2Ms6dD3uTg4Fk4H34jAU5cuTIkSNHjhw5cuTIv4Y8GSO3B8BzmE7rn2wccuTIkSNHjhw5cuTIkSN/ckmdgjsHCKU/B3LkyJEjR44cOXLkyJEjj1vw0kg22K4n1YEcOXLkyJEjR44cOXLkyHPy5OryPsrk4vW+IwfkyJEjR44cOXLkyJEjR35HkuvMHejOFm5s+JEjR44cOXLkyJEjR478C8lflSSUncvOycXr0igdOXLkyJEjR44cOXLkyJEXG/Sra+fD3vnGzetoHyAgR44cOXLkyJEjR44cOfJVtg5Wpy0/e1yBHDly5MiRI0eOHDly5Mj/F3nSeHdGxp3akCNHjhw5cuTIkSNHjhz5veTJMHrf8LjzXuTIkSNHjhw5cuTIkSNHnpO313ba8n1/mAc0/MiRI0eOHDly5MiRI0f+NeSd9jhpwTvbNd+G5G+HHDly5MiRI0eOHDly5MjlZJAjRy7IkQty5IIcOXJBjlyQIxfkyAU5cuSCHLkgRy7IkSMX5MgFOXJBjlyQI0cuyJELcuTyNr9NoA78IGlE9AAAAABJRU5ErkJggg=="

# демо-QR внутри макета карточки на стр.2: заведомо НЕ рабочая ссылка,
# кодирует текст-заглушку. Если кто-то всё же отсканирует, увидит понятную
# фразу, а не ошибку 404. v3, ECC-M, зона тишины 4 модуля вшита в PNG.
QRDEMO = "iVBORw0KGgoAAAANSUhEUgAAAXIAAAFyAQAAAADAX2ykAAABrElEQVR42u2bW4rDMAxFRbMALylbz5KygIAnsSXZLvNT6DBIHH+YNL1fPVy97Er9aB2CHj169OjRo/+SXnRtVfZze17fWz1F2tbX3vQv+Wyh/1+98m3wakc7A+24hwS+Qfk+NnWW9SiXNNztnRobvhn49tBcb75HUU/DNw9fexobfDPl3/vpmiutSv7NwHetn5eN+jk+37lj8qw7yq3pW37PkHyPX3B30k+43onPCeqr1hVZLdWo2kfic474bFWzPnVjW+lMfA5dX3npXHSz0KwbfEPzLepVG12JzTd8cAnf0HwXm3rPNGI2+Td0/rU2tydc8fnzY2zic4L6eS6jZsOW4W74hu6P1L/l8s2tewr+jc13GkI7ZNfQH8Xne9kL968XXswnc+RfsYGknSQtdoZv8PjcAnKPyorbPL2Tf6P3R1PXuy3H/cslLPhGnW/05UG6G/aSJXDDN3Z8rnagP/P16SV8o/e/010rmz+/x3H4Ruc7LlG284W+eRMM3wz+1Uq6+Pkv9XOu/HsUv5VD/5uqfrar7Tqf1CE0/VGW/pf/36FHjx49evR/r/8BunO8hEde7pYAAAAASUVORK5CYII="

# ─────────────────────────────────────────────────────────────────────────────
HEAD = """<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>__TITLE__</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=IBM+Plex+Mono:wght@400;500;600;700&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<style>
  :root{
    --ink:#0a0a0a; --mute:#4f4f4f;
    /* три веса линий, каждый тоньше прежнего: меньше тонера */
    --w3:2px;    /* самый тяжёлый объект страницы, один на страницу */
    --w2:1.5px;  /* обычные блоки */
    --w1:1px;    /* волосяная */
    --serif:'EB Garamond',Georgia,'Times New Roman',serif;
    --sans:'Source Sans 3',-apple-system,'Segoe UI',Arial,sans-serif;
    --mono:'IBM Plex Mono',ui-monospace,monospace;
    /* стипл вместо серых заливок: та же читаемость, втрое меньше тонера */
    --stip: radial-gradient(#b8b8b8 0.55px, transparent 0.68px);
    --stipbg: 4.5px 4.5px;
    /* совсем лёгкий стипл: помечает блок как отдельный объект, но тише шапок.
       Точки реже и бледнее, поэтому на ксероксе почти не проявляется. */
    --stiplite: radial-gradient(#cfcfcf 0.5px, transparent 0.62px);
  }
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#dcdcdc;color:var(--ink);font-family:var(--sans);font-weight:400;
       line-height:1.48;-webkit-font-smoothing:antialiased;font-size:10.8px;}
  b{font-weight:700;}
  /* нижнее поле 12мм, а не 8: у многих офисных лазерников непечатаемая полоса
     снизу 10-15мм, а там теперь стоит единственный призыв к действию */
  .page{width:210mm;min-height:297mm;margin:14px auto;background:#fff;
        padding:11mm 13mm 12mm;box-shadow:0 4px 22px rgba(0,0,0,.18);
        position:relative;display:flex;flex-direction:column;}
  .mark{border-bottom:var(--w2) solid var(--ink);padding:0 1px;font-weight:600;}
  .fill{background-image:var(--stip);background-size:var(--stipbg);
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}

  .act{display:flex;align-items:baseline;gap:3mm;margin:2.2mm 0 1.3mm;}
  .act-n{font-family:var(--serif);font-style:italic;font-weight:500;font-size:20px;line-height:1;}
  .act-t{font-family:var(--mono);font-size:8.8px;line-height:1;text-transform:uppercase;
         letter-spacing:.13em;color:var(--mute);}

  /* ── PAGE 1 ─────────────────────────────────────────────────────────────── */
  .rail{border-bottom:var(--w1) solid var(--ink);padding-bottom:2mm;
        font-family:var(--mono);font-size:8.8px;text-transform:uppercase;
        letter-spacing:.09em;color:var(--mute);}

  .bigq{font-family:var(--serif);font-style:italic;font-weight:500;font-size:32px;
        line-height:1.1;letter-spacing:-.005em;color:var(--ink);max-width:164mm;
        margin-top:5.6mm;text-indent:-.4em;}
  .attrib{font-family:var(--mono);font-size:8.8px;text-transform:uppercase;
          letter-spacing:.11em;color:var(--mute);margin-top:3.6mm;padding-top:2mm;
          display:inline-block;border-top:var(--w1) solid var(--ink);min-width:22mm;}
  .open{font-size:10.8px;line-height:1.5;color:#111;max-width:158mm;margin-top:2.6mm;}
  h1{font-family:var(--serif);font-weight:500;font-size:31px;line-height:1.12;
     letter-spacing:-.005em;max-width:152mm;margin:6mm 0 0;}
  .bridge{font-family:var(--mono);font-size:8.8px;font-weight:600;letter-spacing:.06em;
          color:var(--ink);margin:4.4mm 0 3.6mm;}

  /* ── the 01-04 strip ────────────────────────────────────────────────────── */
  /* верхний отступ держит клиренс для номерных тегов (.c4 .n, top:-3.2mm):
     раньше его давал .bridge над полосой, теперь полоса стоит сразу под абзацем */
  .rail4{display:grid;grid-template-columns:repeat(4,1fr);
         border-top:var(--w2) solid var(--ink);border-bottom:var(--w1) solid var(--ink);
         margin:5.4mm 0 3.2mm;break-inside:avoid;}

  /* ── v7: WHAT A QUESTION CAN DO (стр.1, консилиум 2026-09-04) ──────────────
     Гроссбух «вопрос → что возвращается». Рамка тихая w2 (w3 остаётся у hero).
     Кавычек и курсива нет: они зарезервированы за настоящими отзывами в hero. */
  .b23eq{display:flex;align-items:center;justify-content:center;gap:2.6mm;
        margin:2.4mm 0 1mm;font-family:var(--mono);}
  .b23tok{border:var(--w1) solid var(--ink);padding:.9mm 2.4mm;font-size:8px;letter-spacing:.06em;}
  .b23tok.dash{border-style:dashed;}
  .b23tok .rn{font-family:var(--serif);font-style:italic;font-weight:600;font-size:10px;
        margin-right:1.4mm;}
  .b23op{font-size:10.5px;font-weight:700;}
  .qled{border:var(--w2) solid var(--ink);break-inside:avoid;}
  .qhead{display:grid;grid-template-columns:1fr 6mm 58mm;column-gap:2mm;
        padding:1mm 2.6mm .8mm;border-bottom:var(--w1) solid var(--ink);}
  .qhead div{font-family:var(--mono);font-size:7.4px;font-weight:600;letter-spacing:.1em;
        text-transform:uppercase;color:var(--mute);}
  .qrow2{display:grid;grid-template-columns:1fr 6mm 58mm;column-gap:2mm;align-items:center;
        padding:.75mm 2.6mm;border-top:1px dotted #999;}
  .qrow2:nth-of-type(2){border-top:none;}
  .qwt{font-family:var(--serif);font-weight:600;font-size:11.2px;line-height:1.1;}
  .qwd{font-size:8.6px;line-height:1.24;color:#333;margin-top:.4mm;}
  .qscr{border:var(--w1) solid #777;border-radius:2mm;background:#fff;padding:1.05mm 2mm .95mm;}
  .qsq{font-family:var(--serif);font-weight:500;font-size:9px;line-height:1.12;margin-bottom:.7mm;}
  .qflow{font-family:var(--mono);font-size:8px;line-height:1.4;color:#161616;margin-top:.6mm;
        text-align:center;letter-spacing:.02em;}
  .qflow b{font-weight:700;}
  .qsub{display:block;text-transform:none;font-weight:400;letter-spacing:.02em;color:#777;margin-top:.3mm;}
  /* v7.3: единственная нарисованная стрелка страницы: петля «опрос учится»:
     ответы и понедельничная записка возвращаются в вопросы следующей недели */
  .qtie{position:relative;min-height:6mm;}
  .qtie::before,.qtie::after{content:"";position:absolute;left:calc(50% - .9mm);width:0;height:0;
        border-top:1mm solid transparent;border-bottom:1mm solid transparent;}
  .qtie::before{top:calc(50% - 2.3mm);border-left:1.6mm solid var(--ink);}
  .qtie::after{top:calc(50% + .3mm);border-right:1.6mm solid var(--ink);}
  .qflowwrap{position:relative;padding-bottom:5.4mm;}
  .qloop{position:absolute;left:47mm;width:89mm;bottom:.6mm;height:2.4mm;
        border:1px dotted #999;border-top:none;}
  .qloop::before{content:"";position:absolute;left:-1.05mm;top:-1.5mm;width:0;height:0;
        border-left:1mm solid transparent;border-right:1mm solid transparent;
        border-bottom:1.5mm solid var(--ink);}
  .qloop-lbl{position:absolute;left:50%;bottom:-1.2mm;transform:translateX(-50%);
        background:#fff;padding:0 2mm;white-space:nowrap;
        font-family:var(--mono);font-size:6.5px;letter-spacing:.04em;color:var(--mute);}
  .qrow{display:grid;grid-template-columns:24mm 52mm 6mm 1fr;column-gap:2.4mm;
        align-items:start;padding:1.4mm 2.6mm;border-top:1px dotted #999;}
  .qrow:first-child{border-top:none;}
  .qrow .qlab{font-family:var(--mono);font-weight:700;font-size:8.2px;text-transform:uppercase;
        letter-spacing:.12em;padding-top:.8mm;}
  .qrow .qq{font-family:var(--serif);font-weight:500;font-size:12px;line-height:1.2;}
  .qrow .hlink{min-height:6mm;}
  .qrow .qback{font-size:9.4px;line-height:1.32;color:#161616;padding-top:.4mm;}
  .qchips{font-family:var(--mono);font-size:7.6px;letter-spacing:0;margin-top:1mm;}
  .qrow.duo{border-top:var(--w1) solid var(--ink);}
  .qrow.duo .qq{font-size:11px;}
  .qgo2{position:relative;min-height:6mm;}
  .qgo2::before,.qgo2::after{content:"";position:absolute;left:calc(50% - 1.1mm);width:0;height:0;
        border-top:1.1mm solid transparent;border-bottom:1.1mm solid transparent;}
  .qgo2::before{top:calc(50% - 2.6mm);border-left:1.8mm solid var(--ink);}
  .qgo2::after{top:calc(50% + .4mm);border-right:1.8mm solid var(--ink);}
  .qcap{font-family:var(--mono);font-size:8px;line-height:1.4;color:var(--mute);margin-top:1.2mm;}

  /* ── v7: две дорожки демо-опроса на стр.2 (позитивная первая) ───────────── */
  .r2b{display:grid;grid-template-columns:40mm 5mm 1fr 5mm 1fr;align-items:stretch;}
  .fork2{display:grid;grid-template-columns:1fr 4mm 1fr 6.5mm 1fr 4mm 1fr;align-items:stretch;}
  .fork2 .vsep{border-left:1px dotted #999;margin:1mm 3mm 1mm 3.2mm;}
  .fr2 .bar{left:25%;right:25%;}
  .fr2 .stem{top:-.6mm;height:2.8mm;}
  .fr2 .d{height:3.4mm;}
  .fr2 .d1x{border-left:1.2px dashed var(--ink);}
  .fr2 .d2x{width:1.8mm;border-left:1.2px dashed var(--ink);border-right:1.2px dashed var(--ink);}
  .fr2 .d2x::after{left:calc(50% - 1.05mm);}
  .jr2 .r{height:3.4mm;}
  .jr2 .r1x{border-left:1.2px dashed var(--ink);}
  .jr2 .r2x{width:1.8mm;border-left:1.2px dashed var(--ink);border-right:1.2px dashed var(--ink);}
  .jr2 .bar{top:3.4mm;}
  .jr2 .stem{top:3.4mm;}
  .pathrow{display:grid;grid-template-columns:1fr 6.5mm 1fr;margin-top:1.1mm;}
  .pathrow .pathhead:first-child{text-align:left;padding-left:7mm;}
  .pathrow .pathhead:last-child{text-align:right;padding-right:7mm;}
  .pathhead{font-family:var(--mono);font-size:7.8px;font-weight:700;letter-spacing:.11em;
        text-transform:uppercase;text-align:center;margin:.8mm 0 .5mm;}
  .pathhead.pb{color:var(--mute);}
  /* стр.2 v7: моки мельче, экранов стало больше */
  .mphone .mq{font-size:8.6px;margin-bottom:.7mm;}
  .msp{flex:1;}
  .mcenter .mq{margin-top:0;}
  .mphone .mbtn{font-size:7px;padding:.5mm 1.2mm;margin-bottom:.45mm;}
  .mphone .why{font-size:6.7px;line-height:1.32;color:#555;max-width:92%;margin-left:auto;margin-right:auto;}
  .mphone .msub{font-size:6.7px;line-height:1.32;text-align:center;max-width:94%;margin-left:auto;margin-right:auto;}
  .m2{padding:1.4mm 2mm .9mm;}
  .fork2 .mcap{text-align:center;min-height:2.5mm;}
  .footgrid .mcap{min-height:3mm;}

  /* ── v7: дашборд в одну строку ──────────────────────────────────────────── */
  .dwin.slim .dline{font-family:var(--mono);font-size:8.2px;letter-spacing:.02em;color:#161616;
        padding:.9mm 2.4mm;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 1.8mm;}
  .dwin.slim .dline .dlh2{font-weight:700;letter-spacing:.11em;}
  .dwin.slim .dline .sep{color:#999;}

  /* ── v7: мультитул сжат до двух строк (переехал со стр.1) ───────────────── */
  .multi2{font-size:8.2px;line-height:1.3;color:#161616;margin-top:.9mm;
        padding-top:1mm;border-top:1px dotted #999;}
  .multi2 .m2k{font-family:var(--mono);font-weight:700;font-size:8px;letter-spacing:.11em;
        text-transform:uppercase;}
  .happyline{font-family:var(--mono);font-size:7.8px;letter-spacing:.02em;color:#161616;
        text-align:center;margin-top:1mm;}
  .multi2 .mu{text-decoration:underline;text-underline-offset:1.5px;text-decoration-thickness:.6px;}
  .c4{position:relative;padding:4.8mm 4mm 2.5mm 4mm;}
  .c4 + .c4{border-left:var(--w1) solid var(--ink);}
  /* v6.5: номера-кружочки вместо квадратов (решение Кира: дружелюбнее) */
  .c4 .n{position:absolute;top:-3.6mm;left:4mm;background:#fff;
         border:var(--w2) solid var(--ink);width:6.2mm;height:6.2mm;border-radius:50%;
         display:flex;align-items:center;justify-content:center;
         font-family:var(--mono);font-weight:700;font-size:8.6px;line-height:1;}
  .c4 .q{font-family:var(--mono);font-size:8.6px;font-weight:600;letter-spacing:.12em;
         text-transform:uppercase;color:var(--ink);margin-bottom:1.5mm;
         text-decoration:underline;text-underline-offset:1.6px;text-decoration-thickness:.7px;}
  .c4 .a{font-family:var(--serif);font-weight:500;font-size:12.2px;line-height:1.22;color:#111;}
  .c4 .a.big{font-size:14px;line-height:1.18;}
  .c4 .a.sm{font-size:10.9px;line-height:1.22;}
  .c4 + .c4::after{content:"";position:absolute;left:-1px;bottom:-2mm;height:2mm;
                   border-left:var(--w1) solid var(--ink);}

  /* ── review hero: heaviest object on page 1 ─────────────────────────────── */
  .hero{border-top:var(--w2) solid var(--ink);border-bottom:var(--w1) solid var(--ink);padding:3.4mm 1mm;break-inside:avoid;}
  .hero .lede{font-size:10.6px;line-height:1.44;margin-bottom:2.8mm;}
  .rrow{display:grid;grid-template-columns:34% 66%;border-top:var(--w1) solid var(--ink);}
  .rrow:first-of-type{border-top:var(--w2) solid var(--ink);}
  .rrow .th{font-weight:600;font-size:10.2px;line-height:1.3;padding:3.5px 6px;}
  .rrow .td{padding:3.5px 0 4.5px 8px;}
  .rrow .qq{font-family:var(--serif);font-style:italic;font-size:12px;line-height:1.28;display:block;}
  .rrow .pl{font-size:10.2px;line-height:1.34;display:block;margin-top:1px;}

  .cannot{border-left:var(--w3) solid var(--ink);padding-left:4.6mm;margin-top:3.6mm;
          font-family:var(--serif);font-size:12.6px;line-height:1.34;color:#1e1e1e;max-width:160mm;}
  .p3{font-size:10.6px;line-height:1.46;max-width:162mm;}
  /* «рецепт для этого места»: что именно опрос мог бы выяснить здесь.
     Только вопросы, никогда не утверждения о результате. Поле необязательное:
     нет данных из отзывов -> блок не печатается, общая фраза остаётся как была. */
  /* нижней линейки нет: стипл сам закрывает блок, двойная обводка была лишней */
  .asks{border-top:var(--w2) solid var(--ink);
        margin-top:2mm;padding:1.4mm 2.4mm;break-inside:avoid;
        background-image:var(--stiplite);background-size:6.5px 6.5px;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .asks .ah{font-family:var(--mono);font-size:8.6px;font-weight:600;letter-spacing:.11em;
            text-transform:uppercase;color:var(--ink);margin-bottom:1.4mm;}
  /* слепое пятно: боль называем АБСТРАКТНО, через форму его же отзывов.
     Никогда не утверждение о качестве места, где мы не были. */
  .asks .ag{font-family:var(--serif);font-weight:500;font-size:12.4px;line-height:1.22;
            max-width:158mm;margin-bottom:2mm;}
  .asks ol{list-style:none;counter-reset:a;display:grid;gap:0 5mm;}
  .asks li{counter-increment:a;position:relative;padding-left:5.6mm;
           font-family:var(--serif);font-weight:500;font-size:11.4px;line-height:1.26;color:#111;}
  .asks li::before{content:counter(a);position:absolute;left:0;top:.2mm;line-height:1;
                   font-family:var(--mono);font-weight:700;font-size:8.6px;
                   border:var(--w1) solid var(--ink);padding:.4mm 1.2mm;}
  .asks .af{font-size:9.6px;line-height:1.34;color:var(--mute);margin-top:2.2mm;}

  /* атрибуция Google: мелко, приглушённо, никогда не рядом с ценой и не болдом.
     Живёт на стр.2 рядом с атрибуцией CMA: обе внешние ссылки в одном месте. */
  .attn{font-size:8.6px;line-height:1.36;color:var(--mute);max-width:164mm;margin-top:1.8mm;}
  .attn b{font-weight:700;color:var(--ink);}
  .attn2{display:block;margin-top:1.4mm;color:var(--mute);}
  .attn2 b{font-weight:700;color:var(--ink);}
  /* CTA стр.1, рамка + мини-QR: главное действие обязано быть самым
     заметным низом страницы, а сканировать проще, чем набирать номер.
     QR 12.5мм (модуль ~0.34мм, с вшитой зоной тишины), читается с руки. */
  .sigbox{margin-top:auto;border:var(--w2) solid var(--ink);padding:1.6mm 2.4mm;
          display:flex;align-items:center;gap:3.5mm;}
  .sigbox .st{flex:1;}
  .sigbox .st1{font-family:var(--mono);font-weight:700;font-size:10.6px;letter-spacing:.01em;}
  .sigbox .st2{font-family:var(--mono);font-size:8.6px;color:var(--mute);margin-top:1mm;line-height:1.4;}
  .sigbox img{width:12.5mm;height:12.5mm;display:block;}

  /* ── PAGE 2 ─────────────────────────────────────────────────────────────── */
  .masthead{border-top:var(--w2) solid var(--ink);border-bottom:var(--w1) solid var(--ink);
            padding:.6mm 0;text-align:center;font-family:var(--serif);font-weight:500;font-size:18px;}
  h2.hl{font-family:var(--serif);font-weight:500;font-size:17.5px;line-height:1.14;margin-bottom:1mm;}
  /* v6.2: gift стал двухстрочным (пути 3-6 вопросов), строка чуть плотнее */
  .gift{font-size:9.6px;line-height:1.18;}

  .smat{background-image:var(--stip);background-size:var(--stipbg);padding:1mm;margin-top:.8mm;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .scard{background:#fff;border:var(--w1) solid var(--ink);padding:1.6mm 2.2mm;}
  .badgerow{display:flex;align-items:baseline;gap:3mm;margin-bottom:1mm;}
  .badge{border:var(--w2) solid var(--ink);padding:.7mm 2mm;white-space:nowrap;
         font-family:var(--mono);font-weight:700;font-size:10.4px;line-height:1;letter-spacing:.04em;}
  .badgesub{font-size:9px;line-height:1.3;margin-bottom:1mm;}
  .stab{font-family:var(--mono);font-size:8.4px;text-transform:uppercase;letter-spacing:.06em;
        color:var(--mute);text-align:right;margin-left:auto;white-space:nowrap;}

  .r1{display:grid;grid-template-columns:46mm 6mm 1fr;align-items:stretch;}
  .bx{border:var(--w2) solid var(--ink);background:#fff;padding:1.2mm 2mm;}
  .lbl{font-family:var(--mono);font-weight:700;font-size:8.6px;text-transform:uppercase;
       letter-spacing:.1em;display:block;margin-bottom:.8mm;}
  .bd{font-size:9.4px;line-height:1.34;}
  .nid{font-family:var(--mono);font-size:8px;font-weight:700;border:var(--w2) solid var(--ink);
       padding:0 4.5px;margin-right:5px;}
  .qt{font-weight:600;font-size:10px;}
  .chips{font-family:var(--mono);font-size:8.6px;color:#222;margin-top:1.2mm;}
  .bx .why{font-family:var(--mono);font-size:8px;letter-spacing:.02em;color:var(--mute);
           margin-top:.7mm;}
  .note{font-family:var(--mono);font-size:8.4px;color:var(--mute);float:right;}

  /* connectors: CSS triangles only, never a font glyph.
     Между экранами не линия со стрелкой, а одиночный шеврон по центру зазора,
     как в карусели онбординга: тише и аккуратнее */
  .hlink{position:relative;}
  .hlink::after{content:"";position:absolute;left:calc(50% - 1.1mm);top:50%;width:0;height:0;
                border-top:1.4mm solid transparent;border-bottom:1.4mm solid transparent;
                border-left:2.2mm solid var(--ink);transform:translateY(-1.4mm);}
  .forkrail{position:relative;height:5.4mm;}
  .forkrail .stem{position:absolute;left:50%;top:0;height:2.2mm;border-left:var(--w2) solid var(--ink);}
  .forkrail .bar{position:absolute;top:2.2mm;left:calc((100% - 8mm)/6);right:calc((100% - 8mm)/6);
                 border-top:var(--w2) solid var(--ink);}
  .forkrail .d{position:absolute;top:2.2mm;height:2.2mm;border-left:var(--w2) solid var(--ink);
               transform:translateX(-.75px);}
  .forkrail .d::after{content:"";position:absolute;left:-1.05mm;bottom:-2mm;width:0;height:0;
                      border-left:1.05mm solid transparent;border-right:1.05mm solid transparent;
                      border-top:2mm solid var(--ink);}
  .d1{left:calc((100% - 8mm)/6);} .d2{left:50%;} .d3{left:calc(100% - (100% - 8mm)/6);}
  .joinrail{position:relative;height:5.4mm;}
  .joinrail .r{position:absolute;top:0;height:2.2mm;border-left:var(--w2) solid var(--ink);
               transform:translateX(-.75px);}
  .joinrail .bar{position:absolute;top:2.2mm;left:calc((100% - 8mm)/6);right:calc((100% - 8mm)/6);
                 border-top:var(--w2) solid var(--ink);}
  .joinrail .stem{position:absolute;left:50%;top:2.2mm;height:2mm;border-left:var(--w2) solid var(--ink);}
  .joinrail .stem::after{content:"";position:absolute;left:-1.05mm;bottom:-2mm;width:0;height:0;
                         border-left:1.05mm solid transparent;border-right:1.05mm solid transparent;
                         border-top:2mm solid var(--ink);}
  .drop{position:relative;height:4mm;}
  /* последняя стрелка вниз стоит прямо под колонкой вопросов, а не по центру
     всей карточки: иначе она уезжает влево и спина 1-2-3 ломается.
     48мм = 42мм макета карточки + 6мм зазора, дальше центр остатка. */
  .drop.qdrop{height:3.2mm;}
  /* стрелка вниз стоит под ТРЕТЬИМ телефоном: 55мм = карточка 40 + три зазора
     по 5, телефоны делят остаток на три, центр третьего = 2.5 ширины */
  .drop.qdrop .stem{left:calc(55mm + (100% - 55mm)/3*2.5);}
  .drop .stem{position:absolute;left:50%;top:0;height:1.8mm;border-left:var(--w2) solid var(--ink);}
  .drop .stem::after{content:"";position:absolute;left:-1.05mm;bottom:-2mm;width:0;height:0;
                     border-left:1.05mm solid transparent;border-right:1.05mm solid transparent;
                     border-top:2mm solid var(--ink);}

  .lanes{display:grid;column-gap:4mm;}
  .lane{border:var(--w2) dashed var(--ink);background:#fff;padding:1.3mm 2mm;}
  .lane .lh{font-family:var(--mono);font-size:8.2px;text-transform:uppercase;letter-spacing:.05em;
            display:inline-block;border-bottom:var(--w2) solid var(--ink);padding-bottom:.5mm;
            margin-bottom:1.1mm;min-width:9mm;}
  .lane .lq{font-weight:600;font-size:9.6px;line-height:1.28;}

  /* макеты живой карточки и последнего экрана: единственные скруглённые объекты
     в документе, потому что изображают физический предмет со стола и экран
     телефона, а не блок вёрстки. Никаких длинных тире в комментариях: HTML-код
     страницы проверяется на mdash целиком, вместе со стилями. */
  /* семь колонок: карточка, стрелка, и ТРИ вертикальных телефона со стрелками
     между ними. Все три вопроса показаны как экраны, одинаковой ширины и
     высоты, как настоящие телефоны. */
  .r2{display:grid;grid-template-columns:40mm 5mm 1fr 5mm 1fr 5mm 1fr;align-items:stretch;}
  .mockcol{display:flex;flex-direction:column;}
  .mlbl{font-family:var(--mono);font-size:7.3px;font-weight:600;letter-spacing:.09em;
        text-transform:uppercase;color:var(--mute);margin-bottom:1mm;}
  /* бумажная карточка: стипл = «крем» бумаги, живёт только РАМКОЙ вокруг белой
     панели с текстом (иначе точки печатаются сквозь буквы и зону тишины QR);
     сдвинутая тень-кант читается как физический край предмета на столе */
  .mock{border:var(--w1) solid #777;border-radius:2.8mm;padding:1.8mm;
        background-color:#fff;background-image:var(--stiplite);background-size:6.5px 6.5px;
        box-shadow:0.6mm 0.6mm 0 #aaa;
        display:flex;flex-direction:column;flex:1;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .minner{background:#fff;padding:1.6mm 2mm 1.4mm;display:flex;flex-direction:column;flex:1;}
  .mock .mr{border-top:1px solid #999;margin-bottom:2mm;}
  .mock .mq{font-family:var(--serif);font-weight:600;font-size:12.2px;line-height:1.12;margin-bottom:1.2mm;}
  .mock .mt{font-size:7.8px;line-height:1.3;color:#333;margin-bottom:1mm;}
  /* QR и строка под ним по центру карточки, как на настоящей настольной карточке;
     сверху у QR воздух, чтобы он не прилипал к подводке */
  .mock img{width:10mm;height:10mm;margin:1.2mm auto 1mm;display:block;}
  .mock .ms{font-weight:700;font-size:8.6px;margin-bottom:.9mm;text-align:center;}
  /* подпись внутри макетов: голос самой карточки (sans-капитель), НЕ моно,
     иначе читается как ещё одна аннотация схемы */
  .mock .mf{font-family:var(--sans);font-size:8px;letter-spacing:.08em;text-transform:uppercase;
            color:#666;margin-top:auto;border-top:1px solid #bbb;padding-top:1.1mm;
            text-align:center;}
  /* экран телефона: чисто-белый (не бумага), радиус больше, вместо нижней
     линейки стоит «home indicator», как на настоящем экране */
  .m2{background-image:none;border-radius:4mm;box-shadow:none;padding:2.2mm 2.6mm 1.6mm;}
  .m2 .mq{font-size:12px;margin-bottom:1.8mm;}
  .mhome{width:8mm;height:1mm;border-radius:.5mm;background:var(--ink);margin:auto auto 0;
         -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  /* все объекты ряда одной высоты (карточка и три телефона), поэтому стрелки
     идут строго по вертикальному центру ряда: экран за экраном, как в флоу */
  .mcap{font-family:var(--mono);font-size:7.3px;line-height:1.38;color:var(--mute);margin-top:1.3mm;}
  /* «кнопки» на экране-финале: пилюли, как в настоящем интерфейсе */
  .mbtn{border:var(--w1) solid var(--ink);border-radius:4mm;background:#fff;text-align:center;
        font-weight:700;font-size:8.6px;line-height:1.2;padding:1.2mm 2mm;margin-bottom:1.4mm;}
  .mbtn.ghost{border-color:#999;color:#444;font-weight:600;}
  /* вертикальные телефоны с вопросами: тот же язык, что финальный экран m2,
     кнопки-ответы столбиком, как в настоящем интерфейсе */
  .mphone{padding:1.8mm 2.4mm 1.2mm;display:flex;flex-direction:column;flex:1;}
  /* внутри экрана всё по центру, как в настоящем интерфейсе */
  .mphone .mq{font-size:11.5px;margin-bottom:1.3mm;text-align:center;}
  .mphone .mbtn{margin-bottom:.8mm;font-weight:600;padding:.8mm 1.5mm;font-size:8.8px;}
  .mphone .why{font-family:var(--mono);font-size:8px;letter-spacing:.02em;
               color:var(--mute);margin-top:.6mm;margin-bottom:1.2mm;text-align:center;}
  /* строка под кнопкой: что экран спросит дальше на этом пути */
  .mphone .msub{font-family:var(--mono);font-size:8px;line-height:1.5;color:#161616;
                margin:.2mm 0 1.2mm;text-align:center;}
  /* «динамик» сверху экрана вместо линейки: мгновенно читается как телефон */
  .mphone .mr{border:none;background:#c9c9c9;width:7mm;height:.9mm;border-radius:.45mm;
              margin:0 auto 1.8mm;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  /* поле свободного ответа на экране 4 */
  .minput{border:var(--w1) solid #aaa;border-radius:1.8mm;padding:1mm 1.6mm;
          color:#888;font-size:8.4px;text-align:left;margin-bottom:1mm;}
  /* мелкие пилюли-ответы внутри msub: призрачные, тише главных кнопок */
  .pill{display:inline-block;border:var(--w1) solid #999;border-radius:2.5mm;
        padding:0 1.6mm .1mm;margin:.1mm 1px .1mm 0;line-height:1.3;color:#333;}
  /* подписи под объектами ряда одной минимальной высоты, чтобы все четыре
     предмета (карточка и три телефона) стояли одинаково высокими */
  .r2 .mcap{min-height:8.5mm;}
  .r2 .mlbl{text-align:center;}
  .r2 .mcap,.footgrid .mcap{text-align:center;}
  .footgrid .mcap{min-height:6mm;}

  .midfork{border:var(--w2) solid var(--ink);background:#fff;padding:1.3mm 2mm;}
  .midfork .halves{display:grid;grid-template-columns:1fr 1fr;margin-top:1.2mm;}
  .midfork .half{padding-right:3mm;}
  .midfork .half + .half{border-left:var(--w2) dashed var(--ink);padding-left:3mm;padding-right:0;}

  /* v6.3: нижний ряд без собственного короба, продолжает сетку экранов.
     Меньше вложенных рамок, страница дышит */
  .foot{margin-top:1.6mm;}
  .foothead{font-family:var(--mono);font-weight:600;font-size:8.6px;text-transform:uppercase;
            letter-spacing:.09em;color:var(--mute);border-bottom:var(--w1) solid var(--ink);
            padding-bottom:1mm;margin-bottom:1.3mm;}
  /* идея «можно оставить/убрать» жива, но скобка больше не съедает шапку */
  .foothead .fh2{float:right;font-weight:400;text-transform:none;font-size:7.8px;
                 letter-spacing:.04em;}
  /* три экрана низа со стрелками-шевронами между ними, как в верхнем ряду */
  .footgrid{display:grid;grid-template-columns:1fr 5mm 1fr 5mm 1fr;}
  /* v6.2: дашборд отдельным блоком, «окно браузера» на экране компьютера.
     Слоты «__» честные: цифры не выдуманы, начнут считаться с первой недели */
  .dwin{border:var(--w2) solid var(--ink);margin-top:1.1mm;background:#fff;break-inside:avoid;}
  .dwin .dbar{display:flex;align-items:center;gap:1mm;padding:.5mm 2.2mm;
              border-bottom:var(--w2) solid var(--ink);
              background-image:var(--stiplite);background-size:6.5px 6.5px;
              -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .dwin .ddot{width:1.6mm;height:1.6mm;border-radius:50%;border:1.2px solid var(--ink);
              background:#fff;flex:none;}
  .dwin .durl{font-family:var(--mono);font-size:8px;letter-spacing:.05em;color:#161616;
              border:1px solid #999;border-radius:2mm;padding:.2mm 2.4mm;margin-left:1.2mm;
              background:#fff;}
  .dwin .dlive{font-family:var(--mono);font-size:7.8px;font-weight:700;letter-spacing:.09em;
               text-transform:uppercase;margin-left:auto;}
  .dwin .dbody{padding:1.2mm 2.2mm 1.2mm;}
  /* v6.3.2: полоска недели = ряд стат-пилюль, тот же язык, что пилюля-адрес.
     Слоты __ с пунктирным низом: «цифра появится», честность как дизайн */
  .dwin .dl{font-family:var(--mono);font-size:8.2px;line-height:1.3;color:#161616;
            display:flex;align-items:center;gap:1.6mm;flex-wrap:nowrap;}
  .dwin .dlh{font-weight:700;letter-spacing:.06em;flex:none;}
  .dwin .stat{border:1px solid #999;border-radius:2mm;padding:.35mm 2mm;
              white-space:nowrap;background:#fff;}
  .dwin .dls{margin-left:auto;color:var(--mute);font-size:7.8px;white-space:nowrap;}
  .slot{display:inline-block;min-width:3.4mm;text-align:center;
        border-bottom:1px dotted #767676;line-height:1.1;}
  /* v6.4: плитки -> ряды-списки «что вы получаете»: метка слева, перечисление
     через точки, справа темп (day one / every week / every month / one tap).
     Ссылки с подчёркиванием и кнопки в языке .mbtn: владелец видит СКРИН
     продукта с действиями, а не абзацы про продукт */
  .dwin .drows{margin-top:1mm;border-bottom:1px dotted #999;}
  .dwin .drow{display:flex;align-items:baseline;gap:1.8mm;padding:1.05mm 2.2mm;
              border-top:1px dotted #999;}
  .dwin .dlab{flex:0 0 28.5mm;font-family:var(--mono);font-weight:700;font-size:8.2px;
              text-transform:uppercase;letter-spacing:.12em;white-space:nowrap;}
  .dwin .dtx{font-size:8.8px;line-height:1.3;color:#161616;}
  .dwin .sep{color:#999;}  /* разделители-точки в тон пунктирной сетки: пункты читаются отдельнее */
  .dwin .dlink{text-decoration:underline;text-underline-offset:1.5px;
               text-decoration-thickness:.6px;}
  .dwin .dbtn{display:inline-block;border:var(--w1) solid var(--ink);border-radius:4mm;
              background:#fff;font-family:var(--mono);font-weight:700;font-size:8px;
              letter-spacing:.04em;padding:.45mm 2.6mm .55mm;}
  .dwin .dbtn+.dbtn{margin-left:1.6mm;}
  .dwin .df{font-family:var(--mono);font-size:8.2px;line-height:1.4;color:#161616;
            margin-top:1mm;}
  .trustline{border-top:var(--w2) solid var(--ink);margin-top:1.4mm;padding-top:1.2mm;
             font-size:9.6px;line-height:1.4;}

  .caption{font-family:var(--serif);font-style:italic;font-size:11.6px;line-height:1.36;
           color:#242424;margin-top:2.4mm;}
  .caption .ch{font-weight:600;}

  .tools{border:var(--w2) solid var(--ink);margin-top:2.4mm;break-inside:avoid;}
  .tools .th2{font-family:var(--mono);font-weight:700;font-size:8.8px;text-transform:uppercase;
              letter-spacing:.13em;color:var(--ink);padding:1.5mm 3mm;margin-bottom:0;
              border-bottom:var(--w2) solid var(--ink);
              background-image:var(--stip);background-size:var(--stipbg);
              -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  /* три равные панели, разделённые сплошными хребтами во всю внутреннюю высоту */
  /* v6.2: средняя панель (команда) шире и подробнее, крайние уже и короче */
  .tools .grid{display:grid;grid-template-columns:1fr 1.55fr 1fr;padding:0;}
  .tools .tool{display:flex;flex-direction:column;padding:2.4mm 3mm;}
  .tools .tool + .tool{border-left:var(--w2) solid var(--ink);}
  .tools .tk{font-family:var(--mono);font-size:8.6px;font-weight:600;letter-spacing:.11em;
             text-transform:uppercase;color:var(--ink);margin-bottom:1.6mm;
             align-self:flex-start;padding-bottom:.7mm;
             border-bottom:var(--w1) solid var(--ink);}
  /* с тремя колонками все лиды одним голосом: крупный serif в узкой колонке
     переносился бы на три строки и ломал ровный верх плиты */
  .tools .lead{display:block;font-weight:700;font-size:10.2px;line-height:1.22;margin-bottom:1mm;}
  .tools .tb{font-size:9.6px;line-height:1.32;color:#161616;}
  /* чип-строки прижаты к низу, чтобы обе пунктирные линейки встали на одну высоту */
  /* v6.4.5: 7.6px без трекинга, чтобы [ patterns ] [ numbers ] [ trends ]
     влезали в одну строку узкой панели */
  .tools .tc{font-family:var(--mono);font-size:7.6px;letter-spacing:0;color:#161616;
             margin-top:auto;padding-top:1.4mm;
             border-top:var(--w1) dotted var(--ink);}

  .offerwrap{display:flex;gap:4mm;align-items:stretch;margin-top:.9mm;}
  .offerbox{flex:1;border:var(--w2) solid var(--ink);padding:1mm 3.2mm;
            background-image:var(--stip);background-size:5px 5px;
            -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .offerbox .ol{font-family:var(--mono);font-weight:600;font-size:8.4px;text-transform:uppercase;
                letter-spacing:.12em;color:var(--mute);margin-bottom:1.6mm;}
  .offerbox .pf{font-family:var(--serif);font-weight:600;font-size:17px;line-height:1.16;}
  /* v6.3: пунктир точками, как разделители плиток дашборда: один язык линий */
  .offerbox .sub{font-size:9.8px;line-height:1.36;border-top:1px dotted #999;
                 margin-top:2.2mm;padding-top:2.2mm;}
  .qrbox{width:28mm;border:var(--w2) solid var(--ink);background:#fff;display:flex;
         flex-direction:column;align-items:center;justify-content:center;padding:1.4mm;text-align:center;
         background-image:var(--stiplite);background-size:6.5px 6.5px;
         -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .qrbox .qls{font-weight:400;}
  /* 21мм, а не 18: в PNG теперь вшита зона тишины 4 модуля (37x37 вместо 29x29),
     поэтому картинку надо подрасти, чтобы модуль не стал мельче прежнего */
  .qrbox img{width:21mm;height:21mm;display:block;}
  .qrbox .ql{font-family:var(--mono);font-size:7.8px;font-weight:700;line-height:1.32;
             white-space:nowrap;margin-top:1.2mm;}

  .cta{font-family:var(--mono);font-size:9.6px;margin-top:.9mm;line-height:1.4;}
  .cta b{font-weight:700;}
  .cta .ctas{font-size:8.8px;line-height:1.4;color:var(--mute);}
  .contacts{border-top:1px dotted #999;margin-top:1mm;padding-top:.8mm;
            font-family:var(--mono);font-size:9.6px;}
  /* margin-top мал намеренно: .ps печатается редко (только когда Кир реально
     был в месте), но когда печатается, должен помещаться без перелива */
  .ps{font-family:var(--serif);font-style:italic;font-size:11.6px;line-height:1.3;color:#242424;
      margin-top:1.6mm;}
  .ps .sg{font-family:var(--mono);font-style:normal;font-size:9.4px;}

  @media print{
    body{background:#fff;}
    .page{margin:0;box-shadow:none;width:auto;min-height:auto;height:297mm;}
    .hero,.rail4,.tools,.scard,.smat,.offerbox,.qrbox,.lane,.lanes,.forkrail,.joinrail,
    .midfork,.foot,.r1,.rrow{break-inside:avoid;}
    .act{break-after:avoid;}
    .fill,.smat,.foot,.offerbox{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
    .pbreak{break-before:page;height:0;}
    @page{size:A4;margin:0;}
  }
</style></head><body>
"""


def _rows(v):
    out = []
    for theme, quote, plain in v["themes"]:
        q = f'<span class="qq">&ldquo;{quote}&rdquo;</span>' if quote else ""
        out.append(f'<div class="rrow"><div class="th fill">{theme}</div>'
                   f'<div class="td">{q}<span class="pl">{plain}</span></div></div>')
    return "\n    ".join(out)


def _lanes(v):
    n = len(v["lanes"])
    cells = []
    for i, (head, q, chips) in enumerate(v["lanes"]):
        L = "ABC"[i]
        cells.append(f'<div class="lane"><span class="lh">Path {L} &middot; {head}</span>'
                     f'<div class="lq">2{L.lower()} &middot; {q}</div>'
                     f'<div class="chips">{chips}</div></div>')
    return f"repeat({n},1fr)", n, "\n      ".join(cells)


def _rail(n, kind):
    if n == 3:
        pos = ['class="%s d1"', 'class="%s d2"', 'class="%s d3"']
    else:
        pos = ['class="%s" style="left:calc((100%% - 4mm)/4)"',
               'class="%s" style="left:calc(100%% - (100%% - 4mm)/4)"']
    tag = "d" if kind == "forkrail" else "r"
    spans = "".join("<span " + (p % tag) + "></span>" for p in pos)
    if kind == "forkrail":
        return f'<div class="forkrail"><span class="stem"></span><span class="bar"></span>{spans}</div>'
    return f'<div class="joinrail">{spans}<span class="bar"></span><span class="stem"></span></div>'


# ── v7.8: ТИП БИЗНЕСА (2026-09-06, правило Кира) ──────────────────────────────
# Питчим отелям, барам, кофейням, ресторанам, салонам, студиям, магазинам.
# Вопросы блока III и демо-опроса почти все универсальны — они про отношения,
# а не про продукт. А вот ЧИПСЫ/ТЕГИ (варианты ответов) и три строки пояснений
# привязаны к типу места. Раньше они были захардкожены под еду, и барбершоп
# получал чип «the taste changed» — это и чинит таблица KINDS.
# ПРАВИЛО: у каждого места в словаре ОБЯЗАТЕЛЕН ключ "kind" из списка ниже.
# Точечно переопределяется per-venue: reason_chips, quiet_chips, love_chips,
# why_line, lapse_line, lapse_q, extra_q, extra_chip, visit_word, q1, dyk.
KINDS = {
 "food": {   # кафе, рестораны, бары, винные, пекарни, деликатесы
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I always stop in on my way home"],
  "quiet": ["nothing at all", "something about the food", "how busy it was"],
  "love":   ["the food", "the atmosphere", "all of it"],
  "why": "Regulars who love you, someone passing, someone who just moved nearby: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a changed route, a price that crept up, an early close, an atmosphere that changed, a taste that slipped.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "a drink", "something from the specials"],
  "visit": "visit",
  "bestq": "What was the best moment of your visit?",
  "q1": "What did you have today?",
  "dyk": "Did you know we deliver?",
  "staff": "the menu, the specials, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or your menu (even a discount or an offer)",
  "qr": "a QR on the receipt",
  "end": "The visit ends, the connection doesn&rsquo;t.",
 },
 "stay": {   # отели, апарт-отели, гостевые дома
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I stay here whenever I&rsquo;m in town"],
  "quiet": ["nothing at all", "the bathroom", "the noise"],
  "love":   ["the room", "the welcome", "all of it"],
  "why": "Business trips, holidays, family visits: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a rate that crept up, a room facing the road, a trip that did not come up, a breakfast that ended early.",
  "lapse_h": "Why someone does not book again.",
  "lapse_q": "What would make you book us again next time you&rsquo;re here?",
  "extra_q": "What would make your next stay here even nicer?",
  "extra_chip": ["a room upgrade", "the breakfast", "a late check-out"],
  "visit": "stay",
  "bestq": "What was the best moment of your stay?",
  "q1": "What brings you to town?",
  "dyk": "Did you know we hold bags after check-out?",
  "staff": "the rooms, what&rsquo;s nearby, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or your next stay (even a discount or an offer)",
  "qr": "a QR on the room card",
  "end": "The stay ends, the connection doesn&rsquo;t.",
 },
 "salon": {  # барбершопы, маникюр, бьюти, парикмахерские
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I always come to the same person"],
  "quiet": ["nothing at all", "the result", "the wait"],
  "love":   ["the result", "the welcome", "all of it"],
  "why": "New faces, regulars who always book you, someone who just moved nearby: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a slot that never fits, a price that crept up, a favourite who moved on, a wait that ran long, an atmosphere that changed.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a new style", "a new colour", "something I&rsquo;ve not tried"],
  "visit": "visit",
  "bestq": "What was the best moment of your visit?",
  "q1": "What did you come in for today?",
  "dyk": "Did you know we take late bookings?",
  "staff": "what you offer, aftercare, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or a rebooking (even a discount or an offer)",
  "qr": "a QR at the mirror",
  "end": "The visit ends, the connection doesn&rsquo;t.",
 },
 "barber": {  # барбершопы: стрижка, борода, бритьё
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I always come to the same barber"],
  "quiet": ["nothing at all", "the cut", "the wait"],
  "love":   ["the cut", "the welcome", "all of it"],
  "why": "New faces, regulars of years, someone who just moved nearby: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a slot that never fits, a price that crept up, a barber who moved on, a wait that ran long, an atmosphere that changed.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a hot towel shave", "a beard trim", "something I&rsquo;ve not tried"],
  "visit": "visit",
  "bestq": "What was the best moment of your visit?",
  "q1": "What did you come in for today?",
  "dyk": "Did you know we take walk-ins?",
  "staff": "what you offer, aftercare, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or a rebooking (even a discount or an offer)",
  "qr": "a QR at the mirror",
  "end": "The visit ends, the connection doesn&rsquo;t.",
 },
 "fitness": {  # йога, пилатес, залы, студии
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I come for one teacher"],
  "quiet": ["nothing at all", "the class time", "the changing room"],
  "love":   ["the teaching", "the atmosphere", "all of it"],
  "why": "First-timers, regulars, someone back after a break: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a class time that stopped fitting, a busy month, a small injury, a teacher who moved on, a term that got busy.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a new class", "a workshop", "a one-to-one session"],
  "visit": "visit",
  "bestq": "What was the best moment of the class?",
  "q1": "Which class did you take today?",
  "dyk": "Did you know we run beginner classes?",
  "staff": "the timetable, injuries to watch, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or your timetable (even a class pass or an offer)",
  "qr": "a QR on the timetable",
  "end": "The class ends, the connection doesn&rsquo;t.",
 },
 "shop": {   # магазины, грингросеры, книжные, винные лавки
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I came in for one thing"],
  "quiet": ["nothing at all", "what I couldn&rsquo;t find", "the queue"],
  "love":   ["what you stock", "the welcome", "all of it"],
  "why": "The weekly shop, a quick top-up, someone in to browse: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a changed route, a price that crept up, an early close, one thing never in stock, a queue that got long.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What should we stock up on for the weekend?",
  "extra_chip": ["a weekend treat", "a bigger pack", "something new to try"],
  "visit": "visit",
  "bestq": "What was the best moment of your visit?",
  "q1": "What did you come in for today?",
  "dyk": "Did you know we take orders?",
  "staff": "what you stock, what sells out, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or what&rsquo;s new on the shelf (even a discount or an offer)",
  "qr": "a QR on the receipt",
  "end": "The visit ends, the connection doesn&rsquo;t.",
 },
 "service": {  # мастерские, интерьеры, ремонт, профессиональные услуги
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I saw your work next door"],
  "quiet": ["nothing at all", "the tidy-up", "the timing"],
  "love":   ["the work", "the advice", "all of it"],
  "why": "A first enquiry, a neighbour&rsquo;s recommendation, someone back for more: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a quote that felt high, a reply that came slowly, timing that slipped, a job that got put off for later.",
  "lapse_h": "Why someone does not call again.",
  "lapse_q": "What would make you call us first next time?",
  "extra_q": "What else would you happily have us do for you?",
  "extra_chip": ["another job for us", "some advice first", "a smaller job"],
  "visit": "job",
  "bestq": "What was the best part of the job?",
  "q1": "What did we do for you?",
  "dyk": "Did you know we give free quotes?",
  "staff": "what you offer, safety on site, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or a quote for the next job (even a discount or an offer)",
  "qr": "a QR on the invoice",
  "end": "The job ends, the connection doesn&rsquo;t.",
 },
 "theatre": {  # театры и концертные залы: билет, места, программа
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I came for tonight&rsquo;s act"],
  "quiet": ["nothing at all", "the seats", "the bar queue"],
  "love":   ["the show", "the atmosphere", "all of it"],
  "why": "Here for one act, a season regular, a birthday group: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a night that never suits, a price that crept up, nothing on that tempted them, a last train home.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["better seats", "food before the show", "a members&rsquo; evening"],
  "visit": "visit",
  "bestq": "What was the best moment of the night?",
  "q1": "What did you come to see?",
  "dyk": "Did you know we host private events?",
  "staff": "the programme, the bar, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or what&rsquo;s on next (even a discount or an offer)",
  "qr": "a QR on the ticket",
  "end": "The night ends, the connection doesn&rsquo;t.",
 },
 "club": {  # клубы, бары с программой, площадки для вечеринок
  "reason": ["just walked past", "a friend told me", "found you online or on maps", "I came for tonight&rsquo;s line-up"],
  "quiet": ["nothing at all", "the bar queue", "the sound"],
  "love":   ["the night", "the crowd", "all of it"],
  "why": "Regulars of the room, a first-timer, someone visiting the area: how each of them found you, and why they chose you.",
  "lapse": "The reasons are usually small and everyday: a night that never suits, a price that crept up, nothing on that tempted them, a last train home.",
  "lapse_h": "Why someone stops coming, or comes less often.",
  "lapse_q": "What would help you drop in sooner next time?",
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a table", "food before", "a members&rsquo; night"],
  "visit": "night",
  "bestq": "What was the best moment of the night?",
  "q1": "What brought you down tonight?",
  "dyk": "Did you know we host private events?",
  "staff": "what&rsquo;s on, the bar, what&rsquo;s new, anything at all",
  "lastcap": "the goodbye screen is yours: a follow, a thank-you, or what&rsquo;s on next (even a discount or an offer)",
  "qr": "a QR at the bar",
  "end": "The night ends, the connection doesn&rsquo;t.",
 },
}


# ── ПРАВИЛО «НЕТ ЧУЖИХ СЛОВ» (Кир, 2026-09-06) ───────────────────────────────
# Персональный питч проверяем на артефакты из другой отрасли: в кофейне не
# говорим про волосы, в барбершопе не говорим про качество напитка. Здесь
# перечислены слова, которых в тексте ЭТОГО типа быть не должно. Проверяются
# только строки, которые пишем МЫ (таблица KINDS и per-venue переопределения).
# Живые цитаты гостей не трогаем: гость вправе упомянуть что угодно.
FOREIGN = {
 "food":    ["hair", "haircut", "barber", "salon", "manicure", "nail", "class",
             "timetable", "room upgrade", "check-out", "invoice", "ticket", "shelf"],
 "stay":    ["hair", "haircut", "barber", "manicure", "nail", "class", "timetable",
             "invoice", "ticket", "shelf", "till"],
 "salon":   ["coffee", "dish", "menu", "taste", "meal", "drink", "class",
             "timetable", "invoice", "ticket", "shelf", "check-out"],
 "barber":  ["coffee", "dish", "menu", "taste", "meal", "drink", "manicure",
             "nail", "colour", "class", "invoice", "ticket", "shelf", "check-out"],
 "fitness": ["hair", "haircut", "barber", "manicure", "nail", "dish", "menu",
             "taste", "meal", "invoice", "ticket", "shelf", "check-out"],
 "shop":    ["hair", "haircut", "barber", "manicure", "nail", "class",
             "timetable", "ticket", "check-out"],
 "service": ["hair", "haircut", "barber", "manicure", "nail", "dish", "menu",
             "taste", "meal", "class", "timetable", "ticket", "shelf"],
 "theatre": ["hair", "haircut", "barber", "manicure", "nail", "class",
             "timetable", "invoice", "check-out", "shelf"],
 "club":    ["hair", "haircut", "barber", "manicure", "nail", "class",
             "timetable", "invoice", "check-out", "shelf"],
}

# поля, которые пишем мы: их и проверяем
LINT_FIELDS = ("reason", "quiet", "love", "why", "lapse", "lapse_h", "lapse_q",
               "extra_q", "extra_chip", "bestq", "q1", "dyk", "staff", "lastcap",
               "qr", "end")
LINT_OVERRIDES = ("reason_chips", "quiet_chips", "love_chips", "why_line",
                  "lapse_line", "lapse_h", "lapse_q", "extra_q", "extra_chip",
                  "best_q", "q1", "dyk", "dyk_cap", "staff_topics", "last_cap",
                  "qr_place", "end_line", "router_chips", "first_chips")


def foreign_words(v):
    """Возвращает список ('поле', 'чужое слово') для одного места."""
    kind = v.get("kind")
    if kind not in FOREIGN:
        return []
    # Форточка для правды: если чужое слово ПОДТВЕРЖДЕНО отзывами этого места
    # (барбершоп, который правда варит кофе), кладём его в "kind_ok".
    allowed = set(w.lower() for w in v.get("kind_ok", []))
    bad, seen = [], set()
    K = KINDS[kind]
    pairs = [(f, K[f]) for f in LINT_FIELDS]
    pairs += [(f, v[f]) for f in LINT_OVERRIDES if v.get(f)]
    for field, val in pairs:
        text = " ".join(val) if isinstance(val, list) else str(val)
        low = re.sub(r"&[a-z]+;", "'", text.lower())
        for w in FOREIGN[kind]:
            if w in allowed:
                continue
            if re.search(r"\b%s" % re.escape(w), low) and (field, w) not in seen:
                seen.add((field, w))
                bad.append((field, w))
    return bad


def _kind(v):
    """Тип места. Ключа нет -> угадываем по слову guests/clients, чтобы ни один
    из уже собранных словарей не сломался. Для НОВЫХ мест kind обязателен."""
    k = v.get("kind")
    if k in KINDS:
        return KINDS[k]
    if k:
        raise SystemExit("!! %s: неизвестный kind %r. Допустимые: %s"
                         % (v.get("slug"), k, ", ".join(sorted(KINDS))))
    # Ключа нет: угадываем, но ГРОМКО. Без kind студия, магазин или мастерская
    # получат текст салона («результат», «уход после», «QR у зеркала»).
    guess = "food" if v.get("guests") == "guests" else "salon"
    sys.stderr.write("!! %-28s без \"kind\" -> печатаю как %s. Поставь тип!\n"
                     % (v.get("slug", "?"), guess))
    return KINDS[guess]


def build_v5(v):
    G, Gs = v["guests"], v["guest"]
    GU = Gs.upper()
    # примеры тем для раунда знаний: у еды меню и спешлы, у услуг своё
    # (v6.2: перечень живёт в панели «Inside your door» на стр.1, строчными)
    # аллергены в КОМАНДНЫХ раундах — осознанное решение Кира (2026-08-25,
    # запрошено дважды): знание аллергенов командой = забота о гостях.
    # В гостевых опросах и asks-идеях аллергенов по-прежнему НЕТ.
    staff_topics = v.get("staff_topics") or _kind(v)["staff"]
    # Демо-опрос на стр.2 = шесть экранов телефона: три вопроса, шаги 4-5 и
    # прощальный экран. Вопрос 2 универсально ценный (сарафан + слова гостей),
    # ветвление объясняет подпись под ним. Данные lanes у всех мест сохранены
    # целиком — в живом опросе используются все ветки.
    # ответы вопроса 1 столбиком, как кнопки настоящего экрана
    router_btns = "".join(f'<div class="mbtn">{m}</div>'
                          for m in re.findall(r"\[\s*(.*?)\s*\]", v["router_chips"]))
    # вопрос экрана 1 можно переопределить ключом q1: дефолт подходит еде,
    # кафе и салонам («I had a manicure»); отелям и магазинам пишем своё
    # (отель: «What was your visit: a stay, an event, or the restaurant?»)
    K = _kind(v)
    q1 = v.get("q1") or K["q1"]
    # подпись под прощальным экраном: у еды упоминаем меню, у услуг нейтрально
    last_cap = v.get("last_cap") or _kind(v)["lastcap"]
    # варианты «как узнали» на экране 3: тихим списком через запятую, без рамок,
    # иначе длинные ответы ломаются на кривые двухстрочные пилюли
    first_list = ", ".join(re.findall(r"\[\s*(.*?)\s*\]", v["first_chips"]))
    # подпись под экраном 5: слот можно занять и промо-вопросом. Примеры в
    # кавычках = образцы, не утверждения о месте (мы не знаем про их доставку)
    # v6.3: «Did you know ...?» = сам экран 5 опроса, с кнопками. Своё для
    # каждого места, когда отзывы что-то подсказали (доставка, кейтеринг,
    # игры по пятницам, брони). Поле dyk нет -> общий пример по категории.
    # Всегда подано как пример, не как факт: ничего о месте не утверждаем.
    # dyk_cap переопределяем per-venue, когда dyk грунтован реальным отзывом:
    # общий "an example: delivery, ..." звучал бы как список ДОГАДОК рядом с
    # УЖЕ подтверждённым фактом (Lane Eight, 2026-08-25, espresso tonic).
    dyk = v.get("dyk") or K["dyk"]
    dyk_cap = v.get("dyk_cap") or (
               "an example: delivery, Friday board games, catering, party bookings, anything at all"
               if G == "guests" else
               "an example: late bookings, gift cards, a new service, anything at all")

    # ── v7.7: блок III = шесть категорий знаний (материал Кира 2026-09-05:
    # повод / деньги рядом / отток / трение / молчаливые / связь) ─────────────
    reason_list = v.get("reason_chips") or K["reason"]
    reason_chips = " ".join(f'<span class="pill">{c}</span>' for c in reason_list)
    # чипы ряда «тихие говорят» — под тип места: у еды «вкус изменился»,
    # у салона «результат», у отеля «номер», у магазина «не нашёл»
    quiet_list = v.get("quiet_chips") or K["quiet"]
    quiet_chips = " ".join(f'<span class="pill">{c}</span>' for c in quiet_list)
    why_line = v.get("why_line") or K["why"]
    lapse_line = v.get("lapse_line") or K["lapse"]
    lapse_q = v.get("lapse_q") or K["lapse_q"]
    lapse_h = v.get("lapse_h") or K["lapse_h"]
    extra_q = v.get("extra_q") or K["extra_q"]
    extra_list = v.get("extra_chip") or K["extra_chip"]
    if isinstance(extra_list, str):
        extra_list = [extra_list]
    extra_chip = " ".join(f'<span class="pill">{c}</span>' for c in extra_list)
    visit_word = v.get("visit_word") or K["visit"]
    best_q = v.get("best_q") or K["bestq"]
    qr_place = v.get("qr_place") or K["qr"]
    end_line = v.get("end_line") or K["end"]

    # v7.1: кнопки экрана «And what did you love most?» (путь хорошего дня)
    love_list = v.get("love_chips") or K["love"]
    love_btns = "".join(f'<div class="mbtn">{m}</div>' for m in love_list)

    count = (" " + v["count_sentence"]) if v.get("count_sentence") else ""
    # лид печатаем только когда есть честный счётчик; иначе он дублирует заголовок акта
    lede = (f'<p class="lede">I read the last {v["n_reviews"]} reviews of {v["name"]}.{count} '
            f'Here&rsquo;s what comes up again and again:</p>'
            if v.get("n_reviews") else "")

    # «Рецепт для этого места»: 2-4 конкретные вещи, которые опрос мог бы здесь
    # выяснить, выведенные из дыр в РЕАЛЬНЫХ отзывах. Всегда вопросы, никогда
    # утверждения о результате. Поля нет -> печатается прежняя общая фраза,
    # поэтому все уже собранные места не ломаются.
    # Печатаем ОДНО наблюдение-«слепое пятно» (2026-08-18, решение владельца):
    # пронумерованные вопросы дублировали демо на стр.2 и перегружали стр.1.
    # Поле asks в словарях мест сохраняется как заготовка настоящих вопросов.
    if v.get("gap"):
        cannot = (f'<div class="asks"><div class="ah">One thing I noticed in your reviews</div>'
                  f'<div class="ag" style="margin-bottom:0">{v["gap"]}</div></div>')
    else:
        cannot = (f'<p class="cannot">That took me about an hour, from your public reviews, '
                  f'and it&rsquo;s yours to keep either way. But two things your reviews can&rsquo;t '
                  f'tell either of us: what first brought people in, and what the quiet ones think '
                  f'but never write. Those are the {G} I&rsquo;d like to ask for you. Tell me '
                  f'what you&rsquo;d most like to know, and I&rsquo;ll build a question around it the same day.</p>')

    # P.S. печатаем ТОЛЬКО когда Кир реально был в месте — иначе абзац
    # выпадает целиком, ничего не подставляем взамен и не выдумываем визит.
    ps_block = (f'<p class="ps">P.S. {v["ps"]} &nbsp;<span class="sg">&middot;&nbsp;Kir, zero eight</span></p>'
                if v.get("ps") else "")

    head = HEAD.replace("__TITLE__", f"{v['name']} &times; 08")
    body = f"""
<div class="page">
  <div class="rail">{v['name']} &middot; {v['kicker']} &middot; 08 &middot; page 1 of 2</div>

  <div class="bigq">&ldquo;{v['hook']}&rdquo;</div>
  <div class="attrib">&middot;&nbsp; A Google review for {v['name']}</div>

  <p class="open">I&rsquo;m <b>Kir</b>, and <b>08</b> is my service: it turns every visit into insight you can use, and every Monday into a one-minute note: what your {G} love, what they wish for, what to try. I read every review before I came in.</p>

  <div class="act"><span class="act-n">II</span><span class="act-t">what your {G} say most often</span></div>
  <div class="hero">
    {lede}{_rows(v)}
  </div>

  <div class="b23eq"><span class="b23tok"><span class="rn">II</span>your reviews</span><span class="b23op">+</span><span class="b23tok dash">a 15-second survey</span><span class="b23op">=</span><span class="b23tok"><span class="rn">III</span>what we understand</span></div>
  <div class="act"><span class="act-n">III</span><span class="act-t">what the answers turn into &middot; five examples</span></div>
  <div class="qled">
    <div class="qhead"><div>what it becomes for your business</div><div></div><div>the question<span class="qsub">yours come from your own reviews</span></div></div>
    <div class="qrow2"><div><div class="qwt">Why they choose you today.</div>
      <div class="qwd">{why_line}</div></div>
      <div class="qtie"></div>
      <div class="qscr"><div class="qsq">What brought you in today?</div><div class="qchips">{reason_chips}</div></div></div>
    <div class="qrow2"><div><div class="qwt">What else you could offer your {G}.</div>
      <div class="qwd">What to add, what to polish, and something new worth trying.</div></div>
      <div class="qtie"></div>
      <div class="qscr"><div class="qsq">{extra_q}</div><div class="qchips">{extra_chip}</div></div></div>
    <div class="qrow2"><div><div class="qwt">{lapse_h}</div>
      <div class="qwd">{lapse_line}</div></div>
      <div class="qtie"></div>
      <div class="qscr"><div class="qsq">{lapse_q}</div><div class="qchips"><span class="pill">write a word or two&hellip;</span></div></div></div>
    <div class="qrow2"><div><div class="qwt">The quiet ones talk.</div>
      <div class="qwd">Not everyone says it out loud; here it takes one tap. Every answer is a wish heard while they are still with you, and something new you learn.</div></div>
      <div class="qtie"></div>
      <div class="qscr"><div class="qsq">Anything you didn&rsquo;t quite love? We would really like to know.</div><div class="qchips">{quiet_chips}</div></div></div>
    <div class="qrow2"><div><div class="qwt">{end_line}</div>
      <div class="qwd">The last screen belongs to you: a follow, a small thank-you code or bonus, a photo worth sharing.</div></div>
      <div class="qtie"></div>
      <div class="qscr"><div class="qsq">Thank you. You make {v['short']} better.</div><div class="qchips"><span class="pill">Follow {v['short']} on Instagram</span></div></div></div>
  </div>
  <div class="qflowwrap"><div class="qflow">[ your reviews ] &rarr; [ this week&rsquo;s questions ] &rarr; [ fifteen-second answers ] &rarr; <b>the patterns</b> &rarr; your Monday note &middot; keep, change, try</div>
  <div class="qloop"><span class="qloop-lbl">the questions learn from every answer &middot; and from you</span></div></div>

  <div class="rail4">
    <div class="c4 fill"><span class="n">01</span><div class="q">What you get</div><div class="a big">Busier weeks. New faces finding you on Google, regulars coming back sooner, and {G} who bring their friends.</div></div>
    <div class="c4"><span class="n">02</span><div class="q">How it works</div><div class="a">Your {G} answer questions: a card {v['card_place']}, a link in your Instagram, or {qr_place}.</div></div>
    <div class="c4"><span class="n">03</span><div class="q">What it costs</div><div class="a"><b>Your first month is free, a full trial.</b> Then &pound;29.99 a month, larger plans at &pound;55 and &pound;90. No contract, one text ends it.</div></div>
    <div class="c4"><span class="n">04</span><div class="q">Who I am</div><div class="a"><b>Kir</b>, a developer who dreams of making useful things. 08 is one of them.</div></div>
  </div>

</div>

<div class="pbreak"></div>
<div class="page">
  <div class="masthead">{v['name']} &middot; 08 &middot; page 2 of 2</div>

  <div class="act"><span class="act-n">IV</span><span class="act-t">what your {G} see, and what comes back to you</span></div>
  <p class="gift">Most {G} never write a review; fifteen friendly seconds is a different ask. Below: a good-day path and an off-day path; everything can change.</p>

  <div class="smat"><div class="scard">
    <div class="badgerow"><span class="badge">A few questions &middot; under a minute</span>
      <span class="stab">written for {v['short']}</span></div>
    <div class="badgesub">A demo: the quiet lines under each screen say why every question earns its place.</div>

    <div class="r2b">
      <div class="mockcol">
        <div class="mlbl">the card {v['card_place']}</div>
        <div class="mock"><div class="minner">
          <div class="mr"></div>
          <div class="mq">How was it today?</div>
          <div class="mt">It helps us do more of what you love. About 15 seconds, thank you.</div>
          <img src="data:image/png;base64,{QRDEMO}" alt="Demo QR, not live yet">
          <div class="ms">Scan to answer</div>
          <div class="mf">{v['short']} &middot; 08</div>
        </div></div>
        <div class="mcap">demo QR: yours opens your own survey. The benefit starts the day the card lands: {G} see you care, your team feels seen.</div>
      </div>
      <div class="hlink"></div>
      <div class="mockcol">
        <div class="mlbl">on their phone</div>
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">1</span> {q1}</div>
          {router_btns}
          <div class="why">why &middot; you see what your {G} come for</div>
          <div class="mhome"></div>
        </div>
        <div class="mcap">every answer is a button, nothing to type</div>
      </div>
      <div class="hlink"></div>
      <div class="mockcol">
        <div class="mlbl">the fork in the path</div>
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">2</span> How was it today?</div>
          <div class="mbtn">loved it</div>
          <div class="mbtn">good</div>
          <div class="mbtn ghost">one thing was off</div>
          <div class="why">why &middot; the same card that invited them, now listening</div>
          <div class="mhome"></div>
        </div>
        <div class="mcap">this answer chooses the path</div>
      </div>
    </div>

    <div class="forkrail fr2"><span class="stem" style="left:74%"></span><span class="bar"></span><span class="d d1x" style="left:25%"></span><span class="d d2x" style="left:75%"></span></div>
    <div class="pathrow"><div class="pathhead">path one &middot; a good day</div><div></div><div class="pathhead pb">path two &middot; an off day</div></div>

    <div class="fork2">
      <div class="mockcol">
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">3</span> And what did you love most?</div>
          {love_btns}
          <div class="why">why &middot; you learn what the love is made of</div>
          <div class="mhome"></div>
        </div>
      </div>
      <div class="hlink"></div>
      <div class="mockcol">
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">4</span> {best_q}</div>
          <div class="minput">write a word or two&hellip;</div>
          <div class="why">why &middot; the moment they remember is the one they retell</div>
          <div class="mhome"></div>
        </div>
      </div>
      <div class="vsep"></div>
      <div class="mockcol">
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">3</span> What made it feel that way?</div>
          <div class="minput">write a word or two&hellip;</div>
          <div class="why">why &middot; the reason arrives early, and reaches you alone</div>
          <div class="mhome"></div>
        </div>
      </div>
      <div class="hlink"></div>
      <div class="mockcol">
        <div class="mock m2 mphone">
          <div class="mr"></div>
          <div class="mq"><span class="nid">4</span> Anything that would have made it nicer?</div>
          <div class="minput">write a word or two&hellip;</div>
          <div class="msub"><span class="pill">+ add a photo</span> <span class="pill">leave my number</span></div>
          <div class="why">why &middot; any wish surfaces gently, and you hear it first</div>
          <div class="mhome"></div>
        </div>
      </div>
    </div>

    <div class="joinrail jr2"><span class="r r1x" style="left:37%"></span><span class="r r2x" style="left:88%"></span><span class="bar" style="left:16%;right:12%"></span><span class="stem" style="left:16%"></span></div>

    <div class="foot">
      <div class="footgrid">
        <div class="mockcol">
          <div class="mock m2 mphone">
            <div class="mr"></div>
            <div class="mq"><span class="nid">5</span> Is this your first time at {v['short']}?</div>
            <div class="mbtn">first time</div>
            <div class="msub">then: what brought you in today &middot; {first_list}</div>
            <div class="mbtn">been before</div>
            <div class="msub">then: what keeps you coming back</div>
            <div class="why">why &middot; you see where new {G} find you, and what already works</div>
            <div class="mhome"></div>
          </div>
          <div class="mcap">both paths meet again here</div>
        </div>
        <div class="hlink"></div>
        <div class="mockcol">
          <div class="mock m2 mphone">
            <div class="mr"></div>
            <div class="mq"><span class="nid">6</span> {dyk}</div>
            <div class="mbtn">I knew</div>
            <div class="mbtn">I didn&rsquo;t!</div>
            <div class="mbtn ghost">tell me more</div>
            <div class="why">why &middot; you count who knows, and the question itself spreads the word</div>
            <div class="mhome"></div>
          </div>
          <div class="mcap">{dyk_cap}</div>
        </div>
        <div class="hlink"></div>
        <div class="mockcol">
          <div class="mock m2 mphone">
            <div class="mr"></div>
            <div class="msp"></div>
            <div class="mq">Thank you. You make {v['short']} better.</div>
            <div class="mbtn">Follow {v['short']} on Instagram</div>
            <div class="mbtn">Follow {v['short']} on Facebook</div>
            <div class="msub">got a lovely photo with us? please share it</div>
            <div class="mbtn ghost">+ upload a photo</div>
            <div class="msp"></div>
            <div class="mhome"></div>
          </div>
          <div class="mcap">{last_cap}</div>
        </div>
      </div>
    </div>

  </div></div>

  <div class="dwin slim">
    <div class="dbar"><span class="ddot"></span><span class="ddot"></span><span class="ddot"></span>
      <span class="durl">zeroeight.app &middot; your dashboard &middot; {v['short']}</span>
      <span class="dlive">&#9679; live</span></div>
    <div class="dline"><span class="dlh2">THIS WEEK</span><span class="sep">&middot;</span><span><span class="slot">__</span> {G} answered</span><span class="sep">&middot;</span><span><span class="slot">__</span>% would tell a friend</span><span class="sep">&middot;</span><span><span class="slot">__</span> first visits</span><span class="sep">&middot;</span><span>what&rsquo;s rising &rarr;</span><span class="sep">&middot;</span><span>counted from week one</span></div>
  </div>

  <div class="multi2"><span class="m2k">08 is a multitool</span> &middot; <span class="mu">In-house rounds for your team</span> ({staff_topics}), <span class="mu">checklists and a schedule</span> ready to share, and <span class="mu">ideas for your socials</span>: what to post, drafted from your {G}&rsquo; own words.</div>


  <div class="offerwrap">
    <div class="offerbox">
      <div class="ol">The offer</div>
      <div class="pf"><span class="mark">Your first month is free.</span> A full trial, and nothing is charged without your yes.</div>
      <div class="sub">08 is a monthly subscription. <b style="font-weight:600">&pound;29.99</b> a month, with larger plans at &pound;55 and Pro at &pound;90 if you ever want them. No contract. One message ends it any day, and <b>nothing is owed.</b></div>
    </div>
    <div class="qrbox"><img src="data:image/png;base64,{QR}" alt="Scan to send YES on WhatsApp"><div class="ql">WhatsApp &middot; YES<br><span class="qls">already written</span></div></div>
  </div>

  <div class="cta">Text one word, <b>YES</b>, to <b>07586 533390</b>, and I&rsquo;ll write your first three questions the same day.<br>
    </div>
  <div class="happyline">[ {G} feel heard ] &middot; [ your team feels seen ] &middot; [ you feel sure ] &middot; the whole point of 08: making people happy</div>
  <div class="contacts">hello@zeroeight.app &middot; www.zeroeight.app/start</div>
  {ps_block}
</div>
</body></html>"""
    return head + body


# ─────────────────────────────────────────────────────────────────────────────
VENUES_V5 = [
 {
  # Bethnal Green E2, 250A Bethnal Green Rd. Собрано 2026-09-07 из отзывов.
  # Винный магазин на первом этаже, парижский подвал-бар, натуральные вина.
  # ⚠️ Критика в отзывах ЗАМЕТНАЯ и свежая: «выглядит уставшим и заброшенным»,
  # счёт больше меню из-за пробкового сбора и НДС, грубость при оплате
  # наличными, грязный стол. В питч не берём, Киру сказано в чат.
  "slug": "top-cuvee-e2", "kind": "food",
  "name": "Top Cuv&eacute;e", "short": "Top Cuv&eacute;e",
  "kicker": "bethnal green e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best wine happy hour in town",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Natural wine people come for", "cool and interesting natural, low intervention wines",
     "The orange wine, the lambrusco and the vermouth soda all get named, and one guest calls it their new favourite in London."),
    ("A team guests thank by name", "he took us on a journey through red wine",
     "Zak, Tamzyn, Vic and Flora are each thanked by name, and guests describe being walked through the list."),
    ("Happy hour people plan around", "the best wine happy hour in town",
     "The two for one on cocktails gets named, and so does the orange wine margarita."),
    ("A shop upstairs, a bar below", "a wine shop at street level, and a Parisian basement",
     "Guests describe browsing the bottles, then staying downstairs for a glass."),
    ("Snacks alongside the glass", "great wine and amazing snacks",
     "The charcuterie, the olives and the cheese plate all get named, and a Filipino pop-up got its own praise."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ a glass ] &nbsp; [ a bottle to take home ] &nbsp; [ snacks ] &nbsp; [ something else ]",
  "love_chips": ["the wine", "the welcome", "all of it"],
  "extra_chip": ["a wine I&rsquo;ve not tried", "something to eat", "a bottle to take home"],
  "lanes": [
    ("a glass", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a bottle", "Did you take something home, or stay for a glass?",
     "[ stayed ] [ took a bottle ] [ both ]"),
    ("first time in", "How did you find us, and what made you come down?",
     "[ walked past ] [ a friend ] [ I live nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "dyk": "Did you know we host pop-up kitchens?",
  "dyk_cap": "grounded in your reviews: &ldquo;loved the Filipino pop-up&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 52 Kingsland Rd. Собрано 2026-09-07 из Google-отзывов.
  # Винный магазин с баром: гость сам выбирает бутылку и сыр в лавке и пьёт
  # тут же. Владелец отвечает на отзывы и сам просит сказать, чего не хватило.
  # ⚠️ Критика: мало позиций по бокалам, однажды вино закончилось в субботу,
  # часть гостей считает дорого. В питч не берём.
  "slug": "grocery-wine-vault-e2", "kind": "food",
  "name": "The Grocery Wine Vault", "short": "The Wine Vault",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "quite simply my favourite wine bar in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Wine guests come back weekly for", "my go to place for wine, I can never go wrong there",
     "One guest buys a bottle almost every week, and another describes falling in love with bottle after bottle."),
    ("A team guests name", "they can tell you every last detail of their wines",
     "Lucia and Julia are thanked by name again and again, and guests describe tasting before they choose."),
    ("Pick your own, then sit down", "choose your own cheese and charcuterie from the shop",
     "Guests describe shopping the shelves and then staying to drink what they picked, and call it better value than a board."),
    ("A room people stay longer in", "we popped in for a quick drink and stayed much longer",
     "The bar is called cosy and stylish, and one guest calls the whole place an Aladdin&rsquo;s cave."),
    ("The glasses change often", "the wines on the bar rotate regularly",
     "Guests describe finding something new each visit, and the artwork on the bottles gets its own mention."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ a glass ] &nbsp; [ a bottle to take home ] &nbsp; [ cheese ] &nbsp; [ something else ]",
  "love_chips": ["the wine", "the welcome", "all of it"],
  "extra_chip": ["a wine I&rsquo;ve not tried", "cheese to go with it", "a bottle to take home"],
  "lanes": [
    ("a glass", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a bottle", "Did you take something home, or stay for a glass?",
     "[ stayed ] [ took a bottle ] [ both ]"),
    ("first time in", "How did you find us, and what made you come in?",
     "[ walked past ] [ a friend ] [ I live nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "dyk": "Did you know you can pick your own cheese from the shop?",
  "dyk_cap": "grounded in your reviews: &ldquo;choose your own cheese and charcuterie&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E1, 100 Shoreditch High St, в подвале отеля One Hundred.
  # Собрано 2026-09-07 из Google-отзывов. Коктейль-бар группы Mr Lyan.
  # ⚠️ Критика в отзывах: громкая музыка, ожидание при брони, цены и 12.5%
  # сервисного сбора, один отзыв соло-гостьи о холодном приёме. В питч не берём.
  "slug": "seed-library-e1", "kind": "club",
  "name": "Seed Library", "short": "Seed Library",
  "kicker": "shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "the best bar in London, and possibly the world",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Cocktails guests struggle to sum up", "utterly incomprehensible cocktails, with service to match",
     "The 20th Century Swizzle and the corn yuzu mule get named, and the drinks without alcohol have their own fans."),
    ("A team guests list by name", "the people really make the place",
     "Alexa, Ben, Greg, Nick, Daisy and Claire are each thanked by name, in separate reviews."),
    ("A room you find, not pass", "a beautiful hideaway from the bustle of Shoreditch High Street",
     "Guests describe warm lighting and a DJ, and being seated quickly even without a booking."),
    ("Small touches people remember", "you can draw on the table",
     "The snacks get called delicious, and one guest says the team could bottle the vibes and sell them."),
    ("Where people mark an evening", "we came for birthday drinks and everything was perfect",
     "Birthdays come up again and again, and one group came back the next weekend before flying home."),
  ],
  "extra_chip": ["a cocktail I&rsquo;ve not tried", "something without alcohol", "a seat at the bar"],
  "router_chips": "[ cocktails ] &nbsp; [ something without alcohol ] &nbsp; [ a celebration ] &nbsp; [ just passing ]",
  "love_chips": ["the drinks", "the team", "all of it"],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps",
                   "I&rsquo;m staying upstairs"],
  "quiet_chips": ["nothing at all", "the wait", "how busy it was"],
  "lanes": [
    ("cocktails", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ a date ] [ just a night out ]"),
    ("first time in", "How did you find us down here?",
     "[ staying upstairs ] [ a friend ] [ walked past ]"),
  ],
  "first_chips": "[ staying at the hotel ] [ a friend ] [ Google or maps ] [ walked past ]",
  "dyk": "Did you know we do a full list without alcohol?",
  "dyk_cap": "grounded in your reviews: &ldquo;boozeless cocktails, and she loved it&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch EC2, 91-92 Great Eastern St. Собрано 2026-09-07 из отзывов.
  # Новое место сети Little Door: два этажа, наверху игры и настолки, внизу
  # танцы, караоке и комната с костюмами, коктейли по £5 в счастливые часы.
  # ⚠️ Критика в отзывах: путаница с условиями счастливых часов, к еде
  # часть гостей равнодушна. В питч не берём.
  "slug": "little-neon-door-ec2", "kind": "club",
  "name": "The Little Neon Door", "short": "The Neon Door",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "one of the best places to go out in east London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Two floors, two moods", "a relaxed upstairs, and a dancier downstairs",
     "Board games, a foosball table, ping pong and Nintendo all get named, and guests describe moving between the two."),
    ("A team guests list by name", "Ella, Erin, Hayden and Ruby are amazing",
     "Matilda, Jack, Pablo, Aoife and Ishika are each thanked by name too, in separate reviews."),
    ("Karaoke, and a room for dressing up", "our group of eight loved the karaoke and the dress up space",
     "Birthdays and leaving dos both come up, and one guest arrived alone and left with new friends."),
    ("Five pound cocktails people plan around", "we made use of their five pound Aperols and Picantes",
     "The spicy margarita gets named, and after-work drinks turn into evenings more than once."),
    ("Food alongside the drinks", "pizzas and cocktails under the same roof",
     "The halloumi burger, the arancini and the corn fritters each get named."),
  ],
  "extra_chip": ["a drink I&rsquo;ve not tried", "karaoke", "something to eat"],
  "router_chips": "[ drinks ] &nbsp; [ the games ] &nbsp; [ karaoke ] &nbsp; [ food ]",
  "love_chips": ["the drinks", "the games", "the team"],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps",
                   "I came for the games"],
  "lanes": [
    ("drinks", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("the games", "Did you make it upstairs tonight, or stay down?",
     "[ upstairs ] [ downstairs ] [ both ]"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ a leaving do ] [ just a night out ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know upstairs has board games and ping pong?",
  "dyk_cap": "grounded in your reviews: &ldquo;arcade games, ping pong, and Guess Who&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E1, 180 Shoreditch High St. Собрано 2026-09-07 из Google-отзывов.
  # Спикизи в подвале Lina Stores, в хранилищах старого банка; вход через
  # переулок. kind=club: вечерний бар, но БЕЗ программы, поэтому чипсы
  # «повод» переопределены (без «пришёл на лайн-ап»).
  # ⚠️ Критика в отзывах: ожидание заказа (15 минут при пустом баре),
  # полуторачасовые слоты и просьбы допивать, один отданный чужим столик.
  # В питч не берём.
  "slug": "bar-lina-e1", "kind": "club",
  "name": "Bar Lina", "short": "Bar Lina",
  "kicker": "shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "a speakeasy beneath an Italian restaurant",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Cocktails with an Italian accent", "the best Negronis in the city",
     "The Lavanda Negroni, the tomato water martini and the mezcal drinks all get named, and the Amaro list has its own fans."),
    ("Bartenders guests thank by name", "he asked what we liked, then recommended perfectly",
     "Savva, Giacomo, Federico and Sophia are each thanked by name, and guests describe being taught about the drinks."),
    ("Value people are surprised by", "a decent cocktail in central London for under ten pounds",
     "Guests call the prices reasonable for the quality, and the olives and crisps keep arriving for free."),
    ("A room found through an alley", "a speakeasy in the vaults of an old bank",
     "The marble counter and the moody lighting both get named, with music kept low enough to talk over."),
    ("Where people mark an evening", "we booked the Vault room for a celebration",
     "Birthdays and leaving drinks both come up, and one guest says it is slowly becoming their local."),
  ],
  "extra_chip": ["a cocktail I&rsquo;ve not tried", "the vault room", "something to eat"],
  "router_chips": "[ cocktails ] &nbsp; [ something Italian ] &nbsp; [ a celebration ] &nbsp; [ just passing ]",
  "love_chips": ["the drinks", "the room", "the team"],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps",
                   "I come here whenever I&rsquo;m nearby"],
  "quiet_chips": ["nothing at all", "the wait", "how busy it was"],
  "lanes": [
    ("cocktails", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ leaving drinks ] [ just a night out ]"),
    ("first time in", "How did you find us down here?",
     "[ from upstairs ] [ a friend ] [ walked past ]"),
  ],
  "first_chips": "[ from the restaurant upstairs ] [ a friend ] [ Google or maps ] [ walked past ]",
  "dyk": "Did you know we have a private vault room?",
  "dyk_cap": "grounded in your reviews: &ldquo;we booked the Vault room for a celebration&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 36 Redchurch St. Собрано 2026-09-07 из Google-отзывов.
  # kind=club, и это ПЕРВОЕ живое место этого типа: коктейль-бар наверху,
  # маленький танцпол с диджеем внизу, listening bar с деревянными колонками.
  # ⚠️ Критика в отзывах: один отзыв про враждебного бармена, в выходные
  # тесно и душно, музыка громковата наверху. В питч не берём.
  "slug": "chiave-e2", "kind": "club",
  "name": "Chiave", "short": "Chiave",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "absolutely stunning listening bar",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A cocktail list built from songs", "you can listen to your cocktail",
     "The menu is inspired by songs and comes with a playlist, and guests name Doomsday, Street Spirit and Night Flight."),
    ("A sound system people write about", "the best sound system I&rsquo;ve heard in years",
     "The wooden speakers get named, and downstairs there is a small dance floor with a DJ."),
    ("Bartenders guests thank by name", "he took the time to explain the cocktails and the ingredients",
     "Laura, Bilal, Fabio and Alessandro are each thanked by name in separate reviews."),
    ("Small, and that is the appeal", "intimate, candlelit, and worth booking ahead",
     "Guests describe being fitted in without a booking, and one group arrived forty minutes late and was still made welcome."),
    ("Where people mark an evening", "they brought us birthday shots",
     "Birthdays come up more than once, and one guest calls it their new favourite cocktail bar in London."),
  ],
  "extra_chip": ["a cocktail I&rsquo;ve not tried", "a table downstairs", "something to eat"],
  "router_chips": "[ cocktails ] &nbsp; [ the music ] &nbsp; [ a celebration ] &nbsp; [ something else ]",
  "love_chips": ["the drinks", "the sound", "all of it"],
  "lanes": [
    ("cocktails", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("the music", "Did you go downstairs tonight, or stay at the bar?",
     "[ downstairs ] [ stayed at the bar ] [ didn&rsquo;t know there was one ]"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ a date ] [ just a night out ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ came for the music ]",
  "dyk": "Did you know our cocktail menu comes with a playlist?",
  "dyk_cap": "grounded in your reviews: &ldquo;you can listen to your cocktail&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 42-44 Kingsland Rd. Собрано 2026-09-07 из Google-отзывов.
  # Итало-индийская фьюжн-пиццерия, второй филиал (первый в Tufnell Park).
  # ⚠️ Владелец назван гостями по имени: сказано Киру в чат, в текст не идёт.
  # ⚠️ Критика в отзывах: медленный сервис, часть гостей называет вкус
  # средним, один давний клиент первого филиала разочарован. В питч не берём.
  "slug": "east-west-e2", "kind": "food",
  "name": "East West", "short": "East West",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "one of the best Italian Indian fusion spots in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A concept people come to try", "excellent fusion pizza concept",
     "The chilli paneer, the keema pow and the achari all get named, and one Italian Indian guest gave the idea his seal of approval."),
    ("Starters that steal the show", "the butter chicken arancini was incredible",
     "The crispy corn chaat, the prawn arancini and the maggi balls each have their own fans."),
    ("A team guests name", "she chased us down the road to return what we had left behind",
     "Ananya, Nicki and Priyal are all thanked by name, and the welcome is called the essence of hospitality."),
    ("Where groups celebrate", "sixteen of us, and it was fantastic from start to finish",
     "Birthdays and a wedding anniversary both come up, with whole tables looked after at once."),
    ("Drinks for everyone at the table", "the mocktail selection is excellent, especially for non-drinkers",
     "The chai tiramisu gets named nearly as often as the pizza does."),
  ],
  "router_chips": "[ pizza ] &nbsp; [ starters ] &nbsp; [ drinks ] &nbsp; [ something else ]",
  "love_chips": ["the pizza", "the starters", "the welcome"],
  "lanes": [
    ("pizza", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ an anniversary ] [ just dinner ]"),
    ("first time in", "How did you hear about us, and what made you come?",
     "[ Instagram ] [ a friend ] [ your other place ]"),
  ],
  "first_chips": "[ Instagram ] [ a friend ] [ Google or maps ] [ I know your other place ]",
  "dyk": "Did you know we do a full mocktail list?",
  "dyk_cap": "grounded in your reviews: &ldquo;excellent for non-drinkers&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch EC2, 10-50 Willow St. Собрано 2026-09-07 из Google-отзывов.
  # Японский ресторан-бар: сашими, вагю-сандо, караоке, терраса, фотобудка.
  # ⚠️⚠️ САМОЕ ВАЖНОЕ, сказано Киру в чат и решать ему: в отзывах есть жалоба
  # на МЫШЕЙ в зале (гость пишет, что персонал знал). Плюс много жалоб на
  # сервис: забытые блюда, 25-30 минут ожидания, «5-7 разных официантов»,
  # холодный приём на входе. И отдельный отзыв с подозрением, что часть
  # хвалебных отзывов оплачена. Ничего из этого в питч не идёт.
  # Питч собран строго на чистых позитивах: команда по именам, блюда, событие.
  "slug": "mitsu-ec2", "kind": "food",
  "name": "Mitsu London", "short": "Mitsu",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "we felt like we had stepped straight into Japan",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A room guests describe first", "every single detail has been thought through",
     "The interior, the terrace and the bar all get named, and one review counts three distinct areas, each with its own feel."),
    ("A team guests name, again and again", "Kevin was so professional and attentive",
     "Serena, Elena, Raul, Asmita, Ikram and Celia are each thanked by name in separate reviews."),
    ("Dishes people come back for", "the matcha tiramisu was to die for",
     "The wagyu sando, the crab and prawn kamameshi and the beef fillet each get named, and the sashimi is called fresh."),
    ("Where people celebrate", "we celebrated my birthday and it was incredible",
     "Birthdays, an anniversary and a wedding afterparty all come up, and the karaoke and the photobooth get their own mentions."),
    ("Drinks worth naming", "great sake choices, and the house sake was beautiful",
     "The Saicho sparkling hojicha and the whisky highball each turn up by name."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ dinner ] &nbsp; [ sushi ] &nbsp; [ drinks or the bar ] &nbsp; [ a celebration ]",
  "love_chips": ["the food", "the room", "the team"],
  "lanes": [
    ("dinner", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a celebration", "What were you marking, and did we get it right?",
     "[ a birthday ] [ an anniversary ] [ a night out ]"),
    ("first time in", "How did you hear about us, and what made you book?",
     "[ found you online ] [ a friend ] [ walked past ]"),
  ],
  "first_chips": "[ found you online ] [ a friend ] [ Google or maps ] [ walked past ]",
  "dyk": "Did you know we have karaoke here?",
  "dyk_cap": "grounded in your reviews: &ldquo;dinner and karaoke at Mitsu&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch EC2, 62 Great Eastern St. Собрано 2026-09-07 из Google-отзывов.
  # Турецко-средиземноморские завтраки, маленький зал, самообслуживание.
  # ⚠️ Критика в отзывах: кухня не успевает в час пик (24 минуты за буррито),
  # жарко в зале, тесно, QR-заказ не объясняют. В питч не берём.
  # 💡 Владелец отвечает на КАЖДЫЙ отзыв и в половине ответов сам просит:
  # «скажите, чего не хватило до пятой звезды». Сказать Киру: это его главный
  # аргумент в разговоре, человек уже хочет ровно то, что мы даём.
  # ⚠️ Halal в отзывах есть, но в гостевые вопросы это не идёт.
  "slug": "kybelle-ec2", "kind": "food",
  "name": "Kybelle Cafe", "short": "Kybelle",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "staff always have time for everyone",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Turkish breakfast with its own fans", "honestly one of the best shakshuka I&rsquo;ve ever had",
     "The garlic &ccedil;&#305;lb&#305;r, the Eggs-U-Like and the Shoreditch Fry-Up all get named, and one guest scored the shakshuka eleven out of ten."),
    ("A team guests name", "staff always have time for everyone",
     "Monica, Orin, Lydia and Yaren are all thanked by name, and one guest was found a table on a morning when there wasn&rsquo;t one."),
    ("Plates people build themselves", "choose three salads and it comes with falafel and hummus",
     "The breakfast burger and the breakfast burrito each earned a ten out of ten, and the pastries get called the size of your head."),
    ("A morning spot for the neighbourhood", "it sets the standard for neighbourhood morning spots",
     "Guests describe both a quick coffee on the commute and a slow breakfast, and the playlist gets its own mention."),
    ("Easiest before the rush", "arrived near opening, so a table was easy to get",
     "Early guests describe the pick of the tables, and the pavement ones go first when the sun is out."),
  ],
  "router_chips": "[ breakfast or brunch ] &nbsp; [ a coffee ] &nbsp; [ a salad plate ] &nbsp; [ something else ]",
  "love_chips": ["the breakfast", "the team", "all of it"],
  "lanes": [
    ("breakfast", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "Did you know we do lunch, or did you come for breakfast?",
     "[ came for breakfast ] [ knew about lunch ] [ first I&rsquo;ve heard ]"),
    ("first time in", "How did you find us, and what made you walk in?",
     "[ walked past ] [ a friend ] [ I work nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know we do salad plates for lunch?",
  "dyk_cap": "grounded in your reviews: &ldquo;choose three salads, with falafel and hummus&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 101 Redchurch St, напротив Brick Lane. Собрано 2026-09-07.
  # Кафе-деликатесная: всё домашнее, витрина с выпечкой, бранч и салаты.
  # ⚠️ Есть один резкий отзыв («so bad», еда 1). В питч не берём.
  # ⚠️ VG brunch в отзывах есть, но это диета: в гостевые вопросы не идёт.
  "slug": "franze-evans-e2", "kind": "food",
  "name": "Franze &amp; Evans", "short": "Franze &amp; Evans",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "it tasted like someone who made it cared",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Made here, down to the beans", "it was all homemade, including the beans",
     "The cakes, the tea and the brunch plates are all described by guests as made on site."),
    ("Cakes with their own reputation", "hands down the best spinach cake we&rsquo;ve ever tasted",
     "The banana cake and the pastries get named too, and the deli counter is called hard to walk past."),
    ("A team guests call the stars", "ten out of ten for the people",
     "Reviews describe a welcome that puts you at ease straight away, unfazed by a full room."),
    ("Value people are surprised by", "a full English for well under twenty pounds, in this location",
     "Guests call the menu interesting and the prices fair for the area."),
    ("Opposite Brick Lane, and quieter", "a little gem hidden just opposite Brick Lane",
     "One guest describes a breezy midweek lunch here on a day when everywhere else was crowded."),
  ],
  "router_chips": "[ brunch ] &nbsp; [ a coffee ] &nbsp; [ cake ] &nbsp; [ something from the deli ]",
  "love_chips": ["the food", "the cakes", "the welcome"],
  "lanes": [
    ("brunch", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the deli counter", "Did you take something home, or eat in?",
     "[ ate in ] [ took something home ] [ both ]"),
    ("first time in", "How did you find us, and what made you walk in?",
     "[ walked past ] [ a friend ] [ I work nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know we bake everything here ourselves?",
  "dyk_cap": "grounded in your reviews: &ldquo;all homemade, including the beans&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 17 Cheshire St, у Brick Lane. Собрано 2026-09-07.
  # Завтраки с раннего утра, кофе по-гречески/албански, уличные столики.
  # ⚠️ Критика в отзывах, СВЕЖАЯ: два гостя пишут про грубость персонала
  # («new waitress», «staff were rude»), причём один отдельно отмечает, что
  # владелец всегда был приветлив. Плюс переваренные яйца в час пик и чистота
  # туалета. В питч не берём, Киру сказано в чат.
  # ⚠️ Веган и gluten free в отзывах есть, но это диета: в вопросы не идёт.
  "slug": "vintage-cafe-e2", "kind": "food",
  "name": "Vintage Caf&eacute;", "short": "Vintage Caf&eacute;",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "best breakfast in Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Breakfast guests call the best around", "best breakfast in Shoreditch",
     "The Vintage 3, the eggs benedict and the full English all get named, and one guest calls it the perfect brunch spot."),
    ("Coffee with its own following", "they froth the milk in an ice latte Greek and Albanian style",
     "One guest writes that the coffee transports them, and another names the toasty dark chocolate notes in the beans."),
    ("Guests who keep coming back", "about a dozen times in the last six weeks",
     "A visitor from France calls it a must on every London trip, and neighbours come in before work."),
    ("Open early, on a quiet street", "open from early hours",
     "Guests describe starting the day here, with pavement seating and what one review calls an old East London feel."),
    ("Sandwiches and bakes people name", "the bacon and brie sandwich is amazing",
     "The banana bread, the Greek salad and the Mediterranean panini each have their own fans."),
  ],
  "router_chips": "[ breakfast or brunch ] &nbsp; [ a coffee ] &nbsp; [ a sandwich ] &nbsp; [ something sweet ]",
  "love_chips": ["the breakfast", "the coffee", "all of it"],
  "lanes": [
    ("breakfast", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "Was it the coffee that brought you, or the food?",
     "[ the coffee ] [ the food ] [ both ]"),
    ("first time in", "How did you find us, and what made you walk in?",
     "[ walked past ] [ a friend ] [ I live nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "dyk": "Did you know we open early?",
  "dyk_cap": "grounded in your reviews: &ldquo;they are open from early hours&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 25 Old Nichol St. Собрано 2026-09-07 из Google-отзывов.
  # Семейное кафе на тихой улице: завтраки, большие порции, низкие цены.
  # ⚠️ Критика в отзывах: долгое ожидание в час пик (в зале часто один
  # человек), один резкий отзыв про бургер, один про вентиляцию. В питч не
  # берём, Киру сказано в чат. Halal в отзывах есть, но это в вопросы не идёт.
  "slug": "beans-beyond-e2", "kind": "food",
  "name": "Beans &amp; Beyond", "short": "Beans &amp; Beyond",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "an oasis in the back streets of Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A breakfast people come back for", "excellent full English, good value, generous portions",
     "The Deshi breakfast and the American breakfast get named too, and one family came every morning of their stay in London."),
    ("A welcome that feels like home", "it&rsquo;s like from home to home",
     "Poli and Pauline are thanked by name, and one guest wrote that they felt looked after the way their mum would."),
    ("Portions and prices, named together", "cheap price, tasty food, good portions",
     "The jacket potato is called the biggest one guest had ever seen, and the food is called honest more than once."),
    ("Small kindnesses guests write about", "a free coffee, and biscuits while I waited",
     "A tea on the house at the end turns up in more than one review, and so does a drink offered for free."),
    ("A quiet street, and that is the draw", "a hidden gem, tucked away on a quaint street",
     "Guests describe working over a meal, and people who work nearby call it their new lunch spot."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ lunch ] &nbsp; [ a coffee or chai ] &nbsp; [ something else ]",
  "love_chips": ["the breakfast", "the welcome", "the value"],
  "lanes": [
    ("breakfast", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "Did you eat in or take it away, and what decided it?",
     "[ ate in ] [ took it away ] [ was passing ]"),
    ("first time in", "How did you find us on this street?",
     "[ walked past ] [ a friend ] [ I work nearby ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know we do lunch and dinner too?",
  "dyk_cap": "grounded in your reviews: &ldquo;lamb shish and lamb chops, all freshly cooked&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch EC2, 73 Rivington St. Собрано 2026-09-07 из Google-отзывов.
  # Спешелти-кофейня на 16 мест, продают зёрна, hand filter и batch brew.
  # ⚠️ В отзывах есть ПОВТОРЯЮЩАЯСЯ критика приёма («cold reception»,
  # «unfriendly service», сервис 2). В питч это не берём, Киру сказано в чат.
  # Баристы, наоборот, названы по именам с теплом: на них и опираемся.
  "slug": "lift-coffee-ec2", "kind": "food",
  "name": "LIFT Coffee", "short": "LIFT",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "I will make the extra effort to walk to LIFT",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee people walk past others for", "six coffee shops within two minutes of my office",
     "One guest writes that they still make the walk here, because the coffee, the desserts and the service are that much better."),
    ("Specialty, and guests can tell", "proper specialty coffee",
     "The hand filter, the batch brew of the day and the latte art all get named, and one review says Lift proves you can get a good pour over in Shoreditch."),
    ("Baristas guests thank by name", "Shania brings the energy and cheer",
     "Dominic and Jihyun are thanked by name too, and more than one review calls the team knowledgeable."),
    ("Small, quiet, made for working", "calm enough to really focus",
     "Around sixteen seats, and guests describe settling in to work in a room they call well designed."),
    ("Beans that leave with people", "I am now also buying beans from them, they never disappoint",
     "The cakes and pastries come up too, called fantastic more than once."),
  ],
  "extra_chip": ["a coffee I&rsquo;ve not tried", "something to eat", "beans to take home"],
  "router_chips": "[ a coffee ] &nbsp; [ a pastry ] &nbsp; [ working here ] &nbsp; [ beans to take home ]",
  "love_chips": ["the coffee", "the pastries", "all of it"],
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("working here", "How long did you stay, and did you have everything you needed?",
     "[ a quick stop ] [ an hour or so ] [ half the day ]"),
    ("beans", "Have you taken our beans home, or brewed us at home?",
     "[ yes, already ] [ not yet ] [ first I&rsquo;ve heard ]"),
  ],
  "first_chips": "[ walking down Rivington Street ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know you can buy our beans to take home?",
  "dyk_cap": "grounded in your reviews: &ldquo;I am now also buying beans from them&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch E2, 93 Redchurch St, у начала Brick Lane. Собрано 2026-09-07.
  # Матча-кофейня: сиропы и холодная пена делаются на месте, тостики.
  # ⚠️ Критика в отзывах: путаница с заказами, «out of stock», один отзыв про
  # чистоту, один про кусочек венчика в напитке. В питч не берём, Киру сказано.
  # ⚠️ Веган/молочные замены в отзывах есть, но это диета: в вопросы не берём.
  "slug": "artful-blend-e2", "kind": "food",
  "name": "Artful Blend", "short": "Artful Blend",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "honestly the best place for matcha in Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Matcha guests rank first", "the best matcha I&rsquo;ve ever had",
     "The Banana Br&ucirc;l&eacute;e, the Peaches and Cream and the Toasted Vanilla all get named, and one guest who does not like matcha was won over."),
    ("Made here, down to the syrups", "they make their own peaches sauce and it is divine",
     "The syrups, the cold foam and the flavour components are all described by guests as made on site."),
    ("Toasties people call their best", "the Kimcheese is hands down the best I&rsquo;ve had",
     "The tuna toastie, the pretzel cookie and the banana bread each have their own fans."),
    ("A team guests name", "warm energy, and she made my matcha how I like it",
     "Review after review thanks somebody by name, and the owners get named as hospitable too."),
    ("A room people photograph", "stunning interiors, thoughtfully designed",
     "Guests arrive from TikTok, and more than one says the welcome matched the room."),
  ],
  "extra_chip": ["a matcha I&rsquo;ve not tried", "something to eat", "something from the specials"],
  "router_chips": "[ a matcha ] &nbsp; [ a coffee ] &nbsp; [ a toastie ] &nbsp; [ something sweet ]",
  "love_chips": ["the matcha", "the food", "the welcome"],
  "lanes": [
    ("a matcha", "Which one did you have, and would you order it again?",
     "[ same again ] [ I&rsquo;d try another flavour ] &middot; and why, in their own words"),
    ("a toastie", "Was it the drinks that brought you, or the food?",
     "[ the drinks ] [ the food ] [ both ]"),
    ("first time in", "How did you hear about us, and what made you walk in?",
     "[ TikTok ] [ a friend ] [ walked past ]"),
  ],
  "first_chips": "[ TikTok ] [ walked past ] [ a friend ] [ Google or maps ]",
  "dyk": "Did you know we do afternoon tea?",
  "dyk_cap": "grounded in your reviews: &ldquo;one of the best afternoon teas I&rsquo;ve ever had&rdquo;",
  "ps": "",
 },
 {
  # Shoreditch EC2, 44 Rivington St. Собрано 2026-09-07 из Google-отзывов.
  # Кофейня-галерея: искусство на стенах, и его можно забрать («free art»,
  # «artwork to take away»). Вечерами dine and wine.
  # ⚠️ владелец отвечает на все отзывы; про неудобные стулья в одном отзыве в
  # питч не берём.
  "slug": "project-44-ec2", "kind": "food",
  "name": "Project 44", "short": "Project 44",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best coffee and the best crowd in Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee guests rank first in Shoreditch", "best coffee in Shoreditch",
     "The flat white, the matcha and the dirty chai all get named, and the elderflower espresso tonic is called delicate and fragrant."),
    ("Art on the walls, and art to take home", "nice ambiance and free art, loving the concept",
     "The artwork turns up in review after review, and more than one guest simply says thank you for it."),
    ("Tucked away, and that is the point", "tucked away from the busy bits of Shoreditch",
     "Guests describe working here in the mornings and call the room a really well done workspace."),
    ("Small touches people remember", "they bring you a little chocolate pretzel with your drink",
     "One guest calls the banana bread the best they have ever had, full stop."),
    ("A coffee shop and a wine bar", "my favourite coffee shop and wine bar in London",
     "The dine and wine nights get named by guests who have already been to a few."),
  ],
  "extra_chip": ["a coffee I&rsquo;ve not tried", "something to eat", "something from the specials"],
  "router_chips": "[ a coffee ] &nbsp; [ something to eat ] &nbsp; [ working here ] &nbsp; [ something else ]",
  "love_chips": ["the coffee", "the art", "the atmosphere"],
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("working here", "How long did you stay, and did you have everything you needed?",
     "[ an hour or so ] [ half the day ] [ just a quick stop ]"),
    ("the evening", "Have you been to one of the dine and wine nights?",
     "[ yes, already ] [ not yet ] [ first I&rsquo;ve heard ]"),
  ],
  "first_chips": "[ walking down Rivington Street ] [ a friend ] [ Google or maps ] [ I work nearby ]",
  "dyk": "Did you know we do dine and wine nights?",
  "dyk_cap": "grounded in your reviews: &ldquo;they also do dine and wine nights&rdquo;",
  "ps": "",
 },
 {
  # Hoxton N1, 61 Pitfield St. Собрано 2026-09-07 из Google-отзывов карточки.
  # Место открылось недавно (гости пишут «newly opened», «few weeks since
  # opening»), на месте закрывшегося старожила, после ремонта.
  # ⚠️ владелец отвечает на КАЖДЫЙ отзыв лично и подписывается именем: имя
  # сообщено Киру в чат, в текст не печатаем.
  # ⚠️ GF/веган-хлеб в отзывах есть, но это диета: в гостевые вопросы не берём.
  "slug": "pitfield-coffee-n1", "kind": "food",
  "name": "Pitfield Coffee &amp; Brunch", "short": "Pitfield",
  "kicker": "hoxton n1",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I only leave reviews when I really love a place",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A Turkish breakfast people plan around", "make sure you try the Turkish egg menemen",
     "The menemen, the mezze and the simit come up again and again, and one guest went home to look for the recipe."),
    ("Coffee that gets its own paragraph", "one of the best decafs I&rsquo;ve ever had",
     "The flat white, the matcha and the latte art all get named, and more than one review thanks the barista."),
    ("A neighbourhood place, already", "our favourite neighbourhood coffee shop",
     "Open only a few weeks, and guests already call it a morning staple and a neighbourhood gem."),
    ("Made in house, down to the lemonade", "they make them themselves, and they were delicious",
     "The homemade iced tea and the mixed juice come up too, and one guest was offered any mix they liked."),
    ("A welcome people write about", "such kind and lovely staff",
     "Regulars are offered something new on the house, and the owners are named as part of the welcome."),
  ],
  "router_chips": "[ breakfast or brunch ] &nbsp; [ a coffee ] &nbsp; [ a sandwich ] &nbsp; [ something else ]",
  "love_chips": ["the breakfast", "the coffee", "the welcome"],
  "lanes": [
    ("breakfast or brunch", "Would you order the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "Was it the coffee that brought you, or the food?",
     "[ the coffee ] [ the food ] [ both ]"),
    ("first time in", "How did you hear about us, and what made you walk in?",
     "[ walked past ] [ a friend ] [ I live nearby ]"),
  ],
  "first_chips": "[ walking down Pitfield Street ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "dyk": "Did you know we do tapas in the evening?",
  "dyk_cap": "grounded in your reviews: &ldquo;we popped by this evening to taste the tapas menu&rdquo;",
  "ps": "",
 },
 {
  # Кингстон KT2. Данные из августовского First-Look, а он собран из реальных
  # Google-отзывов карточки. kind=salon, НЕ barber: под одной крышей барбер,
  # ногти, лицо, загар и лазер, и чипсы салона попадают ровно в то, что пишут
  # сами клиенты («I need to try the treatments next»).
  # Сотрудников называем по именам из цитат гостей (feedback-08-staff-positive).
  "slug": "arturo-kt2", "kind": "salon",
  "name": "Arturo Grooming &amp; Aesthetics", "short": "Arturo",
  "kicker": "kingston kt2",
  "guests": "clients", "guest": "client",
  "card_place": "at the desk",
  "hook": "salons can feel intimidating, but everyone here is so warm",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A barber people follow across town", "cutting my hair since 2013, the best in London",
     "Clients write that they have followed Chi for years, and the skin fade and the trim get named again and again."),
    ("One roof, every look", "several treatments here and they were all superb",
     "Barber, beard, nails and BIAB, facials, waxing, spray tan and kids&rsquo; cuts all turn up in the same reviews."),
    ("Warm, never intimidating", "everyone here is so warm and welcoming",
     "Nervous first timers and children are both named as people you put at ease, friendly but never over familiar."),
    ("A beautiful, spotless space", "immaculately clean, the best shop fit in Kingston",
     "Modern, bright, a playlist people mention, and a visit that feels considered from the door."),
    ("Advice clients act on", "great advice on my skin and my daily routine",
     "Tracy&rsquo;s skincare advice and Nikki&rsquo;s gel manicure both get thanked by name, and booking is called effortless."),
  ],
  "router_chips": "[ a cut or a beard ] &nbsp; [ nails ] &nbsp; [ a facial or a treatment ] &nbsp; [ something else ]",
  "love_chips": ["the result", "the welcome", "the space"],
  # ряд 2 блока III: вместо общих «новый стиль, новый цвет» ставим их
  # настоящие услуги, потому что перекрёстная запись тут и есть главный рост
  "extra_chip": ["nails or BIAB", "a facial or a tan", "something I&rsquo;ve not tried"],
  "lanes": [
    ("a cut or a beard", "Would you book the same again, and who would you send to us?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("nails or a treatment", "Was this your first treatment with us, or do you come for these too?",
     "[ first treatment ] [ I come for these ] [ I came for the barber ]"),
    ("an occasion", "Were you getting ready for something, and did we get it right?",
     "[ a wedding ] [ a holiday ] [ just for me ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I follow my barber ]",
  "dyk": "Did you know we do nails, facials and tans too?",
  "dyk_cap": "grounded in your reviews: &ldquo;I need to try the treatments next&rdquo;",
  "ps": "",
 },
 {
  # Кингстон, Norbiton. Собрано 2026-09-07 из Google-отзывов карточки места.
  # ⚠️ владелец отвечает на отзывы и подписывается именем: сообщено Киру в чат,
  # в тексте питча имя не печатаем (правило feedback-08-owner-name-callout).
  # Критику паэльи и «tapas not the best in this price range» в питч не берём.
  "slug": "pottery-tapas-kt2", "kind": "food",
  "name": "The Pottery Tapas Bar", "short": "The Pottery",
  "kicker": "norbiton kt2",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "as if you&rsquo;re coming home for a meal",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The garden out the back", "a hidden gem garden",
     "The garden is named again and again: the plants and foliage, the sun trap, and how well kept it is."),
    ("Tapas people call authentic", "proper authentic tapas",
     "Spanish guests wrote that they felt at home, and the patatas bravas, baked goat&rsquo;s cheese and fabada all get named."),
    ("A welcome people remember", "friendly, welcoming staff, gorgeous food",
     "Your team is thanked by name, and a guest who arrived forty minutes before closing still felt welcome."),
    ("Where Kingston celebrates", "we booked for a birthday and were greeted warmly",
     "A thirtieth, a work do and a private party in the garden all come up in the last few months."),
  ],
  "gap": "Almost every review names the garden, and more than one guest wrote that they live nearby and only just found you.",
  "router_chips": "[ tapas ] &nbsp; [ paella ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "love_chips": ["the garden", "the tapas", "the welcome"],
  "lanes": [
    ("tapas", "Which plates would you order again, and which would you bring a friend for?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the garden", "Did you sit inside or in the garden, and what decided it?",
     "[ the garden ] [ inside ] [ we were passing ]"),
    ("a celebration", "What were you celebrating, and did we get it right?",
     "[ a birthday ] [ a work do ] [ just a good evening ]"),
  ],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "dyk": "Did you know we host private parties in the garden?",
  "dyk_cap": "grounded in your reviews: &ldquo;a private party in their back outside area&rdquo;",
  "ps": "",
 },
 {
  "slug": "grounded-stm",
  "name": "Grounded", "short": "Grounded",
  "kicker": "st margarets tw1",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "best cappuccino in London, hands down",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee people travel for", "the best coffee in Twickenham",
     "Cappuccinos and flat whites get named again and again, and more than one review calls it worth every penny."),
    ("Staff people name", "always friendly, welcoming, and cheerful",
     "Sam is thanked by name, and several reviews call this their favourite place."),
    ("A daily habit, not a treat", "I am a daily visitor because I love their coffee",
     "Regulars from Richmond and St Margarets describe coming in most mornings."),
    ("Food worth staying for", "amazing french toast, always the highlight of a weekend",
     "The pastries get called &ldquo;gorgeous&rdquo;, and the cinnamon buns come up too."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ the french toast ] &nbsp; [ a pastry ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the french toast", "What decided it today: the french toast itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or takeaway", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Crown Road ] [ a friend ] [ Google ] [ heading to Marble Hill ]",
  "ps": "",
 },
 {
  "slug": "dbroa",
  "name": "D&rsquo;BROA", "short": "D&rsquo;BROA",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "just like being in Brazil",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A little piece of Brazil", "just like being in Brazil",
     "One review says a guest drove three hours just for the toast."),
    ("Coxinhas people cross town for", "perhaps the best coxinhas in London",
     "Cakes and bakes get named the same way, again and again."),
    ("Staff people name with love", "so kind and attentive",
     "Maria Vit&oacute;ria, Let&iacute;cia, Silveira and Milene are all thanked by name."),
    ("Loved for birthdays too", "the best birthday cake",
     "Custom cakes baked by Silveira and Milene come up in more than one review."),
  ],
  "router_chips": "[ a coxinha ] &nbsp; [ a toastie ] &nbsp; [ pistachio croissant ] &nbsp; [ something else ]",
  "lanes": [
    ("a coxinha", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a toastie", "What decided it today: the toastie itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("pistachio croissant, or takeaway", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ] [ Instagram ]",
  "ps": "",
 },
 {
  "slug": "ciullos",
  "name": "Ciullo&rsquo;s", "short": "Ciullo&rsquo;s",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best cannolis and coffee in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Italian coffee people call the best", "Amazing coffee and service! As an Italian, I approve",
     "One review calls the coffee &ldquo;consistently excellent&rdquo; on the way to work, every time."),
    ("A sandwich people crave", "the focaccia sandwich was to die for",
     "The sandwiches come up again and again, called &ldquo;banging&rdquo; in another review."),
    ("Staff people name with warmth", "knowledgeable, professional and attentive",
     "Donald and Tilly are both thanked by name, more than once."),
    ("A sunny local spot, wine too", "our favourite local wine bar",
     "Guests call it a &ldquo;perfect sun trap&rdquo; with an outdoor area people return for."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a focaccia sandwich ] &nbsp; [ a cannoli ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a focaccia sandwich", "What decided it today: the sandwich itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cannoli, or a glass of wine", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ passing Kensal Rise station ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "groom-barbers",
  "name": "Groom Barbers", "short": "Groom",
  "kicker": "kensal rise nw10",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "best barbers in town",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best around", "best barbers in town",
     "Another review calls it &ldquo;best in nw London&rdquo;, and the five-star reviews keep coming."),
    ("Regulars who never leave", "My go to barbers for the past 4 years",
     "One client says it&rsquo;s a perfect trim no matter which chair he sits in."),
    ("Staff clients name", "Ehab gave me a fresh look",
     "Ehab is thanked by name for getting a client ready for a wedding day."),
    ("Friendly and professional, every time", "Friendly, expert staff",
     "More reviews call the team &ldquo;capable and professional&rdquo; and &ldquo;super polite&rdquo;."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a trim ] &nbsp; [ a fresh look ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and whose chair would you sit in?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a trim", "What decided it today: the trim itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a fresh look for something", "Did we get you ready for what you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ passing Station Terrace ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "rise-and-vine",
  "name": "Rise &amp; Vine", "short": "Rise &amp; Vine",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best wine shop in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best wine shop around", "Best wine shop in London",
     "Another review simply calls it &ldquo;the best of the best&rdquo;."),
    ("Staff and owners, all named", "helpful and knowledgeable staff",
     "Owners Lindsay and Guy, and staff Mandi and Chiara, are all thanked by name."),
    ("More than a shop, a place to sit", "even better sit down and have a glass or two",
     "Guests describe walking in for a bottle and staying for a drink at the tables inside."),
    ("Wine tastings guests still talk about", "a fabulous wine tasting evening",
     "One review calls it &ldquo;a bottle at every price point, good vibes, and great conversation&rdquo;."),
  ],
  "router_chips": "[ a glass of wine ] &nbsp; [ a bottle to take home ] &nbsp; [ the tasting ] &nbsp; [ something else ]",
  "lanes": [
    ("a glass of wine", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a bottle to take home", "What decided it today: the bottle itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the tasting", "Did we help you find what you were after today?",
     "[ yes, exactly ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ passing Station Terrace ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "chamberlayne-gastropub",
  "name": "The Chamberlayne", "short": "The Chamberlayne",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Solid pub. Surprisingly refined food.",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A proper night out", "Brilliant buzzing pub",
     "One review names a DJ, football on in the back room, and &ldquo;the best chips ever&rdquo;."),
    ("Staff people name, again and again", "so fun &amp; made us delicious cocktails",
     "Ellen, Becky and Gladson are all thanked by name in separate reviews."),
    ("Food people didn&rsquo;t expect from a pub", "Surprisingly refined food",
     "The steak tartare and Scotch eggs are named, and the barbecue is called &ldquo;cooked to perfection&rdquo;."),
    ("Good for groups and events", "made it easy to book a large group",
     "One review describes catering for a party of 80, another a family event from several continents."),
  ],
  "router_chips": "[ steak tartare ] &nbsp; [ scotch eggs ] &nbsp; [ the barbecue ] &nbsp; [ something else ]",
  "lanes": [
    ("steak tartare", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("scotch eggs", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the barbecue, or a group", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ something was missing ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "birria-taco",
  "name": "Birria Taco", "short": "Birria Taco",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Definitely the best tacos in london",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Tacos people call the best in London", "hands down some of the best Mexican Food we&rsquo;ve had",
     "Another review says simply, &ldquo;definitely the best tacos in London&rdquo;."),
    ("The birria itself, described in detail", "soft shell dipped in the consome and cooked on the flat grill",
     "The lamb version gets its own praise too: &ldquo;so tender, great value for money&rdquo;."),
    ("Staff guests name", "Weam was just soo lovely &amp; helpful",
     "Weam is thanked by name for the warmth of the welcome."),
    ("Halal, and good for a group", "Amazing halal food",
     "One review says to come &ldquo;with a group or as a date&rdquo; for a great time."),
  ],
  "router_chips": "[ beef birria tacos ] &nbsp; [ lamb birria tacos ] &nbsp; [ churros ] &nbsp; [ something else ]",
  "lanes": [
    ("beef birria tacos", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lamb birria tacos", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("churros, or carne asada", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "taste-of-chamberlayne",
  "name": "Taste of Chamberlayne", "short": "Taste of Chamberlayne",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "One of the best coffee shops I&rsquo;ve visited",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee people call their favourite", "Legitamately the best Chai Latte I have ever tasted",
     "The hot chocolate gets the same praise: &ldquo;my favourite one in the area&rdquo;."),
    ("Eggs cooked exactly right", "the Eggs Royale are absolutely delicious, perfectly cooked eggs",
     "The croque monsieur and scrambled eggs get called &ldquo;amazing&rdquo; and &ldquo;cooked to perfection&rdquo; too."),
    ("A cosy spot, good to linger in", "cozy and relaxing",
     "One review came to work for a couple of hours and called it &ldquo;the perfect set up&rdquo;."),
    ("Staff and food, called wonderful together", "the restaurant is wonderful, the food is delicious, and the staff are amazing",
     "Another review simply says &ldquo;lovely staff and great sandwiches&rdquo;."),
  ],
  "router_chips": "[ croque monsieur ] &nbsp; [ eggs royale ] &nbsp; [ a chai latte ] &nbsp; [ something else ]",
  "lanes": [
    ("croque monsieur", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("eggs royale", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a chai latte, or granola", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "aloha-poke",
  "name": "Aloha Poke", "short": "Aloha Poke",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Great food, great people, great prices",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Poke bowls people keep coming back for", "From poke bowls, bubble tea and Japanese street food to great customer service",
     "&ldquo;Yummy pokes and a&ccedil;a&iacute; bowls&rdquo; comes up in more than one review."),
    ("Katsu people ask for by name", "Delicious katsu and fries",
     "One review names the friendly staff and the air conditioning in the same breath."),
    ("A comfy spot, good value", "Very good value and healthy",
     "The interior is called &ldquo;beautifully decorated&rdquo;, with &ldquo;a good atmosphere&rdquo;."),
    ("Staff and prices, called great together", "Great food great people great prices highly recommended",
     "Another review says the staff are &ldquo;really helpful and friendly&rdquo;."),
  ],
  "router_chips": "[ a poke bowl ] &nbsp; [ katsu and fries ] &nbsp; [ an a&ccedil;a&iacute; bowl ] &nbsp; [ something else ]",
  "lanes": [
    ("a poke bowl", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("katsu and fries", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a&ccedil;a&iacute; bowl, or bubble tea", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "shishlique-nw10",
  "name": "Shishlique", "short": "Shishlique",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best mix shawarma in london",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A favourite restaurant, and the best shawarma", "Favourite restaurant in Kensal Rise",
     "Another review calls it &ldquo;the best mix shawarma in London&rdquo;, the meat &ldquo;tender, fresh and nicely cooked&rdquo;."),
    ("Shawarma and Adana people name", "delicious shawarma wraps",
     "One review praises the &ldquo;lovely garlic sauce and nicely spiced Adana&rdquo;."),
    ("Staff guests name", "I was served by ibrahim he was super friendly",
     "Ibrahim is thanked by name for a fast, friendly service."),
    ("Regulars for years, never disappointed", "Been coming here for the last 3 years",
     "Another guest has been going &ldquo;since it opened&rdquo;, always &ldquo;a smile and never disappoints&rdquo;."),
  ],
  "router_chips": "[ mix shawarma ] &nbsp; [ a shawarma wrap ] &nbsp; [ the Adana ] &nbsp; [ something else ]",
  "lanes": [
    ("mix shawarma", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a shawarma wrap", "What decided it today: the wrap itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the Adana, or takeaway", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "sacro-cuore-nw10",
  "name": "Sacro Cuore", "short": "Sacro Cuore",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best pizza this side of Napoli",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Proper Neapolitan, wood-fired", "the best pizza this side of Napoli",
     "A true Kensal Rise staple, loved by regulars for years."),
    ("Years of loyal regulars", "go here every Friday night",
     "Regulars of five, seven years and more come back the same night every week."),
    ("Staff guests name, warmly", "the friendliest people on earth",
     "Andrea, Giuseppe, Laura, Alfonso and Kai are all thanked by name."),
    ("Great value, and the extras", "cheaper than the big chains",
     "The chilli oil is called a must, and the gelato gets its own praise."),
  ],
  "router_chips": "[ Salsiccia e friarielli ] &nbsp; [ the Napoli ] &nbsp; [ Tartufata ] &nbsp; [ something else ]",
  "lanes": [
    ("Salsiccia e friarielli", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Napoli", "What decided it today: the pizza itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Tartufata, or the gelato", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Instagram ]",
  "ps": "",
 },
 {
  "slug": "veras-nw10",
  "name": "Vera&rsquo;s", "short": "Vera&rsquo;s",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best cafe in Kensal Rise and it&rsquo;s not even close",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best cafe, and the best pizza", "the best pizza EV-ER",
     "Another review says simply, &ldquo;best cafe in Kensal Rise and it&rsquo;s not even close&rdquo;."),
    ("Staff guests name, again and again", "Danielle and Nicole are always amazing",
     "Danielle is also called &ldquo;extremely kind, attentive, and professional&rdquo; in a separate review."),
    ("A bakery, brunch and eggs people love", "best smoked salmon and scrambled eggs I have ever had",
     "The mortadella and cheese croissant, and the bread, get named again and again."),
    ("Evening pizza people didn&rsquo;t expect", "Truly awesome pizzas",
     "One review calls it &ldquo;thin and crispy&rdquo;, served Thursday to Saturday evenings."),
  ],
  "router_chips": "[ scrambled eggs ] &nbsp; [ the evening pizza ] &nbsp; [ a focaccia sandwich ] &nbsp; [ something else ]",
  "lanes": [
    ("scrambled eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the evening pizza", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a focaccia sandwich, or the bakery", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "acai-carioca",
  "name": "A&ccedil;a&iacute; Carioca", "short": "A&ccedil;a&iacute; Carioca",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "The a&ccedil;a&iacute; bowls were made to perfection",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A&ccedil;a&iacute; bowls made to perfection", "The a&ccedil;a&iacute; bowls were made to perfection",
     "One review adds, &ldquo;the fruits were really fresh&rdquo;, and the cleanliness too."),
    ("Smoothies people call tasty", "Amazing flavor, healthy and fresh",
     "&ldquo;Tasty smoothies&rdquo; comes up in more than one review."),
    ("Staff guests name", "Gio and Mat were really welcoming",
     "Both are named again in a separate review, and Amanda is thanked by name too."),
    ("A calm spot to stop and recharge", "Very calm and welcoming atmosphere",
     "One review calls it the perfect spot for breakfast, coffee, and to recharge."),
  ],
  "router_chips": "[ an a&ccedil;a&iacute; bowl ] &nbsp; [ a smoothie ] &nbsp; [ orange matcha ] &nbsp; [ something else ]",
  "lanes": [
    ("an a&ccedil;a&iacute; bowl", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a smoothie", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("orange matcha, or coffee", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "almada-bakery",
  "name": "Almada Bakery", "short": "Almada",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "The best pastel de nata in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best pastel de nata in London", "THE BEST pastel de nata in London and trust me I have tried most of them",
     "More than one review repeats it: &ldquo;best pastel de nata I&rsquo;ve ever had&rdquo;."),
    ("Crispy, creamy, made to be savoured", "Crispy and flaky on the outside. The custard is just so creamy and rich",
     "The chicken and chorizo sarnie is also called &ldquo;incredible, best I&rsquo;ve had in a while&rdquo;."),
    ("A workshop guests travel for", "attended a pastel de nata making workshop with Almada, and it was an absolute delight",
     "Another review says they &ldquo;teach you how to make them from scratch&rdquo;."),
    ("Staff who make it feel like home", "So cozy and comfortable! The staff here are so chatty and kind, feels like home",
     "Guests describe being &ldquo;greeted with a smile and a chat&rdquo; every time."),
  ],
  "router_chips": "[ a pastel de nata ] &nbsp; [ the chorizo sarnie ] &nbsp; [ a sweet treat ] &nbsp; [ something else ]",
  "lanes": [
    ("a pastel de nata", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the chorizo sarnie", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a sweet treat, or coffee", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "swanky-nails",
  "name": "Swanky Nails &amp; Facials", "short": "Swanky",
  "kicker": "kensal rise nw10",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "The best mani and pedi in Kensal Rise",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best mani and pedi around", "THE BEST Mani and pedi in Kensal Rise",
     "Another review calls it &ldquo;my favourite mani &amp; pedi&rdquo;, highly recommended."),
    ("Emilia and Albana, the dream team", "Emilia&rsquo;s French manis and Albana&rsquo;s facials are the dream team",
     "Both are thanked by name in review after review, for years running."),
    ("Gentle, careful treatments", "no drills, ever",
     "One review calls it &ldquo;professional, clean, quick and kind&rdquo;."),
    ("Clients travel for it", "I travel 30 minutes to get my nails done here",
     "One review calls it &ldquo;the most personalised and friendly service&rdquo; at a nail bar."),
  ],
  "router_chips": "[ a gel manicure ] &nbsp; [ a facial ] &nbsp; [ light therapy ] &nbsp; [ something else ]",
  "lanes": [
    ("a gel manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a facial", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("light therapy, or a pedicure", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "taj-hair-studio",
  "name": "Taj Hair Studio", "short": "Taj",
  "kicker": "kensal rise nw10",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "The best curly blow dries",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Colour and balayage clients trust", "one of the best places I&rsquo;ve had colour done",
     "One review had a balayage fixed here after another salon left it looking orange."),
    ("Three stylists, each named for something", "Alex and Tarik are absolutely amazing",
     "Mehak is named too, praised for &ldquo;the best attention to detail on the finish&rdquo;."),
    ("The best curly blow dries in town", "They do the BEST curly blow dries",
     "One review says hair &ldquo;always looks bouncy, glamorous and flawless&rdquo;."),
    ("A permanent home for cautious clients", "My hair has officially found its permanent home",
     "One review says they&rsquo;re usually &ldquo;very cautious&rdquo; about who they trust with their hair."),
  ],
  "router_chips": "[ a colour or balayage ] &nbsp; [ a curly blow dry ] &nbsp; [ a cut ] &nbsp; [ something else ]",
  "lanes": [
    ("a colour or balayage", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a curly blow dry", "What decided it today: the style itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cut, or a wash and blow-dry", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "crab-lab",
  "name": "Crab Lab", "short": "Crab Lab",
  "kicker": "kensal rise nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best seafood in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best seafood in London", "THE BEST SEAFOOD IN LONDON",
     "Another review says simply, &ldquo;the best sea food in London&rdquo;."),
    ("The boil, and the sauces people name", "Excellent seafood boil and amazingly cooked every time",
     "The Cajun sauce and the lemon pepper sauce both get named &ldquo;delicious&rdquo;."),
    ("Staff guests name, again and again", "Stanley who served the food is really friendly",
     "Stanley is thanked by name in several reviews, alongside Morris and Gemma."),
    ("Worth booking ahead for", "recommend calling ahead to book a table",
     "One review says the space is small, and another praises how well they handled a large group."),
  ],
  "router_chips": "[ the seafood boil ] &nbsp; [ mussels ] &nbsp; [ crab ] &nbsp; [ something else ]",
  "lanes": [
    ("the seafood boil", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("mussels", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("crab, or the mukbang", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chamberlayne Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "ida-w10",
  "name": "Ida", "short": "Ida",
  "kicker": "queen&rsquo;s park w10",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "One of my favourite restaurants in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called a favourite, again and again", "Gorgeous little neighbourhood restaurant. Intimate and independent, a local gem",
     "One review calls it &ldquo;my new favourite restaurant&rdquo;, another says it &ldquo;exceeded every expectation&rdquo;."),
    ("Homemade pasta, the star of the menu", "The homemade pasta is the star",
     "&ldquo;Outstanding Italian home-made pasta&rdquo; and &ldquo;amazing pasta&rdquo; both come up more than once."),
    ("Intimate, romantic, a place for occasions", "Charming little Italian spot perfect for a romantic evening",
     "Guests describe coming for anniversaries, Valentine&rsquo;s dinners, and Sunday lunches."),
    ("Booking essential, and worth the privilege", "booking is ESSENTIAL",
     "One review calls having Ida as a local restaurant &ldquo;a huge privilege&rdquo;."),
  ],
  "router_chips": "[ homemade pasta ] &nbsp; [ the tiramisu ] &nbsp; [ the crab salad ] &nbsp; [ something else ]",
  "lanes": [
    ("homemade pasta", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the tiramisu", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the crab salad, or starters", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fifth Avenue ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "sudu-nw6",
  "name": "SUDU", "short": "SUDU",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The most authentic Malaysian food I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the most authentic Malaysian food around", "So legit, so nostalgic, and absolutely delish",
     "One review says it brought back &ldquo;younger days having breakfast with my parents&rdquo;."),
    ("Laksa and nasi lemak, named by heart", "Their laksa is sensational. One of my favourite spots for laksa in the whole of London",
     "The nasi lemak, rojak and roti with curry chicken all get named again and again."),
    ("Staff guests name for outstanding service", "the service was amazing, especially from Iverson who made my birthday feel extra special",
     "Dhiya is named too, praised for &ldquo;a very satisfied mood&rdquo; and a 10 out of 10 visit."),
    ("Everything homemade, worth the trip", "everything is homemade",
     "One review says the servers &ldquo;should be paid to teach other restaurants how to serve guests&rdquo;."),
  ],
  "router_chips": "[ the laksa ] &nbsp; [ nasi lemak ] &nbsp; [ roti with curry chicken ] &nbsp; [ something else ]",
  "lanes": [
    ("the laksa", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("nasi lemak", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("roti with curry chicken, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "alice-house-nw6",
  "name": "Alice House Queen&rsquo;s Park", "short": "Alice House",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Somewhere between a pub and a cafe",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A pub-cafe hybrid, good for work or a night out", "great vibe here, went during the day to first have lunch then work a bit",
     "Another review calls it &ldquo;a good pub, with nice food, near home&rdquo;."),
    ("Staff guests name, again and again", "the best service from Niki and stratos they were so so lovely",
     "Vali C and Jimmy are both thanked by name in separate reviews too."),
    ("A buzzing night out, DJ and all", "the venue was buzzing",
     "One review says the DJ played tunes until 1am, and they meant to leave at midnight."),
    ("Charming, comfortable, worth finding locally", "Glad to find a local, good pub, with nice food, near home",
     "Another review calls it &ldquo;a charming and comfortable space&rdquo;."),
  ],
  "router_chips": "[ the lunch menu ] &nbsp; [ a cocktail ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("the lunch menu", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cocktail", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or a pint", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "bobs-cafe-nw6",
  "name": "Bob&rsquo;s Caf&eacute;", "short": "Bob&rsquo;s",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best brunch spot in Queen&rsquo;s Park",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best brunch spot around", "My fav brunch place in Queens Park",
     "Another review says simply, &ldquo;one of my favourite places in London probably&rdquo;."),
    ("Corn fritters and the Mediterranean plate, named by heart", "the Mediterranean plate... not only beautifully prepared, it was absolutely delicious",
     "The corn fritters with poached egg and halloumi, and the French toast, both get named too."),
    ("Staff guests name, again and again", "Simona was our waitress and she was very attentive and kind",
     "Debra and Eve are both thanked by name in separate reviews."),
    ("Great value, worth coming back for", "offers amazing value for money",
     "One review says they&rsquo;ve &ldquo;been here so many times and keep coming back&rdquo;."),
  ],
  "router_chips": "[ corn fritters ] &nbsp; [ the Mediterranean plate ] &nbsp; [ French toast ] &nbsp; [ something else ]",
  "lanes": [
    ("corn fritters", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Mediterranean plate", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("French toast, or coffee", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "casa-felicia-nw6",
  "name": "Casa Felicia", "short": "Casa Felicia",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "like being back on the Amalfi coast",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Southern Italian, full of soul", "like being back on the Amalfi coast",
     "The best Italian in years for many."),
    ("A daily-changing, creative menu", "a triumph",
     "The rigatoni alla Genovese is called that, alongside peach carpaccio and stracciatella."),
    ("Hosts guests name", "Chef Francesco and host Gabriele",
     "Both are felt in the room, and thanked by name."),
    ("For date nights and celebrations", "a real gem in the neighbourhood",
     "Birthdays and anniversaries come up again and again."),
  ],
  "router_chips": "[ the Genovese ] &nbsp; [ vitello tonnato ] &nbsp; [ the crudo ] &nbsp; [ something else ]",
  "lanes": [
    ("the Genovese", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("vitello tonnato", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the crudo, or tiramisu", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Instagram ]",
  "ps": "",
 },
 {
  "slug": "the-salusbury-nw6",
  "name": "The Salusbury Pub &amp; Dining Room", "short": "The Salusbury",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "There&rsquo;s a reason Cillian Murphy used to have a pint here",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A proper local, loved by regulars", "Good local bar and restaurant... Fridays always good to catch up",
     "One review calls it &ldquo;home away from home&rdquo;, and never disappoints."),
    ("Dishes named by heart", "not much has come close to Tarryn&rsquo;s Lobster Linguine",
     "The roast cod is called &ldquo;a masterpiece&rdquo;, and the oysters &ldquo;some of the freshest ever&rdquo;."),
    ("Staff guests name, again and again", "Tarryn, Eddie and the team",
     "Ryan, Mya and Alan are all thanked by name in separate reviews too."),
    ("Worth it for a proper occasion", "Exceptional from first to last",
     "One review describes a table of ten for a family celebration, and a Sunday roast tradition."),
  ],
  "router_chips": "[ the Lobster Linguine ] &nbsp; [ the roast cod ] &nbsp; [ the Sunday Roast ] &nbsp; [ something else ]",
  "lanes": [
    ("the Lobster Linguine", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the roast cod", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the Sunday Roast, or oysters", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "cutting-crew-nw6",
  "name": "Cutting Crew Queens Park", "short": "Cutting Crew",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "I&rsquo;m never going anywhere else",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Clients who stay for years, not visits", "coming to Cutting Crew, Queens Park for the last 20 years",
     "Another review has been coming for over 15 years, calling their stylist &ldquo;my saviour&rdquo;."),
    ("Colour and cuts, done with real skill", "the most beautiful work on my colour and cut",
     "One review says her stylist &ldquo;knows how to deal with my hair, which has life of its own&rdquo;."),
    ("A team, and everyone has their favourite", "Sheryl is a legend",
     "Michelle, Gary, Kay and Giusy are all named too, each with their own devoted regulars."),
    ("Trusted with the hard cases", "Michelle was a gem",
     "One review needed an emergency cut before a shoot; another had given up on hairdressers before finding this one."),
  ],
  "router_chips": "[ a colour ] &nbsp; [ a cut ] &nbsp; [ a blow-dry ] &nbsp; [ something else ]",
  "lanes": [
    ("a colour", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cut", "What decided it today: the style itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a blow-dry, or a trim", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "cafe-jacks-nw6",
  "name": "Cafe Jack&rsquo;s", "short": "Jack&rsquo;s",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best atmosphere for watching the football",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Diona, thanked by name again and again", "Diona was really helpful and made sure my eggs were made with love",
     "Another review says &ldquo;our waitress Diona lit up the room&rdquo;."),
    ("The best spot to watch the football", "3 massive screens all over the shop",
     "One review says their host handled a packed, difficult crowd with patience and warmth."),
    ("Generous brunch, classic plates", "Generous portions and reasonable",
     "The Mediterranean plate and the Jack&rsquo;s Club sandwich both come up more than once."),
    ("Zainab, praised for looking after a full house", "constantly checked on, had our drinks always topped up",
     "One review calls the service &ldquo;warm, attentive, and genuinely friendly&rdquo; from start to finish."),
  ],
  "router_chips": "[ the Mediterranean plate ] &nbsp; [ the Jack&rsquo;s Club ] &nbsp; [ Jack&rsquo;s barbecue ] &nbsp; [ something else ]",
  "lanes": [
    ("the Mediterranean plate", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Jack&rsquo;s Club", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Jack&rsquo;s barbecue, or brunch", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Salusbury Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "tempo-golf-nw6",
  "name": "Tempo Golf Club", "short": "Tempo",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best cappuccino we&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Best coffee in Queens Park, and top golf tech", "Best coffee in Queens Park, super friendly team and nice vibe",
     "One review calls the swing feedback &ldquo;responsive and informative&rdquo;."),
    ("Staff guests name, again and again", "Gabriel will help you feel like you are playing at home",
     "Jeremy, Will, Mattias, Luke and Sam are all thanked by name in separate reviews."),
    ("Warmly welcoming, beginner-friendly", "Whenever you walk in to Tempo you&rsquo;re warmly welcomed",
     "One review says it was a perfect start to golf, &ldquo;without any pressure&rdquo;."),
    ("A proper members&rsquo; spot, worth the location", "this place is incredible",
     "Another review calls it a beautiful street in Queen&rsquo;s Park worth visiting for."),
  ],
  "router_chips": "[ a cappuccino ] &nbsp; [ a simulator session ] &nbsp; [ a beer ] &nbsp; [ something else ]",
  "lanes": [
    ("a cappuccino", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a simulator session", "What decided it today: the game itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beer, or a lesson", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "bar-blondie-nw6",
  "name": "Bar Blondie", "short": "Bar Blondie",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Exactly what we were missing in Queens Park",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("An inspired wine list, chosen with real care", "an incredible wine list thoughtfully put together by Alexandra Price",
     "Another review calls it &ldquo;a cracking wine list&rdquo;, with wines by the glass at every price point."),
    ("Food that surprises, better than expected", "the food was the real surprise",
     "One review calls it &ldquo;Michelin star standard&rdquo;, fresh and natural."),
    ("Alex and her team, called amazing", "Great service from Alex and her team",
     "Another review says &ldquo;the team were amazing, so friendly and attentive&rdquo;."),
    ("A great addition to the street", "Exactly what we were missing in Queens Park",
     "One review calls it &ldquo;the coolest street in queens park&rdquo;."),
  ],
  "router_chips": "[ small plates ] &nbsp; [ a glass of wine ] &nbsp; [ a bottle to share ] &nbsp; [ something else ]",
  "lanes": [
    ("small plates", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a glass of wine", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a bottle to share, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "pyra-nw6",
  "name": "PYR&Aacute;", "short": "Pyr&aacute;",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I had the best food in Queens Park",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best food in Queens Park", "I had the best food in Queens Park",
     "Another review calls it &ldquo;the best place to be in Queens Park&rdquo;."),
    ("The burger and the Basque cheesecake, named by heart", "the burger with goat&rsquo;s cheese and relish.. absolutely off the chart",
     "The Basque cheesecake is named in three separate reviews."),
    ("Staff guests name, again and again", "Tom gave us such a warm welcome",
     "Rita, Jac and James are all thanked by name too, each in a separate review."),
    ("Greek-Spanish fusion, small plates worth sharing", "a mix of Greek and Spanish",
     "The tuna tartare croquettes and the Spanish tortilla both come up as favourites."),
  ],
  "router_chips": "[ the burger ] &nbsp; [ the Basque cheesecake ] &nbsp; [ tuna tartare croquettes ] &nbsp; [ something else ]",
  "lanes": [
    ("the burger", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Basque cheesecake", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("tuna tartare croquettes, or tapas", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "dont-tell-dad-nw6",
  "name": "Don&rsquo;t Tell Dad", "short": "DTD",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Best bakery in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called the best bakery in London", "OUTSTANDING",
     "Another review says simply, &ldquo;best bakery in London&rdquo;."),
    ("Dishes guests dream about", "I will dream about the Vesuvio tomato, graceburn, shallot dish",
     "The oxtail crumpet and lamb main are called &ldquo;particular stand outs&rdquo; too."),
    ("The beating heart of Queen&rsquo;s Park, for regulars", "The anchor to Lonsdale for coffee, pastries, lunch, dinner and drinks",
     "One review says regulars are there &ldquo;every day&rdquo;, calling it &ldquo;the beating heart of QP&rdquo;."),
    ("A queue worth joining early", "Go early, head straight to the bakery and queue up",
     "One review says it &ldquo;exceeded the hype&rdquo; after finally trying it."),
  ],
  "router_chips": "[ the cinnamon roll ] &nbsp; [ the oxtail crumpet ] &nbsp; [ the Vesuvio tomato ] &nbsp; [ something else ]",
  "lanes": [
    ("the cinnamon roll", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the oxtail crumpet", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the Vesuvio tomato, or the lamb main", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "somewhere-in-qp",
  "name": "Somewhere in Queen&rsquo;s Park", "short": "Somewhere in QP",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "Ashley is the best hairdresser I have ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Rescuing colour that went wrong elsewhere", "April did an amazing job to fix my hair",
     "Another review had a balayage &ldquo;transformed to a dark ashy balayage dream&rdquo; after a bad box dye."),
    ("A stylist for everyone, each with devoted regulars", "The team at Somewhere in Queens Park is the best of the best",
     "Eddie, Hannah, Kate, Michaela, Holly and Tullulah are all named too, each in separate reviews."),
    ("Better than the high-end salons abroad", "I&rsquo;ve had my hair done in all major high end salons in London, Milan, Dubai",
     "That same review calls Ashley &ldquo;the best hairdresser I have ever had&rdquo;."),
    ("New to the area, quickly became the local favourite", "recently moved to QP and was worried about finding a new hairdresser",
     "Another review had just moved to Queens Park and was &ldquo;thrilled to have found a great salon&rdquo;."),
  ],
  "router_chips": "[ a balayage ] &nbsp; [ a cut and blow-dry ] &nbsp; [ a colour ] &nbsp; [ something else ]",
  "lanes": [
    ("a balayage", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cut and blow-dry", "What decided it today: the style itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a colour, or a wash", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "absolute-studios-qp",
  "name": "Absolute Studios Queen&rsquo;s Park", "short": "Absolute Studios",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "clients", "guest": "client",
  "card_place": "by the till",
  "hook": "it has changed my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called a favourite, after trying many others", "This is my favourite Pilates studio in London",
     "One review says it &ldquo;has changed my life&rdquo;, and another calls the team an &ldquo;incredible community&rdquo;."),
    ("Real results clients feel", "my strength, mobility, and posture have definitely improved",
     "Another review says it made them &ldquo;the fittest I&rsquo;ve ever been&rdquo;."),
    ("Instructors clients name, again and again", "Shout out to Anser and Gurdev, major rockstars",
     "Gabriella, Vinny and Emily are all named too, each in separate reviews."),
    ("A calm, bright space that welcomes beginners", "beautiful lofted ceilings, which makes it feel really calm and inviting",
     "One review says the beginner class is &ldquo;challenging enough to make changes but not so hard it puts you off&rdquo;."),
  ],
  "router_chips": "[ a beginner class ] &nbsp; [ a reformer class ] &nbsp; [ an intermediate class ] &nbsp; [ something else ]",
  "lanes": [
    ("a beginner class", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a reformer class", "What decided it today: the class itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("an intermediate class, or mat Pilates", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "carmel-qp",
  "name": "Carmel Queen&rsquo;s Park", "short": "Carmel",
  "kicker": "queen&rsquo;s park nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Food was sensational",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Called sensational, dish after dish", "every dish was absolutely delicious",
     "Another review calls the food &ldquo;exceptional&rdquo; from start to finish."),
    ("Small plates guests recommend by name", "I&rsquo;d highly recommend the burrata flatbreads, campfire potatoes, smoked taramasalata, crispy squid and Casa Picantes",
     "The same review calls the restaurant itself &ldquo;beautiful, with a lovely atmosphere&rdquo;."),
    ("Staff guests name, again and again", "Our waitress Maria was amazing and looked after us so well",
     "Sasha, Sykira and Emilio are all thanked by name too, each in a separate review."),
    ("Worth it for an occasion, or just a summer evening", "Perfect for a summers evening",
     "One review says a birthday there felt like &ldquo;the most fantastic evening&rdquo;."),
  ],
  "router_chips": "[ burrata flatbreads ] &nbsp; [ campfire potatoes ] &nbsp; [ crispy squid ] &nbsp; [ something else ]",
  "lanes": [
    ("burrata flatbreads", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("campfire potatoes", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("crispy squid, or Casa Picantes", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Lonsdale Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "ariana-ii",
  "name": "Ariana II", "short": "Ariana II",
  "kicker": "kilburn nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Samira is a legend! Will be back",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "Samira is a legend! Will be back",
     "Hamid and Hameed are named too, each in more than one review."),
    ("The Kabuli Palow, recommended again and again", "definitely try the Kabuli Palow, it&rsquo;s delicious",
     "Another review calls the lamb shank version &ldquo;lush&rdquo;, with a very big portion."),
    ("The go-to before a show at the Kiln", "Great place for pre-theatre eats",
     "The Kiln Theatre is round the corner, and more than one review mentions timing dinner around a show."),
    ("Regulars who keep coming back", "Our go to in Kilburn. Has never failed us",
     "Another review says they&rsquo;ve brought all their friends here, because &ldquo;it&rsquo;s always an incredible experience&rdquo;."),
  ],
  "router_chips": "[ Kabuli Palow ] &nbsp; [ the mantu ] &nbsp; [ Lamb Karahi ] &nbsp; [ something else ]",
  "lanes": [
    ("Kabuli Palow", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the mantu, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Lamb Karahi, or a curry", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kilburn High Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "quartieri",
  "name": "Quartieri", "short": "Quartieri",
  "kicker": "kilburn nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best Italian in west London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "Rahul was very nice with us and the food was fantastic",
     "Rahul is thanked by name in review after review, for pasta, pizza and service alike."),
    ("Pizza guests call the best they&rsquo;ve had", "one of the best pizzas we&rsquo;ve ever had",
     "Another review calls it &ldquo;proper thin, light base with a nice crisp edge&rdquo;."),
    ("The chef guests ask for by name", "Alfredo top chef in Kilburn",
     "Another review thanks &ldquo;chef Alfredo&rdquo; directly for the meal."),
    ("Great value, especially the lunch offer", "Authentic Italian food and great value, especially with the lunch offer",
     "One review calls it &ldquo;a little gem in Kilburn&rdquo;."),
  ],
  "router_chips": "[ a pizza ] &nbsp; [ the carbonara ] &nbsp; [ prawn pasta ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the carbonara, or a pasta", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("prawn pasta, or a starter", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kilburn High Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "anjanaas",
  "name": "Anjanaas Restaurant", "short": "Anjanaas",
  "kicker": "willesden lane nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best South Indian restaurant in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Archana&rsquo;s service was excellent she was attentive",
     "Vishnu is thanked by name too, in the owner&rsquo;s own replies as much as the reviews."),
    ("A dish guests still talk about", "The steamed fish was incredibly fresh, delicate, and packed with flavour",
     "Another review says the lamb spinach curry was just as memorable."),
    ("Regulars who&rsquo;ve come back for years", "Been coming here for nearly 20 years and will continue to do so",
     "Another review says it &ldquo;transports me back to our trip to Kerala&rdquo;."),
    ("Genuinely good for vegetarian and vegan guests", "Vegan diet catered for exceptionally well",
     "One review wants to try everything on the menu, after loving what they had."),
  ],
  "router_chips": "[ the steamed fish ] &nbsp; [ a dosa ] &nbsp; [ a curry ] &nbsp; [ something else ]",
  "lanes": [
    ("the steamed fish", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a dosa, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a curry, or a main", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Willesden Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "kaipiras",
  "name": "Kaipiras by Barraco", "short": "Kaipiras",
  "kicker": "kilburn nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Probably the best steak I&rsquo;ve ever had!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Regulars who&rsquo;ve been coming for over a decade", "I&rsquo;ve been going to Kaipiras for at least a dozen years",
     "Another review calls the atmosphere &ldquo;laid back and authentic Brazilian&rdquo;."),
    ("Authentic Brazilian food, and genuinely good value", "Very good authentic Brazilian food and amazing value for money",
     "Not a fancy place in terms of ambiance, but people keep coming back for the food."),
    ("The dishes guests order by name", "Coxinha de galinha, risole e bolinho de bacalhau were amazing!",
     "The same review says the feijoada, vaca and moquecas were &ldquo;all authentic&rdquo;."),
    ("A hidden gem, worth seeking out", "Super fun authentic and delicious Brazilian place hidden away",
     "Another review calls it simply &ldquo;the best Brazilian restaurant in London&rdquo;."),
  ],
  "router_chips": "[ feijoada ] &nbsp; [ the steak ] &nbsp; [ a caipirinha ] &nbsp; [ something else ]",
  "lanes": [
    ("feijoada, or a main", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the steak, or a grill", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a caipirinha, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kingsgate Place ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "sweet-n-savoury",
  "name": "Sweet N Savoury", "short": "Sweet N Savoury",
  "kicker": "kilburn nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "The best coffee shop in kilburn",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name", "Best cakes in the area. Everything is a possibility and they always have a solution",
     "That review, and others, thank Saeid directly for making it happen."),
    ("Custom cakes guests trust for big occasions", "I ordered a mermaid theme birthday cake for my daughter&rsquo;s 4th Birthday",
     "The design was &ldquo;as I expected it&rdquo;, and the cake itself well loved."),
    ("Persian confectionery, and coffee called the best in Kilburn", "Great persian confectionery, we love their cakes!",
     "Another review calls it simply &ldquo;the best coffee shop in kilburn&rdquo;."),
    ("Cakes made for the moments that matter", "Thank you for the amazing Letter cake you have made for my son&rsquo;s First Holy Communion",
     "Another review calls the whole shop simply &ldquo;the best cake in London, fresh, smooth and delicious&rdquo;."),
  ],
  "router_chips": "[ a custom cake ] &nbsp; [ a pastry ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("a custom cake", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pastry, or a treat", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or a tea", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kilburn High Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "hart-and-lova",
  "name": "Hart &amp; Lova Bakery", "short": "Hart &amp; Lova",
  "kicker": "belsize road nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Probably the best bakery in the area",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A favourite bakery in the area", "one of the best bakeries in London.. especially love the cinnamon roll!",
     "Another review calls the cinnamon rolls &ldquo;perfectly crispy&rdquo; around the edges."),
    ("Custom cakes for the big occasions", "Hart &amp; Lova bakery offers a wide range of custom cake options for birthdays, weddings, and special occasions",
     "One review had a last-minute cake for 20 people made with no fuss at all."),
    ("Regulars who come back every week", "Been coming here every week for the last two years and I&rsquo;ve never been disappointed",
     "Another review calls it &ldquo;this Aussie family&rsquo;s go-to in the area&rdquo;."),
    ("Small details guests notice and mention", "even while waiting, I was given a small glass of orange juice",
     "The same review calls it among the best orange juice they&rsquo;ve had in London."),
  ],
  "router_chips": "[ a cinnamon roll ] &nbsp; [ a custom cake ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("a cinnamon roll", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a custom cake", "What decided it today: the design itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or a tea", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Belsize Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "kiln-theatre",
  "name": "Kiln Theatre", "short": "Kiln Theatre",
  "kicker": "kilburn nw6",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "A brilliant theatre, cinema and cafe/restaurant in one",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests call genuinely thoughtful", "very friendly staff who were great with my friends daughter who lives with a disability",
     "Another review says staff &ldquo;showed great empathy to people who were challenged with eye sight&rdquo;."),
    ("A detail few venues think to offer", "they have a prayer space available, which is such a thoughtful",
     "That same review calls it a genuinely thoughtful touch to find in a theatre."),
    ("The cafe and bar, praised on their own", "Lovely cafe with fab healthy cakes",
     "Another review calls the whole place simply &ldquo;a brilliant theatre, cinema and cafe/restaurant in one&rdquo;."),
    ("A small theatre where every seat feels close", "So well designed that there&rsquo;s no bad seats in the house",
     "Another review says it&rsquo;s &ldquo;small, so the plays become more involving&rdquo;."),
  ],
  "router_chips": "[ a show ] &nbsp; [ the cinema ] &nbsp; [ the cafe or bar ] &nbsp; [ something else ]",
  "lanes": [
    ("a show", "Would you come back for another show, and what would bring you back?",
     "[ yes, easily ] [ maybe, depends what&rsquo;s on ] &middot; in their own words"),
    ("the cinema", "Did the screening itself feel right, seats and sound included?",
     "[ perfect ] [ something felt off ] &middot; in their own words"),
    ("the cafe or bar", "Did we have everything you wanted before the show?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kilburn High Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "the-dawn-seal",
  "name": "The Dawn Seal", "short": "The Dawn Seal",
  "kicker": "abbey road nw8",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best coffee, orange juice &amp; pancakes in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "the staff are friendly, and Mr. Mohammed really friendly and kind person",
     "Another review says the server ran down the road to return a bag someone left behind."),
    ("A dish guests specifically recommend", "Try their kimchi eggs, one of the best dishes I&rsquo;ve had",
     "The same review calls it their favourite place in London, never once disappointed."),
    ("Quickly become a local favourite", "This has quickly become our favourite local Breakfast/brunch/lunch spot",
     "The same review calls it &ldquo;independent, with great food made to order and good coffee&rdquo;."),
    ("The stop after Abbey Road Studios", "Cute coffee shop on Abbey Rd, perfect stop after we went to the Abbey Rd studio and shop",
     "Another review calls it simply &ldquo;a true gem on Abbey Road&rdquo;."),
  ],
  "router_chips": "[ kimchi eggs ] &nbsp; [ pancakes ] &nbsp; [ a pastrami sandwich ] &nbsp; [ something else ]",
  "lanes": [
    ("kimchi eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pancakes, or a brunch", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastrami sandwich", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Abbey Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "almas",
  "name": "Almas Restaurant", "short": "Almas",
  "kicker": "abbey road nw8",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the best Iranian restaurant in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name, again and again", "Maral was so warm, friendly, and welcoming",
     "Guests spell her name differently, Maral, Morale, Marall, but always mean the same person."),
    ("A small hospitality touch guests remember", "They have us delicious complimentary Persian tea! Yummy",
     "Another review calls the whole atmosphere &ldquo;very stylish, with reasonable prices&rdquo;."),
    ("Trusted for weddings and private celebrations", "Very much enjoyed my wedding here :)",
     "Another review says the private hall downstairs made a birthday party feel properly looked after."),
    ("Authentic touches guests specifically call out", "the best Doogh I&rsquo;ve had in a while!",
     "Another review calls the Iranian ice cream the best they&rsquo;ve had."),
  ],
  "router_chips": "[ a main dish ] &nbsp; [ Persian tea ] &nbsp; [ Doogh or ice cream ] &nbsp; [ something else ]",
  "lanes": [
    ("a main dish", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Persian tea, or dessert", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Doogh, or ice cream", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Abbey Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "chicago-pizza",
  "name": "Chicago Pizza", "short": "Chicago Pizza",
  "kicker": "kilburn ln w10",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "one of the best pizza places in town",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name", "Massive thanks to Mujib, made us feel welcomed",
     "Another review calls the staff &ldquo;very kind and co operating&rdquo;."),
    ("Pizza guests call properly done", "The crust is perfectly crispy on the outside and soft on the inside",
     "The same review says the toppings are &ldquo;always fresh&rdquo;."),
    ("Regulars who&rsquo;ve ordered since they opened", "I use this pizza since they open never disappoint from them",
     "Another review has ordered from them for ten years straight."),
    ("The go-to for a late night order", "a perfect store for a late night munch",
     "Another review calls it simply &ldquo;the best pizza in town&rdquo;."),
  ],
  "router_chips": "[ a Margherita ] &nbsp; [ Chicken feast ] &nbsp; [ a delivery order ] &nbsp; [ something else ]",
  "lanes": [
    ("a Margherita", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Chicken feast, or a pizza", "What decided it today: the pizza itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a delivery order", "Did everything arrive the way you expected today?",
     "[ yes, all good ] [ something wasn&rsquo;t right ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Kilburn Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "double-shot",
  "name": "Double Shot", "short": "Double Shot",
  "kicker": "harrow road nw10",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "one of the best coffee shops hands down",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name, again and again", "Ali had our burgers done in record time and baked the freshest pistachio cookies",
     "Lexi is named too, for coffee &ldquo;lovely&rdquo; enough that one review hopes she stays on permanently."),
    ("The cookie guests would fight for", "I would wage wars for the pistachio and chocolate cookie",
     "Another review calls it simply &ldquo;the best cookies for miles&rdquo;."),
    ("A relaxed spot regulars use to study or work", "I always come here to study and always love the atmosphere here, it&rsquo;s very relaxing",
     "Another review calls it &ldquo;perfect place to study or get some work done&rdquo;."),
    ("A hidden gem, worth the find", "Amazing food, amazing coffee, a hidden gem for sure",
     "Another review says they went six days in a row while visiting London."),
  ],
  "router_chips": "[ a burger ] &nbsp; [ a pistachio cookie ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("a burger", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pistachio cookie", "What decided it today: the taste itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or a latte", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Harrow Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "nola-coffee",
  "name": "Nola Coffee", "short": "Nola",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "This coffee genuinely made my eyes light up",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The barista guests specifically ask for", "Kyumin is the best barista there is and makes an incredible coffee every single time",
     "Philip, Becca, Gian and Filipe are all thanked by name too, each in a separate review."),
    ("A dish guests order without thinking twice", "The egg mayo brioche was amazing",
     "Another review calls the cheese and marmite swirl &ldquo;one of SE London&rsquo;s best exports&rdquo;."),
    ("Regulars who&rsquo;ve been coming for years", "Still, five years on, my hands-down favourite spot in London for a coffee",
     "Another review moved to be five minutes away, just to make it their local."),
    ("Small touches guests specifically call out", "even a solid decaf option! Very nice touch for oat milk to be free",
     "Another review mentions a stamp card, a nice perk for regulars."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ the egg brioche ] &nbsp; [ a cinnamon roll ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the egg brioche, or a bake", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cinnamon roll", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "petitou",
  "name": "Petitou Caf&eacute;", "short": "Petitou",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The quiches here are heavenly",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "staff were very friendly, Stephanie helped me choose",
     "Another review calls the whole team &ldquo;polite, friendly and welcoming&rdquo;."),
    ("The quiche, bought for years running", "I&rsquo;ve been buying them for years and I&rsquo;m always looking forward to the next one",
     "Another review calls it &ldquo;always great quality&rdquo;, alongside &ldquo;brilliant&rdquo; Portuguese custard tarts."),
    ("A terrace guests love just for sitting in", "A shady terrace on a quiet-ish road with just enough people watching and good coffee",
     "One review simply calls it &ldquo;such a nice terrace&rdquo;."),
    ("A toastie guests specifically recommend", "Lovely coffee and a brilliant cheese toastie. The chilli jam and tomato just elevates it!",
     "Another review calls the brownie &ldquo;the best I&rsquo;ve had in ages&rdquo;."),
  ],
  "router_chips": "[ a quiche ] &nbsp; [ a cheese toastie ] &nbsp; [ a custard tart ] &nbsp; [ something else ]",
  "lanes": [
    ("a quiche", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cheese toastie", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a custard tart, or cake", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Choumert Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "dovedales",
  "name": "Dovedales Bakery", "short": "Dovedales",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the sourdough cheese and kimchi toasties were incredible",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Josh who served us was absolutely lovely",
     "Another review calls Louis &ldquo;impeccable in every way, hospitable, kind, a great vibe&rdquo;."),
    ("A dish guests wish they saw more often", "the cinnamon focaccia was outstanding but only seen once",
     "Another review calls the kimchi and cheese toastie &ldquo;incredible and really well priced&rdquo;."),
    ("A garden guests come back for", "Lovely cafe with leafy courtyard and outdoor seating",
     "Another review calls it &ldquo;a lovely little garden to sit in&rdquo;."),
    ("A quiet spot regulars use to work", "Especially good for getting work / study done in the summer",
     "Another review calls it &ldquo;perfect for a work-from-home day outside the house&rdquo;."),
  ],
  "router_chips": "[ a tuna melt ] &nbsp; [ a toastie ] &nbsp; [ a matcha latte ] &nbsp; [ something else ]",
  "lanes": [
    ("a tuna melt", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a toastie, or a bake", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a matcha latte", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Blenheim Grove ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "begging-bowl",
  "name": "The Begging Bowl", "short": "The Begging Bowl",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best Thai food we had out of Thailand",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "they asked for all the specifics and catered to it perfectly. Thank you to Adam",
     "Rema and Rima are both thanked by name too, each in a separate review."),
    ("The dish guests specifically recommend", "The betel leaves are like an insane party in your mouth",
     "Another review calls the condensed milk ice cream &ldquo;the best ever&rdquo;, according to the whole table."),
    ("Regulars who&rsquo;ve been coming for over a decade", "I have been coming here for over 13 years and it is still fantastic",
     "Another review lived in Thailand for years and still calls this the best Thai food they&rsquo;ve had."),
    ("Trusted for the nights that matter", "helping me map out a shared menu, and delivering a real feast",
     "Another couple chose it for their dinner the night before their wedding."),
  ],
  "router_chips": "[ betel leaf ] &nbsp; [ seabass ] &nbsp; [ cashew cake ] &nbsp; [ something else ]",
  "lanes": [
    ("betel leaf, or a starter", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("seabass, or a curry", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cashew cake, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "levan",
  "name": "Levan Restaurant", "short": "Levan",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Matthew put the A in atmosphere",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Our chat with Dylan was a real highlight too",
     "Jess and Chloe are both thanked by name too, each in a separate review."),
    ("A wine list guests specifically praise", "Tasteful food combinations and smart winelist",
     "Another review calls it simply &ldquo;a fab wine list&rdquo;."),
    ("A dish guests didn&rsquo;t expect to love this much", "tartare rosti an absolute smash",
     "Another review says the oysters were &ldquo;by far the best&rdquo;."),
    ("Small touches that make an occasion feel special", "They overheard us speaking about his birthday and brought a little candle out with dessert",
     "Another review says the team made a staff summer party &ldquo;incredible&rdquo;."),
  ],
  "router_chips": "[ oysters ] &nbsp; [ steak and chips ] &nbsp; [ moules and frites ] &nbsp; [ something else ]",
  "lanes": [
    ("oysters, or a starter", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("steak and chips", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("moules and frites", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Blenheim Grove ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "lai-rai",
  "name": "Lai Rai", "short": "Lai Rai",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Pretty sure this is the best beef tartare in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The waitress guests specifically ask for", "eddie was the best waitress!",
     "Another review calls the whole team &ldquo;knowledgeable, warm and relatable&rdquo;."),
    ("Recognised beyond just Google reviews", "It&rsquo;s easy to see why the restaurant is recognised in the Michelin Guide",
     "The same review calls the food &ldquo;delicious, full of flavour, and clearly made with care&rdquo;."),
    ("A dish guests call the best they&rsquo;ve had", "the Bahn Mi was outstanding. The best I&rsquo;ve had to date",
     "Another review calls the beef tartare &ldquo;pretty sure&rdquo; the best in London."),
    ("Genuinely easy for gluten-free guests", "Great for gluten free also, almost every dish was gf",
     "One review says the whipped tofu was simply &ldquo;divine&rdquo;."),
  ],
  "router_chips": "[ the beef tartare ] &nbsp; [ a Bahn Mi ] &nbsp; [ whipped tofu ] &nbsp; [ something else ]",
  "lanes": [
    ("the beef tartare", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a Bahn Mi", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("whipped tofu, or a small plate", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "yadas-kitchen",
  "name": "Yada&rsquo;s Kitchen", "short": "Yada&rsquo;s",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "one of the most authentic Middle Eastern restaurants in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name", "amazing dinner, so accommodating, food delicious. joe looked after us",
     "Another review calls the whole team &ldquo;so friendly and go above and beyond&rdquo;."),
    ("Small touches that make an occasion feel special", "they happily had the cake delivered direct to the restaurant, looking after it all day so I didn&rsquo;t need to worry about carrying it in with me",
     "Another review had a surprise birthday meal here, calling the staff &ldquo;absolutely lovely and so helpful&rdquo;."),
    ("A dish guests order without needing to think", "The falafel was divine!",
     "Another review calls the pistachio hummus &ldquo;so good&rdquo;, and the lamb shawarma &ldquo;gorgeous&rdquo;."),
    ("A detail that makes an evening easy", "the fact you can bring your own wine too made the evening all the more special",
     "Another review calls the whole evening &ldquo;an absolute feast&rdquo;, with a lovely wine of their own."),
  ],
  "router_chips": "[ falafel ] &nbsp; [ lamb shawarma ] &nbsp; [ pistachio hummus ] &nbsp; [ something else ]",
  "lanes": [
    ("falafel, or a starter", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lamb shawarma", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("pistachio hummus, or a dip", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "mr-bao",
  "name": "Mr Bao", "short": "Mr Bao",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the closest thing to heaven you will experience in the life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Special shoutout to Tilly, Flo and Josh who look after you better than anywhere else in South",
     "Finn, Holly, Bryn and Serena are all thanked by name too, each in a separate review."),
    ("The bao bun guests can&rsquo;t stop ordering", "the shiitake mushroom bao bun is divine",
     "Another review calls the brisket and pork baos &ldquo;phenom&rdquo;."),
    ("Loved enough to become the last meal before leaving London", "Mr Bao is the one restaurant we really miss. We made sure to have our last meal here before we left London",
     "Another review calls it simply &ldquo;hands down my favourite restaurant in London&rdquo;."),
    ("Trusted for birthdays and celebrations", "I was taken here for my birthday and had the absolute best time",
     "Another review says the staff made a big group booking for a birthday run smoothly from start to finish."),
  ],
  "router_chips": "[ a bao bun ] &nbsp; [ corn ribs ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "lanes": [
    ("a bao bun", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("corn ribs, or a side", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "kruk",
  "name": "Kruk", "short": "Kruk",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "the most authentic Thai food I have found in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "The staff are lovely, especially Josh and Jack",
     "Another review says Jack was &ldquo;knowledgeable and easy on the eye&rdquo;."),
    ("A dish vegetarians and meat-eaters both ask for", "Hands down the best thing I ate was the vegan pork belly",
     "One review says it finally let a vegetarian and a meat-eating partner order the same dish, and both love it."),
    ("Guests compare it to London&rsquo;s best Thai kitchens", "Excellent Thai on the level of London&rsquo;s best (Kiln, Som Saa)",
     "Another review calls it &ldquo;probably the most authentic Thai food&rdquo; they&rsquo;ve found in London."),
    ("Spice guests call properly authentic, not diluted", "Great blend of flavour and spice. Its not just heat for the sake of it, but actually balanced well in the dish",
     "Another review puts it simply: &ldquo;real Thai food isn&rsquo;t for you if you don&rsquo;t like intense spice&rdquo;."),
  ],
  "router_chips": "[ vegan pork belly ] &nbsp; [ papaya salad ] &nbsp; [ a curry ] &nbsp; [ something else ]",
  "lanes": [
    ("vegan pork belly", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("papaya salad, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a curry, or a main", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Blenheim Grove ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "el-vermut",
  "name": "El Vermut", "short": "El Vermut",
  "kicker": "nunhead se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "one of my favourite spots in the whole of London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Jazz the bartender was so kind and makes a delicious drink",
     "Otto, Maria, Maya and Tess are all named too, each in a separate review."),
    ("The specialty guests come specifically for", "Good value and nice selection of red, ros&eacute; and white vermouths",
     "Another review calls the old fashioned &ldquo;a particular highlight&rdquo;."),
    ("Trusted for birthdays and private parties", "I had the pleasure of holding my 30th birthday party here in the function room",
     "Another review calls it simply &ldquo;the best birthday of my life&rdquo;."),
    ("Staff guests praise for handling a hard night well", "it was an incredibly rowdy group of people who were trying to cause trouble and they sorted it out",
     "Several reviews from the same night separately thank the team for handling it &ldquo;better than I could have myself&rdquo;."),
  ],
  "router_chips": "[ a vermouth ] &nbsp; [ an old fashioned ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "lanes": [
    ("a vermouth", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an old fashioned", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Nunhead Green ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "general-store",
  "name": "General Store", "short": "General Store",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "one of the best banana bread i&rsquo;ve ever tried",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name", "Katherine was super helpful with ordering online, with all orders being sent out straight away",
     "The banana bread, a guest favourite, is made just for the shop by Mich&egrave;le."),
    ("A treat guests call the best they&rsquo;ve ever had", "without question it&rsquo;s the best I&rsquo;ve ever had in my life",
     "That&rsquo;s the salted caramel chocolate bar, a treat one couple say they return for again and again."),
    ("A genuine local favourite, coffee and all", "These guys genuinely provide me psychological support as well as coffee",
     "The same review calls it &ldquo;a genuine local gem&rdquo;, highly dog friendly too."),
    ("Quality guests say is worth seeking out", "Stocks the best kimchi in London",
     "Another review calls the fresh pesto sold here &ldquo;really excellent&rdquo;."),
  ],
  "router_chips": "[ banana bread ] &nbsp; [ a coffee ] &nbsp; [ the salted caramel bar ] &nbsp; [ something else ]",
  "lanes": [
    ("banana bread", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee, or a pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the salted caramel bar", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "gather-peckham",
  "name": "Gather Peckham", "short": "Gather",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "The loveliest zero waste shop with an amazing selection",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The refill system guests specifically praise", "Biggest pro is the jars they offer up for customer use",
     "Another review calls it &ldquo;an easy to use and understand system&rdquo;, even on a first visit."),
    ("A product guests keep coming back for", "Come for the fresh ground peanut butter, stay for everything else!",
     "Another review says it has &ldquo;everything you could need in the eco world&rdquo;."),
    ("Sustainable, without the lecture", "Taking care of yourself and the environment without fuss or virtue signalling couldn&rsquo;t be easier",
     "Another review calls the whole shop &ldquo;relaxed and friendly&rdquo;."),
    ("Regulars who&rsquo;ve shopped here for years", "Have used gather for the last few years for various household items which can be purchased as refills",
     "One review simply hopes to see this kind of shop open where they live too."),
  ],
  "router_chips": "[ a refill ] &nbsp; [ peanut butter ] &nbsp; [ cleaning products ] &nbsp; [ something else ]",
  "lanes": [
    ("a refill", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("peanut butter, or a pantry item", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cleaning products", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "review-bookshop",
  "name": "Review Bookshop", "short": "Review",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Amazing recommendations, lovely folks working there",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests call knowledgeable, not just friendly", "With knowledgeable, super helpful staff, it&rsquo;s a joy to visit and browse",
     "Another review calls the recommendations themselves &ldquo;amazing&rdquo;."),
    ("Special orders guests can actually count on", "will order you any selection of books to arrive pretty much always next day",
     "Another review says a missing book normally arrives &ldquo;in a couple of days&rdquo;."),
    ("A place guests trust for what they didn&rsquo;t know to look for", "always find something great which I&rsquo;ve never heard of or seen anywhere else",
     "Another review calls it simply &ldquo;a great little neighbourhood bookshop&rdquo;."),
    ("Regulars who&rsquo;ve chosen it over Amazon, since it opened", "forget amazon and get yourself down there, as I have been regularly since it opened",
     "Another review calls it &ldquo;my go to for physical books&rdquo;."),
  ],
  "router_chips": "[ a novel ] &nbsp; [ a recommendation ] &nbsp; [ a special order ] &nbsp; [ something else ]",
  "lanes": [
    ("a novel", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a recommendation", "What decided it today: the cover, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a special order", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "139-fika",
  "name": "139 Fika", "short": "139 Fika",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Easily the best Caribbean food I&rsquo;ve had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests call genuinely accommodating, prams and all", "Staff were very sweet, especially as we had a pram with us, and made sure we were comfortable",
     "Another review says staff were &ldquo;so accommodating&rdquo; for a family with a newborn too."),
    ("A dish guests specifically recommend", "great coffee, amazing cinnamon buns and best smashed avocado in the area",
     "Another review recommends the scrambled ackee, a Caribbean classic done right."),
    ("A place guests call a credit to the neighbourhood", "Such a fab place with a brilliant owner and team, delicious food &amp; true community spirit",
     "Another review calls it simply &ldquo;a credit to peckham&rdquo;."),
    ("Regulars who call it their favourite local", "My favourite local - food always exceptional!",
     "Another review has &ldquo;been here loads&rdquo; and will always recommend it."),
  ],
  "router_chips": "[ the scrambled ackee ] &nbsp; [ smashed avocado ] &nbsp; [ a cinnamon bun ] &nbsp; [ something else ]",
  "lanes": [
    ("the scrambled ackee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("smashed avocado, or a brunch", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cinnamon bun", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "artusi",
  "name": "Artusi", "short": "Artusi",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "One of the best dining experiences I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Regulars who&rsquo;ve been coming since it opened", "The best thing about Artusi is its consistency; I&rsquo;ve been eating there since it opened and the food is always delicious and great value",
     "Another review celebrated the restaurant&rsquo;s 12th birthday there, calling the ambience &ldquo;really great&rdquo;."),
    ("A dish guests specifically ask for", "it&rsquo;s the best ice cream I&rsquo;ve ever had!",
     "That&rsquo;s the Marmalade cream, and another review calls the pannacotta &ldquo;the best I have ever had&rdquo; too."),
    ("Genuinely careful with allergies and dietary needs", "Staff checked in well in advance about dietaries and again on the night to make sure everyone was catered for",
     "Another review calls it &ldquo;amazing with nut allergy needs&rdquo;."),
    ("Trusted for birthdays and private celebrations", "designed a menu that was delicious, generous and interesting",
     "Another review says the sharing menu for a table of 10, including two children, was &ldquo;wonderful&rdquo;."),
  ],
  "router_chips": "[ the pasta ] &nbsp; [ the pannacotta ] &nbsp; [ the early bird menu ] &nbsp; [ something else ]",
  "lanes": [
    ("the pasta", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the pannacotta, or a dessert", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the early bird menu", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти все они
  # от давних постоянников, значит про новых людей в них не сказано ничего
  "gap": "Almost every review here is from someone who already loves you. The one thing they can&rsquo;t "
         "show is how a new person finds you today, and what would bring them in for the first time.",
  "asks": [
    "Whether the people who book a birthday here came from a friend, or from Google.",
    "Which dessert people would come back for on its own, and which they order only because it arrived.",
    "Whether the early bird menu brings in new people, or goes to regulars who would have come anyway.",
  ],
  "ps": "",
 },
 {
  "slug": "pizza-nerds",
  "name": "Pizza Nerds Peckham", "short": "Pizza Nerds",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best pizza I&rsquo;ve eaten outside of Italy!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically hope serves them", "If you get served by Lorenzo, you&rsquo;re in very good hands, great guy, really knowledgable and great fun",
     "Edie, Radhika, Davide, Matteo and chef Gio are all named too, each in a separate review."),
    ("The dough guests can&rsquo;t stop talking about", "The dough is perfectly light, fluffy and crispy, with amazing fresh ingredients that make every bite taste authentic",
     "Another review simply says &ldquo;the dough is outrageously good&rdquo;."),
    ("Genuinely careful with dietary needs", "I have food intolerances and they took it very seriously",
     "Another review says the team followed up personally after hearing feedback wasn&rsquo;t quite perfect."),
    ("Quickly became the new local favourite", "Was very sad when the other pizza spot shut down as it was my local, but was SO happy to see another one opened up",
     "The same review calls it &ldquo;happy to have a new local spot&rdquo;, with squishy dough and flavourful sauce."),
  ],
  "router_chips": "[ London Style pizza ] &nbsp; [ Neapolitan pizza ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "lanes": [
    ("London Style pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Neapolitan pizza", "What decided it today: the pizza itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "081-pizzeria",
  "name": "081 Pizzeria Peckham", "short": "081 Pizzeria",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "100% my favourite pizza in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically hope serves them", "Greta served me on my most recent visit and she was friendly and clearly passionate about the food",
     "Ciro and Giovanni are both named too, each thanked in a separate review."),
    ("A specialty guests say they can&rsquo;t find anywhere else", "the fried and baked pizza is definitely their signature, and I can&rsquo;t imagine getting anything quite like it anywhere",
     "Another review calls the aubergine parmigiana &ldquo;perfection&rdquo;."),
    ("Loyal fans since before they even had this space", "We&rsquo;ve been local loyal fans for years now and are both obsessed with this pizza",
     "Another review has loved their parmigiana &ldquo;since 081 was still in the Peckham Levels&rdquo;."),
    ("A small touch guests specifically thank them for", "Outstanding tasting pizzas, great value, decent portions, very friendly staff, a big thank you for the NHS discount",
     "Another review says the gluten free and vegan options are genuinely well done."),
  ],
  "router_chips": "[ the fried pizza ] &nbsp; [ aubergine parmigiana ] &nbsp; [ a calzone ] &nbsp; [ something else ]",
  "lanes": [
    ("the fried pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("aubergine parmigiana", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a calzone, or a pizza", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "maiz",
  "name": "Ma&iacute;z", "short": "Ma&iacute;z",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best tacos I&rsquo;ve had in London (I&rsquo;m Mexican)",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests thank by name, again and again", "Thank you karina for your service! It has become a regular spot for us now",
     "Erick, Ariel, Graciello and Corina are all named too, each in a separate review."),
    ("A dish guests specifically recommend", "Get the corn ribs and thank me later",
     "The same review calls it the best Mexican food they&rsquo;ve had, and they&rsquo;ve been to Mexico."),
    ("Mexican guests call the flavours genuinely authentic", "the flavours are the most authentic i have tasted in london. i haven&rsquo;t tasted a better cochinita pibil",
     "Another Mexican guest calls it simply the best tacos they&rsquo;ve had in London."),
    ("Genuinely easy for vegetarian and dietary needs", "They had vegetarian versions of everything, and the only veggie pozole i have been able to find in London",
     "Another review says staff were &ldquo;knowledgeable and helpful&rdquo; with a no onion, no garlic request."),
  ],
  "router_chips": "[ tacos ] &nbsp; [ pozole ] &nbsp; [ a margarita ] &nbsp; [ something else ]",
  "lanes": [
    ("tacos", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pozole, or a main", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a margarita, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "ba-ba",
  "name": "B&agrave; Ba", "short": "B&agrave; Ba",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The most divine soul nourishing food I&rsquo;ve had in a long time",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically thank by name", "Tim and all the staff were so friendly",
     "Another review says their server &ldquo;had the most loving, joyful energy&rdquo;."),
    ("A dish guests call among the best in London", "probably one of the best Vietnamese I&rsquo;ve had in London",
     "Another review says the pho broth is &ldquo;so tasty&rdquo;, and the spring rolls &ldquo;packed with flavour&rdquo;."),
    ("A place guests call genuinely home-cooked", "Home cooked, authentic, delicious food served with a huge heart from the family kitchen and staff",
     "Another review says the plates remind them of their auntie&rsquo;s cooking growing up."),
    ("Regulars who eat here once a month", "The saying in our household is &ldquo;Ba Ba never disappoints&rdquo;",
     "The same review has eaten here once a month for years, and still leaves impressed."),
  ],
  "router_chips": "[ pho ] &nbsp; [ spring rolls ] &nbsp; [ grilled aubergine ] &nbsp; [ something else ]",
  "lanes": [
    ("pho", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("spring rolls, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("grilled aubergine", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "shortys",
  "name": "Shorty&rsquo;s", "short": "Shorty&rsquo;s",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The definition of a neighbourhood gem",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Run by the people who actually own it", "the wee fella who owns it, with his business partner, are always there so you know it&rsquo;s run with care and passion",
     "Another review calls it simply &ldquo;a rare hospitality haven&rdquo;."),
    ("A cocktail guests call the best they&rsquo;ve had", "The best vieux carre ive ever had",
     "The same review calls happy hour &ldquo;such a bargain&rdquo; too."),
    ("Staff who&rsquo;ll make you something that&rsquo;s not on the menu", "The barmen are super nice and they made an off menu cocktail on request",
     "Another review calls the whole team &ldquo;friendly and skilled humans at the right price&rdquo;."),
    ("A happy hour guests specifically plan around", "We stopped in for one and ended up staying the whole night! They do a happy hour which we will be back for soon!",
     "Another review calls it simply &ldquo;&pound;5 pints at happy hour?! Awesome&rdquo;."),
  ],
  "router_chips": "[ a cocktail ] &nbsp; [ a Vieux Carr&eacute; ] &nbsp; [ popcorn ] &nbsp; [ something else ]",
  "lanes": [
    ("a cocktail", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a Vieux Carr&eacute;", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("popcorn, or a snack", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "bake-with-monia",
  "name": "Bake with Monia", "short": "Bake with Monia",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Bake with Monia is an absolute gem",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically ask for", "Every time I come here I&rsquo;m met with the best service especially from Casandra",
     "Another review calls the whole team &ldquo;always warm and friendly&rdquo;."),
    ("A bake guests specifically recommend", "The homemade focaccia was amazing!",
     "Another review calls the pistachio cookie simply &ldquo;amazing&rdquo;, and comes back for it."),
    ("A place guests say has more soul than the chains nearby", "While nearby coffee shops are packed and fancy, they often lack soul. This colorful spot, however, has so much character",
     "The same review says the portions are generous and the prices highly reasonable."),
    ("Quality guests can genuinely taste", "The food is excellent, with everything made in-house, and you can really taste the quality",
     "Another review calls it &ldquo;an amazing hidden gem&rdquo;, found after trying plenty of other cafes in the area."),
  ],
  "router_chips": "[ focaccia ] &nbsp; [ the pistachio cookie ] &nbsp; [ Eggs Benedict ] &nbsp; [ something else ]",
  "lanes": [
    ("focaccia", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the pistachio cookie, or a bake", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Eggs Benedict, or a breakfast", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "en-root",
  "name": "En Root", "short": "En Root",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Our experience here was like a warm comforting hug",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically thank by name", "excellent service from the lovely Sylvia, who was attentive and suggestive throughout - she recommended the mango lassi, which was delicious",
     "Jacob is thanked by name too, for &ldquo;gracious service&rdquo; on a first visit."),
    ("A dish guests specifically recommend", "love the chaat the most as well as the chat!",
     "Another review says the crispy oyster mushroom tenders with a hot date glaze were a highlight."),
    ("Loved by vegans and non-vegans alike", "Would highly recommend this even for non vegans. I&rsquo;m a vegan but my partner isn&rsquo;t and he loves it too",
     "Another review says it doesn&rsquo;t matter whether you&rsquo;re vegan or not, &ldquo;the food is incredible&rdquo;."),
    ("A neighbourhood favourite for over a decade", "Our favourite restaurant in Peckham - a secret jewel - like a home from home",
     "Another review discovered it during its 10th anniversary celebrations, and called it an amazing hidden gem."),
  ],
  "router_chips": "[ oyster mushroom wings ] &nbsp; [ a thali ] &nbsp; [ a Chaitini ] &nbsp; [ something else ]",
  "lanes": [
    ("oyster mushroom wings", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a thali, or a platter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a Chaitini, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "suuyar",
  "name": "Suuyar Restaurant", "short": "Suuyar",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best African restaurant in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests name, again and again", "Ade, Temi and Divine were all so kind and helpful throughout",
     "Gift is thanked by name too, for good customer service on a quieter visit."),
    ("The buffet guests say is worth the trip alone", "The all you can eat buffet was absolutely worth the trip to Peckham! The suya is definitely the star of the show",
     "Another review calls the &pound;25 buffet &ldquo;family friendly too&rdquo;."),
    ("A place guests can feel is a passion project", "The owner said it was his passion project and you can tell with the quality of the food and the energy in the place",
     "Another review says the owner welcomed them warmly even after arriving very late for their reservation."),
    ("A concept guests say they haven&rsquo;t seen anywhere else", "The concept is brilliant! I don&rsquo;t think I&rsquo;ve ever come across a Nigerian buffet before",
     "The same review calls the staff organised and polite, with incredible music."),
  ],
  "router_chips": "[ suya ] &nbsp; [ the buffet ] &nbsp; [ jollof rice ] &nbsp; [ something else ]",
  "lanes": [
    ("suya", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the buffet", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("jollof rice, or a main", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Peckham Rye ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "xoto",
  "name": "XOTO Peckham", "short": "XOTO",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Do not come unless Peva is working",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The bartender guests specifically come back for", "Peva is amazing! So kind, perfect service and a really nice guy",
     "Another review jokes they&rsquo;re &ldquo;only returning if Peva is working&rdquo;."),
    ("The host guests trust to run a private event", "Olga was an AMAZING host, super helpful in the lead up to the event",
     "Another review says Ola was &ldquo;incredibly accommodating, patient with our changes, generous with her time&rdquo; for a 10th anniversary."),
    ("A space guests call genuinely unique", "they have decorated the place with so much character, and they know how to bring a vibe",
     "Another review calls it &ldquo;a gorgeous unique eclectic bar&rdquo;, complete with plants and a garden."),
    ("Drinks guests call generous and fairly priced", "Cocktails are very reasonably priced, delicious and clearly don&rsquo;t skimp on the alcohol/flavour!",
     "Another review calls the pours simply &ldquo;generous, which is such a treat when going out in London&rdquo;."),
  ],
  "router_chips": "[ a cocktail ] &nbsp; [ a mezcal drink ] &nbsp; [ a mojito ] &nbsp; [ something else ]",
  "lanes": [
    ("a cocktail", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a mezcal drink", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a mojito, or a drink", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "bairro-alto",
  "name": "Bairro Alto", "short": "Bairro Alto",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best Brazilian restaurant in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The host guests specifically thank by name", "This 5 stars is Nafisa only, for her service as she was such a warm and attentive host",
     "Felipe is thanked by name too, in a short and simple review: &ldquo;Felipe is great&rdquo;."),
    ("A cut of meat guests call among London&rsquo;s best", "some of the best beef I&rsquo;ve had in London!",
     "That&rsquo;s the picanha, and another review calls the a&ccedil;a&iacute; among the best in the UK too."),
    ("A place that feels like home from the first visit", "there&rsquo;s warmth, the kind of charm that makes you feel at home even if it&rsquo;s your first visit",
     "Another review calls it simply &ldquo;a hidden gem in the bustle of South East London&rdquo;."),
    ("A drink guests call the best they&rsquo;ve had", "Best caipirinha I&rsquo;ve had in London from a friendly Brazilian barman",
     "The same review calls the caldeirada seafood stew generous and excellent."),
  ],
  "router_chips": "[ picanha ] &nbsp; [ a&ccedil;a&iacute; ] &nbsp; [ a caipirinha ] &nbsp; [ something else ]",
  "lanes": [
    ("picanha", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a&ccedil;a&iacute;, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a caipirinha", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "taca-tacos",
  "name": "Taca Tacos Peckham", "short": "Taca Tacos",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best tacos I&rsquo;ve had in London!!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The server guests specifically hope for", "Ruby was absolutely incredible, so lovely and so patient with us",
     "Isabelle and Elyse are both named too, each thanked in a separate review."),
    ("The taco guests can&rsquo;t stop ordering", "the birria tacos are unreal!",
     "Another review says the Dulce de Leche tacos are simply not to be missed."),
    ("Genuinely safe for coeliac and gluten-free guests", "when a friend told me about this completely gluten-free taco place, it felt like a ray of sunshine during an otherwise difficult time",
     "The whole menu is gluten-free, not just a section of it."),
    ("A Mexican guest calls it better than back home", "these tacos are even better than some Mexican out there",
     "The same review calls it their new favourite spot, and wishes the team the very best."),
  ],
  "router_chips": "[ birria tacos ] &nbsp; [ a margarita ] &nbsp; [ Dulce de Leche ] &nbsp; [ something else ]",
  "lanes": [
    ("birria tacos", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a margarita", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Dulce de Leche, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "rons-coffee",
  "name": "Ron&rsquo;s Coffee House", "short": "Ron&rsquo;s",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best breakfast muffin in London, hands down",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The person guests specifically praise by name", "10 out of ten for Abbie customer service",
     "Another review calls the whole place &ldquo;a true local caf&eacute; run by a wonderful, friendly Londoner&rdquo;."),
    ("A dish guests say goes well beyond the ordinary", "The beans on toast is my top recommendation - we&rsquo;re not talking your standard Heinz on white sliced - this is next level!!",
     "Another review calls the breakfast muffin simply &ldquo;the most delicious&rdquo; they&rsquo;ve ever had."),
    ("Vegan food that wins over non-vegans too", "everyone can enjoy food of this quality whether you&rsquo;re vegan or not!",
     "Another review didn&rsquo;t even realise it was vegan while eating it."),
    ("Regulars who come back for the loyalty wall", "I come here as often as I can and it&rsquo;s consistently great service and atmosphere",
     "The same review, from a barista themselves, calls the coffee quality &ldquo;very high&rdquo;, and the loyalty card wall &ldquo;legendary&rdquo;."),
  ],
  "router_chips": "[ the breakfast muffin ] &nbsp; [ beans on toast ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("the breakfast muffin", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("beans on toast, or a toastie", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or a latte", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rye Lane ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "copelands-skatepark",
  "name": "Copelands Skatepark", "short": "Copelands",
  "kicker": "peckham se15",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "the best indoor skatepark that we have been to",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The people clients know by name, running it themselves", "always enjoy the events Stu and the team put on too",
     "Another review thanks the team for &ldquo;incredibly helpful and encouraging&rdquo; lessons, year after year."),
    ("Families who&rsquo;ve been coming back for years", "we have been sending all three of our kids there for lessons and camps for years",
     "The same review calls it &ldquo;by far the best indoor skatepark&rdquo; they&rsquo;ve been to."),
    ("Teachers clients call genuinely passionate", "right enough space to learn with great passionate teachers",
     "Another review calls the staff &ldquo;super professional&rdquo; and impossible not to recommend."),
    ("Welcoming to every age and every skill level", "Great indoor skatepark for all ages and all skaters",
     "The team also run dedicated lessons for children with special educational needs."),
  ],
  "router_chips": "[ a lesson ] &nbsp; [ open skate ] &nbsp; [ a birthday party ] &nbsp; [ something else ]",
  "lanes": [
    ("a lesson", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("open skate", "What decided it today: the session itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a birthday party, or an event", "Did we have everything you needed today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Copeland Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "sauna-social-club",
  "name": "Sauna Social Club", "short": "Sauna Social Club",
  "kicker": "peckham se15",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "This place truly saved me recently",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Members who&rsquo;ve been coming since day one", "I&rsquo;ve been a member from day 1 and it genuinely never gets old",
     "The same review calls the facilities &ldquo;brilliant&rdquo;, describing the plunge pool as doing exactly what it should."),
    ("A choice of two saunas, each with its own mood", "one up some stairs on a mezzanine floor, you&rsquo;re allowed to talk there, and one below it",
     "Another review says the silent sauna was &ldquo;hotter&rdquo; and exactly what they wanted."),
    ("Staff clients call genuinely, not performatively, welcoming", "amazing staff, they really care about inclusion and not in a performative way",
     "The same review calls it their favourite place in London, full stop."),
    ("Clients call it simply the best sauna in London", "Best sauna in London. Affordable, well maintained, respectful clientele, friendly staff",
     "The same review calls the ambient music inside the sauna &ldquo;incredibly relaxing&rdquo;."),
  ],
  "router_chips": "[ the Essential session ] &nbsp; [ the Social session ] &nbsp; [ an ice bath ] &nbsp; [ something else ]",
  "lanes": [
    ("the Essential session", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Social session", "What decided it today: the session itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("an ice bath", "Did we have everything you needed today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Brayards Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "form-se15",
  "name": "Form SE15", "short": "Form SE15",
  "kicker": "peckham se15",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "it&rsquo;s like walking into a friend or family member&rsquo;s store",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The owner guests know and trust by name", "Jo genuinely wants you to find something that will make you look great",
     "Christopher is thanked by name too, for helping one guest find &ldquo;the perfect pair of jeans&rdquo;."),
    ("A selection guests call genuinely curated, not generic", "A very nicely curated shop with friendly service",
     "Another review says there&rsquo;s &ldquo;always something new and exciting&rdquo;, from soap to stationery to raincoats."),
    ("Small touches guests specifically mention", "arrived in the post early, beautifully gift wrapped and with a lovely handwritten card",
     "Another review says an online order &ldquo;arrived ready gift-wrapped&rdquo;, without even asking."),
    ("A service guests didn&rsquo;t expect, and remember", "they&rsquo;ll even alter garments to fit at no extra cost",
     "Another review says the team &ldquo;go above and beyond to ensure you get the best quality, fit, and overall experience&rdquo;."),
  ],
  "router_chips": "[ clothing ] &nbsp; [ shoes ] &nbsp; [ a gift ] &nbsp; [ something else ]",
  "lanes": [
    ("clothing", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("shoes, or an accessory", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a gift, or homeware", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bellenden Road ] [ a friend ] [ Google ]",
  "ps": "",
 },
 {
  "slug": "free-from-bakehouse",
  "name": "The Free From Bakehouse", "short": "The Bakehouse",
  "kicker": "nine elms sw8",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "You wouldn&rsquo;t even know that it was fully 100% gluten free",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests specifically praise, again and again", "The staff here are wonderful and always very nice to my children and I",
     "Another review calls the team &ldquo;super duper friendly&rdquo;, and a third says they were &ldquo;absolutely 5/5, very attentive&rdquo;."),
    ("Gluten free that doesn&rsquo;t taste gluten free", "You wouldn&rsquo;t even know that it was fully 100% gluten free. The cake selection and variety is amazing",
     "Another review calls it &ldquo;delicious gluten-free baked goods&rdquo;, suitable for coeliacs too."),
    ("The ice cream guests specifically call out", "The children love their cookies and the ice cream is the best in the area! They now have vegan ice cream too",
     "A separate review names the pistachio and dark chocolate cookie as a personal favourite."),
    ("Coffee guests didn&rsquo;t expect to be this good", "Excellent, well-priced coffee, same as the well known 2Love Coffee houses",
     "Another review simply calls it &ldquo;very good and smooth coffee&rdquo;."),
  ],
  "router_chips": "[ a cookie ] &nbsp; [ a cake ] &nbsp; [ ice cream ] &nbsp; [ something else ]",
  "lanes": [
    ("a cookie", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cake, or a bake", "What decided it today: the bake itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("ice cream, or coffee", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Patcham Terrace ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждая хвалит команду и вкус, но ни одна не говорит, что привело человека
  # в первый раз, притом что место спрятано в Nine Elms, не на проходной улице
  "gap": "Almost every review here praises the team and the bakes. What they can&rsquo;t show is what first "
         "brings a new person through the door, and what would bring them back sooner.",
  "asks": [
    "Whether new faces come from Google, from walking past, or from being coeliac and searching specifically for you.",
    "Which treat brings someone back on its own, the cookies, the cake, or the ice cream.",
    "Whether the price ever stops someone at the door, or only after they&rsquo;ve already fallen for it.",
  ],
  "ps": "",
 },
 {
  "slug": "avli-battersea-sw8",
  "name": "Avli of Battersea", "short": "Avli",
  "kicker": "nine elms sw8",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "You will not leave here hungry! A real taste of Greece in Battersea",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff and owners guests thank by name", "Manuela was so welcoming, gave us the best recommendations and made us feel really at home, almost as if we were really in Greece",
     "Another review names Federica and her father, and a third calls the owner &ldquo;extremely hospitable&rdquo;."),
    ("A hidden gem guests stumble on and stay for", "This place is a hidden gem, absolutely fresh food that deserves more than five stars",
     "Another review calls it &ldquo;a real taste of Greece in Battersea&rdquo;, with Greek artwork on the walls."),
    ("A dish guests specifically send you back for", "You definitely should visit this place, and ask for their traditional dessert with feta cheese and honey",
     "Another review names the spicy feta dip, and a third calls the gyros &ldquo;the best I&rsquo;ve ever had&rdquo;."),
    ("Great value, guests say more than once", "Delicious food, gorgeous interior, and low prices! Highly recommend!",
     "Another review calls it &ldquo;great value for money&rdquo;, and a third simply says &ldquo;reasonably priced too&rdquo;."),
  ],
  "router_chips": "[ a gyros wrap ] &nbsp; [ a mixed grill ] &nbsp; [ the feta dessert ] &nbsp; [ something else ]",
  "lanes": [
    ("a gyros wrap", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a mixed grill, or souvlaki", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the feta dessert, or baklava", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый называет место случайной находкой (после Power Station, по
  # совету друга), значит про людей рядом, которые так и не зашли, не сказано ничего
  "gap": "Almost every review calls this a hidden gem, found by chance, after Battersea Power Station, or on a "
         "friend&rsquo;s word. What they can&rsquo;t show is how the next new table finds you, and what would bring them in sooner.",
  "asks": [
    "Whether a new table came from a friend&rsquo;s word, from Google, or from walking past on the way from the Power Station.",
    "Which dish brings someone back on its own, the gyros, the mixed grill, or the feta dessert.",
    "Whether it&rsquo;s the food or the welcome that people tell their friends about first.",
  ],
  "ps": "",
 },
 {
  "slug": "roti-king-battersea-sw11",
  "name": "Roti King Battersea", "short": "Roti King",
  "kicker": "nine elms sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Definitely one of the best Malaysian meals I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests specifically call out", "The staff were friendly, welcoming and attentive, which made the whole experience even better",
     "Another review calls the staff &ldquo;friendly and helpful&rdquo;, and a third simply says the service was excellent."),
    ("The roti guests come back to talk about", "The roti was crispy on the outside and soft inside, perfect with the rich curry",
     "Another review calls the kaya roti with coconut ice cream a highlight, and the roti dhal &ldquo;incredible&rdquo;."),
    ("Vegetarian dishes guests didn&rsquo;t expect to love", "The pulled shiitake rendang tasted just like tender pieces of beef, amazingly seasoned",
     "The same review notes several dishes can be made veggie or vegan, and recommends it for vegetarians."),
    ("A menu guests call properly authentic", "The laksa broth was flavourful and comforting, and the char kway teow tasted very authentic",
     "Another review orders mee goreng, char kueyteow, nasi goreng and pandan cheesecake, calling the dishes &ldquo;all nice&rdquo;."),
  ],
  "router_chips": "[ roti and curry ] &nbsp; [ laksa ] &nbsp; [ char kway teow ] &nbsp; [ something else ]",
  "lanes": [
    ("roti and curry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("laksa, or char kway teow", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the vegetarian rendang, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Power Station ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв — первый визит, кто-то пробует малайзийскую кухню впервые
  # или гуляет по Power Station, значит про возврат не сказано ничего
  "gap": "Almost every review here is a first visit, someone trying Malaysian food for the first time, or exploring "
         "Battersea Power Station. What they can&rsquo;t show is what would bring each of them back for a second visit.",
  "asks": [
    "Whether anyone comes back once the Power Station visit is over, or whether it stays a one-off.",
    "Which dish brings someone back on its own, the roti, the laksa, or the rendang.",
    "Whether vegetarians and vegans feel as looked after as this review promises, every single time.",
  ],
  "ps": "",
 },
 {
  "slug": "cinnamon-kitchen-battersea-sw11",
  "name": "Cinnamon Kitchen Battersea", "short": "Cinnamon Kitchen",
  "kicker": "nine elms sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "This is the first Indian kitchen restaurant in London that actually feels like Indian",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "Ankita was excellent. Very cheerful and helpful",
     "Novin, Pankaj, Kranthi and Manish are each named and thanked in separate reviews, some more than once."),
    ("Food guests call properly authentic", "This is the first Indian kitchen restaurant in London that actually feels like Indian",
     "Another review calls it &ldquo;phenomenal&rdquo;, and a guest of six years says it &ldquo;never disappoints&rdquo;."),
    ("A dish guests specifically name", "The taste of samosa chaat and carrot halwa was finger licking delicious",
     "Another review names the paneer butter masala and sticky toffee pudding, both &ldquo;incredibly delicious&rdquo;."),
    ("Where guests bring their celebrations", "Had a family birthday Sunday lunch for 12 people. Was an AMAZING meal",
     "Another review celebrated a 25th anniversary here, and a third travelled from the West Midlands for a 60th birthday."),
  ],
  "router_chips": "[ a curry ] &nbsp; [ paneer butter masala ] &nbsp; [ the set menu ] &nbsp; [ something else ]",
  "lanes": [
    ("a curry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("paneer butter masala, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the set menu, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Power Station ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв называет конкретного сотрудника по имени, значит не видно,
  # возвращается ли гость к месту или к конкретному человеку
  "gap": "Almost every review here names someone on the team. What they can&rsquo;t show is everything else "
         "that brings guests back, beyond the person who looked after them.",
  "asks": [
    "Whether it was a name on this page that brought someone in, a walk through the Power Station, or Google.",
    "Which dish brings someone back on its own, apart from who served it to them.",
    "Whether a celebration here turns into a regular visit, or stays a one-off.",
  ],
  "ps": "",
 },
 {
  "slug": "two-drops-battersea-sw11",
  "name": "Two Drops", "short": "Two Drops",
  "kicker": "nine elms sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The loveliest bar I&rsquo;ve been in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The bartender guests thank by name", "A special shout-out goes to Quain, who managed our large group of about 12 people with remarkable efficiency and always with a warm smile",
     "Sergio, Quenzsy, Demitri and Marta are each named and thanked in separate reviews too."),
    ("A cocktail guests specifically ask for", "The Cocktails are really well made, the sazerac packs a punch",
     "Another review calls the penicillin cocktail &ldquo;unbelievable&rdquo;, and an off-menu martini &ldquo;excellent&rdquo;."),
    ("An atmosphere guests come back for", "An amazing atmosphere and vibes for a drink and a chat, and to be positively social in this virtual world",
     "Another review calls it &ldquo;a great spot for after hour drinks with good vibes&rdquo;."),
    ("Bar snacks guests didn&rsquo;t expect to love", "For me the roast potatoes bar snack was absolutely lovely",
     "Another review calls the bar snacks great, and the salt beef toastie &ldquo;very good&rdquo;."),
  ],
  "router_chips": "[ a cocktail ] &nbsp; [ a beer ] &nbsp; [ a bar snack ] &nbsp; [ something else ]",
  "lanes": [
    ("a cocktail", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a beer, or a glass of wine", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a bar snack, or a toastie", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Power Station ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый называет бармена по имени и упоминает повод (перед кино, во время
  # футбола) — значит не видно, кто заходит просто так, без повода
  "gap": "Almost every review here names the person who made their drink, often before the cinema or during a "
         "match. What they can&rsquo;t show is what turns a first visit for an occasion into a regular one.",
  "asks": [
    "Whether it was a name on this page, a walk through the Power Station, or a friend that brought someone in first.",
    "Whether a first visit before the cinema or the football turns into a regular one.",
    "Which drink brings someone back on its own, apart from who poured it.",
  ],
  "ps": "",
 },
 {
  "slug": "teego-battersea-sw8",
  "name": "TeeGo Battersea", "short": "TeeGo",
  "kicker": "nine elms sw8",
  "guests": "clients", "guest": "client",
  "card_place": "by the till",
  "hook": "Amazing facilities in the heart of London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coaches clients name, again and again", "The staff, support, membership options and what&rsquo;s available to use and practise are all fantastic",
     "Chris, Kameel, Jim and Jay are each named and thanked in separate reviews, some more than once."),
    ("Technology clients call properly impressive", "Kitted out with the best, most up to date Trackman technology",
     "Another review calls the facilities amazing &ldquo;in the heart of London&rdquo;, and a third simply &ldquo;top-notch&rdquo;."),
    ("Coaching clients trust to make them better", "Elite coaching and state of the art practice facilities with a very welcoming vibe",
     "A five-year member says the coaches are &ldquo;professional and kind&rdquo;, and everyone &ldquo;progressed under their steer&rdquo;."),
    ("A spot clients call genuinely convenient", "Absolute gem of a spot that is well linked by bus and train and even has parking",
     "Another review calls it &ldquo;centrally located with access to parking&rdquo;, ideal for the busy professional."),
  ],
  "router_chips": "[ a lesson ] &nbsp; [ simulator time ] &nbsp; [ a membership ] &nbsp; [ something else ]",
  "lanes": [
    ("a lesson", "Would you book the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("simulator time, or a membership", "What decided it today: the coaching itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a fitting, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый хвалит тренеров и технику, но никто не говорит, что превращает
  # разовое занятие в членство, и место спрятано на 1-м этаже бизнес-центра
  "gap": "Almost every review here praises the coaches and the technology. What they can&rsquo;t show is what "
         "turns a first lesson into a membership, and how new players find you.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google, tucked away here.",
    "What turns a single lesson into a membership, and how long that usually takes.",
    "Which coach, or which piece of tech, clients would tell a friend about first.",
  ],
  "ps": "",
 },
 {
  "slug": "pho-ta-battersea-sw8",
  "name": "Pho Ta Battersea", "short": "Pho Ta",
  "kicker": "nine elms sw8",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "The absolute best! I need a black card for this place",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests specifically call kind", "I only have good things to say about this place",
     "The same review describes the staff kindly refunding an order she couldn&rsquo;t wait for, no fuss at all."),
    ("The pho guests order every single week", "The best pho in the city. I order the rare beef pho here at least once a week and I wouldn&rsquo;t go anywhere else",
     "Another regular calls it their favourite soup place, ordering pho at least once a week too."),
    ("A dish guests tell you to order first", "Just buy the pork rolls, thank yourself later. Superb pho too",
     "Another review calls the grilled chicken and rice &ldquo;insane&rdquo;, and a regular loves the bun cha."),
    ("Great value, guests say more than once", "The food here is amazing considering the non-assuming shop front, and decent portions at a very reasonable price",
     "Another review calls it &ldquo;delicious food at a good price&rdquo;, and a regular simply says &ldquo;delicious, every time&rdquo;."),
  ],
  "router_chips": "[ pho ] &nbsp; [ a banh mi ] &nbsp; [ pork rolls ] &nbsp; [ something else ]",
  "lanes": [
    ("pho", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a banh mi, or grilled chicken", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("pork rolls, or a curry", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв — от постоянника, который заказывает одно и то же раз в
  # неделю, значит про первый заход мимо скромной витрины не сказано ничего
  "gap": "Almost every review here comes from a regular, ordering the same dish at least once a week. What they "
         "can&rsquo;t show is how someone finds you for the first time, and what turns that first order into a habit.",
  "asks": [
    "Whether a first order came from walking past, a friend, or Google, given how modest the shop front is.",
    "Which dish turns a first order into a weekly habit, the pho, the banh mi, or the pork rolls.",
    "Whether collection or delivery is how most regulars actually get their order.",
  ],
  "ps": "",
 },
 {
  "slug": "slurp-and-savour-sw8",
  "name": "Slurp &amp; Savour", "short": "Slurp &amp; Savour",
  "kicker": "nine elms sw8",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "We&rsquo;ve been hunting for proper, authentic Chinese food for what feels like forever",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "Han and Meng was so nice! The food was incredible and their recommendation and service was 10/10",
     "Sherman from Beijing is thanked by name too, for his recommendations."),
    ("A hidden gem guests specifically call authentic", "Such a hidden gem! Great real Chinese food and really friendly service",
     "Another review calls it one of the most authentic Chinese restaurants in London."),
    ("A dish guests specifically name", "The hot and sour passion fruit rice noodles were absolutely delicious, the broth perfectly tangy and spicy",
     "Another review calls the beef noodle their favourite, ordered once or twice a month."),
    ("Great value, guests say more than once", "Delicious food at great prices, really authentic and tasty",
     "Another review calls it &ldquo;excellent value for money&rdquo; for a &ldquo;healthy source of iron&rdquo;."),
  ],
  "router_chips": "[ beef noodle soup ] &nbsp; [ rice noodles ] &nbsp; [ Korean fried chicken ] &nbsp; [ something else ]",
  "lanes": [
    ("beef noodle soup", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("rice noodles, or a hot pot", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Korean fried chicken, or a starter", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов прямо говорят, что выбрали место по рейтингу в Google, значит про
  # то, что удерживает людей ПОСЛЕ первого визита, не сказано ничего
  "gap": "More than one review here mentions choosing this restaurant for its Google rating alone. What they "
         "can&rsquo;t show is what keeps someone coming back once they&rsquo;re through the door.",
  "asks": [
    "Whether the Google rating is what brought someone in, or a friend, or simply walking past.",
    "Which dish turns a first visit into the once-or-twice-a-month habit some guests already have.",
    "Whether eating in or ordering on Uber changes how people feel about the place.",
  ],
  "ps": "",
 },
 {
  "slug": "boqueria-battersea-sw8",
  "name": "Boqueria", "short": "Boqueria",
  "kicker": "nine elms sw8",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The food and service is truly amazing, a great local gem of a restaurant in Battersea",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Junior, thanked by name more than any other", "Junior was absolutely lovely. He was so attentive, he genuinely took the words out of my mouth before I asked the question",
     "Annette, Adriana, Maria and Jaime are each named and thanked in separate reviews too."),
    ("Called the best, after trying many others", "We both agree this is easily the best Spanish restaurant we&rsquo;ve ever been to",
     "Another review calls it a &ldquo;stunning place for tapas&rdquo;, with &ldquo;heartwarming service&rdquo;."),
    ("A dish guests specifically tell you to order", "The jamón croquetas are a must have when you visit",
     "Another review names the octopus, chipirones and oxtail rice, calling it excellent value."),
    ("Where guests bring their birthdays", "We came here for my birthday and left feeling very happy with the place",
     "Another review celebrated a birthday here too, and says the staff &ldquo;sang for me&rdquo;."),
  ],
  "router_chips": "[ croquetas ] &nbsp; [ tapas ] &nbsp; [ paella ] &nbsp; [ something else ]",
  "lanes": [
    ("croquetas", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("tapas, or a main", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("paella, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Queenstown Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: Джуниора
  # называют по имени чаще любого другого сотрудника, значит не видно,
  # возвращаются ли гости к нему лично или к месту, кто бы ни был на смене
  "gap": "Almost every review here names Junior by name. What they can&rsquo;t show is what else guests would "
         "praise here, beyond the person who served them.",
  "asks": [
    "Whether a first table came from a friend&rsquo;s word, from Google, or from walking down Queenstown Road.",
    "Whether guests return because of Junior, or because of the food and the room itself.",
    "Whether a birthday here turns into a regular booking, or stays a one-off.",
  ],
  "ps": "",
 },
 {
  "slug": "pizza-brothers-battersea-sw11",
  "name": "Pizza Brothers Battersea", "short": "Pizza Brothers",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "One of the best pizzas in Battersea",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "10/10 service from Zishan who was very nice and gave good pizzage",
     "The owner is thanked by name too, in more than one review, called &ldquo;incredibly friendly and welcoming&rdquo;."),
    ("Toppings guests call properly generous", "I&rsquo;ve never seen any other pizza spot be so generous with their toppings at such a reasonable price",
     "Another review calls the 20 inch pizzas &ldquo;HUUGGEEEE&rdquo;, perfect for the whole family."),
    ("Called the best, week after week", "Pizza Brothers is hands down the best pizza spot in the area, the pizzas always fresh and full of flavour",
     "Another review orders at least once a week for lunch, calling the service &ldquo;beyond excellent&rdquo;."),
    ("Delivery guests specifically call reliable", "Ordered a large veggie deluxe yesterday evening. Arrived 12 mins later and it was freshly cooked just out the oven",
     "Another review says 17 pizzas ordered a day ahead for a birthday were &ldquo;ready bang on time&rdquo;."),
  ],
  "router_chips": "[ a pizza ] &nbsp; [ a burger ] &nbsp; [ chicken wings ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a burger, or wings", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a meal deal, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв про доставку или быстрый забор заказа (мест для сидения
  # почти нет), значит про то, что превращает разовый заказ в привычку,
  # не сказано ничего
  "gap": "Almost every review here is about a delivery or a quick collection. What they can&rsquo;t show is what "
         "turns a first order into the weekly habit some guests already have.",
  "asks": [
    "Whether a first order came from walking past, a friend, or Google.",
    "What turns an occasional order into the once-a-week habit some guests already have.",
    "Whether collection or delivery is how most regulars actually get their pizza.",
  ],
  "ps": "",
 },
 {
  "slug": "com-com-battersea-sw11",
  "name": "Com Com Restaurant", "short": "Com Com",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I literally love this place. The people are lovely, the food is extraordinary",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "Relaxed atmosphere. Clean place. Friendly service from Sinny",
     "Another review calls the owner &ldquo;lovely&rdquo;, and a third simply says &ldquo;the staff were lovely!!&rdquo;."),
    ("Called the best, after trying many others", "This place has the best Vietnamese food I&rsquo;ve tried in London so far",
     "Another review calls it &ldquo;a hidden gem at Battersea&rdquo;, an &ldquo;honest Vietnamese restaurant&rdquo;."),
    ("A dish guests specifically name", "Pho was amazing! Great portion of beef and the broth was on point",
     "Another review names the salt and pepper wings, and the Banh Xeo &ldquo;just like Southern Vietnam&rdquo;."),
    ("A garden guests call ideal for summer", "There&rsquo;s a lovely garden at front which is ideal for summer",
     "Another review calls it &ldquo;great local vibe&rdquo;, with generous portions at a reasonable price."),
  ],
  "router_chips": "[ pho ] &nbsp; [ bun bo hue ] &nbsp; [ spring rolls ] &nbsp; [ something else ]",
  "lanes": [
    ("pho", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("bun bo hue, or a curry", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("spring rolls, or a starter", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв хвалит еду и приём, но ни один не говорит, что привело
  # человека в первый раз — перед спектаклем, после парка, или мимо проходом
  "gap": "Almost every review here praises the food and the welcome. What they can&rsquo;t show is what brings a "
         "table in for the very first time, before a play, after the park, or just walking past.",
  "asks": [
    "Whether a first table came from a friend&rsquo;s word, from Google, or from walking past.",
    "Which dish brings someone back on its own, the pho, the bun bo hue, or the spring rolls.",
    "Whether families with children feel as looked after as this review promises, every time.",
  ],
  "ps": "",
 },
 {
  "slug": "coffee-community-sw11",
  "name": "The Coffee Community", "short": "Coffee Community",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Wonderful little addition to Northcote Road, amazing coffee",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "We had Serena as our barista and she was absolutely wonderful, gave us some of the best matcha we&rsquo;ve tried in London",
     "Stelios, Dimitri and Mr Lengers are each named and thanked in separate reviews too, &ldquo;the sweetest and super helpful&rdquo;."),
    ("Called the best, after trying many others", "It is definitely the best place in Clapham Junction to have a coffee, honestly",
     "Another review calls it the &ldquo;best coffee I&rsquo;ve ever had&rdquo;, and a regular gets matcha almost every single day."),
    ("A drink guests didn&rsquo;t expect to love this much", "The matcha was UNBELIEVABLE. Actual blueberry and strawberry, not syrup",
     "Another review calls it &ldquo;the best iced matcha I ever had&rdquo;, and a third loves the new smoothies."),
    ("A neighbourhood favourite, guests say more than once", "My favourite way to start the day. The coffee is delicious and banana bread one of the best in the area",
     "Another review calls it &ldquo;my daily routine&rdquo;, and a third a &ldquo;fair price compared to other places in the area&rdquo;."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ matcha ] &nbsp; [ a smoothie ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("matcha, or a smoothie", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв от того, у кого здесь уже утренний ритуал; один отзыв прямо
  # называет причину первого захода (постер в окне), но это редкость
  "gap": "Almost every review here is from someone who already has their morning routine here. What they "
         "can&rsquo;t show is what makes someone stop for the first time, a poster in the window, a friend, or Google.",
  "asks": [
    "Whether a first visit came from the window poster, a friend, or Google.",
    "Which drink turns a first visit into the daily routine so many guests already have.",
    "Which barista guests would ask for by name, and what they&rsquo;d tell a friend to try first.",
  ],
  "ps": "",
 },
 {
  "slug": "bluebird-brothers-sw11",
  "name": "Bluebird Brothers", "short": "Bluebird Brothers",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "I&rsquo;d honestly say this is the best coffee shop in south west London by a landslide",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "The staff are incredibly kind people with a real heart for the community",
     "Chef Stavs is named and thanked in separate reviews too, his food called &ldquo;fantastic&rdquo; and &ldquo;outstanding&rdquo;."),
    ("The breakfast flatbread, guests plan around", "The breakfast flatbread is to die for, genuinely best thing I&rsquo;ve eaten in a while",
     "Another review calls it &ldquo;absolutely amazing&rdquo;, and a third notes it&rsquo;s only Friday to Sunday, worth planning for."),
    ("Called the best, week after week", "Even after being out of the area for 4 years, this place still reigns supreme. Just an incredible flat white",
     "Another review calls it &ldquo;the best coffee in London full stop&rdquo;, and a third says &ldquo;nothing else even comes close&rdquo;."),
    ("A sunny-day spot guests come back for", "Great community coffee shop busy with morning weekenders post workouts in the sun",
     "Another review calls it a &ldquo;lovely and friendly atmosphere&rdquo;, the best spot to sit outside on a sunny day."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ breakfast flatbread ] &nbsp; [ a wrap ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast flatbread, or a wrap", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв уже знает про выходные и флэтбред по пятницам; про будний
  # визит без этого знания не сказано ничего
  "gap": "Almost every review here already knows the weekend routine, or the flatbread on a Friday. What they "
         "can&rsquo;t show is what a weekday visitor finds, without knowing to ask.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether weekday guests know about the weekend flatbread, or find out only by chance.",
    "Which drink or dish turns a first visit into the daily routine so many guests already have.",
  ],
  "ps": "",
 },
 {
  "slug": "hamish-johnston-sw11",
  "name": "Hamish Johnston", "short": "Hamish Johnston",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "This is probably the best cheese shop I have ever visited",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Jamie, thanked by name more than once", "Jamie was fantastic helping us with tasting, and deciding on the right cheeses",
     "Jamie is thanked again for hosting a cheese and wine evening, the wider team called &ldquo;knowledgeable&rdquo; in review after review."),
    ("Called the best, after trying many others", "By far the best cheese shop I&rsquo;ve ever known, wonderful selection and the staff always informed and so helpful",
     "Another review calls the selection &ldquo;simply enormous&rdquo;, and a regular has been coming for years."),
    ("A cheese guests specifically remember", "Their freshly home made truffle brie is the best I have ever tasted",
     "Another review recommends the &ldquo;cheeses of the week&rdquo; pack as &ldquo;the perfect way to try&rdquo;, pecorino with truffle among the stars."),
    ("A hidden gem guests stumble on and stay for", "A wonderful shop that we stumbled upon almost by chance while walking along Northcote Road",
     "Another review calls it a &ldquo;culinary gem on Northcote Road&rdquo;, and a regular says it&rsquo;s &ldquo;a pleasure going there&rdquo;."),
  ],
  "router_chips": "[ a cheese ] &nbsp; [ a wine pairing ] &nbsp; [ a cheese bag ] &nbsp; [ something else ]",
  "lanes": [
    ("a cheese", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a wine pairing, or a tasting", "What decided it today: the recommendation, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cheese bag, or a gift", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов прямо говорят, что нашли место случайно, гуляя по Northcote Road;
  # про тех, кто прошёл мимо и не зашёл, не сказано ничего
  "gap": "More than one review here describes finding this shop almost by chance, while walking down Northcote "
         "Road. What they can&rsquo;t show is what would bring the next person through the door just as easily.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which cheese or recommendation turns a first visit into a regular customer.",
    "Whether a gift bought here turns into a visit of its own, for the person who received it.",
  ],
  "ps": "",
 },
 {
  "slug": "brew-and-barrel-sw11",
  "name": "Brew &amp; Barrel", "short": "Brew &amp; Barrel",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "A cosy, welcoming, lovely locally owned favourite",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "I was served by the lovely Imogen who was a delight",
     "Chris and the General Manager are named and thanked in separate reviews too, called &ldquo;efficient and so polite and professional&rdquo;."),
    ("Called the best, after trying many others", "Best brunch on Northcote Road",
     "Another review calls it the &ldquo;best brunch in sw London&rdquo;, and a regular says it&rsquo;s their &ldquo;favourite brunch spot&rdquo;."),
    ("A dish guests specifically name", "Full English breakfast was absolutely perfect",
     "Another review shares a shakshuka calling it &ldquo;great&rdquo;, and a third names the sweetcorn fritters and pulled pork."),
    ("Where guests bring their celebrations", "The whole process from booking, to logistics, to execution on the night was seamless",
     "Another review celebrated a 28th birthday here for 30 to 35 guests, and says staff &ldquo;went out of their way&rdquo; to help decorate."),
  ],
  "router_chips": "[ brunch ] &nbsp; [ a full English ] &nbsp; [ cocktails ] &nbsp; [ something else ]",
  "lanes": [
    ("brunch", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a full English, or shakshuka", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cocktails, or dinner", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв про выходной бранч; про вечер, когда место совсем другое,
  # отзывов почти нет
  "gap": "Almost every review here is about weekend brunch. What they can&rsquo;t show is how guests feel about "
         "evenings here, when the room is a different place entirely.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether evening guests feel as looked after as weekend brunch guests do.",
    "Which dish or drink turns a first visit into the regular haunt so many reviews describe.",
  ],
  "ps": "",
 },
 {
  "slug": "sushi-shop-battersea-sw11",
  "name": "Sushi Shop Battersea", "short": "Sushi Shop",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Delicious sushi on Northcote Road, highly recommended",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Melania, thanked by name more than any other", "Shout out to Melania for her amazing customer service, she was so kind and helpful",
     "Megan, and the wider team, are named and thanked in review after review too, &ldquo;such a breath of fresh air&rdquo;."),
    ("Called the best, after trying many others", "I only have brilliant things to say about Sushi Shop and their team, their sushi of excellent quality, taste and value",
     "Another review calls it &ldquo;the best sushi I have ever had&rdquo;, and a regular comes back once a week."),
    ("A deal guests specifically plan around", "Yum sushi. Wednesday &pound;20 box deal is great value",
     "Another review names the spicy tuna bowl as &ldquo;too good&rdquo;, and a third loves the tuna rolls most of all."),
    ("A loyalty guests mention more than once", "Always great fresh food for lunches and I like the loyalty programme too",
     "Another regular calls it &ldquo;my favourite place to get sushi&rdquo;, coming back once a week."),
  ],
  "router_chips": "[ a sushi box ] &nbsp; [ a bowl ] &nbsp; [ rolls ] &nbsp; [ something else ]",
  "lanes": [
    ("a sushi box", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a bowl, or rolls", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a side, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв уже знает про среду и программу лояльности; про то, узнаёт
  # ли новый гость об этом быстро или только после нескольких визитов,
  # не сказано ничего
  "gap": "Almost every review here already knows the Wednesday box deal and the loyalty programme. What they "
         "can&rsquo;t show is whether a first-time guest finds out about either one quickly, or only after several visits.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether new guests find out about the Wednesday deal and loyalty programme quickly, or only later.",
    "Which box or roll turns a first order into the weekly habit so many guests already have.",
  ],
  "ps": "",
 },
 {
  "slug": "kibou-battersea-sw11",
  "name": "KIBOU Japanese Restaurant", "short": "KIBOU",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "KIBOU Battersea is an absolute gem. The food was outstanding",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Andrei, thanked by name more than any other", "Andrei, you sir are a legend. Made our night and turned an accidental extra cocktail into a moment to remember",
     "Koko, the General Manager, and Angel are each named and thanked in separate reviews too."),
    ("Called properly special, after trying many others", "We come regularly and are always super impressed by the quality of the food, top grade sushi, fresh and delicious",
     "Another review calls it &ldquo;high end fine dining, in a casual atmosphere&rdquo;."),
    ("Dishes guests specifically name", "The Dynamite Cauliflower is wonderful, as is the Cucumber Wakame Salad",
     "Another review names the dynamite prawns and volcano roll, and a third the wagyu and tuna gunkan."),
    ("Where guests bring their celebrations", "Had a lovely meal here for my partners birthday. Staff were very attentive, food was excellent",
     "Another review celebrated a birthday with a surprise cake."),
  ],
  "router_chips": "[ sushi ] &nbsp; [ a sharing platter ] &nbsp; [ ramen ] &nbsp; [ something else ]",
  "lanes": [
    ("sushi", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a sharing platter, or ramen", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв от постоянника, который ел здесь много раз; про то, что
  # замечает гость в первый визит, не сказано ничего
  "gap": "Almost every review here is from a regular. What they can&rsquo;t show is what "
         "a first-time visitor notices, that a regular no longer does.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "What a first-time guest notices, that a regular of many visits might no longer see.",
    "Which dish or cocktail turns a first visit into &ldquo;my restaurant of choice&rdquo;, as one regular already calls it.",
  ],
  "ps": "",
 },
 {
  "slug": "21-grams-sw11",
  "name": "21 Grams", "short": "21 Grams",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "it&rsquo;s the best place in London for a coffee",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "Huge shoutout to Abbey, who looked after us, she was so sweet and provided such quick, friendly service",
     "Fernando, Viv and Stephanie are each named and thanked too, &ldquo;always with a smile&rdquo;."),
    ("Called the best, after trying many others", "Best coffee shop at Northcote Road. Consistently good roast, thick foam flat white and always at the right temperature",
     "Another review calls it &ldquo;one of the best coffee spots in SW11&rdquo;, and a two-year regular calls the consistency outstanding."),
    ("A tiny spot guests call perfectly formed", "Tiny but perfectly formed coffee shop on Northcote Road",
     "Another review calls it &ldquo;the cutest local coffee shop&rdquo;, a third &ldquo;so charming and cozy&rdquo;."),
    ("A weekend ritual, guests say more than once", "I&rsquo;ve been coming to 21 Grams every weekend for the past two years",
     "Another review calls it their &ldquo;favourite local coffee shop&rdquo;."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a flat white ] &nbsp; [ a pastry ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a flat white, or a latte", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов прямо говорят, что место крошечное и очередь иногда растягивается;
  # про первый визит без этого знания не сказано ничего
  "gap": "Almost every review here already knows the spot is worth the queue. What they "
         "can&rsquo;t show is what a first-time visitor expects, walking past for the first time.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which drink turns a first visit into the weekend ritual so many guests already have.",
    "Whether the queue ever changes someone&rsquo;s mind, or they always decide it&rsquo;s worth the wait.",
  ],
  "ps": "",
 },
 {
  "slug": "pottery-cafe-sw11",
  "name": "Pottery Caf&eacute;", "short": "Pottery Caf&eacute;",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Loved our time in the cafe. Everything you need is available",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "The staff were really lovely, patient &amp; kind. They really took the time to talk me through the experience, mixed colours for me &amp; were a great help",
     "Maddy, Jade, Ella, Rosie and Lola are each named and thanked in separate reviews too."),
    ("An activity guests call calming and unique", "Such a cool activity that gives you something unique to take home! A great activity for kids and adults",
     "Another review calls it &ldquo;calming&rdquo; and &ldquo;weirdly satisfying&rdquo;, and a third &ldquo;the most amazing evening&rdquo; on a birthday."),
    ("A choice guests call properly generous", "With a rich variety of colours, they stock a wide range of ceramics",
     "Another review calls the choice &ldquo;great&rdquo;, from plates to mugs to bowls, with cakes and drinks alongside."),
    ("An occasion guests come back to repeat", "I&rsquo;ve been to pottery cafe 3 times, once with my boyfriend, once with my nephew and niece and the third time with my best friend",
     "Another review brought a grandson for a fourth birthday, and a third calls it &ldquo;perfect for a chill day out or a cute date idea&rdquo;."),
  ],
  "router_chips": "[ a plate ] &nbsp; [ a mug ] &nbsp; [ a bowl ] &nbsp; [ something else ]",
  "lanes": [
    ("a plate", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a mug, or a bowl", "What decided it today: the piece itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a drink or snack, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв описывает особый повод, день рождения, свидание, визит с
  # семьёй; про обычный день без повода не сказано ничего
  "gap": "Almost every review here describes a special occasion, a birthday, a date, a visit with family. What "
         "they can&rsquo;t show is whether a first visit turns into a second one, on an ordinary day.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether a special-occasion visit turns into a return trip on an ordinary day.",
    "Which piece guests would come back to paint again, and who they&rsquo;d bring next time.",
  ],
  "ps": "",
 },
 {
  "slug": "little-bianca-sw11",
  "name": "Little Bianca London", "short": "Little Bianca",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Great service, incredible food. Best spot on the Northcote",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Anita, thanked by name more than any other", "All the staff are so so lovely, especially Anita",
     "Another review simply says &ldquo;we LOVE Anita&rdquo;, and the owner is called &ldquo;very attentive&rdquo; in a third."),
    ("Called properly authentic, again and again", "Ate here last night in a group following recommendations. The food was delicious, we opted for a selection of pastas and the chicken parmigiana, all cooked to perfection",
     "Another review has been four or five times and calls it &ldquo;excellent every time without fail&rdquo;, gluten free options included."),
    ("A happy hour guests plan their evening around", "Place to be for a Aperol Spritz on happy hour! Great staff, lovely atmosphere",
     "Another review loved brunch here with amazing service, and a regular&rsquo;s Friday-evening favourite is the fig sour."),
    ("A terrace guests come back for, any time of day", "What I like the most about this place is the terrace. During a sunny Spring-Summer day it is great to have a morning coffee at the terrace",
     "Another review calls the outdoor seating lovely, with cover for when it rains."),
  ],
  "router_chips": "[ pasta ] &nbsp; [ an Aperol Spritz ] &nbsp; [ a main ] &nbsp; [ something else ]",
  "lanes": [
    ("pasta", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an Aperol Spritz, or a main", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("brunch, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв ещё помнит место под старым именем, Pintus (те же
  # владельцы); про то, узнают ли постоянники и новые гости новое имя,
  # не сказано ничего
  "gap": "Almost every review here still remembers this place by its old name, Pintus. What they can&rsquo;t "
         "show is whether regulars have noticed the new name, Little Bianca, or whether new guests find you under it at all.",
  "asks": [
    "Whether long-time regulars have noticed the new name, or still think of you as Pintus.",
    "Whether a first visit under the new name came from walking past, a friend, or Google.",
    "Which dish turns a first visit into the weekly habit so many reviews already describe.",
  ],
  "ps": "",
 },
 {
  "slug": "numero-uno-sw11",
  "name": "Numero Uno", "short": "Numero Uno",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Simply the best, better than all the rest",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "I&rsquo;ve been served by Michele and Daniele. Me and my family will definitely come back",
     "Gino is thanked by name too, in a review going back &ldquo;as per the last 40 years&rdquo;, a true family place to celebrate."),
    ("Called properly authentic, again and again", "A fabulous Italian restaurant serving a menu full of delicious classic dishes. The atmosphere is warm and homely",
     "Another review calls it &ldquo;a familiar atmosphere with authentic Italian food&rdquo;, and a regular says it&rsquo;s &ldquo;still my favourite local restaurant&rdquo;."),
    ("A dish guests specifically name", "Although the mains are expensive, the Ragu is delicious and fairly cheap compared to other spots on the high street",
     "Another review calls the gnocchi &ldquo;great&rdquo;, and a third the antipasto &ldquo;fantastic&rdquo;."),
    ("Decades of history, guests remind you of", "Still fab, still popular, still a friendly welcome, still my favourite local restaurant for a casual but excellent meal",
     "Another review has been coming for &ldquo;the last 40 years&rdquo;, and a third loves the photos of diners on the walls."),
  ],
  "router_chips": "[ pasta ] &nbsp; [ the ragu ] &nbsp; [ a main ] &nbsp; [ something else ]",
  "lanes": [
    ("pasta", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the ragu, or gnocchi", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a main, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: многие
  # отзывы отсчитывают историю десятилетиями («последние 40 лет»); про
  # первый визит человека, который прошёл мимо, не сказано ничего
  "gap": "Almost every review here has history, some going back 40 years. What they can&rsquo;t show is how "
         "someone finds you for the very first time, on a road where the shops change every year.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether the ragu or the gnocchi is what turns a first table into a regular one.",
    "What a first-time guest notices, that forty years of history no longer lets a regular see.",
  ],
  "ps": "",
 },
 {
  "slug": "mind-and-motion-sw11",
  "name": "Mind &amp; Motion", "short": "Mind &amp; Motion",
  "kicker": "clapham junction sw11",
  "guests": "clients", "guest": "client",
  "card_place": "by the till",
  "hook": "This is THE Pilates studio you want to visit",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Instructors clients thank by name", "Amazing friendly staff. Emma was our teacher for the afternoon, she&rsquo;s great",
     "Marina, Rachel and Sarah are each named and thanked in separate reviews too, &ldquo;so kind and welcoming&rdquo;."),
    ("Called a favourite, after trying many others", "My favourite studio! I&rsquo;ve been coming since they opened and it&rsquo;s changed my life",
     "Another review calls it &ldquo;my favourite Pilates studio in London&rdquo;, and a third simply &ldquo;the best studio there is&rdquo;."),
    ("Beginners made to feel at ease, first class in", "As a complete beginner I signed up for a class at this amazing studio. Everybody is so welcoming, from FOH to all the wonderful instructors",
     "Another first-timer says they felt &ldquo;at ease&rdquo; from the start, and a third calls the studio &ldquo;beautifully set up and brand new&rdquo;."),
    ("A matcha bar clients didn&rsquo;t expect to love", "Best Matcha I&rsquo;ve ever had. Customer service 10/10",
     "Another review celebrated a birthday here with the team &ldquo;friendly and accommodating&rdquo;, matcha bar included."),
  ],
  "router_chips": "[ reformer pilates ] &nbsp; [ a Pro class ] &nbsp; [ matcha ] &nbsp; [ something else ]",
  "lanes": [
    ("reformer pilates", "Would you book the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a Pro class, or a beginner class", "What decided it today: the class itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("matcha, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв от того, кто уже сделал студию своей постоянной; про то,
  # каково на первом занятии и что превращает его в привычку, не сказано ничего
  "gap": "Almost every review here is from someone who has already made this their regular studio. What they "
         "can&rsquo;t show is what a first class feels like, and what turns it into a habit.",
  "asks": [
    "Whether a first class came from walking past, a friend, or Google.",
    "What turns a first, nervous class into a regular booking, especially for complete beginners.",
    "Which instructor or class style clients would tell a friend to try first.",
  ],
  "ps": "",
 },
 {
  "slug": "bayley-and-sage-sw11",
  "name": "Bayley &amp; Sage", "short": "Bayley &amp; Sage",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Great fresh products, suitable for every need, and very popular with all the locals",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The team, thanked by name and by number", "Absolutely love visiting here, the Team are all so helpful and really friendly. 10 stars if I could",
     "Another review calls it a &ldquo;lovely helpful friendly and caring team&rdquo;, with &ldquo;a special and very personal touch&rdquo; every visit."),
    ("Produce guests specifically praise", "Pricey but fantastic food. Staff are warm and welcoming",
     "Another review calls the cheeses &ldquo;to die for&rdquo;, and a third loves the fresh produce, &ldquo;suitable for every need&rdquo;."),
    ("A special-occasion favourite, guests say more than once", "Wonderful array of fresh goods and foods. If you want to indulge yourself or a loved one, this is the place for that extra special treat",
     "Another review calls it &ldquo;a great local shop&rdquo; with &ldquo;good quality imported items&rdquo;, popular with all the locals."),
    ("Service guests didn&rsquo;t expect, and remember", "I&rsquo;m not the type of person to leave a review but wow I received some of the best service I&rsquo;ve experienced in a while",
     "Another review, translated from Italian, calls it the perfect shop for dishes to share with friends and family."),
  ],
  "router_chips": "[ cheese ] &nbsp; [ fresh produce ] &nbsp; [ a ready meal ] &nbsp; [ something else ]",
  "lanes": [
    ("cheese", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("fresh produce, or a ready meal", "What decided it today: the product itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a gift, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв описывает подарок или особый случай, редко — обычную
  # повседневную покупку
  "gap": "Almost every review here describes a treat, a gift, something special to share with friends and "
         "family. What they can&rsquo;t show is whether the same guests come in for an ordinary weekday shop too.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests come here only for something special, or for everyday shopping too.",
    "Which product turns a first visit into a regular one, the cheese, the fresh produce, or something else.",
  ],
  "ps": "",
 },
 {
  "slug": "al-gusto-sw11",
  "name": "Al Gusto Northcote Road", "short": "Al Gusto",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I love Al Gusto, it&rsquo;s mine and my wife&rsquo;s favourite place to go on Northcote",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "Amazing pizza with goat&rsquo;s cheese, fast and friendly service, thanks Rodrigo and Suleyman",
     "Eddie is thanked by name too, called &ldquo;helpful and calm&rdquo; even on a busy night."),
    ("Called properly high quality, at a fair price", "Real gem, amazing food and good portions. I had the sea bass, it was amazing, and the baked cod is equally delicious",
     "Another review calls it &ldquo;really high quality food&rdquo; at a fair price, and a third &ldquo;great food at reasonable prices&rdquo;, a rarity on Northcote Road."),
    ("A dish guests specifically name", "I tried the pan fried salmon, and it was absolutely delicious. Perfectly cooked, tender and full of flavour",
     "Another review recommends the scallop risotto and gamberoni pasta, and a third loved the charcoal bread."),
    ("A family-run favourite, guests call underrated", "This is one of the authentic, family-run businesses which are hard to find in London. Great homemade food, attentive service and good price value",
     "Another review calls it &ldquo;a little gem&rdquo; that&rsquo;s &ldquo;immediately become our favourite local Italian&rdquo;."),
  ],
  "router_chips": "[ pizza ] &nbsp; [ pasta ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "lanes": [
    ("pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pasta, or fish", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов прямо называют место недооценённым; про то, что превращает
  # любопытный первый визит в постоянный, не сказано ничего
  "gap": "More than one review here calls this an underrated spot on Northcote Road. What they can&rsquo;t show "
         "is what would turn a first curious visit into a regular one.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which dish turns a first visit into &ldquo;our favourite place on Northcote&rdquo;, as more than one regular already calls it.",
    "Whether the cocktails or the food is what guests would tell a friend about first.",
  ],
  "ps": "",
 },
 {
  "slug": "aux-merveilleux-sw11",
  "name": "Aux Merveilleux de Fred", "short": "Aux Merveilleux",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Magnificent pastry. Grab a seat and enjoy life for a brief blissful moment",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests call properly helpful", "Helpful and friendly staff, even during the busy hours",
     "Another review calls the staff &ldquo;delightful, most helpful&rdquo;."),
    ("The croissant guests call the best in London", "The best croissants I&rsquo;ve had in London, hands down, and pretty well priced by London standards",
     "Another review calls the pain au chocolat &ldquo;flaky, buttery, with high quality chocolate&rdquo;, and a third simply &ldquo;the best croissant, goodness me&rdquo;."),
    ("A treat guests didn&rsquo;t know they needed", "Utterly divine. I never knew chocolate brioche could taste so good. Also, who knew what a Merveilleux was, but now they are indispensable",
     "Another review calls the meringues and cramiques delightful, and a third the white cake &ldquo;the best&rdquo;."),
    ("Consistency guests mention year after year", "I have been coming here for years and the quality hasn&rsquo;t changed. Still delicious",
     "Another review calls it &ldquo;one of the best bakeries in London, an absolute favourite&rdquo;, and a regular says &ldquo;no better croissants and brioches in London&rdquo;."),
  ],
  "router_chips": "[ a croissant ] &nbsp; [ a Merveilleux ] &nbsp; [ a meringue ] &nbsp; [ something else ]",
  "lanes": [
    ("a croissant", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a Merveilleux, or a meringue", "What decided it today: the pastry itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cramique, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв про быстрое лакомство на ходу; это ещё и мини-сеть
  # (есть филиал в Нью-Йорке) — не видно, знают ли об этом гости
  "gap": "Almost every review here is about a quick treat, grabbed on the go. What they can&rsquo;t show is what "
         "would make a passer-by stop for the first time, on a road with so many bakeries to choose from.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google, on a road with plenty of choice.",
    "Which pastry turns a first visit into a regular one, the croissant, the Merveilleux, or something new.",
    "Whether guests know this is part of a small, high-quality chain, or think of it as one Northcote Road favourite.",
  ],
  "ps": "",
 },
 {
  "slug": "alma-sw11",
  "name": "Alma Northcote Road", "short": "Alma",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Unreal breakfast, probably the best breakfast I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Liz, thanked by name more than any other", "Amazing! Liz was our server and she was so welcoming and friendly. She really made the experience 10/10",
     "Connie, Jasmine and Klaus are each named and thanked in separate reviews too, &ldquo;a staple of our trips&rdquo;."),
    ("A dish guests specifically name", "Delicious brunch spot, the avocado toast was exceptional",
     "Another review names the hazelnut pastry &ldquo;amazing&rdquo;, and a third the acai bowl &ldquo;the best in London&rdquo;."),
    ("A trip-planning favourite, guests come back for", "I have been coming to Alma Cafe since the very beginning and it never fails to impress",
     "Another review calls Alma a &ldquo;staple&rdquo; of their London trips, returning whenever they&rsquo;re in town."),
    ("Groups and diets guests say are well looked after", "Great place for brunch, we were lucky as 8 of us turned up and were seated straight away. Two coeliacs and two vegetarians, no problem there",
     "Another review brought a toddler, praised for how well the team looked after them, gluten free options included."),
  ],
  "router_chips": "[ brunch ] &nbsp; [ an acai bowl ] &nbsp; [ a burrito ] &nbsp; [ something else ]",
  "lanes": [
    ("brunch", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an acai bowl, or a burrito", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв от постоянника, который специально возвращается сюда,
  # бывая в Лондоне; про первый визит, без знакомых имён, не сказано ничего
  "gap": "Almost every review here is from a regular, someone who makes a point of coming back whenever "
         "they&rsquo;re in London. What they can&rsquo;t show is what a first visit feels like, walking in without knowing anyone&rsquo;s name yet.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which dish turns a first visit into the kind of place people plan trips around.",
    "Which member of the team guests would ask for by name, next time.",
  ],
  "ps": "",
 },
 {
  "slug": "tamila-sw11",
  "name": "Tamila", "short": "Tamila",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "First time at Tamila. All I have to say is: wonderful",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "Not only was the food 10/10 but our server, Aurora, made the experience that much better",
     "Carly, Jesse and Nevaeh are each named and thanked in separate reviews too, &ldquo;extremely attentive and friendly&rdquo;."),
    ("Called properly authentic, again and again", "Some of the best I&rsquo;ve had outside of India. Amazing chutneys, great fresh, vibrant flavours and wonderful service",
     "Another review calls it &ldquo;perhaps the best Indian dining experience I&rsquo;ve personally had&rdquo;, and a third the best bhaji they&rsquo;ve ever eaten."),
    ("The dosa guests specifically send you back for", "As someone who has enjoyed some of the best dosas in India, I was genuinely impressed, especially the crispy exterior and soft, fluffy interior",
     "Another review calls the chilli cheese dosa unforgettable, and a third the mutton kari dosa &ldquo;out of this world&rdquo;."),
    ("An atmosphere guests call full of character", "Fantastic service, place has a lot of Character",
     "Another review calls the atmosphere &ldquo;lovely&rdquo;, and a third simply &ldquo;perfect&rdquo;, the dosas &ldquo;divine&rdquo;."),
  ],
  "router_chips": "[ a dosa ] &nbsp; [ a curry ] &nbsp; [ a cocktail ] &nbsp; [ something else ]",
  "lanes": [
    ("a dosa", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a curry, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cocktail, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв называет РАЗНОГО сотрудника по имени (Аврора, Карли,
  # Джесси, Невей); про то, одинаково ли тепло встречают за любым столом,
  # не сказано ничего
  "gap": "Almost every review here names a different member of the team, Aurora, Carly, Jesse, Nevaeh. What "
         "they can&rsquo;t show is whether every table gets the same warm welcome, whoever is serving that night.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether every table gets the same warm welcome, whoever is serving that night.",
    "Which dosa or dish turns a first visit into a regular one.",
  ],
  "ps": "",
 },
 {
  "slug": "osteria-bologna-sw11",
  "name": "Osteria Antica Bologna", "short": "Osteria Bologna",
  "kicker": "clapham junction sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Love this little gem, I always make sure to visit whenever I am in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "A special thanks to our waitress Lilly, who was fantastic, very friendly, attentive, and professional",
     "Andrea and Michele are thanked by name too, guests calling the service &ldquo;flawless&rdquo;."),
    ("Called the best, for years running", "Osteria Antica Bologna has consistently been the best restaurant on Northcote for years. The friendly, professional but authentic service is unparalleled",
     "Another review has made it their favourite restaurant for &ldquo;at least the last 10 years&rdquo;, and a third comes back for every birthday."),
    ("A dish guests specifically send you back for", "Every time I come here I get the wild boar ragout and I&rsquo;m never disappointed, always absolutely delicious",
     "Another review calls the crab pasta &ldquo;the best I have ever had&rdquo;, and a third recommends the frito misto to start."),
    ("A weekday lunch guests call excellent value", "The weekday lunch deal here is amazing. High quality food and service",
     "Another review calls the lunch menu &ldquo;excellent value&rdquo;, worth the wait after years away."),
  ],
  "router_chips": "[ the wild boar ragu ] &nbsp; [ pasta ] &nbsp; [ a main ] &nbsp; [ something else ]",
  "lanes": [
    ("the wild boar ragu", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pasta, or a main", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the lunch deal, or dessert", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Northcote Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов описывают возвращение спустя годы, с облегчением находят
  # качество прежним; про то, как находит место человек, новый в районе,
  # не сказано ничего
  "gap": "More than one review here describes coming back after years away, relieved to find the quality "
         "unchanged. What they can&rsquo;t show is how someone new to the area finds you for the very first time.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which dish turns a first visit into the years, even decades, of loyalty this page describes.",
    "Whether the weekday lunch deal is how most new guests actually discover you.",
  ],
  "ps": "",
 },
 {
  "slug": "battersea-brew-sw11",
  "name": "Battersea Brew", "short": "Battersea Brew",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "So glad this coffee spot has come to Battersea High Street. The best coffee in the area",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Max, thanked by name more than any other", "Amazing coffee and great service every time. The quality is always spot on, and Max is always friendly and welcoming",
     "Sarah and Pablo are named and thanked too, &ldquo;fantastic baristas&rdquo; who make each coffee &ldquo;with care and a smile&rdquo;."),
    ("Called the best, after trying many others", "This is the best place to get a delicious coffee or juice in all of London. The best team of staff, coffee legends",
     "Another review calls it &ldquo;the best coffee spot in London&rdquo;, and a third &ldquo;the best coffee in the area&rdquo;."),
    ("A drink guests specifically name", "Ordered an iced white chocolate with matcha and it was amazing. They use high quality coffee beans and matcha powder",
     "Another review calls the matcha &ldquo;phenomenal&rdquo;, and a third the cold brew &ldquo;excellent&rdquo;."),
    ("A loyalty guests mention more than once", "When you buy a bag of coffee, you get a free coffee, which I always love to see. Also a good digital loyalty points system",
     "Another review calls it &ldquo;worth the stroll down&rdquo;, and a regular has made it their daily coffee spot since finding it."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ matcha ] &nbsp; [ a cold brew ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("matcha, or a cold brew", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea High Street ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв уже знает про баллы лояльности и бесплатный кофе к пачке
  # зёрен; про то, узнаёт ли новый гость об этом быстро, не сказано ничего
  "gap": "Almost every review here already knows about the loyalty points and the free coffee with a bag "
         "purchase. What they can&rsquo;t show is whether a first-time visitor finds out quickly, or only after a few visits.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether new guests discover the loyalty programme and bag deal quickly, or only later.",
    "Which drink turns a first visit into the daily habit so many guests already have.",
  ],
  "ps": "",
 },
 {
  "slug": "reyes-sw11",
  "name": "Reyes Coffee &amp; Brunch", "short": "Reyes",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Great find in the area. Food was yummy and such friendly service too",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "Thank you for your very nice service from Anisah, she is very kind and helpful",
     "Another review calls the whole team &ldquo;attentive and friendly&rdquo;, the barista &ldquo;really helpful&rdquo;."),
    ("A dish guests specifically name", "Best brunch I&rsquo;ve had in London. The coffee, Benniccio and bagels are amazing",
     "Another review calls the Reyes bagel &ldquo;an absolute must&rdquo;, and a third the full Reyes breakfast &ldquo;phenomenal&rdquo;."),
    ("Gluten free guests didn&rsquo;t expect to be this good", "Amazing food and service! Great gluten free bread too. So good we had to double check it was actually gluten free",
     "Another review calls the spectacular banana bread a favourite, with freshly squeezed orange juice alongside."),
    ("A charming spot, guests say more than once", "I love the warm, sunny, relaxed atmosphere of this cute place, on the most charming, cobblestone walkway in Battersea",
     "Another review calls it &ldquo;so relaxed&rdquo; for breakfast, and a third simply &ldquo;really nice food and coffee&rdquo;."),
  ],
  "router_chips": "[ a bagel ] &nbsp; [ eggs benedict ] &nbsp; [ a full breakfast ] &nbsp; [ something else ]",
  "lanes": [
    ("a bagel", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("eggs benedict, or a full breakfast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea High Street ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов удивлены, насколько хорош безглютеновый хлеб; про то, знают ли
  # об этом гости с пищевыми ограничениями заранее, не сказано ничего
  "gap": "More than one review here was surprised by how good the gluten free options are. What they "
         "can&rsquo;t show is whether guests with dietary needs know to expect that before they visit.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests with dietary needs know about the gluten free options beforehand, or discover them by chance.",
    "Which dish turns a first visit into a regular one, the bagel, the Benniccio, or something else.",
  ],
  "ps": "",
 },
 {
  "slug": "il-molino-sw11",
  "name": "Il Molino", "short": "Il Molino",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Best atmosphere ever. Feels like you&rsquo;re in a little cafe in Italy",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests specifically call out", "Popped into Il Molino the other day and was chuffed to bits with the service. Aaqil, the top bloke behind the counter, whipped up a smashing special smoothie just for me",
     "Another review, translated from Italian, says the coffee is personally selected and roasted by the owner, to his own recipe."),
    ("Called properly authentic, again and again", "Great little spot in Battersea for authentic Italian food and great coffee. Great to see that there are always loads of Italians inside",
     "Another review calls it &ldquo;a brilliant Italian coffee house&rdquo;, loads of gorgeous produce on offer."),
    ("A drink guests didn&rsquo;t expect to be this special", "I had a matcha latte which was made in a unique way, where I saw the barista use the bamboo whisk after he made the drink. Not seen that before",
     "Another review calls the espresso &ldquo;extraordinarily good&rdquo;, and a third the vegetarian pie &ldquo;amazing&rdquo;."),
    ("A cafe guests call exactly right", "Great coffee, lovely snacks and a sweet atmosphere. Will be back",
     "Another review calls it &ldquo;exactly what you want from a cafe that serves quick bites&rdquo;, with a &ldquo;nice vibe&rdquo;."),
  ],
  "router_chips": "[ an espresso ] &nbsp; [ a matcha latte ] &nbsp; [ a pastry ] &nbsp; [ something else ]",
  "lanes": [
    ("an espresso", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha latte, or a smoothie", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв хвалит кофе сам по себе; про то, знают ли гости историю про
  # обжарку зёрен владельцем по своему рецепту, не сказано ничего
  "gap": "Almost every review here praises the coffee itself. What they can&rsquo;t show is whether guests know "
         "the beans are roasted to the owner&rsquo;s own recipe, or simply enjoy the cup without the story behind it.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests know the coffee is roasted to the owner&rsquo;s own recipe, or just enjoy it without the story.",
    "Which drink turns a first visit into a regular one, the espresso, the matcha, or something else.",
  ],
  "ps": "",
 },
 {
  "slug": "smokey-grill-sw11",
  "name": "Smokey Grill Burgers", "short": "Smokey Grill",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Burgers are so good for a really good price. Ahmad is a very nice guy and looks after his customers",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name", "The burgers from Smokey Grill were absolutely delicious! The meat was juicy, well-seasoned, and full of flavour",
     "Ali and Parvat are thanked by name too, giving &ldquo;great recommendations&rdquo; on a Friday evening."),
    ("Great value, guests say more than once", "I come here 2-3 times a week. Owner here is really nice, foods are great and cheap. 100 percent recommend",
     "Another review calls it &ldquo;brilliant value with amazing portion sizes&rdquo;, and a third simply &ldquo;great value for money&rdquo;."),
    ("A dish guests specifically name", "We ordered the lamb shawarma wrap, lamb shawarma burger, chips, and the lamb skewer. Unbelievable food and service",
     "Another review names the signature burger with beef, chicken and halloumi, and a third the Korean grilled wings."),
    ("A hidden gem, easy to walk past", "Don&rsquo;t let its tiny entrance trick you, burgers were amazing, absolutely delicious and big enough",
     "Another review calls it &ldquo;a true gem&rdquo; found on a quick bite, and a third simply &ldquo;the best in town&rdquo;."),
  ],
  "router_chips": "[ a burger ] &nbsp; [ a shawarma wrap ] &nbsp; [ wings ] &nbsp; [ something else ]",
  "lanes": [
    ("a burger", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a shawarma wrap, or wings", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("loaded fries, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов прямо говорят, что крошечный вход чуть не отпугнул их, пока еда
  # не покорила; про то, что заставит следующего прохожего зайти, не сказано
  "gap": "More than one review here says the tiny entrance nearly tricked them, before the food won them over. "
         "What they can&rsquo;t show is what would make the next passer-by stop and try it.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google, past such a tiny entrance.",
    "Which dish turns a first visit into the 2-3 times a week habit one regular already has.",
    "Whether the value or the flavour is what guests would tell a friend about first.",
  ],
  "ps": "",
 },
 {
  "slug": "kapihan-sw11",
  "name": "Kapihan", "short": "Kapihan",
  "kicker": "battersea sw11",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "I love this cafe, it&rsquo;s my favourite! Their drinks and food are so unique",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Kristine, thanked by name", "Lovely little spot! Kristine and her team are always so warm and welcoming. The coffee is amazing and the pastries are absolutely delicious",
     "Another review calls the staff &ldquo;helpful and attentive&rdquo;, and a third simply &ldquo;really kind&rdquo;."),
    ("Called properly unique, unlike anywhere else", "A small caf&eacute; with outstanding coffee and absolutely incredible pastries, truly unique and unlike anything you&rsquo;ll find in most other caf&eacute;s in London",
     "Another review calls it &ldquo;the best Filipino breakfast caf&eacute; in London&rdquo;, and a third &ldquo;perfect Asian and Filipino cafe and bakery&rdquo;."),
    ("Flavours guests specifically remember", "The traditional Kapeng Barako beans have an indescribable flavour. Lovely little place",
     "Another review calls the pandesal &ldquo;perfectly executed&rdquo;, and a third the dark chocolate bibingka &ldquo;will blow your mind&rdquo;."),
    ("A weekly pilgrimage for guests, some driving in", "Their Bibingka is the best! We always drive here almost every weekend",
     "Another review calls it their &ldquo;favourite shop&rdquo; from living in Battersea, and a third has been coming back &ldquo;since discovering it by chance&rdquo;."),
  ],
  "router_chips": "[ bibingka ] &nbsp; [ pandesal ] &nbsp; [ Barako coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("bibingka", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pandesal, or a Filipino breakfast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Barako coffee, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв уже относится к месту как к еженедельному ритуалу, кто-то
  # даже приезжает специально; про совсем новое лицо в дверях не сказано ничего
  "gap": "Almost every review here already treats this as a weekly pilgrimage, some driving in specially. What "
         "they can&rsquo;t show is what brings a completely new face through the door for the first time.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Which bibingka flavour or pastry turns a first visit into the weekly habit so many guests already have.",
    "Whether guests discover the Filipino specialties on the menu, or come only for the coffee at first.",
  ],
  "ps": "",
 },
 {
  "slug": "7oz-coffee-sw4",
  "name": "7oZ Coffee", "short": "7oZ Coffee",
  "kicker": "clapham north sw4",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "Genuinely, the best coffee in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Basak, the owner, thanked by name", "The coffee is truly exceptional! And Basak, the owner, is a lovely person",
     "Another review calls the owner &ldquo;very kind&rdquo;, and a third simply &ldquo;so lovely&rdquo;."),
    ("Called the best, after trying many others", "This is the best coffee I&rsquo;ve had in Clapham. Friendly service and top quality",
     "Another review calls it &ldquo;the best coffee in this area&rdquo;, and a third simply &ldquo;the best coffee in Clapham&rdquo;."),
    ("A hidden gem, easy to walk past", "This tiny unprepossessing cafe opposite Clapham North tube serves the most exquisite coffee. We tried it only because Hopper was heaving",
     "Another review calls it &ldquo;a little bit hidden away near Clapham North station but worth the trip&rdquo;, with lovely seating outside."),
    ("A generosity guests remember", "Good coffee, and exceptionally great apple, in fact the best I&rsquo;ve ever had in northern Europe, from someone who delivers to the caf&eacute; and offers them free of charge",
     "Another review has been &ldquo;buying beans from here on and off for a while&rdquo;, and a third loves the flapjacks."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ a coffee ] &nbsp; [ a flapjack ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee, or a pastry", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("beans to take home, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Clapham North station ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: несколько
  # отзывов нашли место только потому, что в соседней кофейне была очередь;
  # про то, что приведёт сюда специально в следующий раз, не сказано ничего
  "gap": "More than one review here found this place only because the coffee shop next door had a queue. What "
         "they can&rsquo;t show is what would bring someone here first, on purpose, next time.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google, or simply a queue somewhere else.",
    "Which detail turns a first, accidental visit into a deliberate one next time.",
    "Whether guests know they can buy the beans to take home, or discover that only after a few visits.",
  ],
  "ps": "",
 },
 {
  "slug": "nicoles-nail-beauty-sw11",
  "name": "Nicole&rsquo;s Nail &amp; Beauty", "short": "Nicole&rsquo;s",
  "kicker": "battersea sw11",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "Absolutely impressed. They made me feel extremely welcome and did such a great job",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Chan and Du, thanked by name", "Husband &amp; wife team, Chan &amp; Du are the very best of the best. I&rsquo;ve been coming to Chan for over 15 years and would follow her to the end of the earth",
     "Du is thanked by name too, called an &ldquo;absolute perfectionist&rdquo; who stays at your station the whole time."),
    ("Called the best, after trying many others", "I have been coming to Nicole&rsquo;s for a few years now and I always receive excellent service. The owners are friendly, patient and skilled at what they do",
     "Another review calls it &ldquo;fabulous, high quality work&rdquo;, and a third simply &ldquo;the best in town&rdquo;."),
    ("Cleanliness clients specifically praise", "Always excellent service here. So clean and hygienic compared to most salons. You can see they clean equipment between clients",
     "Another review calls it a &ldquo;great family run salon that looks after the condition of your nails&rdquo;, unlike other salons."),
    ("Loyalty clients mention, year after year", "My favourite nail bar in SW! I&rsquo;ve been coming here since they opened, the nails are always perfect, they last long",
     "Another review has been going &ldquo;for over a year&rdquo;, calling the skill and care &ldquo;the best I&rsquo;ve experienced&rdquo;."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ BIAB nails ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you book the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure, or BIAB nails", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("acrylics, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Battersea Park Road ] [ a friend ] [ Google ]",
  # слепое пятно названо абстрактно и выведено из ФОРМЫ отзывов: почти
  # каждый отзыв от клиента с многолетней историей, кто-то больше десяти лет;
  # про то, каково на первом визите, ещё не зная Чан и Ду, не сказано ничего
  "gap": "Almost every review here is from a client of years, some over a decade. What they can&rsquo;t show is "
         "what a first-time client experiences, walking in without knowing Chan or Du yet.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether new clients know walk-ins are available, or always book ahead just in case.",
    "Which treatment turns a first visit into the years of loyalty this page describes.",
  ],
  "ps": "",
 },
 {
  "slug": "nailounge-chiswick-w4",
  "name": "The Nailounge", "short": "The Nailounge",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the front desk",
  "hook": "I want to kiss the guy who did my nails",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff clients ask for by name", "Special shout out to Dee who put on some karaoke while he did my BIAB!",
     "Harry, Keisha, Lynh, Sukhi, Hailey, Nina and Michael are all thanked by name too, across different reviews."),
    ("A finish that lasts", "My Shellac lasted 3 weeks without chipping so I was very pleased!",
     "Another review calls every detail &ldquo;done precisely&rdquo;, and says it&rsquo;s worth every penny."),
    ("Pedicures people rave about", "Dee did a 5 stars pedicure. Very neat and pro.",
     "Lola Ameri says Dee played music and sang along during hers; more than one guest comes back for it every month."),
    ("First-timers become regulars", "I may become a regular",
     "Fazina Blanchard tried it on a friend&rsquo;s recommendation and says she&rsquo;ll definitely be back."),
  ],
  "router_chips": "[ a BIAB manicure ] &nbsp; [ a pedicure ] &nbsp; [ nail art ] &nbsp; [ something else ]",
  "lanes": [
    ("a BIAB manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("nail art, or an extension", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: почти каждый называет своего любимого мастера
  # по имени, но никто не объясняет новому клиенту, как выбрать и записаться
  "gap": "Almost every review names a favourite by name, Dee, Harry, Keisha and more, but nothing tells a new "
         "client how to pick one, or how to book ahead before it gets busy.",
  "ps": "",
 },
 {
  "slug": "lhomme-chiswick-w4",
  "name": "L&rsquo;Homme", "short": "L&rsquo;Homme",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "the best haircut in my life, simple as that",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hussain, praised again and again", "I have been coming for 8 years. Hus is the best barber in the area. 10/10 every time.",
     "Daniel Aly travels from north-west London just for his fades, calling the attention to detail &ldquo;next level&rdquo;."),
    ("Has, the owner, still in the chair", "the owner Has did everything possible to accommodate me and made me feel welcome",
     "Andrea Usai says Has fixed a haircut another barber had ruined, calling him &ldquo;a true magician&rdquo;."),
    ("A skill clients travel for", "When I say I will be travelling an hour now to get my haircut",
     "Charlie Hull says Hussain is the first barber who could handle his complicated hair growth."),
    ("Loyal for years, not just once", "I&rsquo;ve been a customer of l&rsquo;homme for 4 years, and for good reason",
     "James Williams has been coming for years and calls the quality consistent every time."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: почти все отзывы адресованы Has ИЛИ Hussain лично по имени,
  # но никто не пишет, как новому клиенту выбрать между ними
  "gap": "Almost every review is written for Has or Hussain by name. What they don&rsquo;t say is how a new "
         "client should choose between the two, or what to do if the one they want is booked.",
  "ps": "",
 },
 {
  "slug": "chiswick-cut-w4",
  "name": "Chiswick Cut", "short": "Chiswick Cut",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "by the till",
  "hook": "the best barber shop in the neighborhood",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Barbers clients call by name", "He was super polite and kind, talkative but not too meddlesome",
     "Shawn, Mohamad and Eddie are also thanked by name across different reviews."),
    ("Fades people trust", "Mohammed did an incredible job, very well paced and you can tell there&rsquo;s passion in his service",
     "Payam Rafatie says Mohamad takes his time and gets every fade exactly right."),
    ("A welcome that includes a drink", "I was given a drink on arrival and he was very easy to talk to",
     "More than one review calls the shop friendly and welcoming from the moment you sit down."),
    ("Families bring their kids too", "My kid loves coming to the barbershop, friendly and the place is very welcoming",
     "Nathaniel Gunning says he booked because of the reviews, and wasn&rsquo;t disappointed."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ the reviews ] [ a friend ]",
  # слепое пятно: четыре разных мастера, у каждого свои поклонники, но нет
  # подсказки новому клиенту, кто лучше подходит для его запроса
  "gap": "Reviews name four different barbers, each with their own fans. Nothing yet tells a new client who&rsquo;s "
         "best for a fade, a scissor cut, or a child&rsquo;s first haircut.",
  "ps": "",
 },
 {
  "slug": "cavalleros-chiswick-w4",
  "name": "Cavalleros", "short": "Cavalleros",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "by the door",
  "hook": "I still make the 3hr round trip every month to get my hair cut by her",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Stylists clients follow anywhere", "After moving out of London, I still make the 3hr round trip every month to get my hair cut by her",
     "Ania, Lukasz, Gaby, Taner and Raf are all asked for by name, each with their own loyal following."),
    ("More than a haircut", "to get a new tattoo done today was a privilege",
     "Kate Dyomina says Lukasz both dyes and cuts her hair, and calls him incredibly professional."),
    ("The full treatment, if you want it", "Haircut, beard trim, treatments, arm &amp; shoulder massage and a beer if you want one",
     "Valerio Amato says he was given a beer during his cut too; more than one review mentions the drink."),
    ("Kids welcome too", "He cut my 3-year old son&rsquo;s hair and he did such an amazing job",
     "Taner is thanked for his patience with a first haircut, as well as his precision with adults."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a colour ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a colour", "What decided it today: the result itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: пять стилистов плюс тату-мастер, но новому клиенту не
  # подсказано, к кому идти и что тату вообще есть в списке услуг
  "gap": "Reviews are split between five stylists and a tattoo artist, each loved for something different. "
         "Nothing yet tells a new client who to ask for, or that tattoos are on offer at all.",
  "ps": "",
 },
 {
  "slug": "west-and-hunter-chiswick-w4",
  "name": "West &amp; Hunter", "short": "West &amp; Hunter",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the club",
  "hook": "if you want a precision style in a high-end setting, this is the place",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Khush, asked for by name", "Khush was incredibly kind, professional, and really took the time to understand what I wanted",
     "Julius Lord says Khush gave a full consultation, plus advice on caring for the cut afterwards."),
    ("For guests who aren&rsquo;t sure what they want", "not quite sure and need expert advice on what might suit better",
     "Sam Morris was going from long hair to something completely different, and calls Khush kind and transparent throughout."),
    ("More than a haircut: a head wash, even a facial", "Had a nice head wash before and after haircut and was offered drinks",
     "Arlo Walker had a facial with Honey, calling her professional, polite and knowledgeable."),
    ("A club, not just a barbershop", "it has the feel of a true gentlemen&rsquo;s club",
     "Ismail says he felt like royalty from the moment he arrived, and was offered a drink too."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a beard trim ] &nbsp; [ a facial ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a beard trim", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a facial, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: несколько отзывов честно признаются, что не знали, чего
  # ждать перед первым визитом &mdash; вот и нет
  "gap": "More than one review admits they weren&rsquo;t sure what to expect before their first visit. "
         "What&rsquo;s missing is what would help a new client walk in with confidence.",
  "ps": "",
 },
 {
  "slug": "salon-mari-chiswick-w4",
  "name": "Salon Mari", "short": "Salon Mari",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "on the treatment table",
  "hook": "I&rsquo;ve stopped going elsewhere for my manicures",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Mirela, thanked again and again", "Mirela was superb, I have left the salon, with transformed nails, and very happy",
     "Charlotte Duffy calls her biab excellent, and says she goes above and beyond."),
    ("Praised for how clean it is", "Best and cleanest salon I been",
     "Susana Sousa calls it impeccably clean, light and bright; Charlotte Duffy says everything is very hygienic."),
    ("A private spa day, for two", "I took my mum as a birthday treat and we had the salon to ourselves it was like a private spa day experience",
     "The same review adds they&rsquo;re well placed to support mature clients who are nervous about treatments."),
    ("More than nails: brows and a head spa too", "Got my brows done here with Angelina. It was lovely and they came out perfect!",
     "Gosia Kyriakides calls the Japanese head spa one of the most soothing treatments she&rsquo;s had."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ brows or waxing ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("brows, waxing, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down The Avenue ] [ a friend ] [ Google ]",
  # слепое пятно: каждый отзыв про ОДНУ услугу за раз, никто не пишет,
  # что ногти, брови и хэд-спа живут под одной крышей
  "gap": "Almost every review is about one treatment, nails, brows, or the head spa, and never more than one at "
         "a time. Nothing yet tells a new client that all three live under the same roof.",
  "ps": "",
 },
 {
  "slug": "chris-barbers-chiswick-w4",
  "name": "Chris Barbers", "short": "Chris Barbers",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "by the mirror",
  "hook": "Charming little barber shop with good price",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hazhar, and the conversation too", "Hazhar was amazing and did a great job as well as great conversation. 10/10",
     "Jason Johnson says the conversation is what keeps him coming back, second visit running."),
    ("Viola, the heart of the operation", "Viola is the heart of the operation. Warm, friendly, courteous and a great cutter.",
     "Trevor Bradford has used her for years and calls it the best cut he&rsquo;s ever had."),
    ("Nineteen years, and counting", "I first went to Chris&rsquo;s when I moved to Chiswick 19 years ago and I haven&rsquo;t had my hair cut anywhere else ever since!",
     "Suruchi Grant brought her picky teenager in for an undercut with long layers, and left delighted."),
    ("Walk-ins welcome, no fuss", "Thank for accepting without booking. Will come again.",
     "Hazhar is thanked for fixing a haircut another barber had botched, and Viola cuts for the whole family, including two boys."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a wet shave ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a wet shave, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: почти все отзывы адресованы Hazhar или Viola лично, но
  # никто не пишет, можно ли попросить конкретного мастера без записи
  "gap": "Nearly every review is written for Hazhar or Viola by name. Nothing yet says whether a walk-in can ask "
         "for one of them, or needs to book ahead.",
  "ps": "",
 },
 {
  "slug": "kendizze-studios-hammersmith-w6",
  "name": "Kendizze Studios", "short": "Kendizze",
  "kicker": "hammersmith w6",
  "guests": "clients", "guest": "client",
  "card_place": "on the counter",
  "hook": "Been using Kendizze since 2005 and still going",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Kendal, for fifteen years and more", "Kendel the owner has been my barber for 15 years plus and always delivers an A Class trim and beard shape up",
     "Sandeep has been coming for over 15 years too, and calls him clean, professional, and funny."),
    ("Fades people can&rsquo;t stop complimenting", "Fades are next to none, always get compliments on the fades he does",
     "Michael Nkansah calls it 10 out of 10 haircuts, always."),
    ("Open before most people are awake", "to have a barber available at 6am that&rsquo;s on time is not easy to find",
     "wolfpackrides says early and late bookings are both on offer, to fit around your day."),
    ("A family barber, across generations", "My children now also have the pleasure of getting the best haircuts in town",
     "Georgina Benjamin calls him the most reliable, punctual and kind barber she&rsquo;s ever used."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a locks retwist ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a locks retwist, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down King Street ] [ a friend ] [ Google ]",
  # слепое пятно: многие отзывы за 10-20 лет, часто от целых семей; про
  # первое впечатление совсем нового клиента не сказано ничего
  "gap": "So many reviews go back ten years or more, some from whole families. What&rsquo;s missing is what a "
         "brand-new client notices, walking in for the very first time.",
  "ps": "",
 },
 {
  "slug": "spa-and-massage-chiswick-w4",
  "name": "Spa &amp; Massage Chiswick", "short": "Spa &amp; Massage",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Fabulous massage therapists in an oasis of calm",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ion, and how deep he goes", "As someone that trains regularly and lifts heavy weights I have been struggling to find a masseuse that isn&rsquo;t scared to use an elbow or two",
     "Marieke Bosman calls his deep tissue work the deepest she&rsquo;s ever had, and felt &ldquo;reconfigured&rdquo; after."),
    ("Every practitioner, the same care", "Excellent massages here as always no matter which practitioner you get. Very thorough, knowledgeable and professional.",
     "Anna, Pavlina, Jelena, Ewelina, Cathy, Mai and Zsanett are all thanked by name across different reviews."),
    ("Treatments explained, and tailored to you", "Ewelina gave a great full body massage and clearly explained what the treatment included, offering the option to tailor the experience based on my needs",
     "Shaan Sethi says Ion gave him extra exercises to take home, and is now sending his partner too."),
    ("A small welcome that&rsquo;s remembered", "The complimentary tea was very tasty",
     "Farooq Rifat says the space suits couples too, and calls the therapists very experienced."),
  ],
  "router_chips": "[ a deep tissue massage ] &nbsp; [ a relaxing massage ] &nbsp; [ a couples massage ] &nbsp; [ something else ]",
  "lanes": [
    ("a deep tissue massage", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a relaxing massage", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a couples massage, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: отзывы доказывают ровный уровень у ЛЮБОГО мастера, но
  # именно поэтому не сказано, какой ТИП массажа выбрать новому гостю
  "gap": "Reviews prove every practitioner is excellent, which is wonderful, and also means nothing tells a new "
         "guest whether they want deep pressure like Ion&rsquo;s, or something gentler.",
  "ps": "",
 },
 {
  "slug": "hatch-meyhane-chiswick-w4",
  "name": "Hatch Meyhane", "short": "Hatch Meyhane",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "one of those dining experiences that stays with you long after you&rsquo;ve left",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ozgur, who makes it personal", "Ozgur looked after us and we really enjoyed everything!",
     "Erkam, writing in Turkish, calls him a wonderful person, and Ammy says the service was 10/10 from the owner."),
    ("Turkish breakfast, done right", "Authentic Turkish Breakfast, absolutely amazing",
     "David Pryde says the Shakshuka Anatolian and Turkish Eggs were both superb, with coffee &ldquo;perfect too&rdquo;."),
    ("Live music, most Fridays", "Also currently every Friday night, live music too !!",
     "Memzko Travels says the Grill Mix for two could easily feed three."),
    ("Warm enough for a party of twenty", "we celebrated our friend&rsquo;s PhD achievement at Hatch Meyhane as a group of 20 and honestly, it was one of the best nights we have had together",
     "Hannah Intal says the server made her baby feel welcome too, with good recommendations from the menu."),
  ],
  "router_chips": "[ the mixed grill ] &nbsp; [ the mezze ] &nbsp; [ Turkish breakfast ] &nbsp; [ something else ]",
  "lanes": [
    ("the mixed grill", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the mezze", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Turkish breakfast, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: отзывы либо про большой праздник, либо про завтрак,
  # про обычный будний ужин на двоих не сказано ничего
  "gap": "Reviews describe big celebrations, birthdays, a PhD party of twenty, or a quick breakfast. Nothing yet "
         "says what a quiet Tuesday dinner for two feels like.",
  "ps": "",
 },
 {
  "slug": "the-kitchen-chiswick-w4",
  "name": "The Kitchen", "short": "The Kitchen",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "So good I came back the next night as well",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Laksmi, and the team of servers", "Food, place, staff and atmosphere are amazing. Laksmi was so adorable and kind.",
     "Kitty, Kylie and Pravin are also thanked by name, each in separate reviews."),
    ("An anniversary, done right", "we came here for an anniversary meal on a Wednesday evening and it was perfect",
     "Gabriel Ford says the food was divine and the service exceptional, all at an affordable price."),
    ("Sushi people call the best they&rsquo;ve had", "Best sushi, I have ever eaten",
     "Vinay Singh calls it an awesome place for sushi."),
    ("Vegan and vegetarian, done properly", "Have a good selection of vegan and vegetarian food, all very tasty",
     "Shaded Sun says dishes come out one at a time rather than all together, and everything tasted fresh."),
  ],
  "router_chips": "[ sushi ] &nbsp; [ the mains ] &nbsp; [ cocktails ] &nbsp; [ something else ]",
  "lanes": [
    ("sushi", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the mains", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cocktails, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: половина &mdash; развёрнутые абзацы,
  # половина &mdash; голая пятёрка без единого слова
  "gap": "Half these reviews are glowing paragraphs, and half are a five-star rating with no words at all. The "
         "quiet half might be holding back exactly the detail that would help you most.",
  "ps": "",
 },
 {
  "slug": "high-road-brasserie-chiswick-w4",
  "name": "High Road Brasserie", "short": "High Road Brasserie",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "such a beautiful night out",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sara Carolina, thanked again and again", "Sara Carolina P. was a professional, attentive, welcoming and very polite waitress",
     "Gemma Martinez and Eric Olanya both single her out too, calling the service memorable."),
    ("A Sunday roast people come back for", "The Yorkshire puddings, potatoes and meat were excellent",
     "L A calls it a great neighbourhood brasserie, with food that&rsquo;s always good."),
    ("A wine list with real choice", "the wine list was particularly impressive, with plenty of choice",
     "Ollie says the wine carafe is a generous size for two, with good recommendations from the staff."),
    ("Perceptive to allergies, without being asked twice", "so so perceptive to my dairy allergy",
     "Harry now eats here every Friday afternoon, calling the staff and service wonderful."),
  ],
  "router_chips": "[ the roast ] &nbsp; [ breakfast or brunch ] &nbsp; [ a steak ] &nbsp; [ something else ]",
  "lanes": [
    ("the roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast or brunch", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a steak, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: Сара Каролина названа по имени во множестве отзывов
  # за разные месяцы, но не сказано, как попросить именно её столик
  "gap": "Sara Carolina is named in review after review, month after month. Nothing yet tells a guest how to ask "
         "for her table, or when she&rsquo;s usually on shift.",
  "ps": "",
 },
 {
  "slug": "arcane-chiswick-w4",
  "name": "Arcane", "short": "Arcane",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I don&rsquo;t know if you can adequately describe what a good cup of coffee can do for you",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Focaccia people call the best in London", "Best coffee in Chiswick, best sandwich in London to go with it",
     "Clo calls the focaccia stunning, and Lucky Starz confirms: really excellent."),
    ("Cafe by day, wine bar by night", "Turns from coffee shop to wine bar at 18:00 which is an unexpectedly nice surprise",
     "Samir Kadri says Friday nights bring a talented three-piece jazz band, with happy hour from 6 to 7."),
    ("They&rsquo;ll go the extra mile", "They had to pop out to get tomatoes for the sandwich and gave us complimentary drinks",
     "Alice D was given complimentary sweet treats too, and calls the service brilliant."),
    ("Kind to the whole family", "I&rsquo;ve taken my grandma who is in a wheelchair and they&rsquo;re always so kind and thoughtful",
     "The first review says the vibe is relaxed enough for a baby, and calls it peaceful."),
  ],
  "router_chips": "[ a focaccia ] &nbsp; [ a coffee ] &nbsp; [ evening cocktails ] &nbsp; [ something else ]",
  "lanes": [
    ("a focaccia", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("evening cocktails, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: несколько отзывов буквально называют вечерний джаз-бар
  # «неожиданным сюрпризом» &mdash; дневные завсегдатаи о нём просто не знают
  "gap": "More than one review calls the evening switch to a wine and jazz bar &ldquo;an unexpected surprise&rdquo;. "
         "Nothing yet tells a daytime regular that the evening side exists at all.",
  "ps": "",
 },
 {
  "slug": "oven-district-chiswick-w4",
  "name": "Oven District", "short": "Oven District",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "you can genuinely taste the love, care, and handmade quality in every dish",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Gluten free, done properly", "gluten free mankoushe, even the wrap and the carrots cake, all gluten free",
     "Jonathan W calls the gluten-free flatbread and wrap options amazing, served with care."),
    ("Tastes like home, for the Lebanese diaspora", "Felt like flying back home to Beirut",
     "Lara Hashem calls it a true reminder of Beirut and its hospitality."),
    ("Kind to kids, and to dogs", "We came in with our dog and they couldn&rsquo;t have been kinder",
     "Dee Kay says the staff were super friendly and polite with her two boys."),
    ("The manakish, called unmissable", "The manakish was a true work of art",
     "Hussein Chehade says it was perfectly baked, his favourite of the visit."),
  ],
  "router_chips": "[ a mankoushe ] &nbsp; [ a shawarma wrap ] &nbsp; [ something gluten free ] &nbsp; [ something else ]",
  "lanes": [
    ("a mankoushe", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a shawarma wrap", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("something gluten free, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: одна гостья ходит по воскресеньям за мил-препом, никто
  # больше про это не пишет &mdash; неизвестно, многие ли этого не знают
  "gap": "Lara Hashem picks up her healthy meal prep here every Sunday, but no other review mentions using it "
         "that way. What&rsquo;s missing is whether more guests would, if they knew it was an option.",
  "ps": "",
 },
 {
  "slug": "w4rm-chiswick-w4",
  "name": "W4RM", "short": "W4RM",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the till",
  "hook": "What a find this place is",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The owner, going the extra mile", "He even made us a custom pizza so we could try a different flavour, which was such a nice touch",
     "Gilda Hysa says the pizza came out exactly how she ordered it, and calls him better than the franchises nearby."),
    ("A hidden gem, by its own regulars&rsquo; account", "genuinely don&rsquo;t understand why this place isn&rsquo;t packed every night",
     "Paola S&aacute;nchez Salamanca hopes more people discover it, and Semper Maximus says the same."),
    ("Pizza people call the best in Chiswick", "Honestly the best pizza in Chiswick",
     "Wissem Belabbes calls it the closest to Italian pizza in London, and Sian Hunger says it&rsquo;s worthy of Naples."),
    ("Beyond the classics", "Had the pistachio salmon pizza and it was 10/10",
     "Kyle Harrison says there are vegetarian options well beyond a standard margherita, and more than one review praises the tiramisu."),
  ],
  "router_chips": "[ a pizza ] &nbsp; [ pasta ] &nbsp; [ tiramisu ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pasta", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("tiramisu, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: множество отзывов независимо повторяют одно и то же
  # &mdash; месту не хватает известности, но никто не пишет, что превращает
  # разового гостя в того, кто приведёт друга
  "gap": "Review after review says the same thing in different words: this place deserves to be busier than it "
         "is. Nobody yet says what would turn a regular into someone who brings a friend along.",
  "ps": "",
 },
 {
  "slug": "mirtala-chiswick-w4",
  "name": "Mirtala", "short": "Mirtala",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "still brand new but destined to become a local institution",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A family restaurant, already loved", "Family owned by Rishad and Benaisha Mehta. Still brand new but destined to become a local institution.",
     "Evie Hall calls the owner &ldquo;the G.O.A.T.&rdquo;, and more than one guest already has a favourite drink remembered for them."),
    ("Crab tacos and prawns people dream about", "The prawns were the standout, I genuinely think I&rsquo;ll be dreaming about them for a long time",
     "farzin sarkari calls the crab tacos one of the best things on the menu."),
    ("A dessert people can&rsquo;t stop mentioning", "the pineapple dessert simply amazing",
     "The owner says it&rsquo;s been on the menu since day one, and Farah Doctor calls it unbelievable."),
    ("Dog friendly, and they mean it", "dog friendly and so thank you for being so welcoming to our two chihuahuas",
     "Farah Doctor came back twice in one week, and says the vibe is as memorable as the food."),
  ],
  "router_chips": "[ tacos ] &nbsp; [ small plates ] &nbsp; [ the set menu ] &nbsp; [ something else ]",
  "lanes": [
    ("tacos", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("small plates", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the set menu, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: несколько отзывов честно просят больше вегетарианских
  # опций среди small plates &mdash; не сказано, частое ли это пожелание
  "gap": "More than one review mentions wanting more vegetarian choice among the small plates. It&rsquo;s worth "
         "knowing whether that&rsquo;s a common wish, or just a few voices.",
  "ps": "",
 },
 {
  "slug": "rokkon-chiswick-w4",
  "name": "Rokkon", "short": "Rokkon",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "If I could give this place 6 stars I would",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Husband and wife, and only eight seats", "Run by a lovely old Japanese couple, wife takes the order and husband cooks/prepares the meal. Only seats 8 at a time so you will need to book in advance.",
     "M. E calls it a no-frill, hole in the wall, and says booking ahead is strongly recommended."),
    ("Sashimi people call unbeatable", "Excellent Sashimi, really fresh and tasty",
     "Tommy Xiao says every piece was extremely fresh, and you could taste the umami."),
    ("Authentic enough to feel like Japan", "Phenomenal lunch set, felt like I was right back in Japan",
     "M M, who has lived in Japan, calls it one of the closest to the real thing she&rsquo;s had."),
    ("No service charge, and they mean it", "the prices are fair, and there&rsquo;s no service fee added to the bill",
     "David Ong says it&rsquo;s some of the best Japanese food he&rsquo;s had in London, in a restaurant with about three tables."),
  ],
  "router_chips": "[ sashimi ] &nbsp; [ a don ] &nbsp; [ sushi ] &nbsp; [ something else ]",
  "lanes": [
    ("sashimi", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a don", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("sushi, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: все повторяют «забронируйте заранее», но не сказано,
  # за сколько именно, и удаётся ли иногда попасть без брони
  "gap": "Almost every review says the same thing: only eight seats, so book ahead. Nobody says exactly how far "
         "in advance, or whether a walk-in right at opening ever gets lucky.",
  "ps": "",
 },
 {
  "slug": "pizzeria-pellone-hammersmith-w6",
  "name": "Pizzeria Pellone", "short": "Pellone",
  "kicker": "hammersmith w6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "top quality pizza, better than anything I had in Rome",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Alessandro, the host everyone remembers", "Alessandro is a great host ! Best pizza!!",
     "Domenico Terracciano calls him &ldquo;Top Man, Top Service&rdquo;, and Kaloyan Palatov calls the service excellent with a great sense of humour."),
    ("A slice of Naples, confirmed by actual Neapolitans", "one of the best Neapolitan pizzerias in London, which does not compromise on the quality of ingredients",
     "Valentina Vale, also writing in Italian, says it tastes just like the pizza she had in Naples."),
    ("Perfect for a picnic next door", "Grabbed a couple of pizzas to eat in the park next door and let me tell you, what a good shout that was",
     "Anna Pau says it&rsquo;s brilliant to have an authentic pizzeria right by Ravenscourt Park."),
    ("Vegan and kids&rsquo; options, done well", "very recommended for vegan options and kids pizzas",
     "Leonardo Ciurlo says the fried calzone with cicoli is a must-try beyond the classics."),
  ],
  "router_chips": "[ a Margherita ] &nbsp; [ a specialty pizza ] &nbsp; [ a calzone ] &nbsp; [ something else ]",
  "lanes": [
    ("a Margherita", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a specialty pizza", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a calzone, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Ravenscourt Park ] [ a friend ] [ Google ]",
  # слепое пятно: один отзыв прямо говорит, что начинок слишком много,
  # чтобы выбрать &mdash; не сказано, что берут постоянники чаще всего
  "gap": "One review says there are too many delicious toppings to choose from. Nothing yet tells a new guest "
         "which ones regulars actually order most.",
  "ps": "",
 },
 {
  "slug": "parks-kitchen-hammersmith-w6",
  "name": "Park&rsquo;s Kitchen", "short": "Park&rsquo;s Kitchen",
  "kicker": "hammersmith w6",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Most delicious pancake and kimchi stew we&rsquo;ve ever eaten",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Bibimbap people call the best in London", "Best Korean food I&rsquo;ve had in London",
     "Rossella Galimberti, who splits her time between London and Korea, calls her beef bibimbap very authentic."),
    ("Regulars who don&rsquo;t need the menu anymore", "I&rsquo;ve been coming here for Tuesday lunches so often they don&rsquo;t even need to bring me a menu anymore",
     "He says the staff treat him like family, and the soups change with the season."),
    ("A restaurant with a name behind it: Mr Park himself", "",
     "One guest asked their server if he was Mr Park himself. He was, and the table was given kimchi on the house."),
    ("Generous with vegetarian options too", "Food is excellent with plenty vegetarian options",
     "Davina JJ calls the prices great for the portions, and says the restaurant stays cool even on a heatwave day."),
  ],
  "router_chips": "[ bibimbap ] &nbsp; [ kimchi jjigae ] &nbsp; [ bulgogi ] &nbsp; [ something else ]",
  "lanes": [
    ("bibimbap", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("kimchi jjigae", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("bulgogi, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down King Street ] [ a friend ] [ Google ]",
  # слепое пятно: подлинность подтверждают сами корейские гости &mdash;
  # новый гость извне это заметить сам не может
  "gap": "One review says the mark of quality is how many Korean guests eat here themselves. A first-time guest "
         "walking in wouldn&rsquo;t necessarily know to look for that.",
  "ps": "",
 },
 {
  "slug": "seraphine-hammersmith-w6",
  "name": "Seraphine Hammersmith", "short": "Seraphine",
  "kicker": "hammersmith w6",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  # первый отель в базе: у него нет ресторана и нет одного блюда «what did
  # you have today», поэтому вопрос 1 переопределён под сам визит
  "q1": "What best describes your stay?",
  "hook": "warmly welcomed us, making us feel cared for and like royalty",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Aranit, remembered by name", "the manager Aranit welcomed us with such warmth and kindness, he made us feel genuinely cared for and at home",
     "Bruno Fonfrede and Matthew Alleyne both single him out too, each in a separate review."),
    ("Upgraded, without being asked", "Reception staff was very helpful and they upgraded us when they noticed we were slightly on the larger side, which I appreciated",
     "Karin Mcdonald was also given an upgrade on arrival, and calls the service efficient and friendly."),
    ("Quiet, clean, and cared for", "The hotel is always so quiet and relaxing. The reception staff warmly welcomed us, making us feel cared for and like royalty.",
     "Kay Murphy calls the cleanliness top notch, with air-conditioning a relief in the summer heat."),
    ("Breakfast, brought to your door", "Nice hotel. Very clean. No restaurant but had a continental breakfast delivered",
     "Marion Gr&uuml;n, writing in German, says fresh towels came daily and breakfast arrived in the room too."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ breakfast ] &nbsp; [ the welcome at reception ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("the welcome at reception, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # слепое пятно: Аранит назван почти в каждом отзыве как причина
  # прекрасного визита, но не сказано, всегда ли он на смене
  "gap": "Aranit is named in review after review as the reason a stay felt special. Nothing yet says whether "
         "every guest gets to meet him, or only some shifts.",
  "ps": "",
 },
 {
  "slug": "second-nature-chiswick-w4",
  "name": "Second Nature Chiswick", "short": "Second Nature",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  # отель с кафе/лаунджем/рестораном: реальный паттерн отзывов &mdash;
  # много гостей приходят ТОЛЬКО за кофе, никогда не останавливаясь
  "q1": "What brought you here today?",
  "hook": "I&rsquo;m probably the biggest room2 fan on the planet",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Daniel, thanked by name, again and again", "Special shout out to Daniel for his exceptional customer service",
     "Lyn Wiedmer says she felt very welcomed and well catered to, especially by Daniel."),
    ("A caf&eacute; locals love, even without a room", "I come here mainly for the caf&eacute; area to study, and it&rsquo;s honestly become one of my favourite spots",
     "Morgan Long co-worked from the caf&eacute; for two years before booking a first stay this week."),
    ("Every practical thing you could want", "every practical thing you could possibly want, kitchen, fridge, laundry room, gym, restaurant, unlimited milk refills",
     "Scott Pavely says he could stay much longer thanks to the cooking facilities in the room."),
    ("Sustainability, taken seriously", "One of the biggest attractions of booking with this hotel chain is their sustainable environmental ambitions, which they take very seriously",
     "Alaa Mustafa says the B Corp certification meets its promise, from friendly staff to a generous late checkout."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ the caf&eacute; or lounge ] &nbsp; [ the restaurant ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the caf&eacute; or lounge", "What decided it today: the space itself, the coffee, or someone&rsquo;s word?",
     "[ I always come here ] [ someone told me ] [ it looked good ]"),
    ("the restaurant, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Windmill Road ] [ a friend ] [ Google ]",
  # слепое пятно: недавний ребрендинг room2 &rarr; Second Nature; гость
  # прямо спросил, сменился ли владелец &mdash; путаница реальна
  "gap": "More than one review still calls this &ldquo;room2&rdquo;, and one guest asked outright whether the "
         "ownership had changed. Nothing yet explains the new name to returning guests.",
  "ps": "",
 },
 {
  "slug": "doctor-dough-chiswick-w4",
  "name": "Doctor Dough Pizza", "short": "Doctor Dough",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "This is the real deal",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("New Haven style, done properly", "Loved their New Haven style pie, absolutely perfect. Crispy, bit of char, sauce with real flavor.",
     "Oli Lucas calls it the best &lsquo;London style&rsquo; pizza in the west, and truly massive at that."),
    ("So big, you have to share", "Amazing pizza! It is so big you have to share it, what a shame!",
     "Oli Lucas says he still has a mountain of leftovers to get through."),
    ("Followed here from their old spot", "I&rsquo;ve been a fan of Doctor Dough&rsquo;s pizza ever since their temporary spot in Hammersmith, so I&rsquo;m really happy to see them finally settled into their permanent home in Chiswick",
     "Jack Hinshelwood calls it an unreal first taste of New York style pizza, after years of only Neapolitan."),
    ("Hard at work through a soft launch", "Super hard working staff keeping so many orders running!",
     "Ben Duncan says it&rsquo;s some of the best pizza in London in its first week open, and worth booking ahead."),
  ],
  "router_chips": "[ a New Haven pie ] &nbsp; [ a London-style slice ] &nbsp; [ a side ] &nbsp; [ something else ]",
  "lanes": [
    ("a New Haven pie", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a London-style slice", "What decided it today: the pizza itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a side, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: место совсем новое и очень популярное, поэтому иногда
  # заканчивается тесто &mdash; никто не пишет, за сколько заказывать заранее
  "gap": "Being this new, and this popular, means running out sometimes. Nothing yet tells a guest how early to "
         "order to be sure of a pie.",
  "ps": "",
 },
 {
  "slug": "matchado-chiswick-w4",
  "name": "Matchado", "short": "Matchado",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Is it the best matcha in London?",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A note on the cup, and they mean it", "The staff member was incredibly friendly and welcoming, and the little note they wrote on my cup genuinely made my day",
     "Sergei Portnov calls the service itself worth writing a review for, all for a smile and some politeness."),
    ("Matcha people call the best in London", "Best matcha I&rsquo;ve ever had!",
     "Maria Fernanda Corona says it&rsquo;s honestly better than what she had in Japan."),
    ("Regulars since before it was busy", "We&rsquo;ve been regulars since its opening when there was no one and it&rsquo;s now packed!",
     "Sophie Byrne has come almost every day for a year, and calls the team always friendly."),
    ("More than matcha: dorayaki, brownies, and vegan options", "I love their dorayaki and strawberry matcha cookies!",
     "Kate and Kevin were happy to find vegan options too, alongside high-quality matcha accessories for sale."),
  ],
  "router_chips": "[ a matcha latte ] &nbsp; [ dorayaki or a brownie ] &nbsp; [ a specialty matcha ] &nbsp; [ something else ]",
  "lanes": [
    ("a matcha latte", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("dorayaki or a brownie", "What decided it today: the treat itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a specialty matcha, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick Common Road ] [ a friend ] [ Google ]",
  # слепое пятно: постоянная гостья сама придумала новый вкус (гуава) прямо
  # в отзыве &mdash; неизвестно, сколько ещё таких идей никто не озвучил
  "gap": "One regular suggested a new flavour in her review, guava matcha, just because she thought of it. "
         "There&rsquo;s no way to know how many other ideas guests have never mentioned.",
  "ps": "",
 },
 {
  "slug": "hack-and-veldt-chiswick-w4",
  "name": "Hack &amp; Veldt", "short": "Hack &amp; Veldt",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The finest in Chiswick by a country mile in my opinion",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Maike, and a deli that never fails", "Maike and her team run a wonderful Deli !! A great place to chill and relax with fine coffee and service that always comes with a smile",
     "Steph Wheeler calls it a great local independent caf&eacute;/deli which never fails to deliver."),
    ("Amber, thanked by name", "Lovely customer service especially the gorgeous blonde one, amazing coffee, thank you Amber!!",
     "Sebastian Howland thanks Amber and Deli both, and says he&rsquo;ll definitely come again."),
    ("A cheese board, and a glass of something good", "Very nice and cute little spot for some wine and cheese. The small cheese board was a good sized portion and was absolutely delicious.",
     "SJ Mack shared a platter with friends before dinner, and calls the cheeses wonderful."),
    ("A treat people keep coming back for", "The pistachio cookie was amazing!",
     "Emilly says the coconut matcha latte beats every other one she&rsquo;s tried, and she keeps coming back for it."),
  ],
  "router_chips": "[ coffee and a pastry ] &nbsp; [ a cheese board ] &nbsp; [ a glass of wine ] &nbsp; [ something else ]",
  "lanes": [
    ("coffee and a pastry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cheese board", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a glass of wine, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: почти все отзывы про то, как тут сидят с кофе/вином,
  # про деликатесы на вынос домой упоминают гораздо реже
  "gap": "Most reviews describe sitting down for coffee, wine or cheese. Fewer mention picking up deli products "
         "to take home, even though the shelves are stocked for it.",
  "ps": "",
 },
 {
  "slug": "kitch-chiswick-w4",
  "name": "Kitch", "short": "Kitch",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "I heard they make the best coffee in the area, and I can confirm it&rsquo;s true",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Barbara, and her latte art", "Barbara&rsquo;s coffee is exceptional, and her coffee art is truly a masterpiece",
     "Estefan&iacute;a Quenta and Rhys Mason both single her out too, each in a separate review."),
    ("Focaccia in the window, and worth the wait", "The voluptuous piles of freshly made focaccia in the window are hugely inviting",
     "Noelle Vanyi calls them the best focaccias in Chiswick, and molly evans says the barista split hers between two plates without even asking."),
    ("A regular&rsquo;s spot, not just a passing one", "come here almost every day, super quick service which is super handy",
     "Philip Shaw says he always loves coming in to sit and watch the world go by."),
    ("Cinnamon buns people keep coming back for", "I kept returning for the cinnamon buns, they were so divine",
     "loonyluke5 says the banana bread is especially good, alongside great customer service from Barbara."),
  ],
  "router_chips": "[ a focaccia ] &nbsp; [ coffee and a pastry ] &nbsp; [ a cinnamon bun ] &nbsp; [ something else ]",
  "lanes": [
    ("a focaccia", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("coffee and a pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cinnamon bun, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bedford Park Corner ] [ a friend ] [ Google ]",
  # слепое пятно: постоянник пишет, что меню постоянно расширяется и от
  # этого лучше &mdash; но никто не спрашивает мнение о новинках системно
  "gap": "One regular says the menu keeps expanding, and that it&rsquo;s making the place better each time. "
         "There&rsquo;s no single place yet where regulars get asked what they think of what&rsquo;s new.",
  "ps": "",
 },
 {
  "slug": "waft-coffee-chiswick-w4",
  "name": "Waft Coffee", "short": "Waft",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Chiswick&rsquo;s best coffee shop (and the competition is strong)",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Babak, kind and attentive", "Our server Babak was very kind and attentive",
     "Holly Cameron thanks David too, for being so smiley, and Jean David Ramon calls the whole team kind and focused on pleasing every customer."),
    ("The omelette roll people can&rsquo;t stop thinking about", "I&rsquo;ve always stared at this omelette roll and tried it the other day as a snack. Now I can&rsquo;t stop thinking about it !!",
     "Alex Planidin loves the roasted chicken roll, and Rowan Foley-Marshall calls the pistachio croissants fantastic."),
    ("Open early, and better than the chains", "Excellent indy coffee shop that&rsquo;s better than the chains on Chiswick High Road",
     "Mellie Pullman says the early opening and quality products bring in many regulars."),
    ("A quiet spot to sit and work", "Always chill. Nice spot to be away but still able to log in if needed.",
     "Anne-Marie Botha has come almost every day since Covid, and calls it the best coffee in town."),
  ],
  "router_chips": "[ coffee and a pastry ] &nbsp; [ the omelette roll ] &nbsp; [ a croissant ] &nbsp; [ something else ]",
  "lanes": [
    ("coffee and a pastry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the omelette roll", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a croissant, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: несколько отзывов упоминают работу с ноутбуком тут,
  # но никто не спрашивал, что улучшило бы долгую рабочую сессию
  "gap": "More than one review mentions working here with a laptop for a while. Nobody&rsquo;s asked yet what "
         "would make a long working session even better.",
  "ps": "",
 },
 {
  "slug": "levent-borek-chiswick-w4",
  "name": "Levent B&ouml;rek", "short": "Levent B&ouml;rek",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best breakfast across west London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Dina, thanked by name more than anyone", "Dina&rsquo;s service was absolutely phenomenal. She welcomed us with the kindest smile and helped us understand the menu well.",
     "Jerome Lawson says he&rsquo;d come back just to be served by her again, and Azra Raz calls her phenomenal too."),
    ("T&uuml;rkan, warm and accommodating", "a special thank you to Ms T&uuml;rkan for her warm and positive energy and for taking such great care of us",
     "Zara Ali-Kamal calls her amazing and very accommodating, in a separate review."),
    ("A Turkish breakfast that feels like home", "a Turkish breakfast that will never let you miss T&uuml;rkiye!",
     "Eren Dernek says the boreks reminded him of Turkey, and the whole spread was fresh and delicious."),
    ("Kind to every diet, without making a fuss", "I&rsquo;m quite a particular person re nut milks and I don&rsquo;t eat eggs but I was able to replace them for avocado which was amazing!",
     "She calls it a lovely caf&eacute; with lots of options for veggies and vegans, and generous portions too."),
  ],
  "router_chips": "[ the Turkish breakfast spread ] &nbsp; [ b&ouml;rek ] &nbsp; [ an English breakfast ] &nbsp; [ something else ]",
  "lanes": [
    ("the Turkish breakfast spread", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("b&ouml;rek", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("an English breakfast, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: гостья не ожидала, что яйца заменят на авокадо, и была
  # рада &mdash; неизвестно, сколько ещё тихих просьб получают такое же «да»
  "gap": "One guest didn&rsquo;t expect to be able to swap eggs for avocado, and was delighted when she could. "
         "It&rsquo;s worth knowing how many other quiet requests get a yes here.",
  "ps": "",
 },
 {
  "slug": "the-post-room-chiswick-w4",
  "name": "The Post Room Caf&eacute;", "short": "The Post Room",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the terrace",
  "hook": "a little pocket of whimsy just a few minutes&rsquo; walk from bustling Turnham Green",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The owner, and how personal it feels", "The staff were all extremely friendly and the owner made the experience seem so personal",
     "R inLondon calls the owner superb, and Nikki B says simply: the owner is so kind."),
    ("Turkish eggs people call the best in London", "Had the best Turkish eggs I&rsquo;ve tried in London",
     "R inLondon agrees, calling them absolutely delish, and Olivia Wong says they were &ldquo;fire&rdquo;."),
    ("A pop-up night, done right", "The Cafe had a Pasta evening on this Friday evening! We had some amazing cocktails primarily gin based. The pasta with crab meat was yummilicious!",
     "The first review says the Indian supper club pop-up was a &lsquo;wow&rsquo; too."),
    ("Kind to a dog with a bell phobia", "they even incredibly kindly don&rsquo;t ring the service bell owing our dog&rsquo;s bizarre bell phobia",
     "He calls it the best place for brunch in Turnham Green, with WiFi and plug points for working too."),
  ],
  "router_chips": "[ Turkish eggs ] &nbsp; [ avo toast ] &nbsp; [ a matcha ] &nbsp; [ something else ]",
  "lanes": [
    ("Turkish eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("avo toast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a matcha, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down South Parade ] [ a friend ] [ Google ]",
  # слепое пятно: pop-up вечера (индийский суппер-клаб, паста-найт) звучат
  # прекрасно, но упомянуты в паре отзывов месяцы друг от друга &mdash;
  # неизвестно, знают ли о них постоянники вообще
  "gap": "Two reviews describe wonderful pop-up evenings, an Indian supper club, a pasta night, months apart. "
         "It&rsquo;s worth knowing how many regulars know these happen at all.",
  "ps": "",
 },
 {
  "slug": "four-leaf-coffee-chiswick-w4",
  "name": "Four Leaf Coffee", "short": "Four Leaf Coffee",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Best coffee in Chiswick? It probably is!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Tucked inside the plant shop, and worth finding", "Tucked away off the main road inside Wheelers. Lovely coffee, nice chat with the owner. Grab a coffee and buy some plants!",
     "Josh Allison calls it so lovely inside the plant shop, and Jordan Shotwell calls it a nice little spot."),
    ("Called the best coffee in Chiswick", "This is hands down the best coffee in Chiswick",
     "Erlingur asks the same question and answers it himself: probably the best."),
    ("Niall, and the care he puts in", "It&rsquo;s lovely to see someone who takes so much care in what they do",
     "kyrig90 says he makes one heck of a latte, with a flavour that stands out from every other shop on the high street."),
    ("Pastries people go out of their way for", "Amazing Colonna coffee and Lockdown bakery pastries and the warmest service possible!",
     "kyrig90 says the oat flapjacks are addictive."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ an oat flapjack ] &nbsp; [ a pastry ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an oat flapjack", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pastry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Wheelers ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: место называют «tucked away» и «hidden»,
  # но никто не пишет, как его вообще заметить с улицы
  "gap": "More than one review calls this place tucked away, hidden inside a plant shop off the main road. "
         "Nothing yet tells someone walking by how to spot it.",
  "ps": "",
 },
 {
  "slug": "debbie-jo-chiswick-w4",
  "name": "Debbie Jo", "short": "Debbie Jo",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Genuinely the best coffee I&rsquo;ve had in Chiswick, Debbie Jo is my new go to",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Celeste, Yonny and Mat, thanked by name", "Celeste &amp; Yonny are an absolute delight and made the experience of shopping at this bakery wonderful",
     "Larry S calls Mat very engaging and talented, and Gemma Qin says Celeste makes the best flat white she&rsquo;s had in years."),
    ("The sourdough cookie, called the best in London", "the sourdough cookie was INSANE also the best cookie I&rsquo;ve ever had in my life",
     "annie dang says she&rsquo;s still dreaming about the pastries, and Paul Zschornack calls the sourdough incredible."),
    ("Baked fresh, and often gone by mid-morning", "Some baked goods were sold out by 9:30am",
     "Ben Grundy calls the pain au chocolat the best in Chiswick, and the bread top three."),
    ("A neighbourhood spot Chiswick was missing", "Chiswick needed something with this style and they made it",
     "Ross Farquhar calls it a thoroughly lovely bakery, ideally located just off the main drag."),
  ],
  "router_chips": "[ a sourdough cookie ] &nbsp; [ a pastry ] &nbsp; [ a sandwich ] &nbsp; [ something else ]",
  "lanes": [
    ("a sourdough cookie", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a sandwich, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chardin Road ] [ a friend ] [ Google ]",
  # слепое пятно: выпечка кончается к 9:30 утра &mdash; хвалебные отзывы
  # сами это подтверждают, но никто не пишет, когда приходить наверняка
  "gap": "More than one happy review mentions favourites selling out by mid-morning. Nobody says what time to "
         "arrive to be sure of getting one.",
  "ps": "",
 },
 {
  "slug": "beirut-street-kitchen-chiswick-w4",
  "name": "Beirut Street Kitchen", "short": "Beirut Street Kitchen",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Stumbled upon this place and so glad we did",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Made fresh, right in front of you", "They bake fresh handmade lavash and prep everything right in front of you",
     "Daneche Ballintine waited only 5 minutes for a freshly baked wrap."),
    ("Laxmi and Garima, thanked by name", "Laxmi talked me through the cuisine and encouraged me to try",
     "Heena Dave says Garima on the till gave her best service."),
    ("The chicken wrap, called the best in London", "Best chicken wrap in London!",
     "Mechanic9 calls the flavours excellent, a must-try for anyone on Chiswick High Street."),
    ("A hidden gem, ordered from almost weekly", "Highly recommend this hidden gem! I order from here almost weekly",
     "Erika Ungar calls the pomegranate molasses and sumac combination a great one."),
  ],
  "router_chips": "[ a chicken wrap ] &nbsp; [ a falafel wrap ] &nbsp; [ a bowl ] &nbsp; [ something else ]",
  "lanes": [
    ("a chicken wrap", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a falafel wrap", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a bowl, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно: кастомизация (соусы/начинки/боулы) хвалят все, но никто
  # не пишет, с чего начать новичку, который теряется в опциях
  "gap": "Reviews mention build-your-own wraps and bowls. Nothing yet tells a first-time guest what to try if "
         "they don&rsquo;t know where to start.",
  "ps": "I live in Richmond and stop in here often.",
 },
 {
  "slug": "piano-restaurant-chiswick-w4",
  "name": "Piano Restaurant", "short": "Piano",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "a beautiful place for a birthday celebration",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ali, thanked again and again", "Thank you to Ali and the restaurant for serving us!",
     "Amaan Malcom and Abraham Nestor both call Ali kind and accommodating, in separate reviews."),
    ("A private room, made for celebrations", "We hosted a family member&rsquo;s 30th birthday in the private room! It was the perfect vibe for the occasion",
     "Natasha Bailey thanks Mohammed for a last-minute booking for 13 people on her birthday."),
    ("Angel wings, and a personal photographer", "they have stunning angel wings in the wall for the photos! Our waiter Mani was super attentive and was our personal photographer",
     "Parisa Hooper was given complimentary cocktails as a birthday surprise."),
    ("Big portions, and a fish tank in the middle", "Realy good food and huge portions. Would recomend. Also a fish tank so thats just adds an extra star",
     "Ann Harrison says the manager Mo looked after them well, on a quick stop near the cinema."),
  ],
  "router_chips": "[ a grill platter ] &nbsp; [ a meze platter ] &nbsp; [ kebabs ] &nbsp; [ something else ]",
  "lanes": [
    ("a grill platter", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a meze platter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("kebabs, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: разные сотрудники (Ali, Mani, Mohammed, Alan, Mo) благодарят
  # порознь &mdash; не сказано, кто обычно на смене в какой вечер
  "gap": "Reviews name several different staff members, Ali, Mani, Mohammed, Alan, each thanked separately for "
         "a great night. Nothing says who&rsquo;s usually on when.",
  "ps": "",
 },
 {
  "slug": "my-place-chiswick-w4",
  "name": "My Place", "short": "My Place",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Best brunch of our trip so far!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Josh, and a recommendation worth having", "Josh was warm, attentive, and genuinely enthusiastic about what he was serving. His recommendation of Burrata and peaches was absolutely spot-on",
     "Mike Wong calls the Burrata &amp; Peach a big surprise, and loves it."),
    ("Turkish eggs, called phenomenal", "Turkish Eggs are always phenomenal, as are their fresh juices. Best breakfast in Chiswick",
     "victoria vervat calls the English breakfast the best ever, especially the baked beans."),
    ("Neighbours, and it shows", "Great place with great people, always super friendly and helpful to their neighbours",
     "Ellie Franks says the staff were lovely enough to help her settle in after moving to the area."),
    ("Locally sourced, and it tastes like it", "excellent menu, all top ingredients locally sourced, coffee was full of flavour and the service was both smiley and engaging",
     "Neil Sutton calls the coffee spot on, and the staff genuinely warm and welcoming."),
  ],
  "router_chips": "[ Turkish eggs ] &nbsp; [ a full English ] &nbsp; [ a smoothie ] &nbsp; [ something else ]",
  "lanes": [
    ("Turkish eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a full English", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a smoothie, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: один отзыв советует бронировать заранее, но не сказано
  # за сколько именно, и для какого размера компании это важнее всего
  "gap": "One review warns the place gets popular fast and to reserve ahead. Nothing yet says how far in "
         "advance, or for what size of group it matters most.",
  "ps": "",
 },
 {
  "slug": "parle-pantry-chiswick-w4",
  "name": "Parle Pantry &amp; Bakery", "short": "Parle Pantry",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "This is one of those places that quietly gets everything right",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Three sisters, and their kindness", "The cafe is owned and run by three Turkish sisters, all of whom are extraordinarily kind",
     "Aber Aber calls it a tradition by now, and says the owner tried everything in her power to seat their big group."),
    ("You wouldn&rsquo;t guess it&rsquo;s vegan", "If you didn&rsquo;t already know it was vegan, you honestly wouldn&rsquo;t guess, the food is just consistently good, full stop",
     "Tom Bodell agrees, not vegan himself, and says the burrito took him to another universe."),
    ("The lemon muffin, called the best", "The lemon muffin is actually the best muffin I&rsquo;ve ever had!",
     "Gabriel&euml; calls the lemon muffin incredible too, and Josephine Nassiopulos highly recommends it."),
    ("Gluten and dairy free, with a day&rsquo;s notice", "Excellent vegan breakfast and wonderful service. And an awesome selection of pastries",
     "Perry Barlien says they do a full gluten and dairy-free menu if you call ahead, and it tastes just as good."),
  ],
  "router_chips": "[ a borek ] &nbsp; [ a burrito ] &nbsp; [ the full breakfast ] &nbsp; [ something else ]",
  "lanes": [
    ("a borek", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a burrito", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the full breakfast, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: gluten/dairy free доступно по звонку заранее, но в
  # самом меню это нигде не написано новому гостю
  "gap": "One review says gluten and dairy free options are available with a day&rsquo;s notice. Nothing on the "
         "menu itself tells a new guest that&rsquo;s an option.",
  "ps": "",
 },
 {
  "slug": "beehive-chiswick-w4",
  "name": "Beehive", "short": "Beehive",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Everything a neighbourhood caf&eacute; should be",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Antonio, the soul of the place", "The owner is truly the soul of the place and will always find a way to make their customers smile",
     "Bulale Ali and Idriss T both call him wonderful, in separate reviews."),
    ("Regulars, and a community feel", "The Beehive is popular with the locals in Chiswick for very good reason. The regulars offer stimulating conversation",
     "Linda Aklundh says she was never a caf&eacute; goer before, and now goes regularly."),
    ("The French toast, and the croissants", "The croissants are the best croissants I think I&rsquo;ve ever had, and I love the flat whites too",
     "&#321;ukasz Pietraszewski calls the French toast spot on, with extra bacon."),
    ("Dog friendly, and everyone&rsquo;s welcome", "Never fails. Have a delicious brunch every time I drop in here. Great they are dog friendly too",
     "Mikaeel says it felt like a genuine community of regulars from the first visit."),
  ],
  "router_chips": "[ a full breakfast ] &nbsp; [ French toast ] &nbsp; [ a croissant ] &nbsp; [ something else ]",
  "lanes": [
    ("a full breakfast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("French toast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a croissant, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: туалета для гостей нет по требованию совета, а не по
  # выбору &mdash; честный факт, но нигде не объяснён новому гостю
  "gap": "One review mentions there&rsquo;s no customer toilet, by council rule, not choice. Nothing on the door "
         "or menu explains this to a first-time guest.",
  "ps": "",
 },
 {
  "slug": "mayfive-chiswick-w4",
  "name": "Mayfive Hair Salon", "short": "Mayfive",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "Never in all the time I&rsquo;ve had my hair coloured have I been happier",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Naomy, asked for by name again and again", "My first appointment with Naomy was for a haircut, and she gave me the best haircut I&rsquo;ve ever had. I&rsquo;ve now started going to Naomy for my blonde colour and won&rsquo;t go anywhere else",
     "Angharad Evans and Aikaterini Chatzigrigoriou both call her balayage the best they&rsquo;ve had."),
    ("A massage chair at the basin, unexpected and loved", "the massage chair at the basin is the cherry on top for a quick pamper break!",
     "Dina Grishin calls the free tea and coffee a lovely touch too."),
    ("Colour that holds up, months later", "I&rsquo;ve never been happier with my balayage. She really listened to my requirement, and remembered everything when I went back for a refresh 9 months later",
     "Sofia Afford says her blonde highlights left her feeling very well looked after."),
    ("When something goes wrong, they make it right", "There was a little issue with the appointment time initially, the owner was wonderful in rescheduling and making my time there one of the best salon experiences I&rsquo;ve had",
     "Magdalena Del R&iacute;o says Ashlee happily adjusted a colour mid-appointment until it was exactly right."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a colour ] &nbsp; [ a blow-dry ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a colour", "What decided it today: the result itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a blow-dry, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: клиентка вспоминает, что Naomy запомнила её цвет спустя
  # 9 месяцев без напоминания &mdash; неизвестно, многие ли это замечают
  "gap": "Claire-Louise says Naomy remembered her exact colour nine months later, without being told again. "
         "It&rsquo;s worth knowing how many clients notice, and value, being remembered like that.",
  "ps": "",
 },
 {
  "slug": "urban-pantry-chiswick-w4",
  "name": "Urban Pantry", "short": "Urban Pantry",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Urban Pantry in Chiswick is honestly the best brunch spot ever",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Victoria, warm and sincere", "The staff&rsquo;s friendliness, especially Victoria&rsquo;s warm and sincere attitude, genuinely makes me feel so welcome",
     "Monika Nalecz calls her a lovely soul, always with a big smile."),
    ("Truffle scrambled eggs, called the best", "Hands down the best truffle scrambled eggs I had in my life",
     "raheb alwany calls the food always top notch, made to perfection."),
    ("A queue that moves, and is worth it", "Expect a queue on weekends, it&rsquo;s a good sign, honestly, but it&rsquo;s worth the wait",
     "Elena says a group of three waited less than three minutes even with four groups ahead."),
    ("Generous portions, made with care", "The food was absolutely delicious, generous in portion size, and clearly made with care",
     "Takudzwa Zibengwa calls it worth the price, with fresh ingredients and filling portions."),
  ],
  "router_chips": "[ scrambled eggs ] &nbsp; [ a full breakfast ] &nbsp; [ corn fritters ] &nbsp; [ something else ]",
  "lanes": [
    ("scrambled eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a full breakfast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("corn fritters, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: один отзыв упоминает, что булочки закончились до его
  # прихода &mdash; не сказано, насколько рано приходить за конкретным блюдом
  "gap": "One review mentions the baps sold out before they got there. Nothing tells a guest how early to "
         "arrive if there&rsquo;s something specific they want.",
  "ps": "",
 },
 {
  "slug": "rozies-chiswick-w4",
  "name": "Rozies", "short": "Rozies",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Treats so good you&rsquo;re confused after the first bite",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Rosy, and the cakes she creates", "Rosy created the most beautiful Paw Patrol birthday cake for my niece Kaya&rsquo;s 5th birthday. She really brought our vision to life perfectly",
     "Fariba McLurcan thanks Rosy for a chocolate &amp; berries cake made for her mum&rsquo;s 90th, calling it stunning."),
    ("Cookies people call the best they&rsquo;ve had", "Some of the best cookies I&rsquo;ve ever had",
     "reece Campbell calls them fresh and delicious, and recommends grabbing two."),
    ("Gluten free, and it doesn&rsquo;t taste like a compromise", "I can&rsquo;t eat gluten and they had a lovely GF cupcake that tasted great",
     "James Altinkalem says the gluten-free options are delicious too, not an afterthought."),
    ("Corporate orders, done with the same care", "We ordered 15 cupcakes for a party. Absolutely delicious. A great choice of flavours. Delightful service and tasteful packaging",
     "M M says they also take corporate requests, and plans to look into it herself."),
  ],
  "router_chips": "[ a cupcake ] &nbsp; [ a cookie ] &nbsp; [ a brownie ] &nbsp; [ something else ]",
  "lanes": [
    ("a cupcake", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cookie", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a brownie, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: заказные торты явно сильная сторона, но не сказано,
  # за сколько дней их нужно заказывать
  "gap": "Several reviews describe custom cakes made for specific birthdays and events. Nothing says how far in "
         "advance a custom order needs to be placed.",
  "ps": "",
 },
 {
  "slug": "tamp-coffee-chiswick-w4",
  "name": "Tamp Coffee", "short": "Tamp Coffee",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "I&rsquo;ve been to Tamp more than 100 times. It&rsquo;s our favourite spot in Chiswick",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("They remade it just to make it better", "They really care, the guy remade my drink just because he thought he could make it better!",
     "Mandeep Kaur says the quality, flavour and care in every cup really shows."),
    ("Giulia, and the rest of the team", "Wonderful service, the coffee is amazing too and Giulia and the rest of the team are very friendly",
     "German Pradera calls the staff very friendly, and warns the ham and cheese croissants are dangerously good."),
    ("P&atilde;o de queijo, and a taste of Brazil", "Great coffee! And great Brazilian cheese ball thingie!",
     "Melina Bevilacqua says the p&atilde;o de queijo was warm and cheesy, alongside a perfectly crisp pastel de nata."),
    ("A regular&rsquo;s spot, over 100 visits and counting", "I&rsquo;ve been to Tamp for more than 100 times. It&rsquo;s our favourite spot in Chiswick",
     "Siobhan Clarke comes for a quiet moment to herself, a latte, and a view of life on Devonshire Road."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ p&atilde;o de queijo ] &nbsp; [ pastel de nata ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("p&atilde;o de queijo", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("pastel de nata, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Devonshire Road ] [ a friend ] [ Google ]",
  # слепое пятно: постоянник заходил больше 100 раз, таких отзывов много,
  # но никто не спросил ИХ, что сделало бы сотый визит ещё лучше
  "gap": "Emre has visited more than 100 times, and reviews like his are common here. Nothing yet asks these "
         "regulars what would make their hundredth visit even better.",
  "ps": "",
 },
 {
  "slug": "cajp-chiswick-w4",
  "name": "CAJP Japanese Pancakes", "short": "CAJP",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Pancake dreamland!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Pratiksha and Svastika, thanked by name", "A special thank you to Pratiksha for being so friendly, attentive, and welcoming",
     "Nathaly Martinez thanks both Svastika and Pratiksha, calling them sweet and kind people."),
    ("Souffl&eacute; pancakes, light and fluffy", "Incredible pancakes!!! We had the Ube Cloud, homemade mochi and Blackbean. Pancakes light and fluffy",
     "Sarena Marshall calls the red fruit and cr&egrave;me souffl&eacute; pancakes incredible."),
    ("A cappuccino almost too cute to drink", "I also had a cappuccino, which was really good and came beautifully presented, almost too cute to drink",
     "May Jarche loved the coffee too, and calls the waitress lovely."),
    ("Dog friendly, and everyone&rsquo;s welcome", "We had a great experience! They were also very welcoming to our dogs as well",
     "Majida Al Raiisi calls the matcha delicious and the ambiance nice."),
  ],
  "router_chips": "[ souffl&eacute; pancakes ] &nbsp; [ a matcha latte ] &nbsp; [ a cappuccino ] &nbsp; [ something else ]",
  "lanes": [
    ("souffl&eacute; pancakes", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha latte", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a cappuccino, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: один отзыв честно признаётся, что боялся, что место
  # слишком «гиммиковое» &mdash; неизвестно, скольких это отпугивает молча
  "gap": "One review admits feeling hesitant to book, worried it might be too &lsquo;gimmicky&rsquo; to be good. "
         "Worth knowing how many people feel the same before they try it.",
  "ps": "",
 },
 {
  "slug": "no197-chiswick-w4",
  "name": "No.197 Chiswick Fire Station", "short": "No.197",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "We had an absolute blast",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A birthday, done properly, DJ and all", "We had an absolute blast!!! The food was great, drinks and cocktails were amazing and to top it all off the DJ came on at 9pm playing big tunes",
     "Karen says a family group of eight had the best time on a bottomless dinner, with fast, helpful service."),
    ("Vegan options, so everyone&rsquo;s catered for", "Had a lovely Sunday roast here, everything was cooked perfectly and full of flavour. Great to see there are good vegan options available too",
     "Marcie Diablo calls it pet friendly and child friendly too, with a super high ceiling."),
    ("A wine list, and a menu for every appetite", "The menu is quite extensive and caters for all appetites. There is also a great wine list to choose from",
     "GB says the food quality and quantity were excellent, and prices reasonable."),
    ("The little touches, noticed and appreciated", "Toilets are kept clean and I like the added touch of handcream",
     "Esha ordered the burger and calls it a great spot for a working lunch, with excellent food and service."),
  ],
  "router_chips": "[ a Sunday roast ] &nbsp; [ the burger ] &nbsp; [ cocktails ] &nbsp; [ something else ]",
  "lanes": [
    ("a Sunday roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the burger", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cocktails, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: и большие шумные вечера, и тихие обеды описаны одинаково
  # хорошо &mdash; но нет системного вопроса про ровность сервиса
  "gap": "Reviews describe big, lively nights out and quieter working lunches equally well. Nothing yet asks "
         "regulars what makes service feel consistently great, visit to visit.",
  "ps": "",
 },
 {
  "slug": "jajo-chiswick-w4",
  "name": "JAJO", "short": "JAJO",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "A good place to relax with great food",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Kevin, thanked by name", "Amazing place! Food is great and the service incredible. Special thanks to Kevin!",
     "Marsha M from Cornwall says three friends without a booking were ushered in and declared it their best breakfast ever."),
    ("A hidden garden, worth finding", "I had a lovely time at the cafe last weekend! Very beautiful garden",
     "Aimee H calls the garden a great spot for sunny days, and says the coffee is always spot on."),
    ("Truffle and Parmesan, done right", "Jajo&rsquo;s truffle and Parmesan scrambled egg with pieces of crispy bacon. This is how to start the day",
     "Trish Chary calls the pain au chocolat generously large, alongside great coffee."),
    ("Kind to prams, and to regulars", "Delicious veggie breakfast. Nice Staff held the door open for my pram",
     "sinead largey has come every time she&rsquo;s visited from abroad, calling the staff kind and friendly."),
  ],
  "router_chips": "[ truffle scrambled eggs ] &nbsp; [ eggs Benedict ] &nbsp; [ a Halloumi wrap ] &nbsp; [ something else ]",
  "lanes": [
    ("truffle scrambled eggs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("eggs Benedict", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a Halloumi wrap, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: сад назван красивым и спрятанным сзади, но никто не
  # пишет, что его можно попросить, если не видно с улицы
  "gap": "The garden is called beautiful and hidden at the back. Nothing tells a new guest to ask for it, or "
         "that it&rsquo;s even there.",
  "ps": "",
 },
 {
  "slug": "nil-lebanese-chiswick-w4",
  "name": "Nil Lebanese", "short": "Nil Lebanese",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Peaceful, and the owner is very welcoming",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Raz, the co-owner, thanked by name", "All homemade and fresh everyday, the staff are super friendly and Raz the co-owner is super friendly and kind",
     "Kat Sbahi has been coming for three years, calling the portions perfect and the value very good."),
    ("The lamb curry, called perfect", "Lamb curry is perfect",
     "John Conway highly recommends the beef burrito or the lamb curry."),
    ("Homemade sauces, and a shawarma to match", "Homemade garlic and chilli sauces, probably the best shawarma in Chiswick",
     "Ramiro Salgado calls the mixed shawarma wrap amazing, and the staff very kind."),
    ("Fresh, and it shows in the taste", "Excellent food, delicious curries and wraps and really good value. The food has a home cooked feel and taste",
     "L W recommends the falafel, especially with the mango sauce."),
  ],
  "router_chips": "[ a shawarma wrap ] &nbsp; [ lamb curry ] &nbsp; [ falafel ] &nbsp; [ something else ]",
  "lanes": [
    ("a shawarma wrap", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lamb curry", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("falafel, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: постоянники ходят годами, но не сказано, что заказать
  # новому гостю в первый раз, чтобы получить тот же опыт
  "gap": "Regulars mention this has been their spot for years. Nothing says what a first-time guest should "
         "order to get the same experience regulars know and love.",
  "ps": "",
 },
 {
  "slug": "ozwald-copplepot-chiswick-w4",
  "name": "Ozwald Copplepot", "short": "Ozwald Copplepot",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "It truly is villainously good",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A caf&eacute; that greets you with jokes", "I have been going to this cafe for two years even though I have a coffee machine at home. Going there makes my day. The owners always greet me with jokes",
     "Matthew Dynan calls the staff personable and friendly, and the carrot cake not to be missed."),
    ("Cr&egrave;me br&ucirc;l&eacute;e coffee, called wicked", "Wicked cr&egrave;me br&ucirc;l&eacute;e coffee",
     "messi calls it absolutely scrumptious, and says they make the best coffee possible."),
    ("A quirky theme, and toasties people come back for", "Go here almost everyday for lunch and the toasties are fantastic!!",
     "Lily says the Christmas decor is always funny, and comes back every Saturday for lunch."),
    ("Separate vegan and vegetarian menus, thoughtfully done", "I love that there&rsquo;s a separate vegetarian and vegan menu, which is such a thoughtful",
     "Neetul Shah says the vegan toastie selection is a real highlight, alongside avo toast."),
  ],
  "router_chips": "[ a toastie ] &nbsp; [ a cr&egrave;me br&ucirc;l&eacute;e coffee ] &nbsp; [ carrot cake ] &nbsp; [ something else ]",
  "lanes": [
    ("a toastie", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cr&egrave;me br&ucirc;l&eacute;e coffee", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("carrot cake, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно: пингвин-угощения бывают не каждый день и заканчиваются,
  # но не сказано, в какие дни их искать
  "gap": "One review says the fun comes with penguin-shaped treats on some days, and that they sometimes run "
         "out. Nothing says which days to look for them.",
  "ps": "",
 },
 {
  "slug": "lane-eight-coffee-sw18",
  "name": "Lane Eight Coffee", "short": "Lane Eight",
  "kicker": "east hill sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "by the till",
  "hook": "the only coffee place in the area that does espresso tonic",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The drink nobody expected to love", "tried the espresso tonic, not knowing what to expect, and was very pleasantly surprised",
     "Another calls it the only coffee place in the area that does espresso tonic."),
    ("Staff guests call genuinely passionate", "Friendly, knowledgeable, and genuinely passionate about coffee",
     "Another remembers the team gifting a cookie on a first visit, unprompted."),
    ("Pastries guests call another level", "Their pistachio cookie is another level, must try!",
     "Another calls them straight out of a French patisserie."),
    ("Already guests&rsquo; new go-to spot", "Thrilled to have this as my new local. Delicious iced Matcha and lovely staff!",
     "Another calls it just what the area has been needing."),
  ],
  "router_chips": "[ a cappuccino ] &nbsp; [ a flat white ] &nbsp; [ a matcha ] &nbsp; [ something else ]",
  "lanes": [
    ("a cappuccino", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a flat white, or a latte", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a matcha, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down East Hill ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: почти все пишут про первый визит
  # и удивление находкой; про то, что приводит гостя на второй и третий раз,
  # не сказано ничего
  "gap": "Almost every review here is a first visit, full of surprise at finding you. What they can&rsquo;t "
         "show is what brings someone back for a second cup, and a third.",
  "asks": [
    "Whether a first visit came from walking down East Hill, a friend, or Google.",
    "Which drink turns a first visit into a second, and then a regular order.",
    "What would make the espresso tonic someone&rsquo;s new go-to, if they haven&rsquo;t tried it yet.",
  ],
  "dyk": "Did you know we do espresso tonic?",
  "dyk_cap": "already true: guests call it the only espresso tonic in the area",
  "ps": "",
 },
 {
  "slug": "hotaru-wandsworth-sw18",
  "name": "Hotaru", "short": "Hotaru",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Hands down one of the best Japanese dining experiences I&rsquo;ve had in a long time",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The dish guests shout out for", "All of the food was absolutely delicious, particular shout-out to the miso pork belly",
     "Another review calls the Dirty Ribs incredible, and a third simply says: yum."),
    ("The tofu guests call the best they&rsquo;ve had", "The best tofu dish I&rsquo;ve ever had! Truffle tofu - heavenly!",
     "Another names the miso black cod and salmon nigiri, calling the quality a surprise."),
    ("A hidden gem, guests say more than once", "What a hidden gem in Wandsworth!",
     "Another calls it their default Wandsworth spot, and a regular says it never disappoints."),
    ("Staff guests call warm and welcoming", "Service is warm, welcoming and friendly",
     "Another calls the service impeccable, always friendly and attentive."),
  ],
  "router_chips": "[ chilli squid ] &nbsp; [ miso pork belly ] &nbsp; [ katsu curry ] &nbsp; [ something else ]",
  "lanes": [
    ("chilli squid", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("miso pork belly, or the dirty ribs", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("katsu curry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Wandsworth High Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много постоянников, годами
  # возвращающихся сюда; про то, что приводит гостя на самый первый визит,
  # не сказано ничего
  "gap": "Several reviews here have been coming for years, calling it their default Wandsworth spot. What "
         "they can&rsquo;t show is what makes someone walk in for the very first time.",
  "asks": [
    "Whether a first visit came from walking down Wandsworth High Street, a friend, or Google.",
    "Which dish turns a first visit into a regular booking, the way so many guests already have.",
    "Whether the lunch set menu is what brings people back for a second visit.",
  ],
  "dyk": "Did you know we do a lunch set menu?",
  "dyk_cap": "already true: two reviews call it an amazing lunch deal",
  "ps": "",
 },
 {
  "slug": "hopper-coffee-sw18",
  "name": "Hopper Coffee", "short": "Hopper",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "one of the most amazing caf&eacute;s in Wandsworth, run by two most lovely humans and their team",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff guests thank by name, again and again", "Maddy was an absolute star, so warm and attentive, she really made our visit",
     "Maisie and Maria are each named and thanked in review after review too."),
    ("The sandwich guests can&rsquo;t get enough of", "The food was exceptional, especially the chicken and avocado sandwich",
     "Another calls it their favourite coffee spot in Wandsworth."),
    ("Vegan guests find real choices here", "I&rsquo;m vegan and there are choices, and I recommend the cheese, tomato and rocket toastie",
     "Another calls it a wonderful place for brunch."),
    ("Coffee guests call the best in ages", "Had the best coffee I&rsquo;ve had in ages and Maisie was super friendly!",
     "Another calls Maria&rsquo;s coffee the most beautiful they&rsquo;ve ever had."),
  ],
  "router_chips": "[ a chicken avo sandwich ] &nbsp; [ a toastie ] &nbsp; [ a mocha ] &nbsp; [ something else ]",
  "lanes": [
    ("a chicken avo sandwich", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a toastie, or a pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a mocha, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Wandsworth High Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: море отзывов называют сотрудника
  # по имени лично (Maisie, Maddy, Maria); про то, что замечает гость до того,
  # как узнал чьи-то имена, не сказано ничего
  "gap": "So many reviews single out one person by name, Maisie, Maddy, Maria among them. What they "
         "can&rsquo;t show is what a first-time guest notices, before they know any of their names.",
  "asks": [
    "Whether a first visit came from walking down Wandsworth High Street, a friend, or Google.",
    "Which member of the team a guest remembers by name, and why.",
    "Whether the vegan toastie is what brings vegetarian and vegan guests back.",
  ],
  "dyk": "Did you know we do vegan toasties?",
  "dyk_cap": "already true: guests recommend the cheese, tomato and rocket toastie",
  "ps": "",
 },
 {
  "slug": "espressino-sw18",
  "name": "Espressino", "short": "Espressino",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Espressino Coffee Shop may be small, but it has big charm!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The genuine Italian spot guests call a find", "A genuine, authentic Italian spot",
     "Another calls it the best Italian coffee in south London, keeping up the Italian pride."),
    ("An Italian blend, and better priced too", "Coffee is exactly like how they say it is: Italian blend, dark roast",
     "Another calls it more affordable than other places nearby, without losing the taste."),
    ("A hidden gem, guests say again and again", "A little hidden gem, tucked away from the hustle and bustle in the heart of Wandsworth",
     "Another calls it a hidden gem too, and a third simply: a gem in the heart of Wandsworth."),
    ("Dogs, and owners who make you feel at home", "Owners were SO welcoming, brought my dogs over 2 lots of water",
     "Another calls the staff always very friendly, best coffee around."),
  ],
  "router_chips": "[ a double espresso ] &nbsp; [ an Italian pastry ] &nbsp; [ a snack ] &nbsp; [ something else ]",
  "lanes": [
    ("a double espresso", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an Italian pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a snack, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Chapel Yard ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: три независимых отзыва называют
  # место скрытой жемчужиной, найденной почти случайно; про то, что приводит
  # гостя вниз по Chapel Yard в первый раз, не сказано ничего
  "gap": "So many reviews call this a hidden gem, tucked away and found almost by accident. What they "
         "can&rsquo;t show is what brings someone down Chapel Yard for the very first time.",
  "asks": [
    "Whether a first visit came from walking through Chapel Yard, a friend, or Google.",
    "Whether being dog friendly is what brings some guests back.",
    "What makes a hidden gem like this finally get discovered.",
  ],
  "dyk": "Did you know dogs are always welcome?",
  "dyk_cap": "already true: guests say the owners even bring dogs their own water",
  "ps": "",
 },
 {
  "slug": "little-frenchies-sw18",
  "name": "Little Frenchies", "short": "Little Frenchies",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Look no further for your new favourite brunch spot",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hosts guests call above and beyond", "Hannah and the team go above and beyond every single time we visit",
     "Another calls the hosts faultless, at a wedding reception held right here."),
    ("Dogs guests say are always welcome", "Staff are incredibly attentive to dogs, bringing water and snacks",
     "Another calls it a nice dog friendly caf&eacute;, with a water bowl always ready."),
    ("Brunch guests call the best in Wandsworth", "The best place for brunch in Wandsworth, 5 stars!",
     "Another recommends the Mediterranean breakfast, and a third the breakfast burrito."),
    ("Wine nights guests call the best vibe", "What a great vibe! The DJ was so good playing not your usual boring popular tracks",
     "Another calls the wine nights an absolute blast, packed out and well run."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ smashed avocado ] &nbsp; [ a breakfast burrito ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("smashed avocado, or a pastry", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a breakfast burrito, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old York Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много отзывов описывают свадьбу
  # или винный вечер с диджеем; про обычное будничное утро тут не сказано
  # ничего
  "gap": "So many reviews here describe a wedding, or a wine night with a DJ. What they can&rsquo;t show is "
         "what an ordinary Tuesday morning here feels like.",
  "asks": [
    "Whether a first visit came from walking down Old York Road, a friend, or Google.",
    "Whether a Kiki&rsquo;s wine night is what first brought someone in the door.",
    "What a regular Tuesday morning here feels like, compared to a wedding reception.",
  ],
  "dyk": "Did you know we host private events?",
  "dyk_cap": "already true: several reviews describe a wedding reception held right here",
  "ps": "",
 },
 {
  "slug": "farine-sw18",
  "name": "Farine", "short": "Farine",
  "kicker": "wandsworth sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Going to Farine always brightens up my day",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sienna, thanked by name again and again", "A lovely girl called Sienna served me and made me a lovely matcha",
     "Another remembers Sienna&rsquo;s friendly, prompt service despite a busy caf&eacute;."),
    ("The dish guests call hearty and flavourful", "The shakshuka was so hearty and flavourful, very well seasoned",
     "Another calls the new Corn Fritter a big hit this season."),
    ("The cheesecake guests call the tastiest they&rsquo;ve had", "The tastiest Pistachio Cheesecake I&rsquo;ve ever tasted",
     "Another calls the oat latte genuinely one of the best, delicious and perfectly made."),
    ("A hidden gem, welcoming to dogs and babies", "Since I discovered this hidden gem, I&rsquo;ve been coming almost every weekend",
     "Another calls it gorgeous, tucked away, and so very welcoming to dogs and babies."),
  ],
  "router_chips": "[ shakshuka ] &nbsp; [ corn fritters ] &nbsp; [ an oat latte ] &nbsp; [ something else ]",
  "lanes": [
    ("shakshuka", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("corn fritters, or a pastry", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("an oat latte, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Barmouth Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много постоянников, забегающих
  # снова и снова; про самый первый визит вниз по Barmouth Road не сказано
  # ничего
  "gap": "So many reviews here are from regulars, popping in again and again. What they can&rsquo;t show is "
         "what a first walk down Barmouth Road feels like, before Farine becomes a habit.",
  "asks": [
    "Whether a first visit came from walking down Barmouth Road, a friend, or Google.",
    "Whether reserving a table is what makes a first visit here, in an area that has few.",
    "Which regular dish, alongside the new Corn Fritter, guests would hate to see disappear.",
  ],
  "dyk": "Did you know we have a new Corn Fritter dish?",
  "dyk_cap": "already true: the owner calls it a big hit this season",
  "ps": "",
 },
 {
  "slug": "puccios-sw18",
  "name": "Puccio&rsquo;s Italian Shop", "short": "Puccio&rsquo;s",
  "kicker": "ram quarter sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "The best Italian food I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The focaccia guests call just like Italy", "The focaccia is made by order, the ingredients are fresh and tasty",
     "Another calls it just like the focaccia you get in Italy."),
    ("The cornetto guests call the best in London", "The best pistachio cornetto in London",
     "Another loves the croissant with oozing pistachio cream."),
    ("Cannoli guests call filled on the spot", "My partner and I had a lemon sfogliatella and a cannolo filled on the spot",
     "Another calls the cannoli delicious, alongside a soul satisfying sandwich."),
    ("Lasagna guests call better than in Italy", "Never had better lasagne outside Bologna!",
     "Another calls the meatballs and lasagna simply unbelievable."),
  ],
  "router_chips": "[ a focaccia ] &nbsp; [ a pistachio cornetto ] &nbsp; [ cannoli ] &nbsp; [ something else ]",
  "lanes": [
    ("a focaccia", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pistachio cornetto, or a pastry", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("cannoli, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ the visa centre next door ] [ walking past ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: несколько независимых отзывов
  # нашли место, стоя в очереди в визовый центр по соседству; про то, что
  # приводит гостя обратно после визы, не сказано ничего
  "gap": "So many reviews found this place while queuing at the visa centre next door. What they "
         "can&rsquo;t show is what brings someone back, long after the appointment is over.",
  "asks": [
    "Whether a first visit came from the visa centre next door, walking past, or Google.",
    "Whether pizza is what brings someone back, once they know it&rsquo;s on the menu.",
    "Which pastry, the cornetto or the cannoli, guests would choose if they could only pick one.",
  ],
  "dyk": "Did you know we make pizza too?",
  "dyk_cap": "already true: one review can&rsquo;t wait to try their pizza next",
  "ps": "",
 },
 {
  "slug": "arepa-sw18",
  "name": "Arepa", "short": "Arepa",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Probably the best food I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The arepa guests recommend most", "The chicken quinoa arepa is incredible!! Highly recommend!",
     "Another recommends the chicken arepa too, made fresh to order."),
    ("Gluten free guests call a genuine relief", "Walked past and saw a gluten free sign so had to go in and ask",
     "Another calls the gluten free options brilliant, lovely too."),
    ("Made fresh, right in front of you", "The twisted beef burrito was freshly prepared on the griddle in front of me",
     "Another says the chef asks if you&rsquo;d like extra homemade chilli sauce."),
    ("A find guests walked past for years", "I&rsquo;ve walked passed 100 times and never realised they did amazing unique food",
     "Another walks past every day, always curious, before finally coming in."),
  ],
  "router_chips": "[ a chicken arepa ] &nbsp; [ a beef arepa ] &nbsp; [ a burrito ] &nbsp; [ something else ]",
  "lanes": [
    ("a chicken arepa", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a beef arepa, or empanadas", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a burrito, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Wandsworth High Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: один гость сделал это место
  # своим последним приёмом пищи перед отъездом из Лондона после трёх лет;
  # про то, что превращает первый визит в такую верность, не сказано ничего
  "gap": "One review made this their very last meal before leaving London, after three years living here. "
         "What reviews can&rsquo;t show is what turns a first visit into that kind of loyalty.",
  "asks": [
    "Whether a first visit came from walking down Wandsworth High Street, a friend, or Google.",
    "Which arepa, chicken or beef, a guest would choose if they could only pick one.",
    "Whether being gluten free is what brings someone in the door for the first time.",
  ],
  "dyk": "Did you know we stock imported Inca Kola?",
  "dyk_cap": "already true: two reviews call it a lucky find on the menu",
  "ps": "",
 },
 {
  "slug": "the-east-hill-sw18",
  "name": "The East Hill", "short": "East Hill",
  "kicker": "wandsworth sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Lovely little locals pub in the heart of Wandsworth",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The Sunday roast guests call the best in London", "The beef was perfectly cooked, the Yorkshire pudding fluffy and chewy",
     "Another calls it the best roast in London, and a regular says the same every Sunday."),
    ("Staff guests thank by name, again and again", "Georgie is awesome and brings great energy as soon as you walk in",
     "Another thanks Piers for the fun, and calls the staff always smiling."),
    ("Bar snacks guests call amazing", "Check out the blood sausage scotch eggs; amazing",
     "Another calls the Game pie, venison, rabbit and pheasant, absolutely delicious."),
    ("Welcoming to prams, dogs, and tables for one", "As a table for one, I was offered a beautiful table without hesitation",
     "Another felt welcome even with a young baby and a big pram."),
  ],
  "router_chips": "[ a Sunday roast ] &nbsp; [ scotch eggs ] &nbsp; [ the Game pie ] &nbsp; [ something else ]",
  "lanes": [
    ("a Sunday roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("scotch eggs, or a starter", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the Game pie, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Alma Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: подавляющее большинство отзывов
  # про воскресный ростбиф; про будний вечер тут почти ничего не сказано
  "gap": "So many reviews here are about a Sunday roast. What they can&rsquo;t show is what a weeknight "
         "feels like, pub quiz and all.",
  "asks": [
    "Whether a first visit came from walking down Alma Road, a friend, or Google.",
    "Whether the pub quiz is what brings people back on a weeknight.",
    "Which day of the week guests would love to see a roast on, beyond Sunday.",
  ],
  "dyk": "Did you know we do blood sausage scotch eggs?",
  "dyk_cap": "already true: one review calls them amazing, and the team is proud of them",
  "ps": "",
 },
 {
  "slug": "kropper-barbershop-sw18",
  "name": "Kropper Barbershop", "short": "Kropper",
  "kicker": "wandsworth town sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "Kropper is by far the best barbershop I&rsquo;ve ever visited",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Carmelo, thanked by name again and again", "Carmelo has been my barber for a couple of years now, and there is no better out there",
     "Another calls him a genius barber, and a third simply: Carmelo is the man."),
    ("The whole team, praised one by one", "Da Silva is great. Listens to what you want and makes it happen!",
     "Another calls Joe D a great barber, and a third says Phil was phenomenal."),
    ("First haircuts, handled with real care", "We had a truly wonderful experience, a very welcoming and inclusive environment",
     "Another says a ten-year-old always feels comfortable, no matter who cuts his hair."),
    ("Clients who&rsquo;ve stayed five years and counting", "Have been getting my haircut by the guys in Kropper for over 4 years now",
     "Another has stayed for over two years, never sat waiting around for ages."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Wandsworth High Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: клиенты годами верны одному
  # мастеру по имени; про то, каково прийти впервые, ещё без любимчика,
  # не сказано ничего
  "gap": "So many reviews here have stayed with the same barber for years, Carmelo, Phil, Da Silva among "
         "them. What they can&rsquo;t show is what a first visit feels like, before a client has their own "
         "favourite.",
  "asks": [
    "Whether a first visit came from walking down Wandsworth High Street, a friend, or Google.",
    "Which barber a new client should ask for, before they have a favourite.",
    "Whether a free drink while you wait is what makes the visit feel different.",
  ],
  "ps": "",
 },
 {
  "slug": "anas-gents-grooming-sw18",
  "name": "Anas Gents Grooming", "short": "Anas Gents",
  "kicker": "wandsworth sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "Nice clean shop, friendly barbers, quick, cheap, and good cut",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Jamal, praised by name again and again", "Jamal was professional and exactly gave me the haircut I have been wanting",
     "Another calls him a great barber, who listens and understands exactly what you want."),
    ("The cut guests call a fix, and cheaper too", "He fixed the mistake another barber made effortlessly, in half the time",
     "Another calls the price very reasonable, and a third simply: great value."),
    ("The fade guests call perfect", "They gave me a perfect skin fade",
     "Another calls the lines clean, the shape great, exactly what they had in mind."),
    ("First visits that turn into a regular&rsquo;s spot", "First time and will DEFINITELY be returning",
     "Another calls it welcoming and clean, and says: I am coming here from now on."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a skin fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a skin fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down West Hill ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много отзывов описывают, как
  # клиент наконец нашёл хорошего барбера после нескольких других мест;
  # про первые пять минут в кресле не сказано ничего
  "gap": "So many reviews describe finally finding the right barber, after trying several others. What "
         "they can&rsquo;t show is what the first five minutes in the chair feels like.",
  "asks": [
    "Whether a first visit came from walking down West Hill, a friend, or Google.",
    "Whether fixing a bad cut from elsewhere is what brings someone in the door.",
    "Which cut, the skin fade or the beard trim, a client would choose first.",
  ],
  "ps": "",
 },
 {
  "slug": "dapper-fox-barbers-sw18",
  "name": "The Dapper Fox Barbers", "short": "Dapper Fox",
  "kicker": "ram quarter sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "If you want the best haircut in Wandsworth look no further",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Enti, thanked by name again and again", "Enti is hands down the best barber I&rsquo;ve ever had! His attention to detail is second to none",
     "Another moved away from Wandsworth and still makes the journey back, just for a cut with Enti."),
    ("Renato, called class by his regulars", "Renato is class. Best haircut I&rsquo;ve had in London",
     "Another calls his skin fade the best, always friendly and professional, and a third recommends Riggers."),
    ("A wait that doesn&rsquo;t feel like waiting", "Free drink and Pool Table while you wait too!",
     "Another wasn&rsquo;t waiting long even though it was busy, in a shop they call clean and relaxed."),
    ("Clients loyal for ten years and counting", "I&rsquo;ve been going to Dapper Fox for about 10+ years now",
     "Another has come for seven years across both shops, and still books the same chair."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a skin fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a skin fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Ram Quarter ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: отзыв за отзывом заканчивается
  # одинаково: спросите Enti, спросите Renato; каково сесть в кресло новичком,
  # пока ни один из них ещё не твой, не сказано нигде
  "gap": "Review after review here ends the same way: ask for Enti, ask for Renato. What they can&rsquo;t "
         "show is how it feels to sit down as a stranger, before one of them is yours.",
  "asks": [
    "Whether a first visit came from walking through Ram Quarter, a friend, or Google.",
    "Which chair a first-time client should ask for, before they have a favourite.",
    "Whether the pool table and free drink are known beyond the regulars.",
  ],
  "dyk": "Did you know there&rsquo;s a pool table while you wait?",
  "dyk_cap": "already true: a free drink and a game while you wait, clients say",
  "ps": "",
 },
 {
  "slug": "studio-88-sw18",
  "name": "Studio 88 Hair, Nails &amp; Beauty", "short": "Studio 88",
  "kicker": "wandsworth town sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "finally a salon that listens to what you want and helps you achieve it",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Feri, twenty years of experience in the chair", "She listened to what I wanted and, with her 20 years of experience, gave me great advice",
     "Another calls Feri&rsquo;s haircut the best they&rsquo;ve had in Wandsworth."),
    ("Mina, the colourist clients call skilled", "Mina had such skill and made sure I left with exactly what I wanted",
     "Another calls their highlights even better than they imagined, and a third loved their balayage."),
    ("Mitra, the nail artist clients ask for by name", "Best nail bar in town!! Ask for Mitra she is so kind, professional and meticulous",
     "Another calls their pedicure flawless, and their eyebrows perfect."),
    ("Hair, nails and brows, all in one visit", "I did my nails hair and eyebrows im really happy with the result",
     "Another says Dylan the barber is now based here too, great as always."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ colour or balayage ] &nbsp; [ nails or brows ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("colour, or balayage", "What decided it today: the service itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("nails, brows, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Wandsworth High Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: четыре ремесла хвалят по именам
  # мастеров, но сколько клиентов одного мастера знают об остальных трёх,
  # не видно нигде
  "gap": "Reviews here praise four different crafts by name: hair, colour, nails, and the barber&rsquo;s "
         "chair. What they can&rsquo;t show is how many clients of one ever discover the other three.",
  "asks": [
    "Whether a first visit came from walking down Wandsworth High Street, a friend, or Google.",
    "How many hair clients know about the nails, brows and waxing next to them.",
    "Whether the keratin treatment is what brings someone in from further away.",
  ],
  "dyk": "Did you know we do keratin treatments?",
  "dyk_cap": "already true: one client searched all over for exactly this treatment",
  "ps": "",
 },
 {
  "slug": "pilates-circuit-sw18",
  "name": "Pilates Circuit Wandsworth", "short": "Pilates Circuit",
  "kicker": "wandsworth sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the front desk",
  "q1": "Which class did you take today?",
  "hook": "Honestly, the best Pilates class I&rsquo;ve ever taken",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Katherine, praised by name again and again", "Katherine is a fantastic instructor: the routine was well thought out, her instructions were clear",
     "Another calls her warm and welcoming to everyone, challenging but accessible to all levels."),
    ("Clients who feel the difference in their body", "I am much stronger, more flexible and my posture has improved greatly",
     "That client is 55, after spine surgery, and calls the one-to-one sessions so good for them."),
    ("A studio clients call lovely to be in", "The studio itself is lovely: good lighting, AC, enough space between the machines",
     "Another calls it gorgeous, modern and bright, with equipment that was new to them."),
    ("Classes all day, teachers who vary them", "Has tons of classes through the day, and all the instructors are super nice",
     "Another loves how varied the workouts stay, thanks to the variety of teachers."),
  ],
  "router_chips": "[ a reformer class ] &nbsp; [ a one-to-one ] &nbsp; [ my first class ever ] &nbsp; [ something else ]",
  "lanes": [
    ("a reformer class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a one-to-one", "What decided it today: the session itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("my first class ever", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Armoury Way ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: отзывы от постоянников и даже
  # гостьи города; как чувствует себя полный новичок на первом классе и что
  # превращает первый класс в пятидесятый, не сказано нигде
  "gap": "So many reviews here are from regulars of a year and more. What they can&rsquo;t show is how a "
         "complete beginner feels at class one, and what turns it into class fifty.",
  "asks": [
    "Whether a first visit came from walking down Armoury Way, a friend, or Google.",
    "What a complete beginner worries about before their first class.",
    "Whether the one-to-one sessions are known beyond the clients who already book them.",
  ],
  "dyk": "Did you know we do one-to-one sessions?",
  "dyk_cap": "already true: one client calls them so good for them, at 55",
  "ps": "",
 },
 {
  "slug": "levelout-wandsworth-sw18",
  "name": "LevelOut Wandsworth", "short": "LevelOut",
  "kicker": "wandsworth town sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the front desk",
  "q1": "Which class did you take today?",
  "hook": "I&rsquo;ve tried almost all the well-known studios in London, and I picked membership here for a reason",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("First classes, handled with real care", "The instructor Annabelle was lovely and took time to explain everything",
     "Another had their first ever class with Scarlett, and calls the atmosphere a wholesome community."),
    ("130+ classes, one client counts", "Such an integral part of my week",
     "That regular has logged more than 130 classes here, and another says no two classes are the same."),
    ("Linda and the team, praised by name", "Linda is a phenomenal instructor and adapts where relevant",
     "Another calls Erin really encouraging with a total beginner, and a third loves Jasmine&rsquo;s classes."),
    ("Results clients feel, in a studio they love", "Going regularly has really improved my confidence and posture",
     "Another calls the studio spacious and bright, with brand new machines, always clean."),
  ],
  "router_chips": "[ a reformer class ] &nbsp; [ an intense class ] &nbsp; [ my first class ever ] &nbsp; [ something else ]",
  "lanes": [
    ("a reformer class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("an intense class", "What decided it today: the class itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("my first class ever", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through All Saints Passage ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: отзыв за отзывом говорит одно
  # слово: hooked; момент ДО крючка, когда человек ещё выбирает свой самый
  # первый класс, не виден нигде
  "gap": "Review after review here says the same word: hooked. What they can&rsquo;t show is the moment "
         "before, when someone is still choosing their very first class.",
  "asks": [
    "Whether a first visit came from walking through All Saints Passage, a friend, or Google.",
    "What someone weighs up while choosing their very first class here.",
    "Whether the intense class is known to clients who find the usual flow easy.",
  ],
  "dyk": "Did you know we run an intense class too?",
  "dyk_cap": "already true: recommended when the usual flow feels less of a challenge",
  "ps": "",
 },
 {
  "slug": "smart-set-dry-cleaners-sw18",
  "name": "Smart Set Dry Cleaners", "short": "Smart Set",
  "kicker": "wandsworth sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the counter",
  "q1": "What did you bring in today?",
  "hook": "The best dry cleaners in Wandsworth!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Riaz and the team, thanked by name for years", "Amazing service from Riaz, Asim and the crew here",
     "Another has come for 15 years, from suits and jackets to curtains and alterations."),
    ("Alterations clients call done to perfection", "Adjusted the sleeves on my blazer in less than a day. Was done correctly first time",
     "Another calls their trousers shortened like the original finish, simply amazing."),
    ("Garments other cleaners might give up on", "Managed to make them the right shape and size again, and bring them back to life",
     "Another got every red wine stain out of a light blue coat."),
    ("Small touches clients don&rsquo;t ask for", "Great Service, even fixed a button on my coat without me asking!",
     "Another says the team remembers customer preferences, and treats each garment with care."),
  ],
  "router_chips": "[ dry cleaning ] &nbsp; [ an alteration ] &nbsp; [ a repair ] &nbsp; [ something else ]",
  "lanes": [
    ("dry cleaning", "Would you come back for the same again, and who would you tell?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an alteration", "What decided it today: the price, the timing, or someone&rsquo;s word?",
     "[ I always come here ] [ someone told me ] [ it looked reliable ]"),
    ("a repair, or something else", "Did we get it exactly right today?",
     "[ yes, perfect ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие клиенты здесь 5, 10, 15 лет;
  # каково прийти в первый раз, доверив что-то по-настоящему дорогое, не
  # сказано нигде
  "gap": "So many reviews here are from clients of five years, ten years, fifteen. What they can&rsquo;t "
         "show is how it feels the very first time, handing over something you&rsquo;d hate to lose.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "Whether alterations are known to clients who only think of this as a dry cleaner.",
    "What makes someone trust a precious item here for the very first time.",
  ],
  "dyk": "Did you know we do alterations and repairs too?",
  "dyk_cap": "already true: sleeves, trousers, buttons, even curtains, clients say",
  "ps": "",
 },
 {
  "slug": "the-wandle-sw18",
  "name": "The Wandle", "short": "Wandle",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Whether it&rsquo;s popping in for a cheeky one or going wild at the weekend, this is a great spot",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Morgan and Freddie, thanked by name again and again", "One of the best barmen I&rsquo;ve ever encountered in many many years",
     "Another calls Morgan a legend, always serving with a smile."),
    ("The Sunday roast guests call cracking", "Generous portions, proper gravy, and the beef was done just right",
     "Another calls it a really good roast, with lovely service alongside it."),
    ("The beer garden guests call the best around", "The new outdoor area and menu make this the best spot in Earlsfield by a mile",
     "Another calls it excellent for summer, watching rugby with a pint in hand."),
    ("Welcoming to every kind of regular", "My mum, who is a wheelchair user, really looks forward to coming and enjoys every minute",
     "Another calls the whole team welcoming, making every guest feel comfortable and appreciated."),
  ],
  "router_chips": "[ a Sunday roast ] &nbsp; [ wings ] &nbsp; [ a burger ] &nbsp; [ something else ]",
  "lanes": [
    ("a Sunday roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("wings", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a burger, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: почти все хвалят пивной сад в
  # солнечную погоду; про тихий будний вечер зимой не сказано ничего
  "gap": "So many reviews here praise the beer garden in full sun. What they can&rsquo;t show is what The "
         "Wandle feels like on a quiet Tuesday in January.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What The Wandle feels like on a quiet weekday, beer garden closed for the season.",
    "Which member of the team a guest remembers by name, and why.",
  ],
  "dyk": "Did you know we do Wing Wednesdays?",
  "dyk_cap": "already true: one review calls them a fantastic bargain",
  "ps": "",
 },
 {
  "slug": "daily-cafe-sw18",
  "name": "Daily Cafe", "short": "Daily Cafe",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "A great addition for the local area, and will be my go to coffee stop",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee guests call great, with a smile every time", "Service came with a smile and a great coffee to add",
     "Another was greeted with a smile too, calling the coffee simply great."),
    ("The juice and focaccia guests call incredibly tasty", "I got the Ava Go-Go juice and the Tuna Mayo Focaccia and both were incredibly tasty",
     "The same visit called the staff lovely too, already keen to try more of the menu."),
    ("A caf&eacute; the area was missing, guests say", "So good to have a caf&eacute; in this area! Very much needed",
     "Another says simply: excited to have this in the area."),
    ("Already someone&rsquo;s go-to coffee stop", "Visited on the soft launch day and had a flat white",
     "The same review came back to a great coffee and a smile, calling it a great addition to the area."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ Ava Go-Go juice ] &nbsp; [ a focaccia ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Ava Go-Go juice", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a focaccia, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # честно: место совсем новое (soft launch), отзывов мало, почти все с
  # первых недель. Слепое пятно выведено буквально из ЭТОГО факта, не из
  # формы старой базы отзывов
  "gap": "Every review here is from the opening weeks, most from the soft launch day itself. What they "
         "can&rsquo;t show yet is what regulars will be saying six months from now.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What regulars will be saying about Daily Caf&eacute; in six months, that today&rsquo;s reviews can&rsquo;t yet show.",
    "Whether the Ava Go-Go juice or the Tuna Mayo Focaccia becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know we do fresh juices too?",
  "dyk_cap": "already true: one review calls the Ava Go-Go juice incredibly tasty",
  "ps": "",
 },
 {
  "slug": "belle-amie-sw18",
  "name": "Belle Amie", "short": "Belle Amie",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "It&rsquo;s the kind of caf&eacute; you keep coming back to",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Staff who remember you, five years running", "Over five years, and it still feels like a place you want to start your day in",
     "Another says Anil was very kind to them, and the team somehow remembers people."),
    ("The coffee guests call the best in Earlsfield", "After extensive research, without doubt the best coffee in Earlsfield",
     "Another calls it the best coffee in SW London."),
    ("The Veg Stack guests call a must", "We kept on coming back three days in a row. Once you&rsquo;re there, Veg Stack is a must!",
     "Another calls the toasties even more delicious than the coffee."),
    ("Patient and warm, even with little ones in tow", "Allowed me to wait without pressure of ordering, child friendly with a cosy part at the back",
     "Another says the babycino comes with marshmallows, extra points from their little one."),
  ],
  "router_chips": "[ the Veg Stack ] &nbsp; [ a toastie ] &nbsp; [ a flat white ] &nbsp; [ something else ]",
  "lanes": [
    ("the Veg Stack", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a toastie", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a flat white, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многолетние постоянники, которых
  # помнят по имени и заказу; каково прийти в первый раз, пока тебя ещё не
  # знают, не сказано нигде
  "gap": "So many reviews here are from years-long regulars, remembered by name and order. What they "
         "can&rsquo;t show is what a first visit feels like, before the team knows your name.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a first visit feels like, before the team knows your name and your order.",
    "Whether the Veg Stack or the toasties become someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know everything is made on site?",
  "dyk_cap": "already true: fresh coffee, food and treats, all made in house",
  "ps": "",
 },
 {
  "slug": "cafe-tamra-sw18",
  "name": "Cafe Tamra Earlsfield", "short": "Cafe Tamra",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best meal we had in the UK",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The Lebanese breakfast guests call a find", "Great engaging staff, brilliant chef and a thoroughly enjoyable Lebanese breakfast",
     "Another calls the avocado, eggs and chorizo amazing, finished with lemon drizzle cake."),
    ("The quesadilla guests call super tasty", "The quesadilla with chorizo was super tasty, the coffee rivalling speciality coffee houses",
     "Another calls it delicious too, with lovely service alongside it."),
    ("Pancakes the kids ask for by name", "Excellent food especially the veggie breakfast, and the kids loved the pancakes",
     "Another calls the queueing system fair, giving everyone a chance to enjoy."),
    ("Small touches, remembered on a busy Saturday", "Thanks for the extra marshmallows, you made my Sunday",
     "Another was looked after with a baby in tow, on a quiet Sunday close to closing."),
  ],
  "router_chips": "[ the Lebanese breakfast ] &nbsp; [ a quesadilla ] &nbsp; [ pancakes ] &nbsp; [ something else ]",
  "lanes": [
    ("the Lebanese breakfast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a quesadilla", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("pancakes, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: несколько отзывов от туристов
  # называют это лучшим приёмом пищи за всю поездку по UK; про будний вторник
  # для соседа с той же улицы не сказано ничего
  "gap": "So many reviews here are from a first visit, sometimes the only stop of a UK trip. What they "
         "can&rsquo;t show is what a Tuesday morning feels like, to someone who lives just up the road.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a quiet Tuesday morning feels like, to someone who lives just up the road.",
    "Whether the quesadilla or the Lebanese breakfast becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know we do halal chicken sausages?",
  "dyk_cap": "already true: one review calls the shawarma delicious too",
  "ps": "",
 },
 {
  "slug": "eclectic-collection-sw18",
  "name": "Delicatessen by The Eclectic Collection", "short": "Eclectic Collection",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "I&rsquo;ve tried everything here and it&rsquo;s perfect and deserves a 100",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Desserts guests travel forty minutes for", "Travelled 40 minutes for their fruit shaped pastries, and I would do it again",
     "Another calls them true works of art, as beautiful as they are delicious."),
    ("Joey and the team, praised by name", "Joey was super helpful when I was indecisive on which patisserie to buy for a friend",
     "Another calls the service a perfect ten out of ten."),
    ("Prices guests call worth every penny", "For the quality and taste, the prices are absolutely justified",
     "Another calls it absolutely worth the price, the ice cream just as good."),
    ("Flavours guests keep coming back to try", "The mango was delicious! Can&rsquo;t wait to come back and try some other ones",
     "Another loved the mango and the coconut, already planning which flavour is next."),
  ],
  "router_chips": "[ a mango dessert ] &nbsp; [ a Dubai chocolate ] &nbsp; [ ice cream ] &nbsp; [ something else ]",
  "lanes": [
    ("a mango dessert", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a Dubai chocolate", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("ice cream, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие проехали далеко ради
  # этого места; про соседа, который проходит мимо каждый день и ещё не
  # зашёл, не сказано ничего
  "gap": "So many reviews here travelled far to find this place. What they can&rsquo;t show is what finally "
         "brings a neighbour in, after walking past it many times.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What finally brings a neighbour in the door, after walking past many times.",
    "Which flavour, mango or Dubai chocolate, a guest would choose if they could only pick one.",
  ],
  "dyk": "Did you know we do ice cream too?",
  "dyk_cap": "already true: one review calls it great, just like the desserts",
  "ps": "",
 },
 {
  "slug": "press-cafe-sw18",
  "name": "Press Cafe", "short": "Press Cafe",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the till",
  "hook": "A delightful local, independent spot in a space that is busy with chains",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Georgia and the team, praised by name", "Knowledgable and passionate here, and bloody good coffee",
     "Another chats to Georgia behind the machine, who answers every question about coffee."),
    ("Small kindnesses guests remember for years", "The barista gave me a ginger shot on the house, such a lovely way to start my birthday",
     "Another got a pumpkin traced in the milk art, just for Halloween."),
    ("The Almond cake guests call to die for", "The Almond cake? Gosh, it&rsquo;s to die for",
     "Another calls the lemon poppy seed muffins exceptional too."),
    ("Real ingredients, and vegan options too", "Love that you use Estate Dairy milk as well, delicious",
     "Another finally found decent vegan options, the chocolate orange pastry delicious."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ an iced americano ] &nbsp; [ the almond cake ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an iced americano", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("the almond cake, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Earlsfield station ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: часто это забежать по пути на
  # станцию; каково на самом деле остаться и посидеть, не сказано нигде
  "gap": "So many reviews here describe a quick pop-in on the way to the station. What they can&rsquo;t "
         "show is what it feels like to actually sit and stay a while.",
  "asks": [
    "Whether a first visit came from walking past Earlsfield station, a friend, or Google.",
    "What it feels like to actually sit and stay a while, not just pop in on the way through.",
    "Whether the almond cake or the lemon poppy seed muffin becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know we&rsquo;re dog friendly?",
  "dyk_cap": "already true: good coffee and pastry, dog friendly too, one review says",
  "ps": "",
 },
 {
  "slug": "cicchetti-wine-sw18",
  "name": "Cicchetti &amp; Wine", "short": "Cicchetti &amp; Wine",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Beautiful little Italian restaurant that has lots of options to try",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The dishes guests call the standout every time", "The meatballs and the clam pasta were the standout dishes",
     "Another calls the arancini huge, and the meatballs excellent too."),
    ("Walls of wine, guests call the coolest bit", "The interior walls are literally racked floor to ceiling with wine, it&rsquo;s super cool",
     "Another calls the atmosphere dark and cosy, wine bottles lining every wall."),
    ("They&rsquo;ll pour until you find the one you love", "They let me try different wines until I found one I liked, which is top service",
     "Another calls the list competitively priced, with a good red wine choice."),
    ("18 months, ten to twenty visits, not one bad one", "Visited ten to twenty times in 18 months, and not one bad experience",
     "Another found a table on New Year&rsquo;s Eve without booking, even at their busiest."),
  ],
  "router_chips": "[ meatballs ] &nbsp; [ clam pasta ] &nbsp; [ arancini ] &nbsp; [ something else ]",
  "lanes": [
    ("meatballs", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("clam pasta", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("arancini, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много отзывов про дни рождения
  # и особые поводы; про обычный будний вторник без повода не сказано ничего
  "gap": "So many reviews here describe a birthday, a celebration, a special night out. What they "
         "can&rsquo;t show is what an ordinary Tuesday dinner here feels like.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What an ordinary Tuesday dinner here feels like, with no occasion at all.",
    "Whether the meatballs or the clam pasta becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know you can book via Instagram?",
  "dyk_cap": "already true: one review says it&rsquo;s the way in when it&rsquo;s busy",
  "ps": "",
 },
 {
  "slug": "phakoon-thai-sw18",
  "name": "Phakoon Thai Kitchen", "short": "Phakoon",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "The best Thai in south London, maybe all of London!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The shrimp donuts guests call life-changing", "Their shrimp donut starters changed my life, they&rsquo;re too yummy!",
     "Another calls the donut prawn cakes amazing, better than anywhere else they&rsquo;ve tried."),
    ("Ae and Matoom, thanked by name again and again", "Special shout out to Ae for her hospitality and brilliant service!",
     "Another was looked after exceptionally well by Matoom, at a table downstairs."),
    ("A taste of Thailand, guests say again and again", "It genuinely felt like enjoying a meal in Thailand",
     "Another calls it a perfect spot when you&rsquo;re missing a taste of home."),
    ("Gluten free guests call particularly careful", "I am coeliac and they were particularly careful, which was amazing",
     "Another recommends the Jungle Curry, fresh, punchy and full of flavour."),
  ],
  "router_chips": "[ shrimp donuts ] &nbsp; [ Tom Yum soup ] &nbsp; [ Jungle Curry ] &nbsp; [ something else ]",
  "lanes": [
    ("shrimp donuts", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Tom Yum soup", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Jungle Curry, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие сравнивают с настоящей
  # поездкой в Таиланд; каково это тому, кто там никогда не был, не сказано
  # ничего
  "gap": "So many reviews here compare it to an actual trip to Thailand. What they can&rsquo;t show is what "
         "it tastes like to someone who&rsquo;s never been.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What it tastes like to someone who&rsquo;s never been to Thailand, with nothing to compare it to.",
    "Whether the shrimp donuts or the Jungle Curry becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know we do takeaway while you wait?",
  "dyk_cap": "already true: one review says it&rsquo;s ready if you&rsquo;d rather not sit in",
  "ps": "",
 },
 {
  "slug": "la-pernella-sw18",
  "name": "La Pernella", "short": "La Pernella",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "A place that looks after you with hearty food and leaves you with a smile",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Elena and Mariano, thanked by name again and again", "Finished with freshly homemade raspberry crostatina, served with a smile from Elena",
     "Another calls Mariano a real Neapolitan, the pizza to prove it."),
    ("The breakfast guests call a hidden gem", "The real hidden gem is in the caf&eacute; style items: omelettes, cooked breakfasts, strong coffee",
     "Another loved the omelette, calling it fantastic alongside their Neapolitan pizza."),
    ("The cheesecake guests call unforgettable", "The cheesecake healed something broken in me",
     "Another calls the raspberry cheesecake a must have, alongside generous pizza toppings."),
    ("The chef who comes out to check on you", "The chef comes out to see how you are doing, like being in a family home",
     "Another calls it hosted by the owner herself, new people and old timers mingling together."),
  ],
  "router_chips": "[ a Neapolitan pizza ] &nbsp; [ a cooked breakfast ] &nbsp; [ raspberry cheesecake ] &nbsp; [ something else ]",
  "lanes": [
    ("a Neapolitan pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cooked breakfast", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("raspberry cheesecake, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: завсегдатаи и старожилы мешаются
  # тут как семья; каково зайти сюда совсем незнакомцем, впервые, не сказано
  # нигде
  "gap": "So many reviews describe old timers and regulars, mingling like family. What a stranger walking "
         "in for the very first time feels like isn&rsquo;t shown anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a stranger walking in for the very first time feels like, among all the regulars.",
    "Whether the breakfast side becomes as loved as the pizza, once more guests know about it.",
  ],
  "dyk": "Did you know we do cooked breakfasts and jacket potatoes too?",
  "dyk_cap": "already true: one review calls it the real hidden gem here",
  "ps": "",
 },
 {
  "slug": "the-nailish-sw18",
  "name": "The Nailish", "short": "The Nailish",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "The most friendly and professional nail salon",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Honey and Taylor, thanked by name again and again", "I&rsquo;ve had my nails done by both Taylor and Honey, and they&rsquo;ve never missed!",
     "Another calls them the best in the business, worth driving from Surrey for."),
    ("Nine years, and still wouldn&rsquo;t trust anyone else", "Nine years, and I honestly wouldn&rsquo;t trust anyone else with my nails",
     "Another has come for six years, and wouldn&rsquo;t go anywhere else either."),
    ("Nails clients say actually last", "The colour always lasts at least 3 weeks on my hands",
     "Another says after three weeks, they still look fantastic."),
    ("Spotless, and every tool freshly sanitised", "All of the equipment comes in sanitised bags too!",
     "Another calls the shop spotlessly clean, everyone super friendly."),
  ],
  "router_chips": "[ a gel manicure ] &nbsp; [ BIAB ] &nbsp; [ a pedicure ] &nbsp; [ something else ]",
  "lanes": [
    ("a gel manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("BIAB", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("a pedicure, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: клиенты по 6, 9 лет верности;
  # каково прийти в первый раз, пока Honey или Taylor ещё не твои мастера,
  # не сказано нигде
  "gap": "So many reviews here are from clients of six years, nine years, more. What a first visit feels "
         "like, before Honey or Taylor becomes yours, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a first visit feels like, before Honey or Taylor becomes a client&rsquo;s regular.",
    "Whether the spray tan or the piercing is known to clients who only think of nails here.",
  ],
  "dyk": "Did you know we do spray tans too?",
  "dyk_cap": "already true: one review calls it the only place they&rsquo;d go for one",
  "ps": "",
 },
 {
  "slug": "amber-glow-sw18",
  "name": "Amber Glow Nails &amp; Beauty", "short": "Amber Glow",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Really pleased with my nails! Great attention to detail, super friendly and lovely shop",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ann and Hanna, thanked by name again and again", "Anne and Hanna are such kind souls! They are so friendly and welcoming",
     "Another says Ann paid attention to detail, and was super lovely too."),
    ("Clients who come back every month", "I come here each month, and they&rsquo;ve always been so kind, helpful, and amazing",
     "Another calls it their favourite nail place in the area, wonderful service every time."),
    ("Small touches clients don&rsquo;t expect", "To my surprise, I was also served a strawberry matcha!",
     "Another calls the spa pedicure so luxurious, worth booking ahead for."),
    ("Holly and the team, pedicures clients recommend", "Such a great pedicure, done by Holly. Would recommend, not too expensive either",
     "Another calls the finish clean, friendly staff, and a really good price."),
  ],
  "router_chips": "[ a gel manicure ] &nbsp; [ a spa pedicure ] &nbsp; [ BIAB ] &nbsp; [ something else ]",
  "lanes": [
    ("a gel manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a spa pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("BIAB, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: часто говорят про сюрприз,
  # неожиданное угощение; про то, что приводит человека сюда до того, как
  # он это узнал, не сказано нигде
  "gap": "So many reviews here describe a surprise, a treat they didn&rsquo;t expect. What first brings "
         "someone through the door, before they know to expect it, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What first brings someone through the door, before they know to expect a treat.",
    "Whether booking ahead is known to clients who only find out once it&rsquo;s already busy.",
  ],
  "dyk": "Did you know weekends are best booked ahead?",
  "dyk_cap": "already true: one review calls the spa pedicure worth the wait",
  "ps": "",
 },
 {
  "slug": "abn-barber-shop-sw18",
  "name": "ABN Barber Shop", "short": "ABN",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "hook": "The best barbers in Earlsfield",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Arthur and the team, thanked by name again and again", "Friendly, fast service, and an expert haircut thanks to Arthur",
     "Another calls it good quality no matter who you have."),
    ("Young clients, treated just like anyone else", "Chatted to a young boy directly, without condescension, just like any other customer",
     "Another always leaves with a haircut exactly as they asked for it."),
    ("Barbers who check in, never pushing their own idea", "Give good suggestions but won&rsquo;t push their ideas more than your own",
     "Another calls the beard trim great, leaving positively presentable."),
    ("Loyal clients, years running", "Great service and very affordable, I have been coming here for years",
     "Another has been coming for years too, always a warm welcome at a good price."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the cut itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: клиенты по 5 лет верности;
  # каково прийти впервые, ещё без своего мастера, не сказано нигде
  "gap": "So many reviews here have been loyal for five years, more. What a first-time client should "
         "expect, before they have a barber of their own, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a first-time client should expect, before they have a barber of their own.",
    "Whether every young client is treated just like any other, the way one review noticed.",
  ],
  "dyk": "Did you know we&rsquo;ve got Sky Sports on?",
  "dyk_cap": "already true: one review says what more does a man need",
  "ps": "",
 },
 {
  "slug": "cayc-joyful-wellness-sw18",
  "name": "CAYC Joyful Wellness", "short": "CAYC",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "Best yoga studio I&rsquo;ve been to in London. By a mile",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Immy, thanked by name again and again", "A warm and welcoming embrace, a space lovingly created by Immy",
     "Another calls Immy&rsquo;s touch and flair all pervading, the teachers excellent too."),
    ("A mill on the river, clients call unbeatable", "Nestled on the Wandle in a delightful mill, with soothing views of the river",
     "Another calls the location unbeatable, cosy in winter and idyllic with the summer breeze."),
    ("Postnatal classes, with your baby in tow", "The post natal classes are such a great idea, as you can bring your baby!",
     "Another brought her daughter to mommy and me Pilates, both got to stretch and move together."),
    ("Tea, cake, and a community that shows up", "The spacious, bright and airy room with blankets and tea",
     "Another calls the sound bath on a Sunday so relaxing, already booking the next one."),
  ],
  "router_chips": "[ vinyasa yoga ] &nbsp; [ mat Pilates ] &nbsp; [ a postnatal class ] &nbsp; [ something else ]",
  "lanes": [
    ("vinyasa yoga", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("mat Pilates", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a postnatal class, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking along the river ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие говорят о принадлежности
  # к сообществу, кто-то уже три года; каково прийти на первый класс, ещё
  # никого не зная, не сказано нигде
  "gap": "So many reviews here talk about feeling part of a community, some for three years and more. "
         "What a first class feels like, walking in knowing nobody yet, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking along the river, a friend, or Google.",
    "What a first class feels like, walking in knowing nobody yet.",
    "Whether hiring the space for a private event is known beyond the regulars who&rsquo;ve already done it.",
  ],
  "dyk": "Did you know you can hire the space for private events?",
  "dyk_cap": "already true: one review celebrated a hen party right here",
  "ps": "",
 },
 {
  "slug": "unfurl-studios-sw18",
  "name": "Unfurl Studios Earlsfield", "short": "Unfurl Studios",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "Best yoga studio in the area and it&rsquo;s not even close",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Carys and Sammy, praised by name again and again", "Both super passionate and knowledgeable teachers",
     "Another calls Holly a great teacher, challenging in the best way."),
    ("Beginners say they never feel intimidated", "First place I plucked up the nerve to do Pilates, and so chuffed I chose this place",
     "Another calls it inclusive, not intimidating, exactly what they desperately needed."),
    ("Window art clients say changes every visit", "The window art changes regularly too, which I adore! Such a nice thing to have on the high street",
     "Another calls the studio itself gorgeous, well kept and peaceful."),
    ("Candlelit yoga, a calm end to the week", "Lovely candlelit yoga with Izzy! Great breathing work and calming candlelit atmosphere",
     "Another calls the community feel real, super friendly and helpful instructors."),
  ],
  "router_chips": "[ mat Pilates ] &nbsp; [ barre ] &nbsp; [ candlelit yoga ] &nbsp; [ something else ]",
  "lanes": [
    ("mat Pilates", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("barre", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("candlelit yoga, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: один отзыв прощается, переезжая
  # из района; про то, что приводит сюда совсем нового человека в районе,
  # не сказано нигде
  "gap": "One review is moving away and will genuinely miss weekly classes here. What makes someone brand "
         "new to the area choose to start, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What makes someone brand new to the area choose to start here, before they know anyone.",
    "Whether the booking app makes the difference for clients juggling a busy week.",
  ],
  "dyk": "Did you know there&rsquo;s free parking right outside on Saturdays?",
  "dyk_cap": "already true: one review parked for free, right opposite the studio",
  "ps": "",
 },
 {
  "slug": "poke-the-bear-sw18",
  "name": "Pok&eacute; The Bear", "short": "Pok&eacute; The Bear",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Just what Wandsworth Town needed!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hamish and the team, thanked by name again and again", "Absolutely delicious. Hamish and the team have done a brilliant job",
     "Another simply calls him a gent, the food fresh every time."),
    ("The tuna bowl guests call perfectly balanced", "The tuna bowl was so tasty and had the perfect ratio of topping to rice to seasoning",
     "Another loved the salmon and yellowfin tuna with spicy mayo, calling it great."),
    ("Coffee guests didn&rsquo;t expect to love this much", "Their coffee is professionally made and the cheapest on the high street",
     "Another calls the coffee fantastic and well priced, alongside lovely smoothies."),
    ("Already someone&rsquo;s new regular spot", "Back twice in 48 hours, very good food and lovely service",
     "Another calls it a real independent, worth supporting from day one."),
  ],
  "router_chips": "[ a poke bowl ] &nbsp; [ chicken teriyaki ] &nbsp; [ a smoothie ] &nbsp; [ something else ]",
  "lanes": [
    ("a poke bowl", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("chicken teriyaki", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a smoothie, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old York Road ] [ a friend ] [ Google ]",
  # честно: место совсем новое, отзывы почти все начинаются с «наконец-то»
  # или «добро пожаловать в район». Слепое пятно выведено из ЭТОГО факта
  "gap": "Every review here is from the first few weeks since opening, most starting with &lsquo;finally&rsquo; "
         "or &lsquo;welcome to the neighbourhood.&rsquo; What they can&rsquo;t show yet is what regulars will "
         "be saying by the spring.",
  "asks": [
    "Whether a first visit came from walking down Old York Road, a friend, or Google.",
    "What regulars will be saying about Pok&eacute; The Bear by the spring, that today&rsquo;s reviews can&rsquo;t yet show.",
    "Whether the coffee or the poke bowls becomes someone&rsquo;s daily habit.",
  ],
  "dyk": "Did you know we have two tables out front?",
  "dyk_cap": "already true: one review saves them for a sunny lunch",
  "ps": "",
 },
 {
  "slug": "viet-town-sw18",
  "name": "Viet Town", "short": "Viet Town",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "A family run restaurant in the SW, great value, and great quality food",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Singha on tap, guests call unbeatable", "Who can beat chilled Singha on tap and the feel is rustic and charming",
     "The same visit calls the value for money unbeatable, can&rsquo;t fault the place."),
    ("The pad thai guests say every week", "The pad thai will be in my belly every week",
     "Another calls it the best pho in London, everything always amazing."),
    ("Outdoors, with freebies and a warm blanket", "We got chocolate egg freebies and a warm blanket as we were outdoors",
     "Another was seated quickly on a busy Friday, even as a walk-in."),
    ("Regulars, celebrating birthdays and everything between", "I&rsquo;ve lived in the area for a few years and I&rsquo;m gutted I&rsquo;ve not visited sooner",
     "Another celebrated a birthday here, calling the owner wonderful."),
  ],
  "router_chips": "[ pad thai ] &nbsp; [ pho ] &nbsp; [ spring rolls ] &nbsp; [ something else ]",
  "lanes": [
    ("pad thai", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("pho", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("spring rolls, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old York Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: много отзывов про дни рождения
  # и особые визиты; про обычный будний вторник без повода не сказано ничего
  "gap": "So many reviews here describe a birthday, a first visit after years nearby, a special night. "
         "What an ordinary Tuesday takeaway feels like isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Old York Road, a friend, or Google.",
    "What an ordinary Tuesday takeaway feels like, with no occasion at all.",
    "Whether the lunch deal is known to guests who only think of Viet Town for dinner.",
  ],
  "dyk": "Did you know we do an &pound;11 lunch deal?",
  "dyk_cap": "already true: one review calls it who doesn&rsquo;t love that",
  "ps": "",
 },
 {
  "slug": "urban-baristas-sw18",
  "name": "Urban Baristas", "short": "Urban Baristas",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Such a gem of a place! Brilliant coffees, tasty treats and stellar staff",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Abdu, thanked by name again and again", "Always make an effort to come in when Abdu is working, he makes the best iced matchas",
     "Another calls him great, and loves what a playlist he plays."),
    ("Zuzanna, Elliot and the team, praised by name", "A lovely oat cappuccino made by Zuzanna, you can tell they have a real passion for coffee",
     "Another names Abdu, Sage and Elliot, calling the whole team friendly and quick."),
    ("Beans roasted right here, guests didn&rsquo;t expect", "Apparently they roast their own beans, which is a win in my books",
     "Another calls it the best coffee in Wandsworth, superb pastries too."),
    ("A place that shows up for the neighbourhood", "Buying coffees for my whole team every day for two weeks, whilst painting the mural around the corner",
     "Another calls it less of a business and more of a community."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ an oat cappuccino ] &nbsp; [ a smoothie ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an oat cappuccino", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a smoothie, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old York Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие подгадывают визит под
  # смену конкретного бариста; что замечает гость, который ещё не знает
  # ничьих имён, не сказано нигде
  "gap": "So many reviews here plan their visit around one barista&rsquo;s shift. What a first-time guest, "
         "who doesn&rsquo;t know anyone&rsquo;s name yet, notices first isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Old York Road, a friend, or Google.",
    "What a first-time guest, who doesn&rsquo;t know anyone&rsquo;s name yet, notices first.",
    "Whether the roast-your-own beans becomes the reason someone starts coming back.",
  ],
  "dyk": "Did you know we do vegan cakes too?",
  "dyk_cap": "already true: one review loved the vegan cake, and the bright, airy vibe",
  "ps": "",
 },
 {
  "slug": "morocco-bound-sw18",
  "name": "Morocco Bound Bookshop", "short": "Morocco Bound",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Best community space ever, and best indie bookshop too",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Buy a book, guests say the coffee&rsquo;s on them", "The first time, I bought a book and got a free coffee!",
     "Another calls it a warm space to meet over coffee, surrounded by interestingly curated books."),
    ("Sweet treats guests didn&rsquo;t expect to find here", "Delicious sweet treats from Serena aka Paulena&rsquo;s bakery",
     "Another calls the coffee excellent, exactly what Wandsworth had been crying out for."),
    ("Music nights guests keep coming back for", "They do music and poetry events in the evenings. London needs more places like this",
     "Another loved a music showcase by OnDa Beat, calling the whole shop gorgeous."),
    ("Welcoming to everyone, dogs included", "Great vibe, awesome curated shop, queer friendly, new fave book shop!",
     "Another calls it a hidden gem, dog friendly too, perfect for chilling with friends."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a craft beer ] &nbsp; [ a book ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a craft beer", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a book, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ wandering through New Acres ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: многие набрели на это место
  # случайно, в новой части района; что человек ожидает, ещё не зная, что
  # это книжный, бар и площадка сразу, не сказано нигде
  "gap": "So many reviews describe stumbling on this by accident. What someone expects, before they know "
         "it&rsquo;s a bookshop, a bar, and a venue all at once, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from wandering through New Acres, a friend, or Google.",
    "What someone expects, before they know it&rsquo;s a bookshop, a bar, and a venue all at once.",
    "Whether the free coffee with a book is known to guests who&rsquo;ve only come for a drink.",
  ],
  "dyk": "Did you know we do chai too?",
  "dyk_cap": "already true: one review calls it amazing, alongside lovely music",
  "ps": "",
 },
 {
  "slug": "the-alma-sw18",
  "name": "The Alma", "short": "The Alma",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "One of my favourite spots in Wandsworth, always a great, lively atmosphere",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Richard, Sona and Ella, thanked by name again and again", "Big thanks to Richard, who was genuinely friendly, attentive and made us feel really welcome",
     "Another calls Ella a star, and a third simply: Richard &amp; Sona provided great service."),
    ("The Sunday roast guests call one of the best in London", "Wonderful, crispy, oven roasted veg and fabulous gravy with gigantic yorkshire puds",
     "Another calls the Jacob&rsquo;s ladder beef ribs roast for two awesome."),
    ("Penny and the door team, thanked by name too", "Super friendly security, shout out to Penny who really helped me out",
     "Another calls security lovely and very welcoming, from the moment they arrived."),
    ("Accommodating, dogs and dietary needs included", "Accommodated us and the dogs on a same day booking with smooth service throughout",
     "Another was so well accommodated as a GF guest, huge portions too."),
  ],
  "router_chips": "[ a Sunday roast ] &nbsp; [ Jacob&rsquo;s ladder ribs ] &nbsp; [ fish and chips ] &nbsp; [ something else ]",
  "lanes": [
    ("a Sunday roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Jacob&rsquo;s ladder ribs", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("fish and chips, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old York Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: огромный список имён сотрудников
  # по отдельности — Richard, Sona, Ella, Penny и другие; что связывает всю
  # команду от кухни до двери, не сказано нигде
  "gap": "So many reviews here name a different server, Richard, Sona, Ella, Penny among them. What ties "
         "the whole team together, from the kitchen to the door, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Old York Road, a friend, or Google.",
    "What ties the whole team together, from the kitchen to the door.",
    "Whether the white sangria becomes someone&rsquo;s new Sunday order.",
  ],
  "dyk": "Did you know we do a white sangria?",
  "dyk_cap": "already true: one review recommends it alongside Sunday lunch",
  "ps": "",
 },
 {
  "slug": "lockdown-bakehouse-sw18",
  "name": "Lockdown Bakehouse", "short": "Lockdown Bakehouse",
  "kicker": "wandsworth town sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "Probably the best breakfast my partner and I have ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The sourdough guests call the very best", "The seeded sourdough is excellent, superb crust and crumb",
     "Another calls the weekly sourdough beautiful, best priced in London too."),
    ("Lamingtons guests call simply the best", "A five-star lamington. My god.",
     "Another ranks the lamingtons, cinnamon buns and pastries with the very best."),
    ("The Aussie breakfast guests call the real deal", "The real deal! If you&rsquo;re looking for a proper quality breakfast, get down here",
     "Another calls the Aussie veggie absolutely epic, really top quality."),
    ("Affordable, with a sunny spot to sit", "Thank you for keeping coffee affordable",
     "Another calls the outside seating great on a nice day, catching the sun."),
  ],
  "router_chips": "[ sourdough toast ] &nbsp; [ a lamington ] &nbsp; [ an Aussie breakfast ] &nbsp; [ something else ]",
  "lanes": [
    ("sourdough toast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a lamington", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("an Aussie breakfast, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Ferrier Street ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: советуют приходить пораньше за
  # лучшим; каково зайти в тихий будний день, не сказано нигде
  "gap": "So many reviews say to get there early for the best of the menu. What a quieter weekday visit "
         "feels like isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Ferrier Street, a friend, or Google.",
    "What a quieter weekday visit feels like, away from the weekend rush.",
    "Whether the pastrami toastie is known to guests who only think of the bakery side.",
  ],
  "dyk": "Did you know we do a pastrami toastie?",
  "dyk_cap": "already true: one review says get there early, it&rsquo;s that good",
  "ps": "",
 },
 {
  "slug": "well-kneaded-sw18",
  "name": "Well Kneaded Earlsfield", "short": "Well Kneaded",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "hook": "I used to live in Italy, and this kind of pizza is spectacular",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Patrick and Chef Danielle, thanked by name again and again", "Very tasty pizzas! Our server, Patrick, was very helpful and kind throughout",
     "Another calls Chef Danielle&rsquo;s pizzas freshly made and delicious."),
    ("A pizza slide, straight from the window to the garden", "Hot, fresh pizzas delivered straight to the garden via a special pizza slide",
     "Another calls the secret garden a winner, a definite highlight of the night."),
    ("Training young people, a business guests love supporting", "They run a training scheme for young people, exactly what hospitality needs",
     "Another calls it a social enterprise, rooted in its local community."),
    ("Birthdays, hen dos and weddings, all hosted here", "We hired Well Kneaded for our wedding catering and couldn&rsquo;t have made a better choice",
     "Another booked a hen-do pizza-making class, calling the staff incredible."),
  ],
  "router_chips": "[ a pizza ] &nbsp; [ garlic bread ] &nbsp; [ a pizza-making class ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("garlic bread", "What decided it today: the dish itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a pizza-making class, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: свадьбы, дни рождения, хоровые
  # вечеринки бронируют заранее; каково зайти в обычный вторник в одиночку
  # за куском, не сказано нигде
  "gap": "So many reviews here describe a wedding, a birthday, a choir social booked in advance. What an "
         "ordinary Tuesday, walking in solo for a slice, feels like isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What an ordinary Tuesday, walking in solo for a slice, feels like.",
    "Whether the pizza-making class is known to guests who only think of Well Kneaded for dinner.",
  ],
  "dyk": "Did you know we do halal alternatives too?",
  "dyk_cap": "already true: one review says even the fussiest kids were catered for",
  "ps": "",
 },
 {
  "slug": "earlsfield-grocer-sw18",
  "name": "Earlsfield Grocer", "short": "Earlsfield Grocer",
  "kicker": "earlsfield sw18",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "This place feels like your favourite grocer&rsquo;s favourite grocer",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Matt and the family, thanked by name again and again", "The owners are genuinely lovely and made us feel so welcome",
     "Another calls them an exceptionally warm and friendly family team."),
    ("Homemade Thai Ketchup guests stock up on", "The highlight is their homemade Thai Ketchup! I plan to stock up the next time we go",
     "Another relies on their frozen Thai meals, made fresh by them, for easy dinners."),
    ("Pistachio ice cream guests call the best they&rsquo;ve had", "Honestly think it&rsquo;s the best ice cream I&rsquo;ve ever had. The pistachio especially wowowow!",
     "Another simply calls it the best ice cream in the area."),
    ("Help picking ingredients, down to the sauce", "The guy showed us what to buy, including a premade sauce, and gave us recommendations too",
     "Another calls the bacon rolls the best ever, soft and perfectly done."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ ice cream ] &nbsp; [ Thai Ketchup ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("ice cream", "What decided it today: the item itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("Thai Ketchup, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Garratt Lane ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: почти все хвалят кофе как лучший
  # в Эрлсфилде; про тайскую бакалею и мороженое рядом упоминают немногие
  "gap": "So many reviews call this the best coffee in Earlsfield. Fewer mention it&rsquo;s also a Thai "
         "grocer and ice cream stop. What a coffee-only regular hasn&rsquo;t tried yet isn&rsquo;t said "
         "anywhere.",
  "asks": [
    "Whether a first visit came from walking down Garratt Lane, a friend, or Google.",
    "What a coffee-only regular hasn&rsquo;t tried yet, from the Thai grocer side.",
    "Whether the pistachio ice cream becomes someone&rsquo;s go-to, once they know it&rsquo;s there.",
  ],
  "dyk": "Did you know we use paper lids to cut down on plastic?",
  "dyk_cap": "already true: one review noticed, and called it out",
  "ps": "",
 },
 {
  "slug": "parkside-gym-sw18",
  "name": "Park Side Gym / CrossFit Earlsfield", "short": "Park Side Gym",
  "kicker": "earlsfield sw18",
  "guests": "clients", "guest": "client",
  "card_place": "at the front desk",
  "q1": "Which class did you take today?",
  "hook": "Hands down the best gym I&rsquo;ve ever been to",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The Sunday run club, clients call the best kind of morning", "A fun run club every Sunday morning, a run followed by a coffee",
     "Another calls Dan super friendly and approachable, the whole gang sociable."),
    ("Growth clients say goes well beyond fitness", "It&rsquo;s honestly changed my life. The biggest growth has been as a human being",
     "Another&rsquo;s biggest regret is not joining sooner, after years in commercial gyms."),
    ("Welcoming at 73, and at your very first class", "At the age of 73 I was a little apprehensive, but I couldn&rsquo;t have been made to feel more welcome",
     "Another says never to feel intimidated, coaches break down every movement to scale."),
    ("Right on the park, water bowl out for the dogs", "A great location right on the park with floor to ceiling windows",
     "Another says thank you for always leaving a water bowl out for the dogs."),
  ],
  "router_chips": "[ a CrossFit class ] &nbsp; [ the Sunday run club ] &nbsp; [ open gym ] &nbsp; [ something else ]",
  "lanes": [
    ("a CrossFit class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("the Sunday run club", "What decided it today: the coach, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("open gym, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Knaresborough Drive ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: годы трансформации, три года,
  # четыре года и больше; каково на первом занятии тому, кто никогда не
  # пробовал CrossFit, не сказано нигде
  "gap": "So many reviews here describe years of transformation, three years, four years and more. What "
         "the very first class feels like, for someone who&rsquo;s never tried CrossFit, isn&rsquo;t said "
         "anywhere.",
  "asks": [
    "Whether a first visit came from walking down Knaresborough Drive, a friend, or Google.",
    "What the very first class feels like, for someone who&rsquo;s never tried CrossFit.",
    "Whether open gym sessions are known to clients who only come to scheduled classes.",
  ],
  "dyk": "Did you know we run open gym sessions too?",
  "dyk_cap": "already true: one review uses it to work on specific skills",
  "ps": "",
 },
 {
  "slug": "nomu-coffee-chiswick-w4",
  "name": "Nomu Coffee", "short": "Nomu Coffee",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "What a fantastic addition next to Chiswick Park Station!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Right by the station, exactly what the area was missing", "It was so needed, as there really wasn&rsquo;t anywhere nearby to grab a good coffee or something fresh to eat",
     "The same review calls the caf&eacute; spotless, the staff genuinely friendly and welcoming, the coffee and fresh focaccias excellent."),
    ("The salami and brie focaccia, called simply delicious", "Wonderful coffee, and the salami and brie focaccia is delicious",
     "Richard Pennington, five reviews in, keeps it short and sweet."),
    ("A flat white guests call smooth, in a room built to match", "Ordered a flat white and really enjoyed it. The coffee was smooth and tasted great",
     "The same review calls the interior bright, nicely decorated and very comfortable to sit in."),
    ("An ube matcha latte guests haven&rsquo;t seen anywhere else", "The ube matcha ice latte looks pretty with the green and purple colours and tastes delicious",
     "Rimi Solloway, a Local Guide with 51 reviews, hadn&rsquo;t seen it anywhere else."),
  ],
  "router_chips": "[ a flat white ] &nbsp; [ an ube matcha latte ] &nbsp; [ a focaccia ] &nbsp; [ something else ]",
  "lanes": [
    ("a flat white", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an ube matcha latte", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a focaccia, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking out of Chiswick Park Station ] [ a friend ] [ Google ]",
  # честно: место совсем новое (все отзывы за последний месяц), слепое пятно
  # выведено буквально из этого факта, не из формы старой базы отзывов
  "gap": "Every review here is from the past month, all from the weeks after opening. What regulars will be "
         "saying about Nomu six months from now isn&rsquo;t said yet.",
  "asks": [
    "Whether a first visit came from walking out of Chiswick Park Station, a friend, or Google.",
    "What regulars will be saying about Nomu Coffee in six months, that today&rsquo;s reviews can&rsquo;t yet show.",
    "Whether the ube matcha ice latte or the salami and brie focaccia becomes someone&rsquo;s regular order.",
  ],
  "dyk": "Did you know we&rsquo;re one of the quietest spots by the station?",
  "dyk_cap": "already true: one review notes it&rsquo;s quiet, easy to talk, no wait at all",
  "ps": "",
 },
 {
  "slug": "byc-hot-yoga-chiswick-w4",
  "name": "BYC Hot Yoga", "short": "BYC Hot Yoga",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "Best Yoga studio in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Kat, thanked by name again and again", "Kat made me feel so welcome and supported me",
     "Jiang Lillian gives a special thank you to Kat too, incredibly kind and full of care."),
    ("The view over Turnham Green, called the best in London", "Big bright studio with views across Turnham Green",
     "Another calls it possibly the most beautiful view of any London yoga studio, with a real community feel."),
    ("Made to feel at ease, even on the very first class", "The staff and instructors are so friendly and welcoming, making you feel at ease even as a beginner",
     "Sal Fasone, on their first class too, couldn&rsquo;t have asked for a better teacher, and calls Kat super helpful."),
    ("Daniel&rsquo;s classes, called the best guests have ever been to", "Daniel&rsquo;s classes on Mondays and Tuesdays are the best yoga classes I have ever been to",
     "Another calls hot Pilates with Barbara a vibe, super welcoming with options for every level."),
  ],
  "router_chips": "[ a hot yoga class ] &nbsp; [ yoga sculpt ] &nbsp; [ hot Pilates ] &nbsp; [ something else ]",
  "lanes": [
    ("a hot yoga class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("yoga sculpt or hot Pilates", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ the Intro offer ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: постоянники возвращаются к конкретному
  # имени (Kat, Daniel, Barbara, Fed); что видит новичок на первом классе,
  # который ещё никого не знает по имени, не сказано нигде
  "gap": "So many reviews here come back for one teacher by name, Kat, Daniel, Barbara, Fed. What a first-time "
         "client, who doesn&rsquo;t know anyone&rsquo;s name yet, notices on their very first class isn&rsquo;t "
         "said anywhere.",
  "asks": [
    "Whether a first visit came from the Intro offer, a friend, or Google.",
    "What a first-time client, who doesn&rsquo;t know any teacher&rsquo;s name yet, notices on their very first class.",
    "Whether yoga sculpt or hot Pilates becomes someone&rsquo;s second regular class, alongside hot yoga.",
  ],
  "dyk": "Did you know we run 3-hour Yindulgence sessions too?",
  "dyk_cap": "already true: one review calls it a gift for both body and mind, three hours of self-focus",
  "ps": "",
 },
 {
  "slug": "ten-health-fitness-chiswick-w4",
  "name": "Ten Health &amp; Fitness Chiswick", "short": "Ten Health &amp; Fitness",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "It&rsquo;s a great, welcoming club. The staff really care about you",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sam, the physio praised by name again and again", "Sam Rule - Physio at TEN Chiswick is fantastic - very knowledgeable and approachable",
     "Felix Reed calls her recovery programme results he can feel, see and prove with data, helping him feel confident doing sport again."),
    ("Reformer Pilates, clients say changed how they move", "I started my Reformer Pilates journey with this studio a year and a half ago, and I couldn&rsquo;t have imagined it would completely change my relationship with sport",
     "Maya Hristova gives special thanks to Samantha Rule, Rachel Eban and Weronika Nowaczynska, who take care that clients understand every move."),
    ("Joana, praised for her care again and again", "Joana is extremely knowledgeable and has given me treatment that is second to none",
     "Paul Rushton calls her very patient, working with him to find a set of exercises that worked."),
    ("Classes clients call never repetitive, at every level", "I love these classes- always something different so it doesn&rsquo;t feel repetitive",
     "Joey calls the range brilliant, with clear progression levels from Beginner up, and the equipment always pristine."),
  ],
  "router_chips": "[ a pilates class ] &nbsp; [ a physio session ] &nbsp; [ a sports massage ] &nbsp; [ something else ]",
  "lanes": [
    ("a pilates class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a physio session", "What decided it today: the therapist, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a sports massage, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Barley Mow Passage ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: отзывы делятся на две группы, пилатес и
  # физио/массаж, почти не пересекаясь; знают ли клиенты одной стороны про
  # другую, не сказано нигде
  "gap": "Reviews here split neatly in two, pilates and reformer on one side, physio and massage on the other. "
         "Whether clients on one side know what the other offers isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Barley Mow Passage, a friend, or Google.",
    "Whether pilates clients know about the physio and massage side, and physio clients know about the classes.",
    "What a complete beginner worries about before their first class.",
  ],
  "dyk": "Did you know Sam works with teens and kids too, not just adults?",
  "dyk_cap": "already true: one review calls her approachable with adults, teens and kids alike",
  "ps": "",
 },
 {
  "slug": "the-proud-project-chiswick-w4",
  "name": "The Proud Project", "short": "The Proud Project",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "The Proud Project is absolutely incredible",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Marine, thanked by name for total calm", "After her classes I feel fit and relaxed, my mind is in completely serene space",
     "Another guest calls her small classes full of attention, giving exactly what they were looking for."),
    ("Joao Pina, named as a reason to come back", "Great layout and great classes. Love Joao Pina!",
     "Another calls the studio a fabulous community, with a wide range of disciplines to try."),
    ("A class first-timers call good fun, and humbling", "great class, good fun, and humbling",
     "Alex Douglas brought two pilates first-timers along to Emelie&rsquo;s reformer class, thanking her for just the right amount of push."),
    ("Amber, praised the moment class ends", "Having just had the most epic strength class with Amber today, I just had to write a review",
     "Another welcomes the chance to bring a baby along too, to the baby mat Pilates classes."),
  ],
  "router_chips": "[ a reformer class ] &nbsp; [ a barre class ] &nbsp; [ a yoga class ] &nbsp; [ something else ]",
  "lanes": [
    ("a reformer class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a barre class", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a yoga class, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: baby-Pilates и полотенца/душевые упомянуты
  # мельком, у одного отзыва каждое; выбирают ли из-за этого место, не
  # сказано нигде
  "gap": "Reviews here mention baby mat Pilates, and showers and towels on hand, almost in passing. Whether "
         "that&rsquo;s ever the reason someone chooses Proud over another studio isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "Whether baby mat Pilates, or the showers and towels on hand, is ever the reason someone chooses Proud.",
    "What a first-time client, who doesn&rsquo;t know any teacher&rsquo;s name yet, notices on their very first class.",
  ],
  "dyk": "Did you know we run baby mat Pilates classes too?",
  "dyk_cap": "already true: one review brings their baby along to class",
  "ps": "",
 },
 {
  "slug": "studio-17-chiswick-w4",
  "name": "Studio 17", "short": "Studio 17",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "I feel a foot taller after every session",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Lysta, trusted through pregnancies, surgery and more", "I&rsquo;ve worked with Lysta for 15+ years through pregnancies, menopause and more",
     "Antonia Woodgate returned to her classes after major surgery, calling Lysta&rsquo;s help with rehabilitation, physically and mentally, invaluable."),
    ("Graeme, and Saturday mornings set to vinyl", "Reformer plus rock &amp; roll are a great way to start the week",
     "Rowena Ironside has been a client since 2016, and says other music is always on hand from Graeme&rsquo;s extensive vinyl collection."),
    ("Patricia, clients call exactly the right level", "Patricia is a fantastic Pilates teacher - very knowledgeable, gives clear instructions and pitches the exercises at exactly the right level",
     "Henrietta Petter looks forward to her lessons with Patricia every week, feeling her strength improve."),
    ("Elaine, superb from the very first class", "Elaine the instructor was superb. I feel a foot taller after every session",
     "Jean Walkin gives a big thank you to Elaine too, for such a lovely, encouraging instructor in a very safe environment."),
  ],
  "router_chips": "[ a reformer class ] &nbsp; [ a 1:1 session ] &nbsp; [ mat Pilates ] &nbsp; [ something else ]",
  "lanes": [
    ("a reformer class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a 1:1 session", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("mat Pilates, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: кафе на месте упомянуто у одного отзыва, почти
  # мельком; знают ли о нём остальные клиенты, не сказано нигде
  "gap": "One review mentions a caf&eacute; on site, serving coffee and cakes, almost in passing. Whether other "
         "clients know it&rsquo;s there isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "Whether other clients know there&rsquo;s a caf&eacute; on site, serving coffee and cakes.",
    "What a first-time client, who doesn&rsquo;t know any teacher&rsquo;s name yet, notices on their very first class.",
  ],
  "dyk": "Did you know we have a caf&eacute; on site too?",
  "dyk_cap": "already true: one review calls it a fab caf&eacute; serving yummy coffee and cakes",
  "ps": "",
 },
 {
  "slug": "moreyoga-stamford-brook-w6",
  "name": "MoreYoga Stamford Brook", "short": "MoreYoga",
  "kicker": "hammersmith w6",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "My absolute favourite of the MoreYoga Studios I&rsquo;ve taken classes at",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Norinda, praised by name again and again", "Norinda&rsquo;s class and teaching style was so well energised, positive and guided",
     "Luma Manina calls the whole chain lovely, and often comes to classes with Norinda, Saskia and many other wonderful teachers here."),
    ("Chris, a reason midday classes fill up", "Chris is a great teacher",
     "Arianna Lucifora names Chris Callista Metchai and Indu among the studio&rsquo;s amazing teachers, after a year of practising here."),
    ("Birdsong at the back, guests call their favourite", "A lovely space away from the street, with peaceful outlook at the back and birdsong when the back door is open during summer months",
     "The same review calls it her absolute favourite of every MoreYoga studio she&rsquo;s tried, across South and West London."),
    ("Scarlett, a perfect match for calm and strength", "I found my perfect match with Scarlett",
     "Oksana Abdukadyrova calls her a great balance of harmony, strength and meditation, after trying several different instructors."),
  ],
  "router_chips": "[ a vinyasa class ] &nbsp; [ Dharma ] &nbsp; [ sound meditation ] &nbsp; [ something else ]",
  "lanes": [
    ("a vinyasa class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("Dharma", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("sound meditation, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ the &pound;1 intro offer ] [ a friend ] [ the app ]",
  # честно из ФОРМЫ отзывов: очень многие сравнивают эту студию с другими
  # MoreYoga по Лондону; что именно делает ИМЕННО эту студию своей, не
  # сказано нигде
  "gap": "So many reviews here compare this room to other MoreYoga studios across London. What actually turns a "
         "drop-in at Stamford Brook into someone&rsquo;s local isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from the &pound;1 intro offer, a friend, or the app.",
    "What actually turns a drop-in here into someone&rsquo;s local studio, over any other MoreYoga room.",
    "Whether Dharma or sound meditation becomes someone&rsquo;s regular class, alongside vinyasa.",
  ],
  "dyk": "Did you know we run a Sunday sound meditation too?",
  "dyk_cap": "already true: one review calls it their personal favourite",
  "ps": "",
 },
 {
  "slug": "hogarth-health-club-chiswick-w4",
  "name": "The Hogarth Health Club", "short": "The Hogarth",
  "kicker": "chiswick w4",
  "guests": "members", "guest": "member",
  "card_place": "at reception",
  # клуб с гимом, бассейном, теннисом, спа и кафе &mdash; визиты слишком
  # разные для «What did you have today»
  "q1": "What brought you here today?",
  "hook": "It&rsquo;s not just a gym or a health club, it&rsquo;s a wonderful community",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Jo, thanked by name for a warm welcome", "many thanks to Jo for being so welcoming and creating such a great atmosphere in a beautiful setting",
     "Alexandra Cardone visited with the amazing Jo too, and knew instantly this was the club for her, after years of trying others in Richmond."),
    ("A second home, called that again and again", "Hogarth really feels like a second home to me",
     "Another calls it a second home too, working, eating, exercising, socialising and swimming here all week and all year long."),
    ("Asta, praised the moment help is needed", "Asta was most helpful today",
     "Damjan Stojanovic calls the whole team kind and knowledgeable, saying the club really feels like a club."),
    ("The go-to for a party, members say", "The Hogarth is a wonderful club, and the ideal venue for any party or event you want to celebrate",
     "Aunia Grogan had the team host her birthday party, and says they anticipated every request, making the evening stress free."),
  ],
  "router_chips": "[ the gym ] &nbsp; [ the pool ] &nbsp; [ the spa ] &nbsp; [ something else ]",
  "lanes": [
    ("the gym", "Would you come back for the same, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the pool", "What decided it today: the facility itself, the price, or someone&rsquo;s word?",
     "[ I always come here ] [ someone told me ] [ it looked good ]"),
    ("the spa, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Airedale Avenue ] [ a friend ] [ Google ]",
  # слепое пятно из ФОРМЫ отзывов: гости приходят за гимом, спа, теннисом
  # или на мероприятие, отзывы почти не пересекаются между собой
  "gap": "Reviews here come from gym members, spa clients, tennis players and party guests, almost never "
         "overlapping. Whether a member who joined for the gym knows what else is here isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Airedale Avenue, a friend, or Google.",
    "Whether a member who joined for the gym knows about the pool, spa, tennis or events.",
    "What a first-time visitor, who&rsquo;s never been part of a club like this, notices on their very first visit.",
  ],
  "dyk": "Did you know we host private parties and events too?",
  "dyk_cap": "already true: one review calls it the ideal venue for any party or event",
  "ps": "",
 },
 {
  "slug": "frame-hammersmith-w6",
  "name": "FRAME Hammersmith", "short": "FRAME",
  "kicker": "hammersmith w6",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "This is the best place to workout if you like classes",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Tara, the area&rsquo;s best postnatal class, guests say", "It&rsquo;s by far the best postnatal fitness class in the area. Tara the instructor is a great professional, specialized and trained",
     "Thushara Amendra says Tara brings great energy to the classes, and careful guidance to make sure every move is done correctly."),
    ("Jason, an all-time favourite yoga instructor", "Jason is genuinely one of my all time favourite yoga instructors",
     "Heli Wang calls Sunday mornings with Lucia the best yoga class, alongside clean showers and friendly vibes."),
    ("Charlie, the manager, an incredibly kind soul", "Charlie, the manager, is an incredibly kind soul who supports every query",
     "Another calls the whole team amazing, always smiling, one of the best environments to train safely."),
    ("Tierney&rsquo;s Reformer classes, called a must", "Tierney&rsquo;s Reformer classes are a must; she&rsquo;s very professional and friendly",
     "The same review left feeling stretched, strong and relaxed, already planning to come back for more."),
  ],
  "router_chips": "[ a reformer class ] &nbsp; [ a postnatal class ] &nbsp; [ a yoga class ] &nbsp; [ something else ]",
  "lanes": [
    ("a reformer class", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("a postnatal class", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a yoga class, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Livat ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: полотенца, шампунь, даже запасная резинка для
  # волос упомянуты мельком в нескольких отзывах, не как главная причина
  "gap": "Towels, shampoo, even a spare hair tie, mentioned almost as an aside in more than one review. Whether "
         "that&rsquo;s ever the reason someone chooses Frame over another studio isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Livat, a friend, or Google.",
    "Whether the towels, shampoo and other small extras are ever the reason someone chooses Frame.",
    "What a first-time client, who&rsquo;s never quite enjoyed working out before, notices on their very first class.",
  ],
  "dyk": "Did you know we provide towels and shampoo too?",
  "dyk_cap": "already true: one review calls it even a hair tie when you forget yours",
  "ps": "",
 },
 {
  "slug": "temple-lodge-club-w6",
  "name": "Temple Lodge Club", "short": "Temple Lodge",
  "kicker": "hammersmith w6",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  # B&amp;B, не ресторан: вопрос 1 переопределён под сам визит, как у Seraphine
  "q1": "What best describes your stay?",
  "hook": "Superb, an absolute gem",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A hidden oasis, guests call magical", "This place is beyond beautiful and magical. The garden in the back looks like it came out of a fairytale, just like the room",
     "Sarah Sheehan calls it a marvellous, astonishingly tranquil oasis, almost under the Hammersmith flyover, and you would never guess."),
    ("Breakfast, vegetarian and full of choice", "They provide a great vegetarian option breakfast, there is a great selection of fruits, cereals, bread",
     "Simon Kerr calls the organic breakfast delicious too, in a spacious room right in the garden."),
    ("Steps from the Apollo, and the Tube", "I stayed here for a night when seeing a show at Eventim Apollo which is about 40 steps away. Hammersmith Underground station is about another 40 steps away so very convenient location",
     "Kirsty Humphries stayed with her 11 year old for a concert there too, calling the room spacious and very peaceful for London."),
    ("Excellent value, guests keep saying", "Very decent for the price. Comfy bed and great location",
     "Susan Sandover calls it great value with well-appointed rooms, and a tranquil oasis in the centre of London."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ breakfast ] &nbsp; [ the garden ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("the garden, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # честно из ФОРМЫ отзывов: место снова и снова называют «скрытой
  # жемчужиной», и часть отзывов &mdash; на итальянском, португальском,
  # французском, немецком (перевод виден, оригинал не привожу дословно)
  "gap": "So many reviews call this a hidden gem, tucked away under the flyover. What makes a first-time guest "
         "search it out, rather than just stumble onto it, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend&rsquo;s recommendation, or the location.",
    "What makes a first-time guest search this place out, rather than stumble onto it by chance.",
    "Whether the vegan and vegetarian breakfast is ever the reason someone books here over another B&amp;B.",
  ],
  "dyk": "Did you know breakfast here is vegan and vegetarian friendly?",
  "dyk_cap": "already true: one review calls the vegetarian breakfast great, with a full spread of fruit and bread",
  "ps": "",
 },
 {
  "slug": "st-pauls-hotel-hammersmith-w14",
  "name": "St Paul&rsquo;s Hotel", "short": "St Paul&rsquo;s",
  "kicker": "hammersmith w14",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  "q1": "What best describes your stay?",
  "hook": "Excellent hotel with tons of history. Churchill planned D-day in one of the conference rooms",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Churchill&rsquo;s D-Day room, guests come to see", "Excellent hotel with tons of history. Churchill planned D-day in one of the conference rooms",
     "Rob Page calls it a nice hotel in what was once a school used to plan the D-Day landings, with a lovely atmosphere at Christmas."),
    ("The whiskey bar, guests say worth the visit alone", "Lovely old hotel. Huge selection of whiskey",
     "Rob Page calls the whiskey bar amazing, worth the visit alone, on top of a good breakfast."),
    ("Bottomless champagne afternoon tea, called great", "Great bottomless champagne afternoon tea! Great service and a great variety of tea items",
     "The same review calls the whole experience very charming."),
    ("Warm and welcoming from the moment guests arrive", "From the moment we arrived, the staff were warm, attentive and genuinely welcoming",
     "Manpreet Johal has stayed so many times, and calls the staff so kind and welcoming, thanking the whole team."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ afternoon tea ] &nbsp; [ the whiskey bar ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("afternoon tea", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("the whiskey bar, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # честно из ФОРМЫ отзывов: история с Черчиллем и виски-бар всплывают
  # снова и снова, почти мельком; знает ли о них гость ДО заезда, не
  # сказано нигде
  "gap": "The D-Day history and the whiskey bar both come up again and again, almost as a footnote. Whether a "
         "first-time guest knows about either before they arrive isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend&rsquo;s recommendation, or the location.",
    "Whether a first-time guest knows about the D-Day history or the whiskey bar before they arrive.",
    "Whether the bottomless champagne afternoon tea is ever the reason someone books a stay.",
  ],
  "dyk": "Did you know we host bottomless champagne afternoon tea too?",
  "dyk_cap": "already true: one review calls it great, with a great variety of tea items",
  "ps": "",
 },
 {
  "slug": "kew-gardens-hotel-richmond-tw9",
  "name": "Kew Gardens Hotel", "short": "Kew Gardens Hotel",
  "kicker": "richmond tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  # паб с номерами: гости делятся на ночующих и заходящих только на
  # напитки, как у Second Nature &mdash; вопрос 1 переопределён под сам визит
  "q1": "What brought you here today?",
  "hook": "I stay here on every visit to London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Henry, thanked by name morning after morning", "The staff are brilliant, especially Henry at breakfast",
     "Bethany Bond calls the service impeccable, thanks to Henry and his team, steps from Kew Gardens and the Tube."),
    ("Izzy, a great host behind the bar", "Izzy is a great host. She always provides entertainment and is always happy to help",
     "Zia Kurtha calls the management and staff top notch after many, many years as a local, with special thanks to Izzy and the team."),
    ("Saqib, five separate thanks in a single week", "Had a wonderful experience at Kew Gardens Hotel, especially thanks to Saqib, who was extremely friendly, helpful, and professional",
     "Another guest calls him polite, attentive, and says he made them feel genuinely welcomed."),
    ("The secret garden, guests call the perfect spot", "Beautiful spot on a hot day. The garden out back is a lovely place to eat and drink",
     "Saxonn Consultancy Group calls it a Victorian pub with rooms and a secret garden at the back, with live music some nights too."),
  ],
  "router_chips": "[ a room for the night ] &nbsp; [ breakfast ] &nbsp; [ drinks in the garden ] &nbsp; [ something else ]",
  "lanes": [
    ("a room for the night", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("drinks in the garden, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # честно из ФОРМЫ отзывов: отзывы делятся на ночующих гостей (Генри,
  # завтрак) и заходящих только на напитки (Иззи, сад); знает ли одна
  # сторона про другую, не сказано нигде
  "gap": "Reviews here split in two, overnight guests who rave about Henry at breakfast, and evening visitors who "
         "only ever came for drinks in the garden. Whether one side knows what the other gets isn&rsquo;t said "
         "anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend&rsquo;s recommendation, or the location.",
    "Whether evening visitors, who only came for drinks, know about the rooms and breakfast too.",
    "Whether the secret garden is ever the reason someone books a room here over a hotel nearby.",
  ],
  "dyk": "Did you know we have a secret garden out back too?",
  "dyk_cap": "already true: one review calls it a lovely place to eat and drink on a hot day",
  "ps": "",
 },
 {
  "slug": "heeton-luma-hammersmith-w6",
  "name": "Heeton Concept Hotel - Luma", "short": "Luma Hammersmith",
  "kicker": "hammersmith w6",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  "q1": "What best describes your stay?",
  "hook": "Great hotel in a brilliant location",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Maryana and Temu, thanked together by name", "The staff were exceptionally friendly, professional, and always willing to help - THANKS for Maryana and Temu",
     "The same review says the quality of the rooms and overall service exceeded expectations, making the stay very comfortable."),
    ("A concept hotel unlike anywhere else, guests say", "Quite unique compared to other places I have stayed, and very nicely done",
     "The same review calls the room plenty spacious, everything clean and well-kept."),
    ("Steps from the station, a pub right across the street", "Stunning hotel, seamless check-in! The staff were great",
     "A five-minute walk from Hammersmith Station, just outside the hustle and bustle, with a pub right across the street."),
    ("Warm hospitality, guests notice from the moment they arrive", "Clean room and warm hospitality from the staffs",
     "Stephen Eld calls it a great hotel in a brilliant location, with excellent staff throughout."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ breakfast ] &nbsp; [ the welcome at reception ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("the welcome at reception, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # честно из ФОРМЫ отзывов: снова и снова гости пишут «первый раз в
  # Concept Hotel»; что замечает вернувшийся гость, который уже знает
  # формат, не сказано нигде
  "gap": "So many reviews here say it&rsquo;s their first time at a &lsquo;Concept Hotel&rsquo;. What a "
         "returning guest, who already knows what to expect, notices that a first-timer might miss isn&rsquo;t "
         "said anywhere.",
  "dyk": "Did you know breakfast comes as a continental to-go too?",
  "dyk_cap": "already true: one review calls it handy, just before a walk to the station",
  "ps": "",
 },
 {
  "slug": "chiswick-beautique-w4",
  "name": "Chiswick Beautique", "short": "Chiswick Beautique",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Everything you&rsquo;d want in a nail salon",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Nikki, a reason clients return for years", "Have been coming here for several years now because of Nikki! She is lovely, and excellent at eyebrows",
     "catherine bates calls her first-class, wonderful, warm and friendly, unable to recommend her enough."),
    ("Natalia, praised for effortless, perfect work", "Today Natalia did my extension eyelashes plus manicure and pedicure. She does it so effortlessly and perfectly",
     "Eve! gives special thanks to Natalia too, always professional, friendly, and paying great attention to the details."),
    ("Sandy, an expert clients call a gem", "Sandy is an absolute gem! Her honesty and professionalism are truly commendable",
     "Anoushey Fayyaz calls Sandy&rsquo;s work love, and is already planning to go back."),
    ("Nikki and Natalia, like spending time with friends", "Nikki and Natalia are amazing, it&rsquo;s like spending time with friends who do amazing things with your nails",
     "Meghan Coleman calls it a warm and relaxing environment, with amazing results and excellent care from both."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ eyebrows or lashes ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("eyebrows or lashes, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: клиенты возвращаются годами к
  # конкретному имени, Nikki, Natalia, Sandy; каково прийти в первый раз,
  # пока никто из них ещё не твой мастер, не сказано нигде
  "gap": "So many reviews here return for one name, Nikki, Natalia, Sandy, year after year. What a first-time "
         "client notices on their very first visit, before any of them becomes theirs, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "What a first-time client notices on their very first visit, before Nikki, Natalia or Sandy becomes theirs.",
    "Whether men&rsquo;s grooming is known to clients who only think of nails here.",
  ],
  "dyk": "Did you know we do men&rsquo;s grooming too?",
  "dyk_cap": "already true: one review calls it good and fast service for men in a rush",
  "ps": "",
 },
 {
  "slug": "charene-nail-spa-w4",
  "name": "Charene Nail Spa", "short": "Charene Nail Spa",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "The best nail place in the uk",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Anna, thanked by name again and again", "Anna, who usually does my nails, is incredibly friendly, attentive, and meticulous in her work",
     "Sophie Hillyard calls her nails always the most perfect, and the hot stone foot massage after a pedicure outstanding."),
    ("A hot stone foot massage, guests call outstanding", "Pedicure is amazing, includes a hot stone massage and is very thorough",
     "The same review calls it overall just a great nail salon with lovely staff."),
    ("Real birds, and a tropical rainforest feel", "Lovely clean environment with music and real birds to provide a tropical rainforest atmosphere",
     "The same review calls the service amazing, extremely accommodating and happy to help."),
    ("Attention to detail, called the best in London", "I can honestly say this has been the best nail experience I&rsquo;ve had in London",
     "The same review calls the attention to detail, quality of materials, creativity and professionalism outstanding."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ a foot massage ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("a foot massage, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: настоящие птицы и атмосфера тропического леса
  # упомянуты у одного отзыва, почти мельком
  "gap": "One review calls the real birds and rainforest atmosphere a surprise. Whether that&rsquo;s ever the "
         "reason someone chooses Charene over another salon isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "Whether the real birds and rainforest atmosphere is ever the reason someone chooses Charene.",
    "What a first-time client notices on their very first visit, before Anna becomes theirs.",
  ],
  "dyk": "Did you know the salon has real birds and a rainforest feel too?",
  "dyk_cap": "already true: one review calls it a lovely, clean, tropical atmosphere",
  "ps": "",
 },
 {
  "slug": "nailux-beauty-w4",
  "name": "Nailux &amp; Beauty", "short": "Nailux",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Best nails I&rsquo;ve ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Lucia, thanked by name again and again", "Lucia is amazing! If I could - I would give her 100 stars",
     "michaela bailey comes monthly for Lucia&rsquo;s white SNS, calling her work pure perfection with a fantastic finish."),
    ("Agnes, thorough and full of care", "Agnes is amazing! She gives the most thorough pedicure, always listening carefully and checking that I&rsquo;m happy with every detail",
     "Monica Chiappin has been coming for so long now, always happy with Agnes&rsquo; service."),
    ("Son and Ti, called the quickest, most professional service", "especially from Son and Ti, who did our nails. They were so attentive, approachable, and kind. It was the quickest and most professional service we&rsquo;ve ever had",
     "priti sethi calls Ti and Son absolute stars, their work flawless and detailed."),
    ("Shaun, giving guests exactly what they were wishing for", "Shaun was so nice and helpful, he took my request and gave me what I was wishing for",
     "Sara Ahmed says he&rsquo;s done her nails flawlessly every time, plus a complimentary drink and sweet on her latest visit."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ nail art ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("nail art, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: комплиментарный напиток/угощение упомянуты
  # мельком у нескольких отзывов, не как главная причина
  "gap": "More than one review mentions a complimentary drink or sweet, almost as an aside. Whether that&rsquo;s "
         "ever the reason someone chooses Nailux over another salon isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "Whether the complimentary drinks are ever the reason someone chooses Nailux over another salon.",
    "What a first-time client notices on their very first visit, before Lucia, Agnes or Son becomes theirs.",
  ],
  "dyk": "Did you know we offer a complimentary drink too?",
  "dyk_cap": "already true: one review calls it a nice little refreshing touch",
  "ps": "",
 },
 {
  "slug": "simply-beauty-clinic-w4",
  "name": "Simply Beauty Clinic", "short": "Simply Beauty",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Professionalism and deep knowledge are at the heart of this clinic",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Justyna, thanked by name for a wax done right", "I had a wax this evening with Justyna the 1st time in 2 years she was very professional polite easy to talk to",
     "Sally Bouwman calls Justina fabulous too, after a birthday massage, and is already planning to come back for a deep tissue session."),
    ("Joanna, walking guests through every step", "She&rsquo;s so kind, attentive, and professional, she walked me through each step and gave great advice",
     "The same review calls the HydraFacial Syndeo Platinum treatment fantastic from start to finish."),
    ("Martina, a real perfectionist clients trust completely", "Martina, like Justina is a real perfectionist and I trust her completely",
     "Violet Kaye calls her incredibly professional too, praising the lovely experience from start to finish."),
    ("Harry, making a piercing feel comfortable and quick", "Very good at doing piercings, got mine by Harry, hes amazing and makes you feel very comfortable with it. Very quick",
     "The same review calls the whole visit quick, and Harry amazing at putting nerves at ease."),
  ],
  "router_chips": "[ a facial ] &nbsp; [ a massage ] &nbsp; [ waxing ] &nbsp; [ something else ]",
  "lanes": [
    ("a facial", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a massage", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("waxing, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Acton Lane ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: каждый отзыв упоминает одну процедуру, редко
  # больше одной; знает ли постоянник одной процедуры про остальные, не
  # сказано нигде
  "gap": "Reviews here each mention just one treatment, a facial, a massage, a piercing, rarely more than one. "
         "Whether a regular for one treatment knows about the others isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Acton Lane, a friend, or Google.",
    "Whether a regular for one treatment, like a facial, knows about the massage, piercing or laser services too.",
    "What a first-time client, nervous before their first treatment, notices that puts them at ease.",
  ],
  "dyk": "Did you know we do piercings too?",
  "dyk_cap": "already true: one review calls Harry amazing, and the whole visit quick and comfortable",
  "ps": "",
 },
 {
  "slug": "carla-beauty-studio-w4",
  "name": "Carla Beauty Studio", "short": "Carla Beauty Studio",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the studio",
  "hook": "Carla is the best therapist I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Carla, the only person allowed near guests&rsquo; eyebrows", "She is the only person in London who is allowed to touch my eyebrows",
     "The same review calls her very, very professional, something so rare to find in this city."),
    ("Waxing, called virtually painless", "The work was done so well, virtually painless compared to what I expected. I was really nervous going in, but Carla was incredibly kind, gentle",
     "Roberta DM has come for waxing for over 5 years, and couldn&rsquo;t imagine going anywhere else."),
    ("Facials, guests say leave skin glowing for weeks", "I had an amazing facial treatment and could really see the results for several weeks after the treatment",
     "Eleonora David calls it glass skin after her facial, and the beautician she will always go back to."),
    ("Years of loyalty, guests say they&rsquo;ll never trade her", "I have been a loyal client for years, and I wouldn&rsquo;t trade Carla for anyone else!",
     "Helen Porto has been coming for 7 years, calling her the first beautician who made her feel truly satisfied."),
  ],
  "router_chips": "[ a facial ] &nbsp; [ waxing ] &nbsp; [ eyebrows ] &nbsp; [ something else ]",
  "lanes": [
    ("a facial", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("waxing", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("eyebrows, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Acton Lane ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: почти каждый отзыв пришёл через друга или уже
  # годы лояльности; что приводит совсем нового человека, без связи с
  # Карлой, не сказано нигде
  "gap": "Almost every review here came through a friend, or years of loyalty already in place. What brings a "
         "completely new face through the door, with no connection to Carla yet, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Acton Lane, a friend, or Google.",
    "What brings a completely new face through the door, with no friend or referral pointing them here yet.",
    "Whether clients who come for one treatment, like facials, know she also does waxing, brows and nails.",
  ],
  "dyk": "Did you know Carla does nails and brow lamination too?",
  "dyk_cap": "already true: one review calls it everything from nails to facials, never disappointed",
  "ps": "",
 },
 {
  "slug": "blo-bar-chiswick-w4",
  "name": "Blo Bar Chiswick", "short": "Blo Bar",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Nathan and the team at Blo are Amazing",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Aaliyah, trusted completely with every cut", "I really trust her judgement and technique. She just gets it every time. She knows what will and won&rsquo;t work for your hair",
     "Millie Carroll has been coming to her for over a year too, calling her the best hairdresser she&rsquo;s ever had, even for the most indecisive clients."),
    ("Naythan, called the goat by name", "naythan is the goat, no one does it better. 10/10 every time",
     "Bonnie Shack calls him incredibly talented and professional, walking out feeling a million dollars after a full head of highlights."),
    ("Rhewena, transforming hair guests call incredible", "Rhewena is amazing! Such a warm and loving lady who completely transformed my hair",
     "Gordana T has been back almost every week since her first blowdry, calling her amazing at what she does."),
    ("Rekha, a manicure guests call perfect every time", "I really love manicure done by Rekha - it&rsquo;s perfect every time!",
     "Katerina Theophilou calls a pedicure with Rekha unheard of, in the best way, relaxing every single time."),
  ],
  "router_chips": "[ a cut and blow dry ] &nbsp; [ colour or highlights ] &nbsp; [ nails or waxing ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut and blow dry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("colour or highlights", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("nails or waxing, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: очень много разных мастеров,
  # каждый со своими постоянными клиентами; каково прийти в первый раз, до
  # того как кто-то из них станет твоим, не сказано нигде
  "gap": "So many reviews here return for one stylist by name, Aaliyah, Naythan, Rhewena, Steph, Bella, Rekha. "
         "What a first-time client, before any of them becomes theirs, notices on their very first visit "
         "isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "What a first-time client notices on their very first visit, before a stylist becomes theirs.",
    "Whether the nail and waxing side is known to clients who only think of Blo Bar for hair.",
  ],
  "dyk": "Did you know we do nails and waxing too?",
  "dyk_cap": "already true: one review calls the beauty services here amazing too, nails and full body waxing",
  "ps": "",
 },
 {
  "slug": "the-chiswick-salon-w4",
  "name": "The Chiswick Salon", "short": "The Chiswick Salon",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "The only place to go in Chiswick",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Vicki, unrushed and full of care in every consultation", "time and care taken during my consultation prior to my haircut to talk about what my ideas, hopes and wishes were. Not rushed at all",
     "Judy Dixon calls her always cheerful and welcoming, a fabulous hairdresser in a comfortable experience."),
    ("Vicki, trusted with curly hair others get wrong", "She is amazing and takes great care with my curly hair, using all the right products",
     "The same review calls it a quiet salon, and says Vicky has been looking after her hair for over a year now."),
    ("Vicki, there through cancer treatment and good times alike", "She has been looking after me and my hair for quite a number of years now, through cancer treatments and good times alike",
     "Amy Vandiepenbeeck moved from the States with a difficult hair challenge, and calls Vicki&rsquo;s talent, skill and experience amazing."),
    ("A haircut that finally stopped the tears", "My son has long-ish hair and used to cry after every haircut until we found Vicki at Chiswick Salon",
     "Now the whole family goes, and calls it a very personal service worth highly recommending."),
  ],
  "router_chips": "[ a cut and blow dry ] &nbsp; [ colour or highlights ] &nbsp; [ a consultation ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut and blow dry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("colour or highlights", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("a consultation, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fauconberg Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: консультации, цвет, кудрявые волосы, даже
  # первая стрижка нервничающего ребёнка &mdash; каждое лишь раз; что общего
  # для совсем нового клиента, до того как Вики станет его мастером, не
  # сказано нигде
  "gap": "Reviews here span consultations, colour, curly hair, even a nervous child&rsquo;s first haircut, each "
         "just once. What ties them together for a brand new client, before Vicki becomes theirs, isn&rsquo;t "
         "said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Fauconberg Road, a friend, or Google.",
    "Whether parents of nervous children know Vicki is just as good with kids&rsquo; haircuts as with colour and curly hair.",
    "What a first-time client notices in that first consultation, before Vicki becomes theirs.",
  ],
  "dyk": "Did you know Vicki works wonders with curly hair too?",
  "dyk_cap": "already true: one review calls her care with curly hair amazing, using all the right products",
  "ps": "",
 },
 {
  "slug": "the-copper-cow-w4",
  "name": "The Copper Cow", "short": "The Copper Cow",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "Best local going",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Alfie, and a warm welcome for a group of six", "We&rsquo;d never been before and not familiar with the area but we were made to feel so welcome by Alfie",
     "Catherine Dixon calls the manager great and attentive too, with a lively crowd on quiz night."),
    ("The Sunday roast, called outstanding", "Lovely place very friendly and the food is great. You must try the Sunday roast outstanding",
     "Alaric Weigle calls their chicken roast delightful too, with quick service and really good food."),
    ("Elvis night, and a warm, laid-back vibe", "Excellent food. 1st visit for Elvis night. Warm, friendly atmosphere. Very laid back vibe",
     "Kimberley Yeo calls it a cosy gastropub with really nice vibes, great food and awesome service."),
    ("Impeccable service, guests call it scrumptious", "Service was impeccable, staff were lovely and food was absolutely scrumptious",
     "Adam Whittaker calls the staff extremely friendly and helpful, deserving every penny of the tip."),
  ],
  "router_chips": "[ Sunday roast ] &nbsp; [ a drink at the bar ] &nbsp; [ quiz night ] &nbsp; [ something else ]",
  "lanes": [
    ("Sunday roast", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a drink at the bar", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("quiz night, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fauconberg Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: несколько отзывов заходили только выпить, без
  # оценки еды; знает ли эта публика про воскресный ростбиф, не сказано
  # нигде
  "gap": "More than one review says they only stopped for a drink, with no rating on the food at all. Whether "
         "that crowd knows about the Sunday roast isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Fauconberg Road, a friend, or Google.",
    "Whether the drink-only crowd knows about the Sunday roast and the rest of the food.",
    "Whether quiz night or Elvis night is ever the reason someone comes back a second time.",
  ],
  "dyk": "Did you know we host quiz nights and Elvis nights too?",
  "dyk_cap": "already true: one review calls quiz night on Sunday a lively, fun crowd",
  "ps": "",
 },
 {
  "slug": "halo-nail-studio-w4",
  "name": "Halo Nail Studio", "short": "Halo Nail Studio",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Finally, a good nail salon in Chiswick",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sarina, gatekept but impossible not to recommend", "THE best nail tech. Shape is always perfect &amp; has the most detailed precision with my nails",
     "Tess Lakin cannot recommend her enough, calling her nails beautiful every single time."),
    ("Saba, checking in to get every detail right", "Saba gave me a manicure with Biab, she checked in frequently to make sure I was happy and made me feel comfortable to ask for any changes",
     "Weronika Granada calls a pedicure with her fantastic, friendly, welcoming, and completely at ease."),
    ("A pedicure guests call the best in London", "Literally the best pedicure in London I have ever had, took such care on feet and nails. Asma was the best",
     "Mr Fathi calls his pedicure the best, super professional, gentle and attentive to every detail."),
    ("Anita, thanked by name for a lash lift", "Had my lashes lifted by the wonderful Anita who&rsquo;s very kind and friendly and gave me the best experience!",
     "The same review recommends coming here for lashes especially, and would definitely book again."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ lashes ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the treatment itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked right ]"),
    ("lashes, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fauconberg Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: многие пишут «наконец нашла хороший салон»,
  # явно перепробовав другие; что решило выбрать именно Halo в первый раз,
  # не сказано нигде
  "gap": "So many reviews here say they finally found a good nail salon, after trying others in the area. What "
         "made someone choose Halo specifically, that first time, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Fauconberg Road, a friend, or Google.",
    "What made someone choose Halo specifically, the first time, after trying salons nearby.",
    "Whether lash lifts are known to clients who only think of Halo for nails.",
  ],
  "dyk": "Did you know we do lash lifts too?",
  "dyk_cap": "already true: one review calls Anita wonderful, and the best lash experience they&rsquo;ve had",
  "ps": "",
 },
 {
  "slug": "osborne-interiors-w4",
  "name": "Osborne Interiors", "short": "Osborne Interiors",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at the showroom",
  # кухонный ритейлер: один клиент = одна крупная покупка раз в годы,
  # не food-бизнес &mdash; вопрос 1 переопределён под сам визит, как у Kew
  # Gardens/Second Nature
  "q1": "What brought you in today?",
  "hook": "So much better than dealing with a big company",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Roger, sourcing the exact piece guests wanted", "Roger went out of his way to source additionally panelling that we wanted, that was not supplied by the range",
     "Katy Routley calls the whole service, start to finish, very helpful with a few supplier issues, going out of their way to resolve them."),
    ("No hard sell, just fifty years of know-how", "Roger is very down-to-earth and knowledgeable, you don&rsquo;t get the hard sell but you get access to wealth of his experience",
     "The same review calls it worthwhile having a small independent who&rsquo;s been in the kitchen business for 50 years."),
    ("Roger and Martina, thanked together by name", "Let us start with a big thank you to Roger and Martina, we are so happy! We have recently had a beautiful Nobilia kitchen fitted",
     "Lynne Low says Roger and Martina are great to work with, still thrilled with the results almost three years on."),
    ("Paul and the fitters, called first class", "Fitters led by Paul were first class",
     "Pip Fleming calls Roger&rsquo;s whole team of installers, painters and electricians great to work with, and better value than a big company."),
  ],
  "router_chips": "[ the design ] &nbsp; [ the installation ] &nbsp; [ the finished kitchen ] &nbsp; [ something else ]",
  "lanes": [
    ("the design consultation", "Would you recommend Roger to a friend, and who comes to mind first?",
     "[ absolutely ] [ maybe ] &middot; and who, in their own words"),
    ("the installation", "What decided it today: the kitchen itself, the price, or someone&rsquo;s word?",
     "[ it was Roger ] [ someone told me ] [ it looked right ]"),
    ("the finished kitchen, or something else", "Did we deliver everything you wanted?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ a friend&rsquo;s recommendation ] [ a broker ] [ Google ]",
  # честно из ФОРМЫ отзывов: почти каждый ответ владельца предлагает
  # ящик вина за приведённого друга; но никто структурно не спрашивает
  # новых клиентов, откуда они узнали про Osborne
  "gap": "Nearly every reply here offers a case of wine for a referral that converts. Whether a new prospect is "
         "ever asked how they first heard about Osborne isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from a friend&rsquo;s recommendation, a broker, or Google.",
    "Whether a new prospect is ever asked how they first heard about Osborne, referral or otherwise.",
    "Whether a finished kitchen&rsquo;s photos, already shown informally to prospective clients, could help every consultation.",
  ],
  "dyk": "Did you know we offer a free case of wine for every referral that converts?",
  "dyk_cap": "already true: mentioned in nearly every reply to a happy client",
  "ps": "",
 },
 {
  "slug": "grove-park-deli-w4",
  "name": "Grove Park Deli", "short": "Grove Park Deli",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Everything about the Grove Park Deli is superlative",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sue, thanked by name for guiding every choice", "the help given in making choices excellent- thanks Sue",
     "Helen Mennis calls Sue fantastic too, advising and coordinating with the kitchen for a party of generous portions."),
    ("Janka, praised by name on the night", "We had Janka helping us on the night and she was fantastic",
     "Katharine Collins says Janka helped with the food at their 40th anniversary party too, and was excellent throughout."),
    ("From weddings to wakes, guests call them unflappable", "They were so flexible, professional and unflappable, even when the guest numbers kept increasing beyond anything I&rsquo;d first estimated",
     "Jaz Wharmby says Sue was very accommodating of dietary requirements at their wedding reception, delighting every guest."),
    ("The everyday deli, a favourite for coffee too", "My favorite place to get my everyday coffee. Everyone there is genuinely so lovely and welcoming",
     "Ellie Parker always recommends it, for sandwiches, salads, or a quiet coffee at the outside tables."),
  ],
  "router_chips": "[ a sandwich or coffee ] &nbsp; [ event catering ] &nbsp; [ a party order ] &nbsp; [ something else ]",
  "lanes": [
    ("a sandwich or coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("event catering", "What decided it today: the menu itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a party order, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fauconberg Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: отзывы делятся на постоянников за прилавком и
  # клиентов крупного кейтеринга, почти не пересекаясь; знает ли постоянник
  # про кейтеринг, не сказано нигде
  "gap": "Reviews here split almost entirely in two, everyday counter regulars and big-event catering clients, "
         "rarely both in the same review. Whether a loyal coffee regular knows about the catering side isn&rsquo;t "
         "said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Fauconberg Road, a friend, or Google.",
    "Whether a loyal everyday regular knows the same deli caters weddings, wakes and corporate events.",
    "What decided a first catering booking: a tasting, the price, or someone&rsquo;s word.",
  ],
  "dyk": "Did you know we cater weddings, wakes and corporate events too?",
  "dyk_cap": "already true: one review calls the team flexible, professional and unflappable at any size",
  "ps": "",
 },
 {
  "slug": "nuki-thai-kitchen-w4",
  "name": "Nuki Thai Kitchen", "short": "Nuki Thai Kitchen",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Best Thai food in London with no doubt",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ali, praised by name across 24 years", "Outstanding restaurant. I&rsquo;ve been going for 24 years. Always good food, good value, friendly team. Great service from Ali especially!",
     "Sean Haydon comes multiple times a week just for the food, and calls manager Ali so friendly he makes you feel right at home."),
    ("Ali, friendly and fast from the very first visit", "Ali served me and he was very friendly and helpful. The starter came quickly and the food was quite delicious, almost like it came straight from Thailand",
     "The same review would also definitely recommend the Thai ice tea."),
    ("Authentic Thai, unpretentious and outstanding", "We love this restaurant. It is unpretentious and authentic. The food is absolutely outstanding",
     "Jorge Chartier comes once or twice a week, calling it a local gem for the food, atmosphere and service alike."),
    ("A &pound;10 lunch deal, called excellent value", "The &pound;10 lunchtime meal deal is excellent value",
     "Pilar Santamaria calls the lunch menus the best, great food at a good price."),
  ],
  "router_chips": "[ a curry ] &nbsp; [ the lunch deal ] &nbsp; [ Thai ice tea ] &nbsp; [ something else ]",
  "lanes": [
    ("a curry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the lunch deal", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("Thai ice tea, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Fauconberg Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: постоянники по 10, даже 24 года, каждый раз
  # называют Али по имени; что видит новый гость до того как Али станет
  # знакомым лицом, не сказано нигде
  "gap": "So many reviews here go back 10, even 24 years, mentioning Ali by name every time. What a first-time "
         "guest notices on their very first visit, before Ali becomes a familiar face, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Fauconberg Road, a friend, or Google.",
    "What a first-time guest notices on their very first visit, before Ali becomes a familiar face.",
    "Whether the &pound;10 lunch deal is known to guests who only think of Nuki for dinner.",
  ],
  "dyk": "Did you know we do a &pound;10 lunch deal too?",
  "dyk_cap": "already true: one review calls it excellent value",
  "ps": "",
 },
 {
  "slug": "ma-cuisine-kew-tw9",
  "name": "Ma Cuisine", "short": "Ma Cuisine",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "A perfect little bistro",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A dish removed from the bill, without ever being asked", "Excellent food consistently. And if there is ever a problem they remove the dish from the bill without ever being asked",
     "The same review calls it one of the best French restaurants in London, worth flying back for every summer."),
    ("Twice a week, despite living miles away", "Since discovering it several years ago I have dined here many times (twice a week sometimes) despite living miles away in Stockwell. The food is always delicious and beautifully presented",
     "The same review calls it a superb intimate French restaurant, delicious and beautifully presented every time."),
    ("A perfect meal, made even better with a toddler in tow", "Everything about this place was special. The staff, the martini, the absolutely perfect and delicious food, the atmosphere. They also made us feel special with our two year old, treated him with such kindness",
     "The same review is already counting down to their next visit, calling it absolutely worth the wait."),
    ("A 1950s French bistro, called charming through and through", "The 1950&rsquo;s French Bistro atmosphere is charming, and the service was polite and attentive",
     "Sara Lensh calls the food outstanding on every level, and the service superb, no photos needed, just book a table."),
  ],
  "router_chips": "[ a three-course meal ] &nbsp; [ Sunday lunch ] &nbsp; [ a bottle of wine ] &nbsp; [ something else ]",
  "lanes": [
    ("a three-course meal", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Sunday lunch", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a bottle of wine, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: многие нашли место случайно, до/после Kew
  # Gardens или когда что-то другое было занято; становится ли эта публика
  # постоянниками, как гости, что заходят дважды в неделю, не сказано нигде
  "gap": "So many reviews here found Ma Cuisine almost by chance, before or after Kew Gardens, or when somewhere "
         "else was full. Whether that crowd ever becomes a regular, the way some guests are twice a week, "
         "isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "Whether a guest who found Ma Cuisine by chance, before or after Kew Gardens, ever becomes a regular.",
    "Whether the Sunday lunch options are known to guests who only think of Ma Cuisine for dinner.",
  ],
  "dyk": "Did you know we do a set Sunday lunch too?",
  "dyk_cap": "already true: one review calls it a good pick, alongside excellent value",
  "ps": "",
 },
 {
  "slug": "fable-kew-tw9",
  "kind": "food",
  "name": "Fable, Kew", "short": "Fable",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Finally, a great breakfast spot in Kew!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Matcha, called ceremonial grade and worth the hype", "The service was great, lovely staff &amp; the food was amazing. One of the best matcha&rsquo;s I&rsquo;ve ever had, will definitely be back!",
     "Jo C calls the matcha divine, the perfect spot for a catch-up with friends."),
    ("By day a brunch caf&eacute;, by night a whole different vibe", "They do amazing breakfast options during the day, but the best part is how the whole vibe completely changes in the evening. It turns into such a cool spot for tapas and drinks",
     "Lauren Watson tried both in the same day, brunch in the morning and small plates that evening, calling both just as great."),
    ("Corn ribs, mentioned again and again", "The small plates are so delicious, I had to try everything on the menu! Be sure the try the corn ribs for their seasoned saucy flavour",
     "Iaian Sherwell calls the corn ribs especially good too, alongside great food and service."),
    ("The perfect stop before or after Kew Gardens", "Perfect place to relax either before or after a Kew Gardens visit - or just for a quick lunch or post work cocktail! Friendly, helpful staff, without being too keen",
     "Jeremy C calls it a great stopover for food and drinks before heading over to Kew Gardens, the matcha deserving a mention."),
  ],
  "router_chips": "[ brunch ] &nbsp; [ matcha ] &nbsp; [ small plates and cocktails ] &nbsp; [ something else ]",
  "lanes": [
    ("brunch", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("matcha", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("small plates and cocktails, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: многие знают только одну сторону, бранч днём
  # или коктейли вечером, редко обе сразу; знает ли дневной постоянник про
  # вечернее превращение, не сказано нигде
  "gap": "So many reviews here only know one side, brunch by day or cocktails by night, rarely both yet. Whether "
         "a daytime regular knows about the evening transformation isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "Whether a daytime brunch regular knows about the evening tapas and cocktails side.",
    "Whether the corn ribs are ordered as often in the evening as guests say they should be.",
  ],
  "dyk": "Did you know we turn into a tapas and cocktail bar in the evening?",
  "dyk_cap": "already true: one review calls the vibe a completely different, cool spot for tapas and drinks",
  "ps": "",
 },
 {
  "slug": "ben-forrest-kew-tw9",
  "name": "Ben Forrest, Kew", "short": "Ben Forrest",
  "kicker": "kew tw9",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "The best hair cut around Richmond and Kingston",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Katy, rescuing a hair disaster with kindness and care", "Katie came to the rescue with not only her expertise, but her kindness and care. She nurtured my bleached and broken hair back to normality",
     "This was my third time with Katy, and she always delivers absolute perfection, I wouldn&rsquo;t trust anyone else with my hair now."),
    ("Mahtab, an absolute perfectionist clients book again and again", "Mahtab is lovely, I always book with her - she gives great cuts and is thoughtful about hair type and what would suit you",
     "Maria Fernandes calls her an absolute perfectionist, so personable and friendly, and loves her new hair."),
    ("Kathrin, praised for a perfect blow wave", "Katherine did my blow wave perfectly. Bouncy and smooth. She is so professional and creates a warm and friendly atmosphere",
     "Helena Baptista had a fantastic experience with Kathrin too, already booked in for 8 weeks&rsquo; time."),
    ("Maxine, exactly the shorter style guests hoped for", "Thank you Maxine for the wonderful haircut and blow dry! I wasn&rsquo;t sure what I wanted when I came in, just shorter hair, but I&rsquo;m loving my new hairstyle",
     "Ashok G calls his haircut with Maxine great too, very happy to recommend."),
  ],
  "router_chips": "[ a cut and blow dry ] &nbsp; [ colour ] &nbsp; [ a first-time visit ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut and blow dry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("colour", "What decided it today: the stylist, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a first-time visit, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: постоянники возвращаются к
  # конкретному имени, Katy, Mahtab, Kathrin, Maxine; что видит новичок до
  # того как кто-то из них станет его мастером, не сказано нигде
  "gap": "So many reviews here return for one stylist by name, Katy, Mahtab, Kathrin, Maxine. What a first-time "
         "client, before any of them becomes theirs, notices on their very first visit isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "What a first-time client notices on their very first visit, before a stylist becomes theirs.",
    "Whether the evening appointments, Tuesday to Thursday until 9pm, are known to clients who assume a 9-to-5 salon.",
  ],
  "dyk": "Did you know we&rsquo;re open until 9pm on Tuesdays, Wednesdays and Thursdays?",
  "dyk_cap": "already true: one review calls the evening appointments so convenient",
  "ps": "",
 },
 {
  "slug": "good-wine-shop-kew-tw9",
  "name": "The Good Wine Shop, Kew", "short": "Good Wine Shop",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "The GWS very much deserves to succeed! That rare thing, an independent",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Andrew, guiding every choice by name", "Andrew was very helpful in his recommendations - genuine and knowledgeable. How lucky we are to have a shop like the GWS!",
     "William Palmer calls Andrew so knowledgeable too, among a team that&rsquo;s friendly, helpful and above all passionate about wine."),
    ("Minnie, making a tasting evening fly by", "We enjoyed an English Sparkling vs the World tasting on 12 March under the superb guidance of Minnie. Minnie made the evening so interesting, informative and fun",
     "Jo Archer calls her wide-ranging knowledge delivered with such an engaging personality."),
    ("A wedding gift registry, called wonderful", "The Good Wine shop team were brilliant when I asked them to provide a wedding gift registry service. They put together a list of recommendations, helped the guests in choosing and stored the bottles until I was ready to receive them",
     "The same review calls it an absolutely wonderful experience, enjoying the wines even more for it."),
    ("No corkage, and a favourite for a glass with friends", "fantastic olives to go with great wine, by the glass, half or full bottle",
     "Doug Kelsall calls it amazing that you can pay a reasonable corkage and drink any bottle from their vast selection in store."),
  ],
  "router_chips": "[ a wine tasting ] &nbsp; [ a bottle to go ] &nbsp; [ a glass at the bar ] &nbsp; [ something else ]",
  "lanes": [
    ("a wine tasting", "Would you come again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a bottle to go", "What decided it today: the wine itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a glass at the bar, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: свадебный винный реестр, тематические
  # дегустации, стол с виноделом &mdash; каждое лишь раз; знают ли о них
  # постоянники, что заходят просто за бутылкой, не сказано нигде
  "gap": "Reviews here mention a wedding gift registry, themed tastings, even a table talk hosted by the "
         "winemaker&rsquo;s own family, each just once. Whether regulars who come for a bottle know about the "
         "rest isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "Whether regulars who come for a bottle know about the tastings, the gift registry, or the themed events.",
    "What decided a first tasting booking: the theme, the host, or someone&rsquo;s word.",
  ],
  "dyk": "Did you know we run a wedding gift wine registry too?",
  "dyk_cap": "already true: one review calls it an absolutely wonderful experience",
  "ps": "",
 },
 {
  "slug": "nicolas-kew-gardens-tw9",
  "name": "Nicolas, Kew Gardens", "short": "Nicolas Kew",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Wonderful service. The staff are incredibly knowledgeable",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Jude, extremely knowledgeable and friendly", "Great selection of wines and incredible service. The shop assistant Jude was extremely knowledgeable and friendly",
     "Hannah B calls a young member of staff brilliant too, even opening the door on the way out."),
    ("Isiah, an excellent recommendation on the night", "Great service tonight from Isiah, excellent recommendation for wine",
     "smittenkitty14 says a member of staff walked her through the whole shop for her dinner party, and her guests were thrilled."),
    ("The father and son team, sharing their wine knowledge", "Excellent wine knowledge from the father/son team, me and my wife shared a fantastic wine recommended by them for our anniversary",
     "Jonathan Hoare calls the manager a gifted linguist too, with excellent good value recommendations."),
    ("A bias to French wines, guests say, and they like it", "Very knowledgeable manager, who expertly guides customers through the wide range of excellent wines. There is a bias to French wines, but that&rsquo;s what I like",
     "Another guest calls the shop very clean too, with friendly and knowledgeable staff throughout."),
  ],
  "router_chips": "[ a bottle of wine ] &nbsp; [ spirits ] &nbsp; [ a gift recommendation ] &nbsp; [ something else ]",
  "lanes": [
    ("a bottle of wine", "Would you come again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("spirits", "What decided it today: the bottle itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a gift recommendation, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past the station ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: не раз сотрудник проводит гостя по всему
  # магазину под конкретный повод, юбилей, ужин; предлагают ли это каждому
  # или это случайность, не сказано нигде
  "gap": "More than one review describes staff walking them through the whole shop for a specific occasion, a "
         "dinner party, an anniversary. Whether that&rsquo;s offered to every guest, or only comes up by chance, "
         "isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking past the station, a friend, or Google.",
    "Whether every guest is offered a walk-through for their occasion, or only some by chance.",
    "Whether the French wine bias is known to guests before they walk in, or discovered once inside.",
  ],
  "dyk": "Did you know the team specialises in French wines?",
  "dyk_cap": "already true: one review calls the bias to French wines exactly what they like",
  "ps": "",
 },
 {
  "slug": "santa-maria-kew-tw9",
  "name": "Santa Maria, Kew Gardens", "short": "Santa Maria",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "Fantastic, stupendous, thrilling, extraordinarily magnificent pizza",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Veronica, thanked by name again and again", "The staff are friendly and patient, I&rsquo;d like to call out Veronica for her excellent service!",
     "The Cholfes came back literally just because Veronica was an absolutely fab gem, calling the food primo too."),
    ("Noemi and Tunde, making sure guests had everything they needed", "Welcomed us, moved us to a table to enjoy the outdoor view and made sure we had everything we needed throughout our meal",
     "Baz Geering calls Noemi amazing too, on top of food that was fantastic."),
    ("A kids&rsquo; menu that&rsquo;s still home cooked food, guests say", "Santa Maria does unbelievably great pizza, has speedy service, a kids menu that the children will eat while still being actual home cooked food",
     "Tom Myatt brought his baby daughter and had a lovely time too, calling the menu very fairly priced."),
    ("Alara, exceptionally swift and accommodating", "our server Alara was wonderful! very friendly and accommodating!! would definitely recommend this pizza place - service was exceptionally swift and food was spectacular!!",
     "Katy Thompson calls the smoked mozzarella amazing too, with a great soundtrack to match."),
  ],
  "router_chips": "[ a pizza ] &nbsp; [ tiramisu ] &nbsp; [ the kids&rsquo; menu ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("tiramisu", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("the kids&rsquo; menu, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: гости снова и снова называют по имени
  # конкретного официанта, Veronica, Noemi, Tunde, Alara; что видит новичок
  # до того как кто-то из них обслужит его столик, не сказано нигде
  "gap": "So many reviews here call out one server by name, Veronica, Noemi, Tunde, Alara. What a first-time "
         "guest, before any of them serves their table, notices on their very first visit isn&rsquo;t said "
         "anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "What a first-time guest notices on their very first visit, before a server becomes a familiar face.",
    "Whether the kids&rsquo; menu is known to guests who assume this isn&rsquo;t a place to bring children.",
  ],
  "dyk": "Did you know we have a proper kids&rsquo; menu, real home cooked food?",
  "dyk_cap": "already true: one review calls it food the children will actually eat",
  "ps": "",
 },
 {
  "slug": "de-nadas-empanadas-kew-tw9",
  "name": "De Nadas Empanadas, Kew", "short": "De Nadas",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Best empanadas in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Souran, called particularly great by name", "Awesome staff, Souran is particularly great. Really nice food, worth visiting if you need a quick snack and a glass or two of wine",
     "Zeliha Aydin names Souran and Violatta together, calling the empanadas and wine incredible."),
    ("Best empanadas outside Argentina, guests keep saying", "I&rsquo;m Argentine, and I can honestly say these empanadas taste just like the ones back home. The flavors are authentic, comforting, and incredibly well done",
     "liz pugh calls them the best empanadas she&rsquo;s tasted outside Argentina, and a must-visit gem."),
    ("Blue cheese and pear, a flavour guests can&rsquo;t stop recommending", "These have got to be the best empanadas I have ever had (and I have been lucky to try a lot). Can&rsquo;t recommend the blue cheese and pear ones enough, along with the classic chicken ones",
     "Caroline S loved the spicy chicken and the blue cheese with pear too, calling them deeeeelicious."),
    ("Vegetarian and vegan options, called just as authentic", "I ordered 3 types of vegetarian empanadas and they were all absolutely delicious! Highly recommended",
     "Ornela Manucra calls the vegetarian and vegan options available too, alongside wine and typical sweet treats."),
  ],
  "router_chips": "[ empanadas ] &nbsp; [ a glass of Malbec ] &nbsp; [ alfajores ] &nbsp; [ something else ]",
  "lanes": [
    ("empanadas", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a glass of Malbec", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("alfajores, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Kew Village ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: постоянник был 6 раз, баранина закончилась 5
  # из 6; предупреждают ли об этом ДО того как гость зайдёт, не сказано
  # нигде
  "gap": "One regular has visited six times, and the lamb empanadas were sold out on five of them. Whether "
         "that&rsquo;s ever flagged before a guest walks in isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Kew Village, a friend, or Google.",
    "Whether popular flavours like the lamb could be flagged as sold out before a guest arrives, not after.",
    "Whether the vegetarian and vegan options are known to guests who assume this is meat-only.",
  ],
  "dyk": "Did you know we have vegetarian and vegan empanadas too?",
  "dyk_cap": "already true: one review calls all three vegetarian ones absolutely delicious",
  "ps": "",
 },
 {
  "slug": "trindle-stores-kew-tw9",
  "name": "Trindle Stores", "short": "Trindle Stores",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "One of the sweetest spots in the neighbourhood",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A winter tipi over the garden, guests call a fantastic idea", "The seating area of the cafe is in a garden/nursery where you can buy plants from. They have a big warm tent in the winter and remove the cover in the summer, what a fantastic idea",
     "AB calls it a great concept too, a year-round destination surrounded by plants you can buy."),
    ("The perfect Cortado, guests say takes real care", "It takes care and discipline to produce the perfect Cortado",
     "Linus calls the cappuccino mild but very tasty too, alongside a moist orange almond loaf he loved."),
    ("Gluten-free that actually passes the test, guests say", "Our new regular Sunday coffee shop! Sitting in the sun drenched garden and enough GF options to satisfy the kids",
     "The same review calls the cake and pastry selection great, sun-drenched garden included."),
    ("A hidden gem behind the station, guests keep finding by chance", "I couldn&rsquo;t find this place on Google maps for coffee, but I 100% recommend it. It&rsquo;s right after the exit of the station to go to the gardens",
     "chloe hayes calls it a hidden gem in the area too, with high quality groceries from independent makers."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a pastry ] &nbsp; [ something from the shop ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pastry", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something from the shop, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking out of the station ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов и ответов владельца: гость указал, что тут на
  # самом деле два места, магазин и кафе в саду рядом, и владелец сам
  # признал, что вывеска всё ещё не объясняет это чётко
  "gap": "One review pointed out there are actually two shops here, the store and the garden caf&eacute; next "
         "door, and the owner agreed the signage still isn&rsquo;t clear. Whether new guests reliably find both "
         "isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking out of the station, a friend, or Google.",
    "Whether new guests realise there are two spots here, the shop and the garden caf&eacute;, or only ever find one.",
    "Whether the gluten-free options are known to guests who assume there&rsquo;s nothing for them.",
  ],
  "dyk": "Did you know we run wreath-making evenings and other events too?",
  "dyk_cap": "already true: one review calls a pre-Christmas wreath-making evening lovely",
  "ps": "",
 },
 {
  "slug": "tabard-theatre-w4",
  "name": "Tabard Theatre", "short": "Tabard Theatre",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the bar",
  "hook": "An amazing theatre with great productions",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A gem after 30 years, guests keep discovering it", "I have been visiting this theatre for over 30 years. Interesting productions and welcoming staff",
     "Brian Nield calls it a gem within the hustle and bustle, catching one of the amazing productions every visit."),
    ("So small, every seat sees the whole stage", "You can see the stage from every seat at the theatre",
     "Sally McCollin calls it a small and intimate theatre, just a couple of minutes from the tube."),
    ("Dinner then a show, all in one stop", "Great pub for dinner then theatre really enjoyed the play been here many times service is very good with a smile",
     "Anne Millington-Budd loved it all too, a great play and a great pub, and will definitely return."),
    ("Doors close promptly, guests warn each other", "Lovely little theatre above a pub in Chiswick. V close to tube and buses. Beware - they close the doors promptly once a performance starts. No entry to latecomers",
     "The same review calls it a lovely little theatre above a pub, very close to the tube and buses."),
  ],
  "router_chips": "[ a show ] &nbsp; [ dinner at the pub ] &nbsp; [ a drink in the beer garden ] &nbsp; [ something else ]",
  "lanes": [
    ("a show", "Would you come back for another show, and what would bring you back?",
     "[ yes, easily ] [ maybe, depends what&rsquo;s on ] &middot; in their own words"),
    ("dinner at the pub", "Did the meal feel right before the show, food and timing included?",
     "[ perfect ] [ something felt off ] &middot; in their own words"),
    ("a drink in the beer garden", "Did we have everything you wanted before the show?",
     "[ yes, all there ] [ something had gone ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bath Road ] [ a friend ] [ Google ]",
  # честно: один отзыв предупреждает, что двери закрывают ровно с началом
  # спектакля, без опозданий; знает ли об этом каждый гость ДО брони, не
  # сказано нигде
  "gap": "One review warns that doors close promptly once a show starts, with no entry for latecomers. Whether "
         "every guest knows this before they book isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Bath Road, a friend, or Google.",
    "Whether every guest knows doors close promptly at curtain, before they book a show.",
    "Whether the beer garden is known to guests who only ever think of the theatre upstairs.",
  ],
  "dyk": "Did you know there&rsquo;s a beer garden too?",
  "dyk_cap": "already true: one review calls it a great little pub with a lovely beer garden",
  "ps": "",
 },
 {
  "slug": "omnia-lifestyle-w4",
  "name": "Omnia Lifestyle", "short": "Omnia Lifestyle",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "hook": "Amazing service tailored to your needs",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Khushbu, turning tears into relief", "I have severe chronic sciatica and have turned up in tears due to pain and left relieved and smiling due to her expertise and brilliant technique",
     "Chloe Davis came in with a stiff neck barely able to move, and left amazed by Khushbu&rsquo;s deep tissue massage and targeted stretches."),
    ("Dr Athira, called ineffable and deeply relaxing", "The atmosphere of the space is ineffable, there is a sense of peace that is hard to put into words",
     "Amelia A. says you enter her sessions in pain and exit relaxed and rejuvenated, highly recommending her."),
    ("Isaac, listening first and targeting exactly what&rsquo;s needed", "Isaac made me feel completely at ease with his genuine kindness and care. He really listened to my concerns",
     "Rani Price says Isaac introduced her to a few new stretches too, totally recommending the whole experience."),
    ("Patrick, called magic hands before and after race day", "Patrick&rsquo;s Magic hands always sort me out pre race day and after",
     "megan ronaldson went in with years of shoulder pain, and Patrick&rsquo;s manual therapy resolved it completely."),
  ],
  "router_chips": "[ a massage ] &nbsp; [ physio ] &nbsp; [ acupuncture ] &nbsp; [ something else ]",
  "lanes": [
    ("a massage", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("physio", "What decided it today: the practitioner, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("acupuncture, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down The Avenue ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: клиенты снова и снова называют одного
  # специалиста по имени, Khushbu, Athira, Isaac, Patrick, Anuj, Nandini;
  # что видит новичок до того как кто-то из них станет его специалистом,
  # не сказано нигде
  "gap": "So many reviews here name one practitioner specifically, Khushbu, Dr Athira, Isaac, Patrick, Anuj, "
         "Nandini. What a first-time client, before any of them becomes theirs, notices on their very first "
         "visit isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down The Avenue, a friend, or Google.",
    "What a first-time client notices on their very first visit, before a practitioner becomes theirs.",
    "Whether clients who come for massage know about the Ayurvedic, acupuncture and physio side too.",
  ],
  "dyk": "Did you know we offer Ayurvedic treatments too?",
  "dyk_cap": "already true: one review calls the atmosphere ineffable, a sense of peace hard to put into words",
  "ps": "",
 },
 {
  "slug": "the-loft-studio-w4",
  "name": "The Loft Studio, Chiswick", "short": "The Loft Studio",
  "kicker": "chiswick w4",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "Which class did you take today?",
  "hook": "Brilliant studios. Incredibly friendly and knowledgeable staff and instructors",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Catherine, an incredible Barre class by name", "Catherine&rsquo;s Barre class was incredible! Such a beautiful studio as well",
     "Sophie Ellis had Storm teach Barre too, calling it absolutely brilliant, helping her feel the burn."),
    ("Phoebe, making a beginner comfortable through the burn", "But Phoebe is a great teacher! Super friendly, and helped me correct my form to ensure I was doing it properly, and made me feel comfortable",
     "Ally Warren started as a complete beginner too, and can now really see the improvement in posture and strength."),
    ("Natasha and Sarah, fabulous from a daunting first class", "Pilates felt a little daunting at first, but the beginner reformer class was the perfect place to start. Natasha and Sarah have been absolutely fabulous, so welcoming, patient",
     "Samantha Rosa, new to reformer too, says the instructors really focus on form, which she loved."),
    ("Small corrections, a big impact, guests say", "instructors are fantastic - classes (especially my fav Evolve) are challenging but I feel guided the entire class and the feedback is what makes the loft standout compared to other studios I&rsquo;ve tried, small corrections had made a big impact",
     "The same review calls the brand new, state of the art equipment a joy."),
  ],
  "router_chips": "[ reformer pilates ] &nbsp; [ barre ] &nbsp; [ my first class ever ] &nbsp; [ something else ]",
  "lanes": [
    ("reformer pilates", "Would you take the same class again, and who would you bring along?",
     "[ same again ] [ I&rsquo;d try another ] &middot; and why, in their own words"),
    ("barre", "What decided it today: the teacher, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("my first class ever, or something else", "Did we have everything you came for today?",
     "[ yes, all there ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # слепое пятно выведено из ФОРМЫ отзывов: клиенты возвращаются к
  # конкретному имени, Catherine, Phoebe, Natasha, Sarah, Storm; что видит
  # новичок до того как кто-то из них станет его инструктором, не сказано
  # нигде
  "gap": "So many reviews here return for one instructor by name, Catherine, Phoebe, Natasha, Sarah, Storm. What "
         "a first-time client, before any of them becomes theirs, notices on their very first class isn&rsquo;t "
         "said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Turnham Green Terrace, a friend, or Google.",
    "What a first-time client notices on their very first class, before an instructor becomes theirs.",
    "Whether barre or reformer becomes someone&rsquo;s second regular class, alongside the other.",
  ],
  "dyk": "Did you know we offer both barre and reformer Pilates classes?",
  "dyk_cap": "already true: one review was so happy to find a studio with both",
  "ps": "",
 },
 {
  "slug": "nara-thai-chiswick-w4",
  "name": "Nara Thai Restaurant", "short": "Nara Thai",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "The most delicious Thai food I&rsquo;ve had in years",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Alex, the real difference maker", "Great food and especially great service! Alex our server was so nice and helpful. He was the real difference maker in making this experience from good to fantastic",
     "Nicole Symone calls him a whole rockstar, a fantastic host from a 10/10 visit."),
    ("Alex, going out of his way for a birthday", "Came here for my sisters birthday and the food was beautiful and Alex went out of his way to make sure we were happy with the food and drinks and even took photos for us",
     "Jai Sandhu calls him the best server ever, thanking him by name."),
    ("Bibisha and Alex, joyful together", "The service was really special and super friendly people both Alex and bibisha were joyful and made the evening enjoyable",
     "Annabelle Livingston praises Bibisan&rsquo;s service on its own too, calling the Pad Kee Mao and Laksa delightful and authentic."),
    ("Fully halal, and authentic every time", "Food quality is pure Thai and fully Halal",
     "Oliver FZ calls it honestly the most authentic Thai food he&rsquo;s had anywhere in the UK or EU."),
  ],
  "router_chips": "[ Pad Thai ] &nbsp; [ Bang Bang Prawns ] &nbsp; [ a curry ] &nbsp; [ something else ]",
  "lanes": [
    ("Pad Thai", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("Bang Bang Prawns", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a curry, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Turnham Green Terrace ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: Алекс назван почти в каждом отзыве без
  # исключения; каково за столиком в смену, когда его нет, не сказано
  # нигде
  "gap": "Alex is named in review after review, almost every single one. What a table feels like on a night he "
         "isn&rsquo;t working isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Turnham Green Terrace, a friend, or Google.",
    "What a table feels like on a night Alex isn&rsquo;t working, and who else the team would want named.",
    "Whether the fully halal menu is known to guests before they book, or discovered once they arrive.",
  ],
  "dyk": "Did you know the whole menu is fully halal?",
  "dyk_cap": "already true: one review calls it pure Thai and fully halal",
  "ps": "",
 },
 {
  "slug": "villa-di-geggiano-w4",
  "name": "Villa di Geggiano", "short": "Villa di Geggiano",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "A hidden gem in London, tucked away in the heart of charming Chiswick",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Lukas Borowski, the general manager guests name by name", "The whole experience was made by the superb general manager Lukas Borowski",
     "Drago Indjic calls it the best Italian in West London, with superb staff throughout."),
    ("Danielo, remembered for a birthday done right", "They had personalised place settings and menus, welcome drinks, table centre-pieces, and allergy friendly options",
     "The same review names their server, Danielo, for making the night feel expertly managed from start to finish."),
    ("Recognised on a second visit, guests say", "This was our second time back and did not disappoint. Food was excellent, great service and friendly staff who recognised us from the previous time we had been",
     "Sarah Murer has been coming with her mum for years, calling the team professional, welcoming and attentive every time."),
    ("Ten years of the same warm welcome, guests say", "One of the best Italians in London. Full stop. Staff are so welcoming and that has been the case for 10 years +. A Chiswick gem",
     "Catherine Graham has been visiting for many years too, calling it their go-to for birthdays and family celebrations."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ the set lunch ] &nbsp; [ cocktails in the lounge ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the set lunch", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("cocktails in the lounge, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: почти все отзывы про юбилей, день рождения,
  # праздник; каково прийти в первый раз без повода, в обычный вечер, не
  # сказано нигде
  "gap": "So many reviews here are for an anniversary, a birthday, a celebration of some kind. What a first "
         "visit with no occasion at all, just a random evening, feels like isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "What a first visit with no special occasion at all feels like, on an ordinary evening.",
    "Whether the set lunch menu is known to guests who only ever think of this as a dinner spot.",
  ],
  "dyk": "Did you know there&rsquo;s an incredible value set lunch menu too?",
  "dyk_cap": "already true: one review calls it an absolute bargain, a taste of Tuscany in Chiswick",
  "ps": "",
 },
 {
  "slug": "honest-burgers-chiswick-w4",
  "name": "Honest Burgers, Chiswick", "short": "Honest Burgers",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "The best burgers in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Marcin, looking after guests well", "Marcin is a great guy who looks after you well, and the food from the kitchen was excellent",
     "The same review gives a shout out to the whole crew, already planning to come back."),
    ("Sacha, going the extra mile for a takeaway", "Sacha was great, nice clean restaurant, super friendly staff, and thanks for helping me with the takeaway order! The halloumi fries were amazing",
     "Kevin calls the fries to die for too, with a garlic sauce worth recommending on its own."),
    ("Ada, professional and full of help", "Great service from Ada, she was so professional, friendly and helpful",
     "Alice Mace didn&rsquo;t catch her server&rsquo;s name but says she was warm and thoughtful, even helping track down a lost baseball hat."),
    ("The smash burger, guests call one of London&rsquo;s best", "Honest burger Chiswick has one of the best smash burgers I&rsquo;ve ever had. We ordered burgers and chips for take away and they were still incredibly hot after we arrived home",
     "J K came especially to Chiswick for it, calling the burger and fries fantastic, beautifully air conditioned too."),
  ],
  "router_chips": "[ a smash burger ] &nbsp; [ halloumi fries ] &nbsp; [ a takeaway order ] &nbsp; [ something else ]",
  "lanes": [
    ("a smash burger", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("halloumi fries", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a takeaway order, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Chiswick High Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: гости в зале называют команду по именам,
  # трение почти всегда всплывает на доставке; отслеживается ли это
  # раздельно, не сказано нигде
  "gap": "Reviews here split in two, dine-in guests who name the team by name, and delivery orders where most "
         "of the friction shows up. Whether that gap is tracked separately isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Chiswick High Road, a friend, or Google.",
    "Whether delivery orders are tracked separately from dine-in, given where most of the friction shows up.",
    "Whether the halloumi fries are known to guests who only ever order the burger.",
  ],
  "dyk": "Did you know the halloumi fries have their own following?",
  "dyk_cap": "already true: one review calls them amazing, with a garlic sauce worth recommending on its own",
  "ps": "",
 },
 {
  "slug": "arthurs-coffee-house-w12",
  "name": "Arthur&rsquo;s Coffee House", "short": "Arthur&rsquo;s",
  "kicker": "ravenscourt park w12",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Arthur&rsquo;s Coffee House is an absolute gem!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Arthur, the reason guests keep coming back", "a dog lover&rsquo;s heaven. Drinking coffee while watching Arthur being Arthur",
     "Andrea Imre calls it her favourite cafe in London, pet friendly, cozy, and Arthur adorable."),
    ("Harry, returning a lost wallet without being asked", "Great little independent venue. Big shout to Harry for having the honesty and taking the effort to return my missing wallet to me",
     "Scott Klein started every AirBnB morning here, calling the coffee delicious and the service friendly."),
    ("Iced coffee sealed in a can, guests call so cool", "The to-go drink containers are very cool - they put a metal soda can top on the plastic cup",
     "Isabel Torres calls it super handy for travel, no risk of spillages in your bag."),
    ("A small bookshop hiding at the back, guests discover by chance", "There&rsquo;s a spacious garden, as well as a small bookshop at the back of the cafe (specialising in translated literature)",
     "mysterious d calls the book selection quaint too, alongside a wonderful cappuccino and superb atmosphere."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ an iced coffee to go ] &nbsp; [ a browse in the bookshop ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("an iced coffee to go", "What decided it today: the drink itself, the price, or someone&rsquo;s word?",
     "[ I always have it ] [ someone told me ] [ it looked good ]"),
    ("a browse in the bookshop, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Ravenscourt Park ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: книжный магазинчик сзади упомянут лишь в паре
  # отзывов; знают ли о нём постоянники, что приходят за кофе и Артуром,
  # не сказано нигде
  "gap": "Only a couple of reviews mention the little bookshop at the back, translated literature and all. "
         "Whether regulars who come for coffee and Arthur even know it&rsquo;s there isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Ravenscourt Park, a friend, or Google.",
    "Whether regulars who come for coffee and Arthur know about the little bookshop at the back.",
    "Whether the sealed iced coffee cans are known to guests who&rsquo;ve never ordered one to go.",
  ],
  "dyk": "Did you know we have a little bookshop at the back too?",
  "dyk_cap": "already true: one review calls it quaint, specialising in translated literature",
  "ps": "",
 },
 {
  "slug": "bunify-shepherds-bush-w12",
  "name": "Bunify, Shepherd&rsquo;s Bush", "short": "Bunify",
  "kicker": "shepherd&rsquo;s bush w12",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Amazing food, 10/10 service!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Abdullah, top tier and welcoming every time", "Abdullah top tier employee amazing vibes and service really enjoyed the food and Abdullah was very welcoming definitely made the experience very special for us",
     "Konstantinos Odiomume calls him a legend, great service every single time."),
    ("Mohammed and Abdullah, making guests feel truly valued", "Had an amazing experience! Mohammed and Abdullah provided exceptional customer service, making us feel truly valued",
     "Abdulraheem calls it brilliant food and brilliant service, thanking AbdulAllah and Ayed by name too."),
    ("Ran out of bananas, an employee ran to get more", "Chicken burger tastes amazing. Ordered something with bananas (back then), they ran out of them, employee immediately went to get some new ones. Now thats customer service!",
     "Sarwat Hussain has been coming here for ages, calling the hygiene excellent and everything made fresh."),
    ("A meal for two, guests say, for the price of one", "What a great value for money i came in for a small bite and was handed a meal for 2! Only &pound;15 so impressed great bun great wings the most phenomenal sauce",
     "The same review says it came topped off with wet wipes included, an exceptional lunch worth writing home about."),
  ],
  "router_chips": "[ a burger ] &nbsp; [ wings ] &nbsp; [ a milkshake ] &nbsp; [ something else ]",
  "lanes": [
    ("a burger", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("wings", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a milkshake, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Seven Stars Corner ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: Абдулла назван снова и снова на протяжении
  # многих месяцев; что видит новый гость до того как он станет знакомым
  # лицом, не сказано нигде
  "gap": "Abdullah is named in review after review, across many months. What a first-time guest, before he "
         "serves their table, notices on their very first visit isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking past Seven Stars Corner, a friend, or Google.",
    "What a first-time guest notices on their very first visit, before Abdullah becomes a familiar face.",
    "Whether the milkshakes are known to guests who only ever think of this as a wings and burger spot.",
  ],
  "dyk": "Did you know the milkshakes have a following of their own?",
  "dyk_cap": "already true: one review calls the lotus milkshake too good",
  "ps": "",
 },
 {
  "slug": "the-black-rabbit-w12",
  "name": "The Black Rabbit", "short": "The Black Rabbit",
  "kicker": "shepherd&rsquo;s bush w12",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "Just what West London needed!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Txuleta, called the standout again and again", "Everything we ordered was delicious, but the txuleta was the standout - absolutely unreal and cooked perfectly",
     "Oliver Spencer-Berrell calls it cooked perfectly too, their favourite dish, with the grilled prawn a close second."),
    ("Gildas and iberico, called seriously good", "The food here is seriously good. Cured seabass to start and Iberia pork chop were the stars",
     "Alexa Jeffords couldn&rsquo;t recommend the iberico toast enough, alongside a huge steak to share."),
    ("A wine list, called outstanding value", "Amazing food and really well thought through wine list (with outstanding value). The place has a great vibe to it and I will certainly be returning",
     "Ali Titcomb calls the wine outstanding value too, delicious food alongside it."),
    ("A sun-trap terrace, and a negroni to match", "The terrace out front was a proper sun trap, great cocktails (negroni in particular)",
     "Emily Grant calls the whole ambiance fantastic, stylish and relaxed, the kind of place you want to stay for another drink."),
  ],
  "router_chips": "[ the txuleta ] &nbsp; [ gildas or iberico ] &nbsp; [ a cocktail on the terrace ] &nbsp; [ something else ]",
  "lanes": [
    ("the txuleta", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("gildas or iberico", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a cocktail on the terrace, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Goldhawk Road ] [ a friend ] [ Google ]",
  # честно: место совсем новое (мягкое открытие), почти все отзывы —
  # первые визиты; что приведёт гостя во второй раз, когда новизна
  # пройдёт, пока не сказано нигде
  "gap": "Every review here is from the opening weeks, first visits, soft-opening nights. What brings someone "
         "back a second time, once the newness wears off, isn&rsquo;t said anywhere yet.",
  "asks": [
    "Whether a first visit came from walking down Goldhawk Road, a friend, or Google.",
    "What brings someone back a second time, once the newness of a new opening wears off.",
    "Whether the terrace is known to guests who&rsquo;ve only ever seen the dining room.",
  ],
  "dyk": "Did you know there&rsquo;s a sun-trap terrace out front too?",
  "dyk_cap": "already true: one review calls it a proper sun trap, perfect with a negroni",
  "ps": "",
 },
 {
  "slug": "gazzab-fine-dining-w12",
  "kind": "food",
  "name": "Gazzab Fine Dining", "short": "Gazzab",
  "kicker": "shepherd&rsquo;s bush w12",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "Best indian meal I&rsquo;ve had so far, amazing",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ara, exceptional from start to finish", "We had an incredible visit to Gazzab, and a huge part of that was thanks to our server, Ara. From start to finish, the service was truly exceptional attentive, warm, and top tier hospitality",
     "Tej K names Ara and Aiste together, calling the whole team fabulous and the food extremely tasty and delicious."),
    ("Aiste, lovely and polite every visit", "Aiste was really lovely and polite. Food was great",
     "Patrik Horsk&yacute; calls her service great too, on a lunch menu with large portions he&rsquo;ll be back for."),
    ("The lamb shank biryani, called the best ever tasted", "The food was absolutely delicious, especially the lamb shank biryani, honestly, the best I&rsquo;ve ever tasted",
     "Tom Lowe calls the lamb shank Rogan Josh and prawn biryani both lovely too, with very friendly staff."),
    ("A curry a tier above, guests from far outside London say", "I&rsquo;m from Birmingham so used to standard curries, but this was really a tier above - can recommend the lamb shank rogan Josh and the peshwari naan",
     "John Callaghan calls it the best curry he&rsquo;s had in ages, with the most delicate and gentle service."),
  ],
  "router_chips": "[ a curry ] &nbsp; [ biryani ] &nbsp; [ the veg platter ] &nbsp; [ something else ]",
  "lanes": [
    ("a curry", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("biryani", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("the veg platter, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Goldhawk Road ] [ a friend ] [ Google ]",
  # честно из ФОРМЫ отзывов: не раз гость сравнивает с индийской едой,
  # которую знает по другим городам, и говорит, что это на голову выше;
  # что заставляет ожидать этого ДО того как попробуешь, не сказано нигде
  "gap": "More than one review compares this to the Indian food they know elsewhere, and says it&rsquo;s a tier "
         "above. What makes a first-time guest expect that before they&rsquo;ve tasted it isn&rsquo;t said "
         "anywhere.",
  "asks": [
    "Whether a first visit came from walking down Goldhawk Road, a friend, or Google.",
    "What makes a first-time guest expect something different here, before they&rsquo;ve tasted it.",
    "Whether the vegetarian and gluten-free options are known to guests who assume there&rsquo;s little choice.",
  ],
  "dyk": "Did you know we have plenty of vegetarian and gluten-free options too?",
  "dyk_cap": "already true: one review calls the veg platter especially good",
  "ps": "",
 },
 {
  "slug": "coach-and-horses-kew-tw9",
  "kind": "stay",
  "name": "Coach &amp; Horses, Kew", "short": "Coach &amp; Horses",
  "kicker": "kew tw9",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  "q1": "What brought you here today?",
  "hook": "Absolutely love this quaint gem of a place to stay!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Alicja, remembered by name on a second stay", "The best thing was when I walked in and Alicja remembered me and my name",
     "Harriet Whittam gives a big shout out to Mandy too, so kind and helpful, on a second stay with her sister."),
    ("Alicja, treating guests like royalty", "The staff is amazing! We were treated like royalty, especially by the receptionist Alicja, who is a real delight to deal with!",
     "Jonathan Davies calls her amazing at a friendly, professional welcome, on top of air conditioned rooms."),
    ("Xavier and the bar staff, excellent for customer service", "Overall, an excellent place, for breakfast and pub time. Xavier and bar-staff were excellent for customer service",
     "The same review calls Melinda pleasant too, providing nice support with reception and room cleaning."),
    ("A consistent team, guests say, makes all the difference", "I also like, unlike other hotels, that it&rsquo;s a consistent team. Makes for a nice atmosphere",
     "Steve Banton has made numerous trips over the years, calling the reception staff family."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ breakfast ] &nbsp; [ dinner at the pub ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("dinner at the pub, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend&rsquo;s recommendation ] [ the location ]",
  # честно из ФОРМЫ отзывов: Алиша названа снова и снова на протяжении
  # многих месяцев; каково пребывание в смену, когда её нет, не сказано
  # нигде
  "gap": "Alicja is named in review after review, across many months. What a stay feels like on a shift she "
         "isn&rsquo;t working isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend&rsquo;s recommendation, or the location.",
    "What a stay feels like on a shift Alicja isn&rsquo;t working, and who else the team would want named.",
    "Whether the back garden is known to guests who only ever see the front terrace.",
  ],
  "dyk": "Did you know there&rsquo;s a quiet back garden too?",
  "dyk_cap": "already true: one review calls it great for little ones",
  "ps": "",
 },
 {
  "slug": "shoreditch-inn-e2",
  "kind": "stay",
  "name": "Shoreditch Inn", "short": "Shoreditch Inn",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  "q1": "What best describes your stay?",
  "love_chips": ["the room", "the welcome", "all of it"],
  "hook": "Really amazing staff is what makes this hotel a truly remarkable one",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A team guests call the reason to remember the place", "the receptionists as well as the breakfast waiters were very polite, professional and made our stay much more pleasant. they made the atmosphere so welcoming!",
     "Anthony Breen and Chuck Middleton both call the staff friendly too."),
    ("A small room with everything in it", "the room was small but very clean and had everything we needed, beds were very comfortable",
     "Miguel Juan Gim&eacute;nez Gonz&aacute;lez, writing in Spanish, calls the rooms small but very clean and cosy."),
    ("Blackout curtains, air con, and a proper night", "blackout curtains effective, air con so room was perfect temperature",
     "Slawek B lists a tea and coffee station, a fridge, reliable Wi-Fi and a big TV: equipped with absolutely everything."),
    ("A quiet street with the city right there", "The hotel is located in a great part of London",
     "Carmelo Lucea, writing in Spanish, calls it a quiet area with a lively feel, and the breakfast varied."),
  ],
  "router_chips": "[ an overnight stay ] &nbsp; [ breakfast ] &nbsp; [ a work trip ] &nbsp; [ something else ]",
  "lanes": [
    ("an overnight stay", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the stay itself, the price, or someone&rsquo;s word?",
     "[ I always book here ] [ someone told me ] [ it looked good ]"),
    ("a work trip, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend ] [ the location ]",
  # честно из ФОРМЫ отзывов: почти каждый отзыв говорит «номер небольшой»,
  # и тут же ставит пять звёзд за то, что в нём есть всё нужное; что делает
  # этот обмен приятным, не сказано нигде
  "gap": "Review after review says the room is small, then says it had everything they needed. What makes that "
         "trade feel right isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend&rsquo;s recommendation, or the location.",
    "What makes a small, well-equipped room feel like the right trade, and for which kind of traveller.",
    "Whether the breakfast is known to guests before they book, or discovered on the first morning.",
  ],
  "dyk": "Did you know breakfast is served daily?",
  "dyk_cap": "already true: one review calls it varied",
  "ps": "",
 },
 {
  "slug": "boundary-shoreditch-e2",
  "kind": "stay",
  "name": "Boundary Shoreditch", "short": "Boundary",
  "kicker": "shoreditch e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at reception",
  "q1": "What brought you here today?",
  "love_chips": ["the rooftop", "the welcome", "all of it"],
  "hook": "It&rsquo;s literally hidden gem in Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ela, celebrating a guest&rsquo;s birthday on the roof", "The server Ela was made our day way better, she even celebrated my birthday it was so nice of her",
     "Ebuni Abiona calls Ela fabulous too, and would definitely recommend."),
    ("CeCe, thanked by name twice in one week", "CeCe totally looked after us this evening, 10/10 for service, recommendations and overall hospitality",
     "Thomas Severn calls her the best waitress, nothing was too much trouble."),
    ("A rooftop guests call the best in London", "Best rooftop bar in London. Great staff and lovely food!",
     "sian saunders calls it a lovely rooftop with great wine, a Greek menu and nice music."),
    ("A room and a roof, in one stay", "My room was beautiful and the overall stay was perfect. On the rooftop the food and drinks were amazing",
     "Daniel Fox says it exceeded expectations: a large room, air con, and a cool little neighbourhood."),
  ],
  "router_chips": "[ a room for the night ] &nbsp; [ the rooftop bar ] &nbsp; [ the restaurant ] &nbsp; [ something else ]",
  "lanes": [
    ("a room for the night", "Would you book again, and who would you bring next time?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the rooftop bar", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("the restaurant, or something else", "Did we have everything you needed today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ booking online ] [ a friend ] [ the location ]",
  # честно из ФОРМЫ отзывов: отзывы делятся на две публики, гости с номерами
  # и вечерняя публика крыши; знает ли одна сторона про другую, не сказано
  "gap": "Reviews here split in two: guests who stayed the night, and the rooftop crowd who never saw a room. "
         "Whether one side knows what the other gets isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from booking online, a friend, or the location.",
    "Whether the rooftop crowd knows about the rooms, and hotel guests know the roof is open to them.",
    "Whether private events, like the Orangery or the Snug, are known beyond the guests who booked them.",
  ],
  "dyk": "Did you know we host private events in the Orangery and the Snug?",
  "dyk_cap": "already true: one review booked the Snug for a 30th birthday lunch",
  "ps": "",
 },
 {
  "slug": "bike-shed-moto-ec1",
  "kind": "food",
  # мото-кафе, внутри которого правда есть барбершоп и тату: подтверждено
  # отзывами, поэтому слово из чужой отрасли разрешено осознанно
  "kind_ok": ["barber"],
  "name": "Bike Shed Moto Co.", "short": "Bike Shed",
  "kicker": "shoreditch ec1",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "q1": "What brought you in today?",
  "love_chips": ["the atmosphere", "the food", "all of it"],
  "hook": "It&rsquo;s rare to find such a place under one roof",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Bikes rolling through the middle of the caf&eacute;", "the unique atmosphere and joy of drinking a coffee and enjoying the steady trickle of every manner of bike and rider driving though the middle of the cafe",
     "Dan P3123 had never been to a bar where motorbikes ride through the outdoor seating, calling the food really tasty."),
    ("Everything under one roof, guests keep saying", "shop, restaurant, motorbike club, tattoo studio, hairdresser under one roof. Guy&rsquo;s well done!",
     "Daniela Handra lists the restaurant, caf&eacute;, barbershop and bike store too, calling everything great."),
    ("Bikes optional, guests promise", "You don&rsquo;t have to enjoy motorbikes to enjoy the good food and drink. Has an atmosphere that you don&rsquo;t get it anywhere else",
     "Tim Atwood puts it as a question: do you like bikes, beer, good food and friendly staff? This is the place."),
    ("The highlight of somebody&rsquo;s London trip", "As a motorcycle lover, this was the highlight of my time in London. You can sit in the alley and watch bikes roll by",
     "Derek Robertson stops by whenever he&rsquo;s in London, calling it such a welcoming place, food great too."),
  ],
  "router_chips": "[ food or coffee ] &nbsp; [ the bikes ] &nbsp; [ the shop ] &nbsp; [ something else ]",
  "lanes": [
    ("food or coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the bikes", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("the shop, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Old Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: владелец сам пишет «bikes are indeed optional»,
  # и один гость это подтверждает; но знают ли об этом те, кто не ездит,
  # не сказано нигде
  "gap": "One review promises you don&rsquo;t have to love motorbikes to love it here. Whether people who "
         "don&rsquo;t ride ever hear that before they walk in isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Old Street, a friend, or Google.",
    "Whether people who don&rsquo;t ride know they are just as welcome here.",
    "Whether the barbershop and the shop are known to guests who only come for food and coffee.",
  ],
  "dyk": "Did you know there&rsquo;s a barbershop here too?",
  "dyk_cap": "already true: one review calls it an excellent barber shop and restaurant",
  "ps": "",
 },
 {
  "slug": "fwd-coffee-ec2",
  "kind": "food",
  "name": "FWD:Coffee", "short": "FWD:Coffee",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "hook": "Our favourite coffee shop in the area!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Szymon and Carol, thanked by name", "Staff are incredible especially Szymon! Made the whole experience 10x better",
     "Maximillian Rake calls Carol a superstar, and the coffee unreal."),
    ("Two or three times a day, guests say", "Staff are super friendly, coffee and matcha is great. I come here like 2/3 time a day and always constantly the best",
     "Marie Chum keeps it to four words: best team, best coffee."),
    ("A desk when you need one", "Beautiful caramel oat frapp&eacute;. Plenty of plugs for my laptop. Air conned",
     "Christine Pinto calls the setup thoughtful, with outlets near the tables and easy Wi-Fi, and the pastel de nata a must-try."),
    ("Ethiopian beans, and a proper drip", "One of the few coffee shops in London with medium roasted Ethiopian beans and a true coffee drip. The way coffee should be had!",
     "Vincent Roman calls it a Shoreditch stalwart, dependable and reliable, serving great coffee."),
  ],
  "extra_chip": ["a coffee I&rsquo;ve not tried", "something to eat", "something from the specials"],
  "router_chips": "[ a coffee ] &nbsp; [ a pastry ] &nbsp; [ working here ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pastry", "What decided it today: the coffee itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("working here, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "love_chips": ["the coffee", "the atmosphere", "all of it"],
  "first_chips": "[ walking down Curtain Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: две разные публики, кофе на бегу и «полдня с
  # ноутбуком»; что каждая из них ценит, вместе нигде не сказано
  "gap": "Two crowds write these reviews: coffee on the way past, and half a day with a laptop. What each of "
         "them needs isn&rsquo;t said in one place anywhere.",
  "asks": [
    "Whether a first visit came from walking down Curtain Road, a friend, or Google.",
    "What the laptop crowd needs, and what the on-the-go crowd needs, told apart.",
    "Whether the loyalty card is known to guests who come in two or three times a day.",
  ],
  "dyk": "Did you know we have a loyalty card?",
  "dyk_cap": "already true: one review says don&rsquo;t forget to ask for it",
  "ps": "",
 },
 {
  "slug": "ruffians-shoreditch-ec2",
  "kind": "barber",
  # барбершоп, который правда варит кофе: подтверждено отзывом («the coffee a
  # definite plus»), поэтому слово из чужой отрасли разрешено осознанно
  "kind_ok": ["coffee", "drink"],
  "name": "Ruffians Shoreditch", "short": "Ruffians",
  "kicker": "shoreditch ec2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "The service goes far beyond a flawless trim",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Sirak, trusted with the pre-wedding trim", "Sirak is the master. The only man I trust for my pre wedding trim",
     "Moeez Moqeem calls him easily the best barber he&rsquo;s had, and can&rsquo;t imagine going anywhere else now."),
    ("Abs, and the most relaxing shave", "I&rsquo;ve just had the most relaxing hot towels shave and haircut from the amazing Abs",
     "Jaffa Khan says Abs goes above and beyond, after a welcome that started with a drink and a hung-up jacket."),
    ("Megan, who finally understood the ask", "Megan is absolutely the best! Finally someone that understands what I want and executes it outstandingly",
     "Thomas Tyrie always walks out feeling 10/10, calling the service faultless from start to finish."),
    ("Nervous in, confident out", "Came in nervous with long thicky curly hair and left confident and fresh, when I say they know what theyre doing, they know what theyre doing",
     "harriet had never been to a barber before, and found the room friendly enough to ask what the words meant."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a beard trim ] &nbsp; [ a restyle ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you book the same again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a beard trim", "What decided it today: the barber, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a restyle, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rivington Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: очень многие приходят волнуясь, перед большой
  # сменой стиля или впервые в барбершоп; что именно успокаивает в первые
  # минуты, не сказано нигде
  "gap": "So many reviews start nervous: a big change, or a first time in a barbershop. What settles those "
         "first few minutes isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Rivington Street, a friend, or Google.",
    "What settles the first few minutes for someone nervous about a big change.",
    "Whether the coffee is known to clients who&rsquo;ve only ever booked and left.",
  ],
  "dyk": "Did you know we make proper coffee here too?",
  "dyk_cap": "already true: one review calls the coffee a definite plus",
  "ps": "",
 },
 {
  "slug": "shoreditch-nails-e2",
  "kind": "salon",
  "name": "Shoreditch Nails", "short": "Shoreditch Nails",
  "kicker": "shoreditch e2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "The best manicure of my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Laura, worth an hour&rsquo;s travel", "Definitely worth travelling an hour to get here. The team is lovely and friendly and I had the best manicure of my life here",
     "Lucia Sulas came in to have poor work from elsewhere fixed, and now comes here from now on."),
    ("Lottie and Hollie, praised for the detail", "Beautiful gel manicure done by Lottie today! She was so careful and patient when shaping and painting my nails",
     "Charlotte Weaver is obsessed with what Hollie created for her, calling out the attention to detail."),
    ("Four years, seven years, still consistent", "I love this place, I have been coming for four years and it&rsquo;s consistently great. Everyone takes such care and the designs always come out beautiful",
     "Francesca W has come for shellac for about seven years, calling the standards consistently high."),
    ("A birthday treat, and two small children", "I brought my two smaller children for a manicure and the nail technicians were wonderful. Both my children felt relaxed calmed",
     "Margot Noel came with her 12 year old sister, and G H brought a daughter for a birthday treat."),
  ],
  "router_chips": "[ a manicure ] &nbsp; [ a pedicure ] &nbsp; [ nail art ] &nbsp; [ something else ]",
  "lanes": [
    ("a manicure", "Would you book the same again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pedicure", "What decided it today: the artist, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("nail art, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Cleeve Workshops ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: несколько отзывов приводят детей, сестёр,
  # дочерей на праздник; знают ли остальные, что сюда можно всей семьёй,
  # не сказано нигде
  "gap": "More than one review arrives with a daughter, a little sister, or two small children. Whether other "
         "clients know a family visit is welcome here isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Cleeve Workshops, a friend, or Google.",
    "Whether clients know a birthday treat with children is welcome here.",
    "Whether the custom colour mixing is known beyond the clients who asked for it.",
  ],
  "dyk": "Did you know we can mix a custom colour for you?",
  "dyk_cap": "already true: one review had one made for a wedding",
  "ps": "",
 },
 {
  "slug": "what-the-barber-e1",
  "kind": "barber",
  "name": "What the&hellip;!! Barber", "short": "What the&hellip;!!",
  "kicker": "shoreditch e1",
  "guests": "clients", "guest": "client",
  "card_place": "at the chair",
  "q1": "What did you come in for today?",
  "hook": "Great little barbers, nice and friendly!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Nico, five years of the same chair", "Nico is brilliant. I&rsquo;ve been coming here for 5+ years",
     "Marky Scott calls a beard trim from Nico the best he&rsquo;s ever had."),
    ("Nicolo, for the particular ones", "he consistently provides an amazing haircut, always leaving me fresh. And I&rsquo;m extremely particular with my haircuts",
     "Michael Florio has come to him for six months, and Lloyiso Gijana thanks Nico for a very clean space too."),
    ("Akam, who knows how to use scissors", "Akam is great and the first barber in a while they I&rsquo;ve actually come back to for a 2nd cut. Someone who actually knows how to use scissors!",
     "vas vasilokonstantakis recommends Akam for a skin fade, and will definitely be coming back."),
    ("A walk-in on a lunch break", "Excellent haircut and in very good time. Perfect for after work or during lunch break",
     "Paget Fulcher walked in having just started working nearby, and thinks it may become his regular spot."),
  ],
  "router_chips": "[ a haircut ] &nbsp; [ a fade ] &nbsp; [ a beard trim ] &nbsp; [ something else ]",
  "lanes": [
    ("a haircut", "Would you book the same again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a fade", "What decided it today: the barber, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a beard trim, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Shoreditch High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: огромная часть отзывов длиной в два-три слова,
  # «great cut», «great service»; что именно было great, не сказано нигде
  "gap": "So many reviews here are three words long: great cut, great service. What exactly made it great "
         "isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Shoreditch High Street, a friend, or Google.",
    "What exactly made a great cut great, in their own words, beyond the three-word review.",
    "Whether walk-ins are known to people who assume they need to book.",
  ],
  "dyk": "Did you know we take walk-ins?",
  "dyk_cap": "already true: one review walked in and found a new regular spot",
  "ps": "",
 },
 {
  "slug": "45-curtain-road-ec2",
  "kind": "food",
  "name": "45 Curtain Road", "short": "45 Curtain Road",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "Wonderful service and great ambiance, cannot recommend it enough!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Ribana, named in review after review", "Ribana was very knowledgeable about the menu and wine list",
     "yonchrr calls a rescued phone from behind a table a memorable experience thanks to her, and Mally Zone1 came for the mussels on her recommendation."),
    ("Johnathon, the reason guests say they&rsquo;d return", "Super friendly, super attentive, and 100% the reason we would be back. The best server I&rsquo;ve ever had",
     "Meghan Gray calls him super helpful with allergies, naming Phillipo and Tanushka too."),
    ("Edoardo, second to none", "Eduardo was our server and he is absolutely amazing, his customer service skills are second to none",
     "Juwan Thompson followed Edoardo&rsquo;s recommendation to the miso glazed sea bass, and calls it delicious."),
    ("Japan meets coastal Spain", "The food was mostly delicious with a good mix of Spanish and Japanese flavours",
     "The same review names the crystal prawn tempura, the Rubia Gallega steak and the miso yuzu cheesecake as standouts."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ dinner ] &nbsp; [ drinks ] &nbsp; [ a celebration ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("drinks", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a celebration, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Curtain Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: почти каждый отзыв называет официанта по имени,
  # и почти никто не называет блюдо, за которым вернулся бы
  "gap": "Review after review names the server. Almost none names the dish they&rsquo;d come back for.",
  "asks": [
    "Whether a first visit came from walking down Curtain Road, a friend, or Google.",
    "Which dish a guest would come back for, named in their own words.",
    "Whether the bottomless brunch is known to guests who only ever come for dinner.",
  ],
  "dyk": "Did you know we do a bottomless brunch?",
  "dyk_cap": "already true: one review calls it really fun",
  "ps": "",
 },
 {
  "slug": "santo-remedio-shoreditch-ec2",
  "kind": "food",
  "name": "Santo Remedio Taqueria", "short": "Santo Remedio",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "A little slice of mesoamerican Heaven in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Yoselin, named again and again", "Our server Joselyn, made our experience truly wonderful with her friendly and attentive service",
     "Shona Bland puts it plainly: exceptional service, we love you Yoselin."),
    ("Arya and Pranav, a full room between them", "Vibes were on point, food was delicious and Aria and Bernal managed to serve a full room between them with ease",
     "D Michael celebrated a birthday with them, and rates the prawn tacos 11 out of 10."),
    ("Pork belly tacos, called the star of the show", "The pork belly tacos were absolutely the star of the show packed with flavour, perfectly cooked, and easily some of the best tacos I&rsquo;ve had",
     "Cobley calls them simple and authentic, not the usual Westernised kind packed with unnecessary flavours."),
    ("Seafood tacos, a rarity guests notice", "Most taquerias in London concentrate on meat of the walking kind. So, to find seafood (fish and prawns) on the menu",
     "Alessandro Bruno calls the prices honest and the food spot on, and adds that it&rsquo;s dog friendly too."),
  ],
  "router_chips": "[ tacos ] &nbsp; [ a margarita ] &nbsp; [ brunch ] &nbsp; [ something else ]",
  "lanes": [
    ("tacos", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a margarita", "What decided it today: the food itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("brunch, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Great Eastern Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: гости узнают о безглютеновом меню и о морских
  # тако уже за столом, как о приятной находке; знают ли об этом до прихода,
  # не сказано нигде
  "gap": "Guests discover the gluten-free menu and the seafood tacos at the table, as a happy surprise. "
         "Whether anyone knows before they walk in isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Great Eastern Street, a friend, or Google.",
    "Whether the gluten-free menu is known to guests before they choose where to eat.",
    "Whether the seafood tacos are known to guests who assume a taqueria means meat.",
  ],
  "dyk": "Did you know we do brunch at the weekend?",
  "dyk_cap": "already true: one review calls it a treat, chapulines included",
  "ps": "",
 },
 {
  "slug": "shoreditch-wine-house-e1",
  "kind": "food",
  "name": "Shoreditch Wine House", "short": "Shoreditch Wine House",
  "kicker": "shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "What an absolute Shoreditch gem!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Andrew and Ben, taking their time", "We were blown away by the lovely service from Andrew and Ben. They really took their time to welcome us in, they recommended some delicious tasters",
     "Clara Moschetta says Andrew took the time to help them pick, and calls the bruschetta scrumptious."),
    ("Boards guests call the best in London", "the best cheese and charcuterie boards I have ever had in London. Great price and generous portions and service was spot on",
     "Jun Wang calls the cheese board exceptional too, alongside a very big wine selection."),
    ("Tucked away, and that&rsquo;s the point", "cool but not try hard, tucked away enough to feel like you have discovered something special, and a wine list that keeps you coming back",
     "Richard Pender calls it friendly, cosy, non-pretentious: a low key hidden gem in the heart of Shoreditch."),
    ("A covered garden that forgets Shoreditch", "The outdoor area is very relaxing, I almost forgot we were in Shoreditch",
     "Clara Moschetta felt very at home in the covered garden, and James Tuck adds that it&rsquo;s dog friendly."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ a glass of wine ] &nbsp; [ a cheese board ] &nbsp; [ a bottle to take home ] &nbsp; [ something else ]",
  "lanes": [
    ("a glass of wine", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a cheese board", "What decided it today: the wine itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a bottle to take home, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "extra_chip": ["a wine I&rsquo;ve not tried", "something to eat", "a bottle to take home"],
  "love_chips": ["the wine", "the atmosphere", "all of it"],
  "first_chips": "[ walking down Shoreditch High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: снова и снова «не так просто найти», «hidden
  # spot», «difficult to find»; как гости всё-таки находят это место,
  # не сказано нигде
  "gap": "Review after review says the same thing: not easy to find, tucked away, a hidden spot. How guests "
         "find it anyway isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Shoreditch High Street, a friend, or Google.",
    "How guests found a place they describe as hard to find, in their own words.",
    "Whether the takeaway bottles are known to guests who only ever drink in.",
  ],
  "dyk": "Did you know you can take bottles home too?",
  "dyk_cap": "already true: one review names glass, bottle or takeaway",
  "ps": "",
 },
 {
  "slug": "passione-vino-ec2",
  "kind": "food",
  "name": "Passione Vino", "short": "Passione Vino",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "hook": "Passione Vino is an absolute gem in East London!",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("No wine list, and that is the point", "the real USP is the lack of a wine list. The team serve as a guides",
     "Conor Ross calls it really cool: you say what you like, and they pour two or three to taste before you choose."),
    ("Lorenzo, and the stories behind the bottles", "Lorenzo really made our evening with his special wine selections and stories behind them",
     "Callum says the team picked out wines that were perfect for them, after just one drink&rsquo;s worth of conversation."),
    ("Food that surprises the wine crowd", "The food surprised me, led to believe that the wine would be the main event, as it was just delicious! Tasted like authentic home-cooked Italian food",
     "Marco Saracista, writing in Italian, says the casarecce tasted exactly like his grandmother&rsquo;s."),
    ("Three floors, and a room of your own", "Really unique set up across 3 floors. Options for private room for a group booking too",
     "Dan Cresta wanted to host an evening here ever since discovering it, and George Comninos calls the downstairs perfect and very romantic."),
  ],
  "q1": "What brought you in today?",
  "router_chips": "[ a glass of wine ] &nbsp; [ dinner ] &nbsp; [ a bottle to take home ] &nbsp; [ something else ]",
  "lanes": [
    ("a glass of wine", "Would you have the same again, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("dinner", "What decided it today: the wine itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a bottle to take home, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "extra_chip": ["a wine I&rsquo;ve not tried", "something to eat", "a bottle to take home"],
  "love_chips": ["the wine", "the welcome", "all of it"],
  "first_chips": "[ walking down Leonard Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: главную фишку, отсутствие карты и подбор вина
  # разговором, гости узнают уже за столом; знают ли о ней до прихода,
  # не сказано нигде
  "gap": "Guests meet the no-list idea at the table, as a surprise. Whether anyone knows about it before they "
         "walk in, and what they expect when they do, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Leonard Street, a friend, or Google.",
    "Whether guests know about the no-wine-list idea before they arrive, and what they expect of it.",
    "Whether the private room upstairs is known to guests who only ever book a table for two.",
  ],
  "dyk": "Did you know we have a private room for groups?",
  "dyk_cap": "already true: one review hosted an evening here",
  "ps": "",
 },
 {
  "slug": "common-press-e2",
  "kind": "shop",
  "name": "The Common Press", "short": "The Common Press",
  "kicker": "bethnal green e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "love_chips": ["the books", "the welcome", "all of it"],
  "hook": "More than any other shop, it&rsquo;s a sanctuary for so many",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A bookshop that punches above its weight", "My favourite little bookshop that punches above its weight in terms of community, intersectionality, and charm",
     "Molly Kay calls these spaces really special, and asks people to keep them open."),
    ("Events with authors guests travel for", "They put on amazing events too, and manage to get in some incredible speakers and authors!",
     "Adam Campelo found an event online hours before it started, grabbed the last ticket, and calls the place magical."),
    ("Staff who hand you the right book", "picked up a really lovely book that was one of the staff recommendations",
     "Sean Cackoski had a great conversation with staff about books, and left with restaurant tips too."),
    ("An afternoon you can actually stay for", "There&rsquo;s coffee and plenty of table space, so you can easily sit and read for a while",
     "Anna Asher calls it a caf&eacute; and community space as much as a bookshop."),
  ],
  "router_chips": "[ a book ] &nbsp; [ a coffee ] &nbsp; [ an event ] &nbsp; [ something else ]",
  "lanes": [
    ("a book", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("an event, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bethnal Green Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: программу событий гости находят случайно, за
  # часы до начала или прямо в зале; как о ней узнают заранее, не сказано
  "gap": "The events programme turns up by accident here: found online hours before, or spotted on the "
         "noticeboard inside. How people hear about it in time isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Bethnal Green Road, a friend, or Google.",
    "How people hear about an event in time to come to it.",
    "Whether the caf&eacute; is known to people who think of this as a bookshop only.",
  ],
  "kind_ok": ["ticket"],   # подтверждено отзывом: «grabbed the last ticket»
  "extra_q": "What would you like to see more of on the shelves?",
  "extra_chip": ["a book I&rsquo;ve not read", "an event", "something new to try"],
  "dyk": "Did you know we run events with authors and speakers?",
  "dyk_cap": "already true: one review calls the line-up incredible",
  "ps": "",
 },
 {
  "slug": "eshk-hair-ec2",
  "kind": "salon",
  "name": "ESHK Hair Shoreditch", "short": "ESHK",
  "kicker": "shoreditch ec2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "Best cut of my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Cal, named again and again", "Best cut of my life by Cal! Super knowledgeable &amp; friendly, made great suggestions and gave loads of advice based on what I asked, and my cut is exactly what I wanted",
     "Harry Zonneveld calls him his go-to; Courtney Bianca says it was the best salon experience she has had."),
    ("Hair other places found difficult", "As someone with curly hair it can be tough to find people who understand how to cut it, and he did the most fabulous job",
     "Nick did the same for T. Maxim Owen&rsquo;s curls, and Millie took Isabella Dee from brown and grey to the blonde she wanted."),
    ("Honest before the scissors", "She was brilliant at explaining what I originally asked for might not suit and offered alternatives. Really appreciated this honesty",
     "Gabby Baker names the check-ins along the way; Max Chapman says the advice mattered as much as the cut."),
    ("How people walk back out", "He really took his time to listen to what I wanted to do with my hair and even gave me the confidence to be able to walk out with my hair styled",
     "Francesca Durkan says you can tell Jimo cares that you feel confident; Audra May left with advice for the year ahead."),
  ],
  "router_chips": "[ a cut ] &nbsp; [ colour ] &nbsp; [ cut and colour ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut", "Would you book the same stylist again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try someone else ] &middot; and why, in their own words"),
    ("colour", "What decided it today: the stylist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("cut and colour, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Charlotte Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: почти каждый отзыв называет мастера по имени
  # (Cal, Jimo, Uca, Maia, Millie, Nick, Markellos, Lina, Guy), но приходит
  # ли новый человек уже за конкретным мастером, не сказано нигде
  "gap": "Almost every review names a stylist. Whether a new client arrives already asking for one of them, "
         "or takes whoever is free that day, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first booking came from walking down Charlotte Road, a friend, or Google.",
    "Whether a new client arrives asking for a stylist by name.",
    "Whether the beauty room is known to people who come here for hair.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["colour", "a new style", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is a beauty room here too?",
  "dyk_cap": "already true: one review mentions the beauty salon",
  "ps": "",
 },
 {
  "slug": "bond-shoreditch-e2",
  "kind": "salon",
  "name": "Bond", "short": "Bond",
  "kicker": "arnold circus e2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "Found my new forever hairdresser",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Listening, not steering", "She was so easy to talk to and really listened to exactly what I wanted, rather than pushing her own idea of what I &lsquo;should&rsquo; get",
     "Jay took considerable time to understand exactly what anika ahmad wanted, and LL picks out how Ellie listens."),
    ("Curls, which other places found hard", "It&rsquo;s always a struggle to find a hairdresser who can cut curly men&rsquo;s hair well, but thankfully I&rsquo;ve found that place in Bond Shoreditch",
     "Ayah Kayali says Chloe got her curls right without scorching them, and Isabel Osborne calls Isabel incredible at curly hair."),
    ("People who came a long way for it", "I travelled from a long distance to get a specific treatment. Mark was good enough to do a zoom call prior to my appointment to answer all my questions",
     "Ruth Kellett followed Mickael here after years elsewhere, and Sandra Delgado plans to return on her next trip to London."),
    ("Leaving knowing something new", "I had a tailored haircut and learned things about my face and styles that nobody ever shared before",
     "Emma Keele says Jay always factors in face shape, and Andreea Rogojan was asked about her lifestyle and routine first."),
  ],
  "router_chips": "[ a cut ] &nbsp; [ colour ] &nbsp; [ a treatment ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut", "Would you book the same stylist again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try someone else ] &middot; and why, in their own words"),
    ("colour", "What decided it today: the stylist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a treatment, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Arnold Circus ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: два человека пишут, что записались в последний
  # момент и попали в тот же день, одна из них со скидкой; знают ли об этом
  # остальные, не сказано нигде
  "gap": "Two reviews booked at the last minute and came the same day, one of them at a lower price. "
         "Whether other clients know that can happen isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first booking came from walking through Arnold Circus, a friend, or Google.",
    "Whether clients know a same-day slot is sometimes possible.",
    "Whether the treatments are known beyond the people who came especially for one.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["colour", "a treatment", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we sometimes have a slot on the same day?",
  "dyk_cap": "already true: one review booked last minute and came that day",
  "ps": "",
 },
 {
  "slug": "muku-hair-e1",
  "kind": "salon",
  "name": "Muku Hair Shoreditch", "short": "Muku",
  "kicker": "shoreditch e1",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "My favourite hairdresser in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hair that other salons found stubborn", "I&rsquo;ve struggled for years to find a trusted hairdresser in London who truly understands how to work with Asian hair, and I finally hit the jackpot with Yuki",
     "Doroty S says her thick dark hair can be hard to work with and Yuki manages it; Mathilda Kung comes back for the small tricky requests."),
    ("Michael, and years of trusting him", "He listens, gives honest advice, and takes his time to get things just right",
     "Mike has gone from an undercut to past his shoulders with him, and Rachel Fullard travels in from Cambridgeshire."),
    ("Checking in, halfway through", "She checked in with me frequently to make sure I&rsquo;m happy with the style. This is my first time going a little out of my comfort zone",
     "Hannah Croft says Chika checked the length several times; YeJin says she asked plenty of questions first."),
    ("Short styles, which are hard to find", "If any women out there are looking for a stylist who is highly skilled with short styles, get an appointment with Kazu. I&rsquo;ve never had so many compliments on my hair",
     "Sarah Wellock calls good short cuts rare, and Susie Proctor and Gavin Smith both single Kazu out too."),
  ],
  "router_chips": "[ a cut ] &nbsp; [ colour ] &nbsp; [ a treatment ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut", "Would you book the same stylist again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try someone else ] &middot; and why, in their own words"),
    ("colour", "What decided it today: the stylist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a treatment, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Shoreditch High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: перманент, японское выпрямление, балаяж,
  # окрашивание всплывают по одному-два раза, почти всегда у постоянных;
  # знают ли о них те, кто ходит только стричься, не сказано нигде
  "gap": "Perms, Japanese straightening, colour and balayage each turn up once or twice, almost always from a "
         "regular. Whether clients who come for a cut know the rest isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Shoreditch High Street, a friend, or Google.",
    "Whether clients who come for a cut know about the colour and the treatments.",
    "Whether people know a dog is welcome here.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["colour", "a treatment", "something I&rsquo;ve not tried"],
  "dyk": "Did you know you can bring your dog?",
  "dyk_cap": "already true: several reviews mention how dog friendly it is",
  "ps": "",
 },
 {
  "slug": "butchers-salon-e2",
  "kind": "salon",
  "name": "Butchers Salon Shoreditch", "short": "Butchers",
  "kicker": "shoreditch e2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "The best cut I&rsquo;ve had in years",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Turning a vague idea into a cut", "She turned my incomprehensible waffling about the kind of haircut I wanted into the best cut I&rsquo;ve had in years",
     "Ashlee Webster says Cait always translates her requests perfectly, and Saskia Murray had hers understood then executed exactly."),
    ("Saying out loud what happens next", "Their stylists really listen and then explain each step of the cut and dry process",
     "R T says Gaia talked through every stage, and Lisa Younes says Amelia explains how the cut will lay before she starts."),
    ("Big changes, taken slowly", "Brad took lots of time to make sure I was happy. If you are thinking of a big change I would recommend, as he was thoughtful about ways to go slowly",
     "Duru Bebeko&#287;lu says Gaia understands her curls better than she does, and carmen navarro loved her curly bob straight away."),
    ("Ten years with the same person", "Jue Jue is amazing, he&rsquo;s been doing my hair for over 10 years and I wouldn&rsquo;t go anywhere else",
     "Hannah Bihuniak has had her colour from Natalia for more than five years, and Carolina Luna thanks Gaia and Judy for years of it."),
  ],
  "router_chips": "[ a cut ] &nbsp; [ colour ] &nbsp; [ a treatment ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut", "Would you book the same stylist again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try someone else ] &middot; and why, in their own words"),
    ("colour", "What decided it today: the stylist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a treatment, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ passing Hoxton station ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: массаж плеч и головы, чай, продукты и уход
  # перечисляет только тот, кто уже пришёл; знают ли о них до записи, не
  # сказано нигде
  "gap": "The shoulder and scalp massage, the tea, the care after the cut: only people already in the chair "
         "list these. Whether anyone knows before booking isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first booking came from passing Hoxton station, a friend, or Google.",
    "Whether clients know the massage comes with the appointment.",
    "Whether people who come for a cut know about the colour and the smoothing treatment.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["colour", "a treatment", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the massage comes with your appointment?",
  "dyk_cap": "already true: one review calls it complimentary",
  "ps": "",
 },
 {
  "slug": "shoreditch-spa-e2",
  "kind": "salon",
  "name": "The Shoreditch Spa", "short": "Shoreditch Spa",
  "kicker": "brick lane e2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "An oasis of calm",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("An oasis in the middle of it all", "An oasis of calm in the hustle and bustle of London, my favourite place to relax and unwind",
     "Clare Little calls it a lovely little hideaway, and Vi Ro has been coming for three or four years for the calm of it."),
    ("Being asked, all the way through", "Myriam was attentive, checking the amount of pressure applied and parts to focus on. I was completely relaxed and at ease",
     "Suley Dogan says Timandra found exactly the right pressure, and Balasubramani Gopal was talked through each stage."),
    ("Arriving as a gift, or as a pair", "I took my partner for treatments at Shoreditch Spa as a surprise birthday gift. He got a facial and I got a pedicure",
     "T Thompson&rsquo;s visit was bought for her and she is coming back; Liz Davis and her husband treated themselves on a trip from Memphis."),
    ("What people see in the mirror after", "I had an incredible HydraFacial, the therapist was excellent. My skin looked noticeably brighter and smoother afterwards",
     "Sandra Wong calls Danute&rsquo;s face massage out of this world, and an LED facial saved Emily Ormond before a wedding."),
  ],
  "router_chips": "[ a facial ] &nbsp; [ a massage ] &nbsp; [ nails ] &nbsp; [ something else ]",
  "lanes": [
    ("a facial", "Would you book the same again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a massage", "What decided it today: the therapist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("nails, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Brick Lane ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: половина пишет «хожу сюда годами», половина
  # приехала на несколько дней (Мемфис, «в следующий приезд», «жаль, живу
  # далеко»); кто из них наполняет запись, не сказано нигде
  "gap": "Half of the reviews come from people who have been coming for years, half from someone in London for "
         "a few days. Which of the two fills the diary isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Brick Lane, a friend, or Google.",
    "Whether the person is local or in London for a few days.",
    "Whether clients know a treatment can be bought as a gift.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a facial", "a massage", "something I&rsquo;ve not tried"],
  "dyk": "Did you know a treatment can be bought as a gift?",
  "dyk_cap": "already true: two reviews arrived here as gifts",
  "ps": "",
 },
 {
  "slug": "guys-dolls-e2",
  "kind": "salon",
  "name": "Guys &amp; Dolls Parlour", "short": "Guys &amp; Dolls",
  "kicker": "cheshire street e2",
  "guests": "clients", "guest": "client",
  "card_place": "at reception",
  "q1": "What did you come in for today?",
  "hook": "I travel just for this place",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A salon where men are comfortable", "Top salon, especially for men. You don&rsquo;t feel like it&rsquo;s all about blowdrys and nail varnish. I travel just for this place",
     "Naden Ammigan came for a first brow wax and has been back since; Jen Pitt was struck by how many men were in the room."),
    ("Spray tans, mostly first ones", "Amazing service, great consultation and I felt really comfortable. The results are perfect: a healthy glowing looking tan after washing off the next day",
     "Yasmin&rsquo;s first one was quick and she is coming back, and Laura Rowley had hers here before her wedding."),
    ("Kay, and people trying something new", "Had my first mani pedi. Kay did an amazing job, super helpful and relaxing! A real treat at a good price",
     "Samta Lalan calls Kay and her team consistently brilliant, and Arnaud E. plans to come once a quarter after his first pedicure."),
    ("Brows people get asked about", "Manpreet is incredibly talented and friendly. After she did my eyebrows everyone wanted to know who did them for me",
     "Kuldip Sahota comes for men&rsquo;s brow waxing, and Kelly Neser calls it the best brow experience she has had."),
  ],
  "router_chips": "[ nails ] &nbsp; [ waxing or brows ] &nbsp; [ a spray tan ] &nbsp; [ something else ]",
  "lanes": [
    ("nails", "Would you book the same again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("waxing or brows", "What decided it today: the therapist, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("a spray tan, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Cheshire Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: ногти, воск, нитка, брови, загар, массаж и даже
  # цвет волос, но почти каждый отзыв называет что-то ОДНО; знает ли клиент
  # про остальное, не сказано нигде
  "gap": "Nails, waxing, threading, brows, spray tans: almost every review names just one of them. "
         "Whether a client who comes for one knows about the rest isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Cheshire Street, a friend, or Google.",
    "Whether clients who come for one thing know what else is here.",
    "Whether men know they are as welcome here as anyone.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a spray tan", "brows or waxing", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we do spray tans too?",
  "dyk_cap": "already true: two of the most recent reviews came for one",
  "ps": "",
 },
 {
  "slug": "momlette-e2",
  "kind": "food",
  "name": "Momlette", "short": "Momlette",
  "kicker": "cheshire street e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "The best breakfast of my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("An English breakfast with Bengali spice", "The food was a perfect blend of the classic english breakfast and bengali flavors that elevated it to a heavenly experience",
     "Nowser Hussain came from Canada and calls it the best Bengali and UK breakfast going, and Aktar says if you know, you know."),
    ("The signature chai", "Delicious, filling and great value breakfast. The Momlette is fantastic, particularly with the signature chai",
     "Yukani Ng calls the chai a must-try, and Pei-Jun Huang had hers in the little garden at the back."),
    ("The garden people find by asking", "We were very warmly welcomed at the till. I asked about the secret garden area and she more than happily led us there",
     "Dillan calls it a nice small garden for your food or chai in the sun, and Pei-Jun Huang sat out there too."),
    ("Eggs, and what people leave with", "Poached eggs cooked to perfection and an excellent coffee also. Fast and friendly service too, and very reasonable prices",
     "J V picks out the spicy beef sausage in the mixed breakfast, and Singa Soilihi says the portions leave you satisfied."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ brunch ] &nbsp; [ chai or coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("brunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("chai or coffee, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Cheshire Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: сад сзади находят те, кто СПРОСИЛ, а один
  # отзыв прямо называет его «секретным»; знают ли о нём проходящие мимо,
  # не сказано нигде
  "gap": "The garden at the back turns up as a discovery: one guest had to ask before being taken there, another "
         "calls it secret. Whether people passing know it exists isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Cheshire Street, a friend, or Google.",
    "Whether guests know there is a garden at the back.",
    "Whether the signature chai is known to people who come for the breakfast.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["the signature chai", "a dish I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know there is a garden at the back?",
  "dyk_cap": "already true: one review had to ask before finding it",
  "ps": "",
 },
 {
  "slug": "dal-fiorentino-e2",
  "kind": "food",
  "name": "Dal Fiorentino", "short": "Dal Fiorentino",
  "kicker": "brick lane e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The bread has my heart",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The best Italian sandwiches in London", "Dal Fiorentino has the BEST Italian sandwiches in London! Been a repeat customer for the last 6 months",
     "Nirja Parekh says it reminds her of Florence every time, and Marcus Rossi brought his Italian dad, who was impressed."),
    ("Built in front of you, and quickly", "The sandwiches are built so quick they don&rsquo;t really get a queue, so no wait. Plenty of truffle taste and that lovely creamy cheese",
     "Charlotte Airey likes watching it cut in front of her, and Kieran Newman names the speed alongside the price."),
    ("A working lunch, sized for it", "This is my regular lunch spot. I&rsquo;ve had all their schiacciata sandwiches that come in small sizes: it&rsquo;s often precisely the perfect working lunch",
     "Mike E says small is a snack and large is a meal, and Karl Piper comes here for lunch every time."),
    ("The bread first, the filling after", "The sandwiches are extremely fresh and flavourful!! The bread has my heart!!",
     "Niven Lim yu walked in because the bread looked that good, and Alessandro Todini calls it the best focaccia in town."),
  ],
  "router_chips": "[ lunch ] &nbsp; [ a quick snack ] &nbsp; [ something sweet ] &nbsp; [ something else ]",
  "lanes": [
    ("lunch", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a quick snack", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something sweet, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Cheshire Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один постоянный объясняет разницу размеров,
  # другой пишет, что не может заказать «make your own», потому что он
  # только большой; знают ли остальные про размеры, не сказано нигде
  "gap": "One regular explains the two sizes, another cannot order the make-your-own because it only comes large. "
         "Whether people at the counter know the sizes isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Cheshire Street, a friend, or Google.",
    "Whether people know the sandwiches come in two sizes.",
    "Whether the regulars work nearby or come across London for it.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a sandwich I&rsquo;ve not tried", "something sweet", "something new"],
  "dyk": "Did you know the sandwiches come in two sizes?",
  "dyk_cap": "already true: one regular picks the small one as a working lunch",
  "ps": "",
 },
 {
  "slug": "thy-barber-e2",
  "kind": "barber",
  "name": "Thy Barber", "short": "Thy Barber",
  "kicker": "cheshire street e2",
  "guests": "clients", "guest": "client",
  "card_place": "by the chair",
  "q1": "What did you come in for today?",
  "hook": "I&rsquo;d almost rather not let people know",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Years in the same chair", "I&rsquo;ve been going here for 5 years nearly and Luca has never missed a step. Nailed it every single time",
     "Paul is celebrating ten years with Umberto, and Nikolay Karnev has been coming for seven."),
    ("Long hair and curls, cut with scissors", "One of the best cuts I&rsquo;ve had in London in 20 years. I have very long curly hair which is difficult to cut, but he knew exactly how",
     "Louie Norman points out they all trained as hairdressers, so a scissor cut is safe here, and Daniel A came with long thick hair."),
    ("Not only the haircut", "There&rsquo;s something ritualistic about coming to Thy Barber, it&rsquo;s not only about getting a haircut and trim",
     "Al calls the vibe chill, with good music and a beer while you wait; Jon B says the team make the room welcoming."),
    ("What it took to find the place", "I&rsquo;m super picky. I tried at least ten different barbers when I moved to London before finally finding Luca. He always takes his time",
     "Emily Church came only because she could not get in elsewhere and has stayed, and Brent Carson would be a regular if he lived here."),
  ],
  "router_chips": "[ a cut ] &nbsp; [ a beard trim ] &nbsp; [ cut and beard ] &nbsp; [ something else ]",
  "lanes": [
    ("a cut", "Would you book the same barber again, and who would you send here?",
     "[ same again ] [ I&rsquo;d try someone else ] &middot; and why, in their own words"),
    ("a beard trim", "What decided it today: the barber, the timing, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked right ]"),
    ("cut and beard, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Cheshire Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: две женщины пишут о стрижке здесь, одна
  # перешла от своего парикмахера насовсем; знают ли об этом снаружи, не
  # сказано нигде
  "gap": "Two of the reviews are from women, and one of them has moved here from her own hairdresser for good. "
         "Whether that is known outside the shop isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Cheshire Street, a friend, or Google.",
    "Whether women know they can book a cut here.",
    "Whether the coffee or beer is known before people arrive.",
  ],
  # подтверждено отзывами: «complimentary espresso», «complimentary
  # coffee (or beer)», «grab a beer while you wait»
  "kind_ok": ["coffee"],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a beard trim", "a scissor cut", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is a coffee or a beer while you wait?",
  "dyk_cap": "already true: three reviews mention it as a surprise",
  "ps": "",
 },
 {
  "slug": "orbit-coffee-e2",
  "kind": "food",
  "name": "Orbit Coffee", "short": "Orbit",
  "kicker": "cheshire street e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Finally a proper coffee",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A detour people say is worth it", "I&rsquo;ve lived in the area for 6 years and tried all of the local coffee spots. Orbit is definitely the best. Take a quick detour from Brick Lane and give it a try",
     "Guy Snook says it is well worth a step off the main road, and O Akkaya calls it finally a proper coffee near Brick Lane."),
    ("The matcha, ordered its own way", "I had the matcha with double espresso, and I haven&rsquo;t looked back. Definitely THE best coffee in the area for sure",
     "Elizabeth U and Jonathan Webb both call it the best matcha in east London, and Blue Sky calls it perfect."),
    ("The same cup, every time", "The iced brew is the standout for me as it&rsquo;s always smooth, refreshing and consistent. Their hot coffee is just as impressive, every time",
     "Cecilia George lists what a good iced latte should have and says this one had all of it, and Katharina Erdmann is coming back for the cold brew."),
    ("What sits next to the coffee", "The best blueberry and coconut muffin that I ever had! Great coffee as well, and so pleased that we found this place",
     "Matilda Bailey had the same cake, Aleyna picks the almond croissant, and Keely Perry took a spare one for the journey home."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Cheshire Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: почти каждый отзыв говорит «новое место»,
  # «в первый раз», «моё новое любимое»; что приводит сюда во второй и
  # третий раз, пока не сказал никто
  "gap": "Almost every review says new, or first time, or my new favourite. What brings the same person back "
         "a second and a third time hasn&rsquo;t been said yet by anyone.",
  "asks": [
    "Whether a first visit came from walking down Cheshire Street, a friend, or Google.",
    "What brings someone back a second time, while the shop is still new to everyone.",
    "Whether people know they can sit in rather than take away.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a matcha", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know you can have the matcha with a double espresso?",
  "dyk_cap": "already true: one review orders it that way and hasn&rsquo;t looked back",
  "ps": "",
 },
 {
  "slug": "babel-grill-e1",
  "kind": "food",
  "name": "Babel Grill House", "short": "Babel",
  "kicker": "brick lane e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "A quiet space in the middle of busy Brick Lane",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Quiet, a step off the noise", "A quiet space in the middle of busy brick lane with insanely delicious food. I specially recommend the baba ghanouj and the Tabbouleh",
     "Rikz RK calls it the hidden gem on a busy high street, and Sylwia Joanna came across it by accident and stayed."),
    ("The platter for two", "Definitely value for money on the two sharer selection. We struggled to eat a lot of it due to the size",
     "Danika Brar calls the platter for two a great deal, and Ryan Pangrle picks the baba ganoush and falafel out of it."),
    ("Arriving on your own", "I came here alone for a hot meal after a long day. The lamb chop and the veal liver is unbelievably fresh, full of flavour",
     "yuefan wang calls it a good place to eat alone and was brought hummus on the house; Moosa Khan was let stay on after an event."),
    ("Who is looking after the room", "Hassan is a great person! Exceptional food and service. Genuinely recommend people to come to this branch specifically",
     "Nora Awale names Abdelrahman as a good host, and Rimas Bancewicz says H Mohamed made the evening."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ lunch ] &nbsp; [ mezze to share ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("mezze to share, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Brick Lane ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один гость сидел в отдельной комнате, другого
  # оставили после мероприятия, третий приходил с детьми; знают ли снаружи,
  # что здесь можно посадить компанию, не сказано нигде
  "gap": "One guest sat in the private room, another was allowed to stay on after an event, a third came with "
         "children. Whether people know a group fits here isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Brick Lane, a friend, or Google.",
    "Whether guests know there is a private room for a group.",
    "Whether the platter for two is known before people sit down.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "the platter to share", "something new"],
  "dyk": "Did you know there is a private room for a group?",
  "dyk_cap": "already true: one review sat in it",
  "ps": "",
 },
 {
  "slug": "kahaila-e1",
  "kind": "food",
  "name": "Kahaila Caf&eacute;", "short": "Kahaila",
  "kicker": "brick lane e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best coffee on Brick Lane",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The cup people came for", "I visited Kahaila this morning and I need to say it was the best coffee I&rsquo;ve ever tried. The girls made me smile even though the bad weather outside",
     "Ben Warburton calls it the best coffee on Brick Lane, and Sue Cee would go out of her way for another one."),
    ("The carrot cake", "Excellent customer service. You should come and try carrot cake: the best carrot cake we tried",
     "Caroline Andr&eacute; calls her slice generous and excellent, and Klara Karavezyroglou-Mevi says the almond croissants are worth the trip."),
    ("A charity behind the counter", "I really respect that it&rsquo;s run by a charity, that&rsquo;s not an easy thing to keep going, and it shows in the warmth of the place",
     "One visitor calls it a place locals use rather than tourists, and Bert Onsia calls it a relief after touristy London."),
    ("A room you can actually stay in", "Staff are friendly and the seating area is sizable while still not getting too noisy even when it&rsquo;s busy",
     "Ben Morris calls it his go-to spot for a work meeting, and Kitty Willow picks the iced coffee and the freshly made cookies."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ brunch ] &nbsp; [ cake ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("brunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("cake, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Brick Lane ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: про благотворительность за кафе пишут один-два
  # человека, и один из них узнал об этом, уже сев за столик; знают ли
  # проходящие по Brick Lane, за что платят, не сказано нигде
  "gap": "The charity behind the caf&eacute; turns up in one or two reviews, and one of them only found out after "
         "sitting down. Whether people on Brick Lane know what their coffee pays for isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Brick Lane, a friend, or Google.",
    "Whether guests know the caf&eacute; is run by a charity.",
    "Whether people know they can sit and work here on a weekday.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["cake", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the caf&eacute; is run by a charity?",
  "dyk_cap": "already true: one review calls that the warmth of the place",
  "ps": "",
 },
 {
  "slug": "nude-coffee-e1",
  "kind": "food",
  "name": "Nude Coffee Roasters", "short": "Nude",
  "kicker": "hanbury street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The coffee was perfection. No notes.",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Roasted in the same room", "As far as speciality coffee shops go this one is amazing. Staff were kind, knowledgeable and friendly, and the fact they roast their coffee in house is very cool",
     "Barney Wiles calls the in-house roasting the main attraction, and Iris Rose rates it among the best specialty spots in east London."),
    ("A conversation about your own kit", "Had a really good conversation with them about the perfect roast for my wife and her pour over. Bought the beans and had a very good piccolo",
     "Kacey Mair had hers ground to suit her equipment, and Olesia says they pay attention to your taste."),
    ("Regulars measured in years", "This was my remote office in 2010. I love coming here. This is where I discovered flat whites, and they are just as good now as they were then",
     "M Meilleur comes at least twice a month, and Olesia calls herself a new regular after one visit."),
    ("Kindness past the counter", "We left our backpack behind by accident. They made sure our bag was safe and even waited after hours for us to return, which was really generous",
     "Masum ahmed names Madoka and Ha Hun for the welcome, and polet picks out Piero for patience."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ beans to take home ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("beans to take home", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Hanbury Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: те, кто покупает зёрна, пишут про помол под
  # свою технику и про обжарку на месте; знают ли об этом те, кто заходит
  # только за чашкой, не сказано нигде
  "gap": "The people who buy beans write about the grind and the roasting. Whether someone who came in for a "
         "single cup knows they can take the same coffee home isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Hanbury Street, a friend, or Google.",
    "Whether people who come for a cup know they can take the beans home.",
    "Whether guests know the roasting happens in this room.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["beans to take home", "something to eat", "a coffee I&rsquo;ve not tried"],
  "dyk": "Did you know we grind the beans to fit your kit at home?",
  "dyk_cap": "already true: one review had hers ground for a moka pot",
  "ps": "",
 },
 {
  "slug": "grounded-london-e1",
  "kind": "food",
  "name": "Grounded London", "short": "Grounded",
  "kicker": "whitechapel e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Our best breakfast in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The French toast", "This was our best breakfast in London! The French toast was so light and fluffy, served with yogurt and berries",
     "Agnes calls it the best she has had, and Jennie Marie came back twice for it."),
    ("A full English without the pork", "Really nice spot for a beef and turkey full english. Everything tasted spot on, and I think this might be the spot for it",
     "Shahzeb Rana and Usman saeed both came for the halal brunch, and Sophie Johnson picks out the range."),
    ("Waiting outside, and staying anyway", "We waited outside but staff were attentive, got us in quickly, and it is worth travelling for",
     "Mar&iacute;a Fernanda V&aacute;zquez says the wait is worth it, and Nasima Begum tells friends to come early."),
    ("Four mornings in a row", "We came here about 4 days in a row during our stay in London. Dillon and Ella were beyond great, super friendly",
     "M.O. Gani has been twice in a month, and Daniel would eat here daily if he lived closer."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ brunch ] &nbsp; [ lunch ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("brunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("lunch, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Whitechapel Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: несколько человек предупреждают про очередь в
  # выходные, и ровно один пишет, что будним утром здесь очень спокойно;
  # знают ли об этом те, кто развернулся в субботу, не сказано нигде
  "gap": "Several reviews warn about the weekend queue, and one says a weekday morning here is calm. Whether "
         "the people who turned away on a Saturday know that isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Whitechapel Road, a friend, or Google.",
    "Whether people who gave up on a weekend queue know a weekday morning is quiet.",
    "Whether the French toast is known to guests who come for the full English.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["the French toast", "a dish I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know a weekday morning here is quiet?",
  "dyk_cap": "already true: one review calls it exceptionally tranquil",
  "ps": "",
 },
 {
  "slug": "sushinoen-e1",
  "kind": "food",
  "name": "Sushinoen", "short": "Sushinoen",
  "kicker": "aldgate east e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best sushi of my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The fish itself", "The quality was outstanding, especially the sashimi platter on a bed of fresh ice. Every piece tasted incredibly fresh",
     "Markus M&uuml;ller and Car Wer call it the best sushi of their lives, and Reggy Joannes watched it made."),
    ("A maki named after the street", "High quality sushi at reasonable prices, in a very cute restaurant. The London London Maki are a 10/10",
     "Ayra Elysa picks the Aldgate Maki out of a whole dinner, and CC calls it the best Japanese in Aldgate."),
    ("Evenings that were about something", "My husband and I truly enjoyed a romantic dinner here. We shared plum wine and a large boat of assorted sashimi",
     "Ayra Elysa came for an anniversary, and Bianca Karr calls it a good place for the family."),
    ("On the way home from work", "I love to get their takeaway when I finish work. The bento was superb and freshly made, and it is always busy even late",
     "Sandersy Streams brought her dog in while the sushi was made, and Valentino Braga Aquino came at lunch."),
  ],
  "router_chips": "[ sushi ] &nbsp; [ ramen ] &nbsp; [ a bento to take away ] &nbsp; [ something else ]",
  "lanes": [
    ("sushi", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("ramen", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a bento, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down White Church Lane ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один любит низ, другой верх, третий террасу,
  # и каждый пишет об этом как о находке; знают ли гости, что можно
  # выбрать, не сказано нигде
  "gap": "One guest prefers downstairs, another the upstairs room, a third the terrace, each as a discovery. "
         "Whether people know they can choose isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down White Church Lane, a friend, or Google.",
    "Whether guests know they can choose between the rooms and the terrace.",
    "Whether the takeaway bento is known to guests who only ever sit in.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["ramen", "a dish I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know we put Studio Ghibli films on the wall?",
  "dyk_cap": "already true: one review found it by chance at lunch",
  "ps": "",
 },
 {
  "slug": "exmouth-coffee-e1",
  "kind": "food",
  "name": "Exmouth Coffee Company", "short": "Exmouth",
  "kicker": "whitechapel e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best breakfast around here",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Portions that get shared", "Coffee is good, food is delicious and nutritious. Portions are WOW. If you come with friends it would make sense to share one dish",
     "Krzysztof Jasik calls his massive and worth the price, and Darcey BM says her brunch was enormous."),
    ("A Saturday spot people miss", "I lived in London for 3 years and this was my go-to every Saturday. I always had my designated spot and became friends with the staff. I miss this place",
     "Georges Arnaout comes every work trip, and Daniela Maeder came several days running on her holiday."),
    ("The walls", "A wide variety of food and pastry selection and a great interior. I completely love the personalised wall with drawings and messages from previous customers",
     "Nakul Sharma calls the wall of banknotes the real catch, and Chris Tofield says you can still hear each other despite the road."),
    ("A halal breakfast with a character", "Best place in London for halal breakfast, finally a halal place with a quirky creative interior. The all day sausage breakfast is a top hit",
     "Oscar Palomino calls it the best breakfast around here, and Sofia Bgnz picks out how many options there are."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ lunch ] &nbsp; [ coffee and cake ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("coffee and cake, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Whitechapel High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: гости описывают то, что видно только внутри
  # (стена с записками, стена с купюрами, тишина при шумной улице); как
  # человек выбирает эту дверь снаружи, не сказано нигде
  "gap": "Guests describe things you can only see once inside: the wall of messages, the banknotes, the quiet "
         "despite the road. How someone chooses this door from the street isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Whitechapel High Street, a friend, or Google.",
    "Whether guests know they can add something to the wall themselves.",
    "Whether the gallery next door brings people in.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "something sweet", "something new"],
  "dyk": "Did you know you can leave a drawing on the wall?",
  "dyk_cap": "already true: one review came for the messages other guests left",
  "ps": "",
 },
 {
  "slug": "brush-lever-e1",
  "kind": "food",
  "name": "Brush &amp; Lever", "short": "Brush &amp; Lever",
  "kicker": "princelet street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "An oasis of coffee and calm",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A breath just off Brick Lane", "I loved the atmosphere just off Brick Lane, a fresh air break from the hustle. I felt like I could take a breath",
     "Emma Maciaszek calls it tucked in the backstreets, and Grace Rowlands says it is worth the short detour."),
    ("The cup itself", "The best coffee shop in East London. The coffee is incredibly smooth, almost like drinking chocolate, yet balanced",
     "James Finlay picks the flat white as the best in the area, and Andrea Merlonghi says so of the iced latte."),
    ("The walls are for sale", "Really good coffee and warm friendly staff with great taste in books. All the art on the walls is available to purchase",
     "Dominic Stokes likes that they sell art too, and katha names the coffee and the art in one breath."),
    ("A family behind the counter", "Friendly family run space and maybe the best coffee in Shoreditch. They really care about what they do",
     "Blake Rogan names Ayesha for the welcome, and Jordan Gonzales came every morning from a hotel nearby."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a pour over ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a pour over", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Princelet Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: ровно один гость заметил рычажную машину, в
  # честь которой названо место, и один-два — что картины продаются;
  # знают ли остальные у стойки, не сказано нигде
  "gap": "One review noticed the hand lever machine the shop is named after, one or two that the art is for "
         "sale. Whether anyone else at the counter knows isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Princelet Street, a friend, or Google.",
    "Whether guests know the art on the walls can be bought.",
    "Whether people know the espresso is pulled by hand.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["the date latte", "a pour over", "something I&rsquo;ve not tried"],
  "dyk": "Did you know every espresso here is pulled by hand?",
  "dyk_cap": "already true: one review spotted the lever machine",
  "ps": "",
 },
 {
  "slug": "noxy-brothers-e1",
  "kind": "food",
  "name": "Noxy Brothers", "short": "Noxy",
  "kicker": "spitalfields e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Excellent coffee. No fuss. Just done properly.",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Known by name, and by order", "I visit this place almost every day, and the staff are genuinely brilliant. They already know my order by heart and always greet me with a smile",
     "Darrell Jackson says Ronny remembered his name and drink after one visit, and Claudia Oliveira comes every morning."),
    ("The people who work the market", "I work the Market at weekends and grab about 3 coffees from here during the day. Always quality, all the staff consistent and hard working",
     "v has made this the spot near Liverpool Street for three years, and Tavishi Yadav comes daily for a coffee or a bagel."),
    ("Drinks nobody had tried before", "Stopped by for an iced lychee matcha and it was such a refreshing surprise. I&rsquo;d never tried the combination, but it worked really well",
     "Gabe picks the Mediterranean matcha, and Mar&iacute;a Mart&iacute;nez says the oat matcha is a must."),
    ("Bagels, and what goes beside them", "Did not disappoint. Great vanilla cold brew and one of the BEST bagel and cream cheese I&rsquo;ve ever had",
     "Olufemi Davies says you have to try the peanut butter banana bread, and Mia came every morning of a four day stay."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ a bagel ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a bagel, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Spitalfields Market ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: меню намеренно обновляется, и постоянный
  # гость узнал об уходе любимой позиции только у стойки; что из меню
  # постоянные оставили бы, не спрашивал никто
  "gap": "The menu is kept moving on purpose, and a regular of years found out at the counter that a favourite "
         "had gone. Which items the regulars would keep isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Spitalfields Market, a friend, or Google.",
    "Which items the regulars would vote to keep on the menu.",
    "Whether people who come for coffee know about the bagels.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a bagel", "a matcha", "something I&rsquo;ve not tried"],
  "dyk": "Did you know something new joins the menu every few weeks?",
  "dyk_cap": "already true: the Mediterranean matcha arrived that way",
  "ps": "",
 },
 {
  "slug": "zerotoone-coffee-e1",
  "kind": "food",
  "name": "ZeroToOne Coffee", "short": "ZeroToOne",
  "kicker": "spitalfields e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Favourite coffee in London so far",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Drinks that exist nowhere else", "This is the only coffee shop where I would dare try a speciality drink rather than regular coffee. The pink peppercorn latte was delicious",
     "Melissa Emerson calls the salted latte one of the best drinks she has had, and Iana Siergieieva the hojicha."),
    ("Being shown how to order", "I&rsquo;m not much of a coffee person and had no clue what to say inside. Joseph helped me figure out how to order",
     "Denise Anne Molina was asked what she does not like first, and Lan Vo says they talk about the drinks with care."),
    ("First stop off the train", "Whenever I get off at Liverpool Street my first stop is always here for a takeaway flat white. The staff are welcoming",
     "Agape Harmani has lived here six years and calls it the best in the area, and ia came three times for three drinks."),
    ("The plain coffee, too", "One of the best flat whites I&rsquo;ve had in a long time. It was so good I ordered an espresso afterwards, just as good",
     "Leyla calls the filter exceptional, and Mohammed Al Mutawa rates the Pink Honey Catimor among the best pour overs."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a signature drink ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a signature drink", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Widegate Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: одни заказывают фирменные напитки и приходят в
  # восторг, другие берут флэт уайт и про остальное меню не упоминают
  # вовсе; знают ли они у стойки, что тут есть, не сказано нигде
  "gap": "Half the reviews order a signature drink and are amazed, half order a flat white and never mention "
         "the rest. Whether they knew what was possible isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Widegate Street, a friend, or Google.",
    "Whether people who order a flat white know about the signature drinks.",
    "Whether guests arrive off the train at Liverpool Street or live nearby.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a signature drink", "a pour over", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is a pink peppercorn latte on the menu?",
  "dyk_cap": "already true: one review calls it something special",
  "ps": "",
 },
 {
  "slug": "high-grade-coffee-e1",
  "kind": "food",
  "name": "High Grade Coffee", "short": "High Grade",
  "kicker": "brick lane e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "A really nice little discovery",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Found by people who live here", "I&rsquo;ve lived around Shoreditch for years and never realised there was a coffee shop tucked away this close to Brick Lane",
     "The London Guru calls the space compact and cosy, and Erik Ol&aacute;h a lovely little shop."),
    ("The decaf that changed a mind", "The best and only drinkable decaf flat white I ever had. I told Liam I never like decaf, and he let me try theirs",
     "Peter Dady is no coffee drinker and calls the americano fantastic; Ulrich Kamper names the cappuccino."),
    ("The blueberry matcha", "Coffee is great, but special mention to the BLUEBERRY MATCHA. It was so delicious we ordered another right away",
     "Hind&rsquo;s friend loved it too, and Saritha says the matcha here seems to be very good quality."),
    ("Every single day", "The staff are the most genuine, lovely people ever. I come here every single day just to see them. They make me smile",
     "Barnaby Fishersmith calls it a daily staple and names Stevie and Vera."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ beans to take home ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("beans, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Truman Brewery ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: про зёрна со свежими датами обжарки, кружки
  # ручной работы и кофейные штуки пишут два-три человека, и один из них
  # добавляет это через «кстати»; знают ли остальные, не сказано нигде
  "gap": "The beans with fresh roast dates, the handmade cups, the coffee things: two or three reviews "
         "mention them, one as an afterthought. Whether the queue knows isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from the Truman Brewery courtyard, a friend, or Google.",
    "Whether people waiting for a coffee know the beans and cups are for sale.",
    "Whether guests know the decaf here is worth trying.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["the blueberry matcha", "beans to take home", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we sell the beans and the cups too?",
  "dyk_cap": "already true: one review took beans home and checked the roast dates",
  "ps": "",
 },
 {
  "slug": "oat-coffee-e1",
  "kind": "food",
  "name": "Oat Coffee", "short": "Oat",
  "kicker": "brick lane e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "The best latte experience I&rsquo;ve ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The cookies", "The chocolate chip cookie is unreal. The perfect texture with the best amount of chocolate chips",
     "Chase Zammit calls it the best of his life, and Matthew says get the doughy one for the sea salt."),
    ("Drinks made to your taste", "Best customizable drink spot in Brick Lane. The staff are great at customizing them to your taste",
     "Nishat Tasnim begs them never to drop the peach and blood orange soda, and Ruby Geddes picks the Yew."),
    ("A stop on the street art walk", "After a long street art walk we were looking for a coffee, and there it was. Colourful, bright and relaxed",
     "Jim Vision says locals love it and visitors find it while mooching the street art."),
    ("Baked in the building", "I am taken aback by the beauty of this croissant, one of the most stunning I&rsquo;ve seen, and the taste too",
     "Claude Goddard calls the crookie genius, and Joe Adams has been coming for three years and names Emma."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha or soda ] &nbsp; [ something baked ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha or soda", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something baked, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Brick Lane ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: фирменные напитки всплывают по одному разу
  # (Yew, персик с кровавым апельсином, манго-матча, dirty chai), и один
  # гость прямо просит не убирать любимый; что оставить, не спрашивал никто
  "gap": "The signature drinks each turn up once, and one guest used a review to ask that a favourite never be "
         "taken off. Which of them people would keep isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Brick Lane, a friend, or Google.",
    "Which of the signature drinks guests would keep on the board.",
    "Whether guests know the baking is done here.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a signature soda", "something baked", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the drinks can be made to your taste?",
  "dyk_cap": "already true: one review calls it the best spot for it on Brick Lane",
  "ps": "",
 },
 {
  "slug": "gecko-coffeehouse-e1",
  "kind": "food",
  "name": "Gecko Coffeehouse", "short": "Gecko",
  "kicker": "shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "New favourite spot",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Plant-based, done properly", "A relaxed atmosphere, friendly staff and a completely plant based menu, exactly the kind of caf&eacute; we need more of",
     "Gadd calls it a really good find, and Tali Avron a lovely place with great service."),
    ("The pancakes", "It has to be outstanding to make us prefer sweet over savoury, and here the pancakes did it. The best I have eaten",
     "Zoe Jones says they were worth getting up at 4am for, and T Patel picks the blueberry matcha ones."),
    ("A chef people came back for", "Three of us shared every single plate on the menu because we could not choose. Head chef Elliot is a culinary genius",
     "Aaron Miller calls the food exceptional and the value crazy, and Robin Wright says not to miss it."),
    ("The room downstairs", "Very cosy atmosphere downstairs, like a mix of library and airport lounge, but with mood lighting and plants",
     "Rufat Rassulov calls it a Bali vibe good for studying, and Marco D calls it a hidden section."),
  ],
  "router_chips": "[ brunch ] &nbsp; [ a coffee ] &nbsp; [ dinner ] &nbsp; [ something else ]",
  "lanes": [
    ("brunch", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("dinner, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bethnal Green Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один гость просит разрешить ноутбуки в
  # выходные, другой просит запретить; кого из них больше, не спрашивал
  # никто
  "gap": "One guest asks in a review that laptops be allowed at the weekend, another asks that they not be. "
         "Which of the two your regulars agree with isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Bethnal Green Road, a friend, or Google.",
    "Whether guests would rather have laptops at the weekend, or not.",
    "Whether people know about the student discount.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something from the specials", "a coffee I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know there is a student discount?",
  "dyk_cap": "already true: two reviews mention it as a nice surprise",
  "ps": "",
 },
 {
  "slug": "jolene-redchurch-e2",
  "kind": "food",
  "name": "Jolene Redchurch Street", "short": "Jolene",
  "kicker": "redchurch street e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "There&rsquo;s a reason there&rsquo;s a queue",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The sausage roll", "I&rsquo;ve lived in London for years and can&rsquo;t believe this is my first time trying Jolene. The best sausage roll I&rsquo;ve EVER had",
     "LAC 29 came back several days in a row for it, and Biscuit calls them fresh, fresh, fresh."),
    ("Pick anything on the counter", "There&rsquo;s a reason there&rsquo;s a queue. Close your eyes and pick any pastry, you are guaranteed to smile at the first bite",
     "Ezequiel Consoli plans his London trips around it, and Serena calls the chocolate pain suisse moreish."),
    ("The scones", "Cheese and onion scone was out of this world, one of the best scones I&rsquo;ve had in London",
     "Anna Kullander calls hers a banger with no notes, and H picks out the cheese and chive one."),
    ("Comfort, and the bread", "This bakery gets the word comfort food better than I&rsquo;ve ever experienced, the type of food I&rsquo;d want on a bad day",
     "Jane calls the seeded sourdough loaf really great, and Floriane Ying recommends it too."),
  ],
  "router_chips": "[ a pastry ] &nbsp; [ a coffee ] &nbsp; [ bread ] &nbsp; [ something else ]",
  "lanes": [
    ("a pastry", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("bread, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Redchurch Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: устройство места (навынос, скамейки снаружи,
  # выпечку кладёшь в пакет сам) люди описывают как открытие уже у стойки;
  # знают ли об этом до очереди, не сказано нигде
  "gap": "How the place works, takeaway, benches outside, bagging the pastries yourself, gets described as a "
         "discovery at the counter. Whether people know before they queue isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Redchurch Street, a friend, or Google.",
    "Whether people know it is takeaway with benches outside before they arrive.",
    "Whether guests who come for pastries know about the bread.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["bread to take home", "a pastry I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know we bake the sourdough loaves here too?",
  "dyk_cap": "already true: one review calls the seeded loaf really great",
  "ps": "",
 },
 {
  "slug": "coffee-shop-100-e1",
  "kind": "food",
  "name": "The Coffee Shop", "short": "The Coffee Shop",
  "kicker": "one hundred shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "One of the best americanos of my life",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A morning that repeats", "My favourite coffee spot in Shoreditch. I look forward to my morning flat white and almond croissant here",
     "&#379;aneta Dawidowska calls it the best coffee in Shoreditch, and Marcel van der Basch names the cappuccino."),
    ("The cup, done right", "One of the best americanos of my life. No milk or sugar needed, the coffee was brewed to perfection",
     "Naleut says it is one of the few places that does not boil the oat milk, and Lev F picks the iced oat latte."),
    ("A room that holds everyone", "Fast WiFi and lots of comfy seats. I haven&rsquo;t seen a space so harmonious between working people and families",
     "Raf calls it amazing to work from, and Yen Bui comes here to work for a change of scenery."),
    ("Long afternoons", "Our favourite place for conversations, a laptop, or just reading. You can sit all day and no one would bother you",
     "Marcos Daniel uses it for client meetings, and Lev F points out the plugs near the tables."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ breakfast ] &nbsp; [ a meeting ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("breakfast", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a meeting, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Shoreditch High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: ровно один гость объясняет, что зайти можно
  # прямо с улицы, а не только через лобби отеля; знают ли об этом
  # проходящие мимо, не сказано нигде
  "gap": "One review has to explain that you can come in from the street and not only through the hotel lobby. "
         "Whether people walking past know the door is theirs isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from the street, the hotel, or Google.",
    "Whether people know they can come in without staying upstairs.",
    "Whether the terrace is known to guests who sit inside.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something to eat", "a coffee I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know you can come straight in from the street?",
  "dyk_cap": "already true: one review had to point it out",
  "ps": "",
 },
 {
  "slug": "nkora-coffee-e2",
  "kind": "food",
  "name": "Nkora Coffee", "short": "Nkora",
  "kicker": "hackney road e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The best matcha I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The matcha", "The best matcha I&rsquo;ve had in London. They use really high quality, premium matcha",
     "Claire Fredrickson says the same of the latte, and Jade Sheils calls it high grade with a vibrant taste."),
    ("Cold brew and filter", "I&rsquo;ve fallen in love with their cold brew and filter coffee, and I&rsquo;ve been here daily since my first visit",
     "Lika calls the cold brew one of the best in London, and Paulo da Silva would walk a mile for it."),
    ("The sandwiches", "Service in here was lovely and it&rsquo;s a cute spot for a sandwich. There was a good amount of filling for a fair price",
     "Jessica Jeffries says the bread was so fresh, and Gabrielle Brooks names the flapjack."),
    ("The garden at the back", "Very sweet staff and an extremely tasty cookie. The garden is small, but with the space to yourself it is relaxing",
     "Cristian Garcia stops for an espresso in the back garden on his early walks to work."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ a sandwich ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a sandwich, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Hackney Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: про садик сзади пишут двое, и оба как об
  # открытии; знают ли о нём те, кто берёт навынос, не сказано нигде
  "gap": "Two reviews found the small garden at the back and stayed in it. Whether the people taking their "
         "coffee away know it is there isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Hackney Road, a friend, or Google.",
    "Whether people know there is a garden at the back.",
    "Which of the rotating filter coffees guests would keep.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a matcha", "a sandwich", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is a small garden at the back?",
  "dyk_cap": "already true: two reviews found it and stayed",
  "ps": "",
 },
 {
  "slug": "blacklock-shoreditch-ec2",
  "kind": "food",
  "name": "Blacklock Shoreditch", "short": "Blacklock",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best Sunday roast in London by far",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The Sunday roast", "Best Sunday roast in London by far. The staff come around regularly to refill your gravy boats, so you&rsquo;re never short",
     "Giron Ran wishes he could have the gravy all the time, and Gabriel Wong calls the Yorkshire gigantic."),
    ("The All In", "Incredible as always. The All In is a showstopper whether it&rsquo;s your first time or your 50th",
     "Tsz Hey Lam doubts you find better steak at this price in London, and Tawfiq Adnan calls it the best in town."),
    ("An evening that got rescued", "The staff here are unmatched. Claire, Iwona and Alex were so kind to my son and me after our flight was cancelled",
     "Mario Demetriou would want Dan in his own restaurant, and Jemima Borley-Yau would return for the service."),
    ("The cheesecake", "Amazing roast, I always come here when I&rsquo;m in London and bring my friends. Cheesecake is a must, don&rsquo;t skip it",
     "Andrea&rsquo;s table of seven all loved it, and Tania Louro P&eacute;rez singles out the white chocolate one."),
  ],
  "router_chips": "[ the Sunday roast ] &nbsp; [ steak or chops ] &nbsp; [ drinks ] &nbsp; [ something else ]",
  "lanes": [
    ("the Sunday roast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("steak or chops", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("drinks, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Rivington Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: гости приезжают «по рекомендации» из
  # Барселоны, Испании, Кореи и приводят родню на первый в жизни roast;
  # сколько столов пришло с чужих слов, не сказано нигде
  "gap": "Guests arrive on a recommendation from Barcelona, from Spain, from Korea, and bring visiting family "
         "for a first ever roast. How many tables were sent here isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Rivington Street, a friend, or Google.",
    "How many tables were sent here by somebody else.",
    "Whether guests know there is a list of drinks without alcohol.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "dessert", "something new"],
  "dyk": "Did you know there is a mocktail list too?",
  "dyk_cap": "already true: one review calls the Kiwi Mock-a-Rita the best they have had",
  "ps": "",
 },
 {
  "slug": "eggslut-shoreditch-ec2",
  "kind": "food",
  "name": "Eggslut Shoreditch", "short": "Eggslut",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "One of the best sandwiches I&rsquo;ve ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The hash browns", "I&rsquo;m not sure I&rsquo;ll ever eat a hashbrown again without thinking about yours. And the crispy bacon. I&rsquo;m changed forever",
     "Mike Fernandez calls the truffle hash the surprise hit, and TrixieKnits says they beat any chain version."),
    ("The one people order every time", "I enjoy my spicy chicken sando that I&rsquo;ve probably eaten a hundred times, but then I tried the Green Freeze and loved it",
     "Aromal Mullasery calls it one of the best sandwiches he has had, and Kash recommends the turkey bun."),
    ("A stop on every London trip", "I cannot miss brunch here every time I come to London. Excellent food and staff",
     "TrixieKnits walked over from her hotel, and Echo Hong comes from the office next door for a quick brunch."),
    ("Doors opened early", "I arrived 15 minutes before opening and was prepared to wait, when the staff opened the door and welcomed me in",
     "C O was still served after coming in late, and Mohamed Traore took Annessa&rsquo;s recommendation and loved it."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ a sandwich ] &nbsp; [ something sweet ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a sandwich", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something sweet, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Leonard Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: часть гостей приходит из соседнего офиса в
  # будний день, часть стоит в очереди в выходные; хотят ли они одного и
  # того же, не сказано нигде
  "gap": "Some guests come over from the office next door on a weekday, others queue at the weekend. Whether "
         "the two want the same thing isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Leonard Street, a friend, or Google.",
    "Whether weekday and weekend guests want different things.",
    "Whether the French toast is known to people who come for the sandwiches.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["the French toast", "a dish I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know there is a French toast on the menu too?",
  "dyk_cap": "already true: three reviews call it incredible",
  "ps": "",
 },
 {
  "slug": "early-bees-ec1",
  "kind": "food",
  "name": "Early Bees Coffee", "short": "Early Bees",
  "kicker": "old street ec1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The best matcha I have ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Honey at the centre of it", "Honey sometimes cannot be found in matcha lattes, but here they use ceremonial grade matcha and honey is at the centre of it",
     "Sunny Day picks the salted honey matcha, and Giulia Raffaele the Honey Cloud latte."),
    ("Real bees behind the name", "Great place for coffee, and true to their name they keep a bee farm and sell beeswax products in the store",
     "Yetunde A came back after Alicia told her the history of the honey, and Sunny Day names the bee ethos."),
    ("Made to your taste", "If your matcha is too sweet, or not to your taste, they can redo it for you. Just ask",
     "Holly Duggan has hers half sweet with coconut milk, and Halima A was helped to one matched to her taste."),
    ("A room people work in", "Every detail has been thought out, from the stylish interior to the concept. The staff are warm and attentive",
     "Joe Hewett calls it great for working on a laptop, and Rob Wilson comes before the office."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down City Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: сакура, тропический кокос, coco loco,
  # фисташка, honey cloud, солёный мёд — каждый всплывает по одному разу;
  # что стоит на доске на этой неделе, не знает никто снаружи
  "gap": "Sakura, tropical coconut, coco loco, pistachio, honey cloud: each one turns up in a single review. "
         "Whether anyone knows what is on the board this week isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down City Road, a friend, or Google.",
    "Which of the honey drinks guests would keep on the board.",
    "Whether people know about the bees and the beeswax products.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a honey drink", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we keep our own bees?",
  "dyk_cap": "already true: one review came in for the beeswax products",
  "ps": "",
 },
 {
  "slug": "paulies-shoreditch-e1",
  "kind": "food",
  "name": "Paulie&rsquo;s Shoreditch", "short": "Paulie&rsquo;s",
  "kicker": "shoreditch e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "I&rsquo;m from New York, this is better",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("New Yorkers agree", "I just moved here after five years in NYC and have been craving great pizza. Paulie&rsquo;s hit the spot",
     "Jackson Hardin is from New York and says this is better, and SBA herne changed her mind about NYC pizza here."),
    ("Square, or New York", "The crisp crust, the sweet tangy sauce, the cool burrata against the hot slice. Every week I battle myself over it",
     "Nahrek Hartoonian picks the vodka pancetta square, and Benjamin Everest loves the square slices."),
    ("Hot honey, and the dips", "The slice with pepperoni and hot honey was outstanding. Great base, perfectly cooked, and friendly service",
     "Ethan calls the hot honey a must, and Rafhaan Shah picks the ranch out of the selection of dips."),
    ("What people order after", "Go here if you want actual pizza. Also, the banana pudding will put a literal smile on your face. 10/10",
     "Owais Ghaffar calls the cookie the best he has had, and Andrea says to get one for dessert."),
  ],
  "router_chips": "[ a slice ] &nbsp; [ a whole pie ] &nbsp; [ something sweet ] &nbsp; [ something else ]",
  "lanes": [
    ("a slice", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a whole pie", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something sweet, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Commercial Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один советует брать целую пиццу, а не куски,
  # другой радуется, что можно взять один кусок, и оба подают это как
  # инсайд; чего хотел человек у стойки, не сказано нигде
  "gap": "One guest says to take a whole pie rather than slices, another is delighted you can buy a single "
         "slice. Which one the person at the counter wanted isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Commercial Street, a friend, or Google.",
    "Whether people came for a slice or would have wanted a whole pie.",
    "Whether guests know about the cookies and the banana pudding.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a slice I&rsquo;ve not tried", "something sweet", "something new"],
  "dyk": "Did you know you can order a whole pie, not just a slice?",
  "dyk_cap": "already true: one review says the whole pizza is the way",
  "ps": "",
 },
 {
  "slug": "seventyfive-e2",
  "kind": "shop",
  "name": "SeventyFive", "short": "SeventyFive",
  "kicker": "redchurch street e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Best place for jewellery in Shoreditch",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Half an hour nobody planned", "We came in and ended up spending half an hour shopping and chatting. An amazing selection of up and coming designers and high quality fabrics",
     "Cedar Mullins loves the product curation, and another visitor calls the staff really helpful."),
    ("Pieces that exist once", "Incredible spot, the best place for jewellery in Shoreditch. Amazing one off pieces of jewellery, and clothes as well",
     "Laurie H calls the pieces great and unusual, and Luc Waring says they are fairly priced."),
    ("Designers people had not met", "Cool selection. The menswear was all from Mingili, a Korean designer",
     "jerome gaslain picks out the Korean design and the unisex choices, and HJ Moon calls it a concept store."),
    ("Patience at the counter", "Had the best shopping experience. The owner was so sweet and patient, and the pieces they carry are amazing",
     "Laurie H calls the owner helpful, and YJ Cho picks out how welcoming the staff are."),
  ],
  "router_chips": "[ clothes ] &nbsp; [ jewellery ] &nbsp; [ just looking ] &nbsp; [ something else ]",
  "lanes": [
    ("clothes", "Would you come back for the same, and who would you bring here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("jewellery", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("just looking, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Redchurch Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: почти каждый описывает магазин как находку
  # («incredible spot», «cool concept store», «great and unusual»), но как
  # именно человек оказался у двери, не сказано почти нигде
  "gap": "Nearly every review describes the shop as a find. How the person got to the door, off the street or "
         "for a designer by name, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Redchurch Street, a friend, or Google.",
    "Whether people came in for a designer by name or just through the door.",
    "Whether the jewellery is known to people who come for clothes.",
  ],
  "why_line": "A first visit, someone back for a piece they saw, someone in to browse: how each of them found you, and why they chose you.",
  "lapse_line": "The reasons are usually small and everyday: a size that wasn&rsquo;t there, a piece that sold before they came back, a price that felt high on the day, an atmosphere that changed.",
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I came for a designer"],
  "quiet_chips": ["nothing at all", "the fit", "the price"],
  "love_chips": ["the pieces", "the welcome", "all of it"],
  "extra_q": "What would you like to see in here next time?",
  "extra_chip": ["jewellery", "a new designer", "something I&rsquo;ve not seen"],
  "staff_topics": "what you stock, the designers, what&rsquo;s new in, anything at all",
  "dyk": "Did you know we carry one-off jewellery too?",
  "dyk_cap": "already true: one review calls it the best in Shoreditch",
  "ps": "",
 },
 {
  "slug": "flaner-fragrances-e2",
  "kind": "shop",
  "name": "Fl&acirc;ner Fragrances", "short": "Fl&acirc;ner",
  "kicker": "redchurch street e2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "A house I had never heard of",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Being walked through it", "I met one of the founders and he took his time to take me through all the scents he thought I would like",
     "Cassandra Tang calls the help incredibly friendly, and Nishant Narayanan thanks Rahul for the same."),
    ("A house nobody had heard of", "I was drawn in as it was a house I had never heard of. The boutique has a minimalist but welcoming feel",
     "N. Heng went looking for niche brands and left with a tomato leaf perfume and some minis for travel."),
    ("Made at the back of the shop", "The storefront draws you in with a candle, then the curves and textures draw you to the pouring station at the back",
     "Evan S calls them high quality fragrances made on location, and the staff excited to walk him through them."),
    ("People who knew you in Melbourne", "I&rsquo;ve visited them many times in Melbourne. So glad to see Fl&acirc;ner in London. It feels right back like home",
     "N. Heng recognised the Melbourne brand newly open here, and Cassandra Tang recommends it to collectors."),
  ],
  "router_chips": "[ a fragrance ] &nbsp; [ a candle ] &nbsp; [ just looking ] &nbsp; [ something else ]",
  "lanes": [
    ("a fragrance", "Would you come back for the same, and who would you bring here?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a candle", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("just looking, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Redchurch Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: станцию розлива в глубине магазина нашёл ровно
  # один гость, и описывает это как путь вглубь здания; знают ли те, кто
  # остановился у витрины, что аромат делают здесь же, не сказано нигде
  "gap": "Exactly one review found the pouring station at the back of the building. Whether the people who stop "
         "at the window know the fragrance is made here isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Redchurch Street, a friend, or Google.",
    "Whether people who stop at the window know the fragrances are made here.",
    "Whether guests already knew the brand from Melbourne.",
  ],
  "why_line": "A first visit off the street, someone who knew you in Melbourne, a collector hunting niche houses: how each of them found you.",
  "lapse_line": "The reasons are usually small and everyday: a scent that sold out, a price that felt high on the day, a bottle that lasted longer than expected, an atmosphere that changed.",
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I knew you from Melbourne"],
  "quiet_chips": ["nothing at all", "the choice", "the price"],
  "love_chips": ["the scents", "the welcome", "all of it"],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a candle", "a scent I&rsquo;ve not tried", "a travel size"],
  "staff_topics": "the scents, how they are made, what&rsquo;s new in, anything at all",
  "dyk": "Did you know the fragrances are made here at the back?",
  "dyk_cap": "already true: one review found the pouring station",
  "ps": "",
 },
 {
  "slug": "junkies-e1",
  "kind": "food",
  "name": "Junkies", "short": "Junkies",
  "kicker": "hanbury street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The single greatest bite of food I have ever had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Better than in France", "Best choux I&rsquo;ve ever had, and I&rsquo;ve had a lot. Can&rsquo;t believe the best aren&rsquo;t in France but local. Real vanilla beans",
     "Ian Tan calls the texture light and crisp yet buttery, and Henry Chong says it made his morning."),
    ("Walking past, then running back", "I got one to try because they looked cute, then literally had to run back to get a box of four",
     "Tamjid Ahmed bought four to share and finished all four, and Iason Cha ordered five more after his first."),
    ("Boxes that leave the shop", "I tried 2 pieces and immediately pre-ordered 20 for a party next week",
     "Sasha O&rsquo;Keeffe says the whole office is obsessed, and Sophie Cantopher had them at an event for 150 guests."),
    ("The founders behind the counter", "Such a great experience with the founders. I had a longer chat with them about choux, and what it is exactly",
     "Marco Rich says you can tell there is passion behind this start up, and Bailey Bavister names Amore."),
  ],
  "router_chips": "[ a Little Bump ] &nbsp; [ a box ] &nbsp; [ just looking ] &nbsp; [ something else ]",
  "lanes": [
    ("a Little Bump", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a box", "What decided it today: the shop itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("just looking, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Truman Brewery ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: про то, что коробка выходит дешевле поштучно,
  # приходится объяснять в ответах под отзывами, по одному человеку за раз;
  # знал ли об этом тот, кто стоял у прилавка, не сказано нигде
  "gap": "The price of a box comes up again and again underneath the reviews, one guest at a time. Whether the "
         "person at the counter knew it isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from the Truman Brewery, a friend, or Google.",
    "Whether people know a box works out cheaper each.",
    "Whether guests know they can order for an office or a party.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a box to share", "something for the office", "something I&rsquo;ve not tried"],
  "dyk": "Did you know a box of four works out cheaper each?",
  "dyk_cap": "already true: it comes up in the replies again and again",
  "ps": "",
 },
 {
  "slug": "la-veranda-n1",
  "kind": "food",
  "name": "La V&eacute;randa Bakery", "short": "La V&eacute;randa",
  "kicker": "hoxton street n1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "I have found my new favourite cafe",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Hamza at the front", "The food was so delicious, such amazing value. Hamza was so lovely, so friendly, and made us feel at home",
     "Djerroud Meriem names the same service, and Lisa Kelliher&rsquo;s two small dogs were brought water and a snack."),
    ("What six pounds fifty buys", "Incredible value for &pound;6.50 total. WiFi, a toilet, lovely humans at the till, and a breeze from outside",
     "Ivy paid &pound;10 for a sandwich, a drink and a dessert, and calls the sandwiches handmade and generous."),
    ("Made in front of you", "Great service, three pastries and two fresh juices to take away. And I saw them making the sandwiches fresh to order",
     "James Dace calls the pastries amazing, and Mat Ueo says the cappuccino is delicious and generously sized."),
    ("The small kindnesses", "I ordered a single pastry, and the waiter let me try a bit of each salad that comes with the sandwiches",
     "One guest calls the crowd diverse and says it feels like home, and Amanda White stayed to watch the world go by."),
  ],
  "router_chips": "[ breakfast ] &nbsp; [ a sandwich ] &nbsp; [ a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a sandwich", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a coffee, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Hoxton Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: о смене владельцев пишет ровно один человек,
  # все остальные свежие отзывы просто хвалят и не знают предыстории;
  # знают ли прохожие, что здесь поменялось, не сказано нигде
  "gap": "Exactly one review mentions that the cafe is under new ownership, and nobody else does. Whether the "
         "people walking down Hoxton Street know what changed isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Hoxton Street, a friend, or Google.",
    "Whether people who walk past know what has changed here.",
    "Whether guests know the sandwiches are made to order.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a pastry", "a fresh juice", "a dish I&rsquo;ve not tried"],
  "dyk": "Did you know the sandwiches are made fresh to order?",
  "dyk_cap": "already true: one review watched it happen at the counter",
  "ps": "",
 },
 {
  "slug": "photobook-cafe-ec2",
  "kind": "food",
  "name": "The Photobook Caf&eacute;", "short": "Photobook Caf&eacute;",
  "kicker": "leonard circus ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "A hidden gem filled with priceless zines",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The library downstairs", "A hidden gem filled with priceless zines and photography books for you to enjoy while sipping a hot drink",
     "Rosie looked through photo books picked at random, and Jack Wright picks out the gallery space downstairs."),
    ("A hub for the creative scene", "Along with the coffee and the atmosphere, it&rsquo;s a hub for the creative scene, hosting exhibitions and launches",
     "PD came for a friend&rsquo;s exhibition and praises the staff, and Jurgen Forster came for a photographer&rsquo;s talk."),
    ("The eggs", "Delicious eggs, the best I&rsquo;ve had in London. Finish your plate and you get rewarded with a cat painted on it",
     "Alasdair de Costa calls the poached eggs on toast a steal, and Gaz Houghton came in for Sunday breakfast."),
    ("The terrace outside", "Cool concept for a coffee shop. The patio was so nice here, to sit and watch everyone biking into work",
     "AJ Stone calls it perfect on a sunny day and a vibe after work, and klawrence came for the drinks outside."),
  ],
  "router_chips": "[ a coffee ] &nbsp; [ brunch ] &nbsp; [ a drink ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("brunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a drink, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Leonard Circus ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: в пять вечера кофемашина закрывается, музыка
  # прибавляется и кафе становится баром; гости приходят с другим
  # ожиданием, и знают ли об этом заранее, не сказано нигде
  "gap": "The room changes at five: the coffee machine closes, the music comes up and it becomes a bar. Whether "
         "people know that before they walk in isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Leonard Circus, a friend, or Google.",
    "Whether people know when the coffee stops and the bar begins.",
    "Whether guests know they can browse the photo library.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something to eat", "a drink", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the photo library downstairs is open to everyone?",
  "dyk_cap": "already true: one review browsed the books at random",
  "ps": "",
 },
 {
  "slug": "lagana-ec2",
  "kind": "food",
  "name": "Lagana", "short": "Lagana",
  "kicker": "great eastern street ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "All the way from Morocco for the cheesecake",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Birthdays", "I had my birthday here. I arrived and was immediately greeted with a personalised birthday card",
     "Harriet Chappell was given three dishes on the house and sung to, and H C celebrated her daughter&rsquo;s 18th."),
    ("Anniversaries", "The staff were lovely and authentic. They made us feel so special for our anniversary that I nearly cried",
     "Bryn Eland came back for an anniversary after a first visit, and says the second one blew them away."),
    ("The seats at the counter", "A last minute booking at the bar counter. By far a better choice than an actual table, for the service alone",
     "H sat at the kitchen seats and was asked about every plate, and Ines Fetouche picks the seabass ceviche."),
    ("The cheesecake", "I came all the way from Morocco to try your cheesecake, and it was absolutely amazing. The service was excellent",
     "Lauren Bishop calls it the best dessert she has eaten, and Milana Levasiuk names it alongside the tartare."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ lunch ] &nbsp; [ an occasion ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("an occasion, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Great Eastern Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: дни рождения, годовщины, 18-летие дочери,
  # встреча со старым другом — их очень много, и у ресторана уже есть
  # готовый ритуал (открытка и торт); знает ли зал заранее, не сказано нигде
  "gap": "Birthdays, anniversaries, an 18th, a catch-up with an old friend: the room is full of occasions, and "
         "there is already a card and a cake for them. Whether the booking says so isn&rsquo;t written anywhere.",
  "asks": [
    "Whether a first visit came from walking down Great Eastern Street, a friend, or Google.",
    "Whether the table is here for an occasion, and which one.",
    "Whether guests know the bar counter can be booked.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "dessert", "something new"],
  "dyk": "Did you know a birthday here comes with a card and a cake?",
  "dyk_cap": "already true: several reviews arrived to find one waiting",
  "ps": "",
 },
 {
  "slug": "manteca-ec2",
  "kind": "food",
  "name": "manteca", "short": "manteca",
  "kicker": "curtain road ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "One of the best meals I&rsquo;ve had",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The pasta", "I&rsquo;d rate manteca 6 stars if I could. Hands down one of the best meals I&rsquo;ve had in London",
     "Paul Trewartha calls the pasta incredible, and Justin Snider says to get any and all of it."),
    ("The crudo", "A place that feels like home, and never disappoints. The grey mullet crudo with strawberry and basil is the best",
     "Denise calls the crudo the best thing on her table, and Kareemah Usamah came back for the crab gazpacho."),
    ("Downstairs, where the meat hangs", "As a group of 6 we ordered a lot and shared everything. Definitely make a trip downstairs to see the meat hanging up",
     "Sabrina Castiglia calls the salumi selection incredible, and picks out the focaccia and the ricotta."),
    ("Tables here for a reason", "One pasta wasn&rsquo;t quite to our taste and they replaced it at once. They even surprised us with a birthday celebration",
     "Cassie B says Clair went above and beyond for a special occasion, and Maisey Vine came in for a birthday."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ lunch ] &nbsp; [ an occasion ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("an occasion, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Curtain Road ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: один гость сел внизу и предпочёл бы наверх,
  # другой советует спуститься вниз посмотреть на подвешенное мясо; какой
  # зал хотел стол, не сказано нигде
  "gap": "One guest was seated downstairs and would have preferred upstairs; another says to go downstairs to "
         "see the meat hanging. Which room a table wanted isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Curtain Road, a friend, or Google.",
    "Which of the two rooms a table would have chosen.",
    "Whether guests know the menu changes with the day and the season.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "the salumi", "something new"],
  "dyk": "Did you know the menu changes with the day and the season?",
  "dyk_cap": "already true: one review comes back for what has changed",
  "ps": "",
 },
 {
  "slug": "padella-shoreditch-ec2",
  "kind": "food",
  "name": "Padella Shoreditch", "short": "Padella",
  "kicker": "shoreditch ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Most delicious pasta dishes I&rsquo;ve ever tasted",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The pasta itself", "First time here and truly beautiful food. Simple, but perfectly balanced and delectable flavours",
     "Samuel Bramley calls them the best two pasta dishes he has had, including in Italy, and Daniel Hong agrees."),
    ("The ones people name", "Best handmade pasta! Get the 8 hour ragu and the pici cacio",
     "Crystal had the shin ragu and the crab, Karolina Valaityte the nduja, and Cody Jax the cacio e pepe."),
    ("The seats at the kitchen", "We liked sitting at the kitchen counter and watching the chefs prepare the food. The standout was the ragu",
     "Jasmine Crisp picked the bar seating too, and calls it professionals at work."),
    ("People who came from the book", "We came because we have their cookbook and make the recipes at home, so we were excited to try the real thing",
     "Adam Mac calls the value for money exceptional, and Adrien says the tiramisu is large for the price."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ lunch ] &nbsp; [ a first visit ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a first visit, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Phipp Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: подавляющее большинство свежих отзывов — это
  # пять звёзд вообще без слов; зачем эти люди пришли и что закажут в
  # следующий раз, не сказано нигде
  "gap": "Most of the recent reviews are five stars with no words at all. Why those guests came, and what they "
         "would order next time, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking down Phipp Street, a friend, or Google.",
    "What the guests who never write anything came in for.",
    "Whether people know the counter seats can be chosen.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a pasta I&rsquo;ve not tried", "dessert", "something new"],
  "dyk": "Did you know you can sit at the counter and watch the pasta made?",
  "dyk_cap": "already true: two reviews picked those seats on purpose",
  "ps": "",
 },
 {
  "slug": "bone-hoxton-n1",
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "we were meeting nearby"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "kind": "food",
  "name": "BONE Hoxton", "short": "BONE",
  "kicker": "hoxton n1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "The best Sunday roast I&rsquo;ve had in a long time",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The eight hour short rib", "The 8 hour short rib is phenomenal, the staff are so lovely, and the decor and live music is such a lovely touch",
     "Natalie Attoh calls it the star of the show, and inaya could not stop thinking about how tender it was."),
    ("The fries that keep coming", "The chips were to die for. Hearing they were unlimited, I paced myself to make sure I got a couple of baskets down",
     "Eduardo Valle comes straight after work for ribs and fries, and Diana Drago says there is nothing better."),
    ("A saxophone by the canal", "The best Sunday roast I&rsquo;ve had in a long time. We sat with a view of the canal, and a live saxophone played",
     "nadia akhtar rates the ambience 10 out of 10 for the saxophone, and Michael H came back for it."),
    ("Being remembered", "I liked that they remembered we had been here before, and sorted an alternative booking when works were on",
     "Katie Martin has been four times, with her son, her family and her partner, and luj S came back for a second."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ the Sunday roast ] &nbsp; [ an occasion ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("the Sunday roast", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("an occasion, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking along the canal ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: понедельник — Shortrib Club, воскресенье —
  # roast, саксофон играет не каждый вечер, и один гость прямо советует
  # звонить и уточнять; за каким именно вечером пришёл гость, не сказано нигде
  "gap": "Monday is the Shortrib Club, Sunday is the roast, and the saxophone plays some evenings. Which of "
         "those a guest came for isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from the canal, a friend, or Google.",
    "Which night a guest came for: the roast, the Shortrib Club, or the music.",
    "Whether guests knew about the live music before they booked.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "dessert", "something new"],
  "dyk": "Did you know there is live saxophone some evenings?",
  "dyk_cap": "already true: many reviews name the player as the best part",
  "ps": "",
 },
 {
  "slug": "kova-aldgate-e1",
  "quiet_chips": ["nothing at all", "something about the cake", "how busy it was"],
  "love_chips": ["the cakes", "the welcome", "all of it"],
  "staff_topics": "the cakes, the specials, what&rsquo;s new, anything at all",
  "kind": "food",
  "name": "Kova Patisserie", "short": "Kova",
  "kicker": "aldgate east e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "One of the best Asian cake shops in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The mille crepe", "Absolutely stunning mille feuille crepes and a good cappuccino. Kova&rsquo;s strawberry shortcake is my favourite",
     "Sheena Jadhisno always comes for the mille crepes, and Samadul Chowdhury calls the burnt cheesecake divine."),
    ("The shaved ice", "Things I need to survive this heatwave: kakigori and strong air conditioning. Luckily, Kova has both at this branch",
     "Sameera rates the matcha shaved ice 11 out of 10, and Grace Maxwell calls it the best bingsoo in London."),
    ("Matcha in everything", "One of the better matcha spots in London. The coffee and pastries are also nice",
     "Nishat Miah calls the matcha tiramisu phenomenal, and Abi Zareei calls the latte perfect."),
    ("Being pointed to the right one", "The staff are helpful in letting you know what to go for based on your taste, and some drinks come sealed for the go",
     "Grace Maxwell was talked through the products and steered to the snow ice, and Adrian names the manager."),
  ],
  "router_chips": "[ a cake ] &nbsp; [ shaved ice ] &nbsp; [ a drink ] &nbsp; [ something else ]",
  "lanes": [
    ("a cake", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("shaved ice", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a drink, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Piazza Walk ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: РОВНО один отзыв рассказывает, что здесь взяли
  # срочный заказ на целый торт с надписью и ответили за 12 часов, и что
  # другие лондонские кондитерские так не делают; знают ли остальные — нет
  "gap": "One review says most London bakeries will not take a last minute birthday cake with writing on it, "
         "and that you did. Whether anyone else knows that isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Piazza Walk, a friend, or Google.",
    "Whether guests know a whole cake can be ordered with writing on it.",
    "Which of the cakes people would come back for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a cake I&rsquo;ve not tried", "shaved ice", "something new"],
  "dyk": "Did you know we make whole cakes to order, with writing?",
  "dyk_cap": "already true: one review got one at short notice",
  "ps": "",
 },
 {
  "slug": "amber-aldgate-e1",
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "we were meeting nearby"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "kind": "food",
  "name": "Amber", "short": "Amber",
  "kicker": "aldgate east e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "One of my all time favourite London spots",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The potatoes and the crudo", "We had the grilled chicken, seabass crudo and smoked potatoes. All excellent, but I recommend the potatoes",
     "Samuel Chen names the cauliflower and the adana skewer, and Clara picks the crudo out of the tasting menu."),
    ("Combinations people had not met", "The flavours are amazing, always discovering some new combination that leaves my tastebuds excited and wanting more",
     "Colette White names the almond and apricot butter, and Sabina Rizzetti calls the dishes original."),
    ("The sharing table", "We got the sharing set menu and were too stuffed to finish it all. Loved the food and the flavours",
     "Alina Lal shared a menu with house made cocktails, and Jose Luis Salinas took the vegetarian tasting menu."),
    ("Being steered to the right dish", "The food was exquisite, and Divya our waiter was amazing, went out of her way to make sure all was great",
     "Folasade and Gaby K both thank Naomi for her recommendations, and Lauren names Divya, Mandy and Yassmine."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ brunch ] &nbsp; [ the sharing menu ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("brunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("the sharing menu, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Piazza Walk ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: бранч всплывает у единиц, ужин — почти у всех;
  # знают ли вечерние гости про утро, не сказано нигде
  "gap": "Brunch turns up in a handful of reviews and dinner in nearly all the rest. Whether the people who "
         "come in the evening know about the mornings isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Piazza Walk, a friend, or Google.",
    "Whether the guests who come for dinner know about brunch.",
    "Which of the menus a table chose, and whether they knew the others.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a dish I&rsquo;ve not tried", "dessert", "something new"],
  "dyk": "Did you know we serve brunch too?",
  "dyk_cap": "already true: one review calls the burnt aubergine special divine",
  "ps": "",
 },
 {
  "slug": "zia-lucia-aldgate-e1",
  "staff_topics": "the doughs, the specials, what&rsquo;s new, anything at all",
  "kind": "food",
  "name": "Zia Lucia", "short": "Zia Lucia",
  "kicker": "aldgate east e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best pizza I&rsquo;ve had in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The blackened base", "We ordered a margherita with a regular crust and one with a blackened crust. Both delicious, and I liked the blackened",
     "nikobog calls the olive pizza on a charcoal base buonissimo, and Nakul Sharma chose it too."),
    ("Italians who stopped looking", "As an Italian, I have finally discovered a commendable pizzeria in this vicinity, and I highly recommend it",
     "Fabio Valentinuzzi does not usually look for Italian food abroad, and calls this a pleasant exception."),
    ("Room found at short notice", "We called last minute to see if they could host 9 of us for a birthday meal, and they could",
     "Anna Manolache arrived near closing and they stayed open late for her party."),
    ("Ivan at the door", "We went for dinner and our host Ivan was the best. We felt so welcomed, and the food was delicious",
     "C E names Ivan and the guys for the friendly service, and Max Rosen thanks him for the recommendations."),
  ],
  "router_chips": "[ dinner ] &nbsp; [ lunch ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("dinner", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Piazza Walk ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: четыре теста — то, за что дали награду, но
  # почти все отзывы называют пиццу, а не основу; какое тесто выбрал гость
  # и знал ли он про выбор — не сказано нигде
  "gap": "Four doughs are the reason for the award, but nearly every review names a pizza and not a base. Which "
         "one a guest chose, or knew they could choose, isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Piazza Walk, a friend, or Google.",
    "Which of the four doughs a guest chose, or knew about.",
    "Whether people know a group can be seated at short notice.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different dough", "a pizza I&rsquo;ve not tried", "something new"],
  "dyk": "Did you know there are four doughs to choose from?",
  "dyk_cap": "already true: the charcoal one gets named on its own",
  "ps": "",
 },
 {
  "slug": "dough-aldgate-e1",
  "staff_topics": "the noodles, the specials, what&rsquo;s new, anything at all",
  "kind": "food",
  "name": "Dough", "short": "Dough",
  "kicker": "aldgate east e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "Best noodles I have ever tried",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Pulled by hand, in front of you", "The noodles are made fresh and hand-pulled right in front of you, and they honestly melt in your mouth",
     "Cindy Funka-Lea says they are made to order, and Ju Wi watched it happen through the glass partition."),
    ("The biang biang", "Beef short rib biang biang noodles were amazing. The noodles have the perfect chew",
     "Suhana Ahmed calls the braised beef one well priced for the meat, and Saga Masui comes back for it."),
    ("The dumplings, and the sauce", "Incredible little place. The dumplings are delicious, and the dipping sauce I could drink",
     "Gopika Santhosh calls the wontons in chilli oil to die for, and joel moniz names the cucumber salad."),
    ("The people who bring it over", "Sandy was really nice and attentive, changing tissues and cutlery without us even noticing, multiple times",
     "Breda Spillane, Jessica C and Imanuela Oluwole all name Jaya, and Ella Sheridan thanks Sunny and Raya."),
  ],
  "router_chips": "[ noodles ] &nbsp; [ dumplings ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("noodles", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("dumplings", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Piazza Walk ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: лапшу тянут руками за стеклом, и это замечают
  # человека четыре, каждый как открытие; знает ли об этом остальной зал,
  # не сказано нигде
  "gap": "A few guests noticed the noodles being pulled by hand behind the glass, and each writes about it as "
         "a discovery. Whether the rest of the room knows isn&rsquo;t said anywhere.",
  "asks": [
    "Whether a first visit came from walking through Piazza Walk, a friend, or Google.",
    "Whether guests know the noodles are pulled by hand to order.",
    "Which of the noodles people would come back for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different noodle", "dumplings", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the noodles are pulled by hand while you wait?",
  "dyk_cap": "already true: one review watched it through the glass",
  "ps": "",
 },
 {
  "slug": "mana-coffee-ec3",
  "kind": "food",
  "name": "M&acirc;n&acirc; Coffee", "short": "M&acirc;n&acirc;",
  "kicker": "aldgate high street ec3",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Such a gem in the city",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("A terrace guests call a hidden spot", "A cute cafe with a great terrace view! Feels like a hidden spot in London",
     "Pleun Luijkx names the rooftop first, and Cathy Archer the sunny roof terrace."),
    ("The house blend, tasted and named", "the best honey latte I have ever had, whatever house blend they&rsquo;re using, it&rsquo;s absolutely delicious",
     "Charlie Norden thanks them for an excellent cortado, and Beg&uuml;m Evren loved the batch brew."),
    ("The owner, on the floor", "the owner and young lady at the counter were so welcoming and kind",
     "Fay Damluji calls the owner extremely friendly, and Ivan Rachev calls the whole place a gem."),
    ("People who came once and kept coming", "the nicest people we have met in London, come here everyday and would definitely come back",
     "Jo&atilde;o Martins goes here a lot, Laszlo Biro visits most days, and Alina Mincheva is coming back."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the coffee", "how busy it was"],
  "love_chips": ["the coffee", "the terrace", "all of it"],
  "staff_topics": "the coffee, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ a coffee ] &nbsp; [ a matcha ] &nbsp; [ something to eat ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a matcha", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something to eat, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Aldgate High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: место новое, и почти все пишут «нашли случайно» /
  # «great find» / «hidden spot»; одна гостья шла в другую кофейню и свернула
  # сюда. Кто эти люди (офис рядом, отель рядом, приезжие) не сказано нигде
  "gap": "Guests write that they found you by chance, one of them on the way to a different coffee shop. "
         "Whether the offices and hotels a street away know you are here isn&rsquo;t said anywhere yet.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests know about the roof terrace upstairs.",
    "Whether people work nearby, are staying nearby, or came across town.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different coffee", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is a roof terrace upstairs?",
  "dyk_cap": "already true: one review calls it a hidden spot in London",
  "ps": "",
 },
 {
  "slug": "copper-coffee-ec3",
  "kind": "food",
  "name": "Copper Coffee", "short": "Copper",
  "kicker": "aldgate high street ec3",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Almost hidden but proper coffee",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The copper machine the place is named for", "We come every day for two flat whites. Made on an original copper coffee machine",
     "Johan Larsson H&ouml;rk&eacute;n calls the machine beautiful, and Christian Korzeniowsky a real highlight."),
    ("A coffee people measure the rest against", "This place has the absolutely best coffee I have ever tasted, my first official coffee in London",
     "Sarah Howe calls it properly made, and Jim Lynch worth the walk from Liverpool Street."),
    ("The floors above the counter", "A few floors to make it feel smaller and cozier",
     "Claudia I. counts several floors with two or three seats each, and Eugene Hoo the little rooms above."),
    ("The morning, every morning", "I was in London for a week and came here most every morning. The service was amazing",
     "Cem Aygin calls it his favourite coffee place in London, and embraceluna always a go-to."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the coffee", "how busy it was"],
  "love_chips": ["the coffee", "the atmosphere", "all of it"],
  "staff_topics": "the coffee, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ a coffee ] &nbsp; [ something to eat ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("something to eat", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Aldgate High Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: сэндвичи/фокачча названы у трёх-четырёх гостей
  # (куриный сэндвич — «невероятный»), всё остальное написанное — про кофе
  "gap": "The sandwiches and the focaccia are named by a handful of guests, and one calls the chicken sandwich "
         "incredible. Almost everything else written about you is the coffee.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests know there is seating on the floors above.",
    "Whether people know you do sandwiches, not only coffee and pastries.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something to eat", "a different coffee", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there is more seating on the floors above?",
  "dyk_cap": "already true: one review counts the little rooms upstairs",
  "ps": "",
 },
 {
  "slug": "bababake-aldgate-e1",
  "kind": "food",
  "name": "BabaBake Aldgate", "short": "BabaBake",
  "kicker": "whitechapel high street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The pastries stole the show",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The crolls, asked for by name", "i had the nutella croll and it was amazing!! it&rsquo;s filled with chocolate inside, this was like heaven to me",
     "Marija P names the salmon croll and the sweet ones, and Daisy calls the croll amazing."),
    ("Iced drinks poured into a clear can", "I was super impressed with the take away ice coffee drink, after making it the barista poured into a see through can",
     "Alexandra Hewett calls the canned iced coffee on point, and G.K. says the containers are cool."),
    ("Max, thanked by name again and again", "Max is an excellent barista! He&rsquo;s always friendly, professional, and makes every customer feel welcome",
     "Danna Hegazy, Mary-Jane Amato, Sarah Leigh and Alexandra Hewett all thank him; Chez names Maks."),
    ("The toasties and the focaccia", "Chicken mayo toastie got absolutely gobbled up in seconds! It was sooo creamy, dreamy and delicious",
     "Marija P names the triple cheese and the deli focaccia, and Daisy calls it the most delicious ever."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the food", "how busy it was"],
  "love_chips": ["the pastries", "the welcome", "all of it"],
  "staff_topics": "the bakes, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ pastries ] &nbsp; [ a coffee ] &nbsp; [ something savoury ] &nbsp; [ something else ]",
  "lanes": [
    ("pastries", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("something savoury, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Aldgate East ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: ровно двое заказывали на офис (корпоративный
  # завтрак «beautifully packed and labeled» и праздничный обед, Eda помогала
  # выбрать). Больше об этом не пишет никто
  "gap": "Two guests ordered for their office, a breakfast and a celebration lunch, and both say the team helped "
         "them choose. Nobody else who writes about you seems to know that is possible.",
  "asks": [
    "Whether a first visit came from walking past Aldgate East, a friend, or Google.",
    "Whether guests know you make up orders for offices nearby.",
    "Which of the crolls and the pastries people would come back for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different croll", "something savoury", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we make up breakfast and lunch orders for offices?",
  "dyk_cap": "already true: one review ordered a corporate breakfast, packed and labelled",
  "ps": "",
 },
 {
  "slug": "pizza-union-aldgate-e1",
  "kind": "food",
  "name": "Pizza Union Aldgate", "short": "Pizza Union",
  "kicker": "leman street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "My favourite part about coming to London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Five minutes from the door to the table", "The pizzas are ready in a few minutes, so within 5 minutes of entering you can be eating",
     "Henna Ruparelia thanks them for very quick service, and stahlwolle r names the quick servings."),
    ("A price people say out loud", "Grab pizza here all the time, super delicious and affordable!",
     "Olivia Dilks-Smith calls it so yummy and affordable, and Luke Tuddenham simply great value."),
    ("The crust, and the room it sits in", "The crust texture is spot-on, and the space itself is super chic and vibrant",
     "RobM calls it crisp and thin, and Maryam Nur says the Napoli base was thin with plenty on top."),
    ("Ronal and Alexa, named by guests", "Great experience. Ronal was very good. Will go again",
     "Will Bovington calls Alexa a diamond who deserves a raise, and Shreya Krishnan thanks the service."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way home"],
  "quiet_chips": ["nothing at all", "something about the pizza", "how busy it was"],
  "love_chips": ["the pizza", "how quick it was", "all of it"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ a pizza ] &nbsp; [ a starter or a drink ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("a pizza", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a starter or a drink", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Leman Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: десятки оценок подряд вообще без текста, одни
  # звёзды. Что этим гостям понравилось и что вернёт их — не написано нигде
  "gap": "A great many of the ratings that arrive carry no words at all, only stars. What those guests liked, "
         "and what would bring them back, isn&rsquo;t written down anywhere.",
  "asks": [
    "Whether a first visit came from walking down Leman Street, a friend, or Google.",
    "What the guests who leave stars and no words would say, if it took one tap.",
    "Whether people know about the seats by the street and the charging points.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different pizza", "a starter", "something I&rsquo;ve not tried"],
  "dyk": "Did you know there are charging points at the tables?",
  "dyk_cap": "already true: one review names the plugs and the street-view seats",
  "ps": "",
 },
 {
  "slug": "fazenda-harrow-place-e1",
  "kind": "food",
  "name": "Fazenda", "short": "Fazenda",
  "kicker": "harrow place e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "An Italian little gem in the heart of the city",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Antonio, and the family behind it", "Antonio, Annarita, Juliano and Lorenzo greet you like family, their hospitality as genuine as the food",
     "Naia H names the same four, Jimena Caballero says Antonio is the best, and Nita Ram thanks Annette."),
    ("Coffee, from people who rarely write", "I don&rsquo;t leave many reviews but really top coffee and great service",
     "Oleksandr Rybalchenko calls it the best coffee shop in London, and Kun L the flat white good value."),
    ("Breakfast, ordered by name", "Poached Eggs Royale on tasty sourdough. Coffee was spot on too, and service friendly and fast",
     "Sarah L names the eggs royale, Ois&iacute;n Shinners the eggs on sourdough, Chris Greve top quality."),
    ("Food that is genuinely home cooked", "The food is homemade, always fresh, and made with carefully chosen ingredients. Places like this are hard to find",
     "Valerie Monti Holland calls it genuinely home cooked, and Kam Basran home-cooked at a decent price."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the food", "how busy it was"],
  "love_chips": ["the food", "the welcome", "all of it"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ breakfast ] &nbsp; [ lunch ] &nbsp; [ just a coffee ] &nbsp; [ something else ]",
  "lanes": [
    ("breakfast", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("lunch", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("just a coffee, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through Harrow Place ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: кофе своей обжарки и его берут в зёрнах, но об
  # этом пишет ровно один гость («many people came to get beans as well and
  # had a chat about coffee»). Больше не упоминает никто
  "gap": "The coffee is roasted here and sold in beans, and one guest writes about people coming in just for "
         "them and staying to talk about coffee. Nobody else who writes about you mentions it at all.",
  "asks": [
    "Whether a first visit came from walking past, a friend, or Google.",
    "Whether guests know they can take the coffee home in beans.",
    "Whether people know how the plate of a main and sides works.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something from lunch", "a cake", "something I&rsquo;ve not tried"],
  "dyk": "Did you know you can build a plate with a main and five sides?",
  "dyk_cap": "already true: two reviews describe the plate that way",
  "ps": "",
 },
 {
  "slug": "store-street-bishopsgate-ec2",
  "kind": "food",
  "name": "Store Street Espresso", "short": "Store Street",
  "kicker": "bishopsgate ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "My favourite caf&eacute; in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Coffee people rank across the city", "In my top two of coffee shops in london. Certainly the quickest and most efficient service",
     "Andrea Zilio calls it hands down the best in the area, and Selina Misk her go-to."),
    ("Two minutes, at half past seven", "friendly and quick service, in and out in ~2 minutes at 7:30. What&rsquo;s not to love?",
     "Diana Kovalchuk calls the service fast for a train, and Louise Mallory great coffee served quickly."),
    ("The milk costs the same, whichever one", "Something small, but I love that they don&rsquo;t charge extra for the milk",
     "immie and Lava Yuki both name it, and Diana Kovalchuk calls the oat flat white well balanced."),
    ("Adrian, Kei, and the one at the counter", "The man behind the counter is a maestro at coffee. This coffee was life changing, it&rsquo;s so smooth",
     "Lucas Bell thanks Adrian, Jeff Rodkin thanks Kei, and Majid the manager who helped him find a bus."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the coffee", "how busy it was"],
  "love_chips": ["the coffee", "how quick it was", "all of it"],
  "staff_topics": "the coffee, the beans, what&rsquo;s new, anything at all",
  "router_chips": "[ a coffee ] &nbsp; [ something to eat ] &nbsp; [ beans to take home ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("something to eat", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("beans, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past Liverpool Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: кто замечает зерно — называет его поимённо
  # (El Salvador batch brew, Obadiah, Square Mile). Знает ли очередь в 7:30,
  # что зерно меняется, не написано нигде
  "gap": "Guests who notice which beans are on name them: an El Salvador batch brew, an Obadiah latte, the "
         "Square Mile. Whether the queue at half past seven knows the beans change isn&rsquo;t written anywhere.",
  "asks": [
    "Whether a first visit came from walking past Liverpool Street, a friend, or Google.",
    "Whether guests know which beans are on, and whether they would like to.",
    "Whether people know there are benches outside and beans to take home.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different coffee", "beans to take home", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we never charge extra for the milk you choose?",
  "dyk_cap": "already true: four reviews thank you for it",
  "ps": "",
 },
 {
  "slug": "boki-liverpool-street-ec2",
  "kind": "food",
  "name": "Boki Coffee", "short": "Boki",
  "kicker": "the arcade, liverpool street ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "The best coffee in the Square Mile",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Melissa and Janka, named by name", "Janka and Melissa are the best baristas in the city. Highly recommended to get the best coffee around",
     "Alfie J. Palmer credits them both for exceptional service, and Tom Cook names Melissa and the team."),
    ("A coffee that makes the train a pleasure", "Outstanding craft coffee, makes catching the train at Liverpool Street a pleasure!",
     "Taylor Rhoades calls it the best coffee shop in London, and Tom excellent, simple as that."),
    ("The cortado, and the brownies", "Best coffee in Liverpool Street without a doubt. The brownies as well are unbelievable",
     "Ben Winfield calls it one of the best cortados he has had, and Andrei his flat white amazing."),
    ("Fast, where fast is the whole point", "Very good and fast service and the coffee is excellent",
     "Gemma Wilson names the friendly and fast service, and Jess M how easy it is between trains."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the coffee", "how busy it was"],
  "love_chips": ["the coffee", "the people", "all of it"],
  "staff_topics": "the coffee, the beans, what&rsquo;s new, anything at all",
  "router_chips": "[ a coffee ] &nbsp; [ something to eat ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("a coffee", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("something to eat", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Arcade ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: ровно один гость написал про decaf, и владелец
  # ответил «decaf deserves to be just as good as regular coffee». Больше об
  # этом не знает никто
  "gap": "One guest wrote about the decaf, and you answered that it deserves to be just as good as regular "
         "coffee. Nobody else who writes about you seems to know that is how you think about it.",
  "asks": [
    "Whether a first visit came from walking through the Arcade, a friend, or Google.",
    "Whether guests know the decaf is made with the same care as the rest.",
    "Whether people know where the milk comes from.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different coffee", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the milk comes from Trewithen Dairy?",
  "dyk_cap": "already true: one review calls it always a plus",
  "ps": "",
 },
 {
  "slug": "paradise-green-ec2",
  "kind": "food",
  "name": "Paradise Green", "short": "Paradise",
  "kicker": "bishopsgate ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the table",
  "q1": "What brought you in today?",
  "hook": "I wish I could give this breakfast spot more than 5 stars",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Alejandra and Ema, thanked by name", "Alejandra was brilliant from start to finish, instantly making us feel welcome",
     "Ema is thanked by Elisa K, Louise Lannes, Crecy H and Josh Leigh; Thato Mogashoa names Janet."),
    ("Tables of eight, fourteen, fifteen and more", "Our local women&rsquo;s community regularly holds networking brunches, usually for groups of 15 or more",
     "Lucy Warnock brought a hen do, F B a family of eight, and Tarun Yadav a party of fourteen."),
    ("The brunch, and what people order twice", "the food was amazing and the bottomless brunch was TRULY bottomless! 5 stars!!",
     "Jan-Ole Hesselberg names the hashbrowns and the avocado toasts, and Michal Dolberg the prosecco."),
    ("A hidden gem, on Bishopsgate", "Food absolutely amazing. Ambience is great. Staff great",
     "Odile Navarra calls it a wonderful find, and Lale &Ouml;z&ccedil;elik names the best view for a brunch."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "we were meeting nearby"],
  "quiet_chips": ["nothing at all", "something about the food", "how busy it was"],
  "love_chips": ["the food", "the people", "all of it"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ brunch ] &nbsp; [ dinner ] &nbsp; [ drinks ] &nbsp; [ something else ]",
  "lanes": [
    ("brunch", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("dinner", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("drinks, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Bishopsgate ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: владелец сам написал в ответе, что креветки —
  # одно из фирменных блюд, но в отзывах их называет ровно один гость, и то
  # потому, что Alejandra подсказала
  "gap": "You answered one guest that the prawns are one of your signature dishes. In everything written about "
         "you, exactly one person names them, and only because Alejandra suggested it.",
  "asks": [
    "Whether a first visit came from walking down Bishopsgate, a friend, or Google.",
    "Whether guests know the prawns are one of your signature dishes.",
    "Whether people know you take big tables, and what they come for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["one of the signature dishes", "something to drink", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we can host your group here?",
  "dyk_cap": "already true: one community holds its brunches here, fifteen and more",
  "ps": "",
 },
 {
  "slug": "salad-kitchen-royal-exchange-ec2",
  "kind": "food",
  "name": "The Salad Kitchen", "short": "The Salad Kitchen",
  "kicker": "royal exchange ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Best lunch spot in the city",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Zee and Himu, named again and again", "you have to ask for a recommendation! A huge thank you to Zee and Himu, who went above and beyond",
     "Sb Capturz and Mina Islam name the same two, Joe Symonds thanks Zee, and Dean Williams Karl."),
    ("Regulars who count it in years", "This has been my go-to lunch salad for about four years now",
     "Carol L. still isn&rsquo;t bored after a year, and Christian Adler comes since his office moved."),
    ("What goes into the box", "The sourdough croutons are unreal, super crunchy, and it always surprises me how satisfying it can be",
     "Saifur Choudhury names the chilli mayo and the crispy onion, and Lara Geraldes Vincent the crunch."),
    ("A price people call a bargain", "Combines quality and quantity at a value point you can&rsquo;t find anywhere else in the city",
     "Adams Stocker calls &pound;10 for a large one a bargain, and Spencer Corkin good value ingredients."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I come here most weeks"],
  "quiet_chips": ["nothing at all", "something about the food", "how busy it was"],
  "love_chips": ["the food", "the people", "all of it"],
  "staff_topics": "the toppings, the dressings, what&rsquo;s new, anything at all",
  "router_chips": "[ a box ] &nbsp; [ takeaway ] &nbsp; [ ordered ahead ] &nbsp; [ something else ]",
  "lanes": [
    ("a box", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("takeaway", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("ordered ahead, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking past the Royal Exchange ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: про право выбрать три соуса пишет ровно один
  # гость («such a game changer»), ещё один благодарит Carl за подсказку
  # с ponzu. Больше о выборе не упоминает никто
  "gap": "One guest writes that being able to pick three sauces is a game changer, and another thanks Carl for "
         "suggesting the ponzu. Nobody else who writes about you mentions having a choice at all.",
  "asks": [
    "Whether a first visit came from walking past the Royal Exchange, a friend, or Google.",
    "Whether guests know they can pick three sauces.",
    "Whether people know they can order ahead and skip the queue.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different dressing", "a different topping", "something I&rsquo;ve not tried"],
  "dyk": "Did you know the granola bars are made here?",
  "dyk_cap": "already true: one review calls them home made and highly addictive",
  "ps": "",
 },
 {
  "slug": "elevate-royal-exchange-ec3",
  "kind": "food",
  "name": "Elevate", "short": "Elevate",
  "kicker": "royal exchange ec3",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "10/10 smoothies",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Smoothies people have every day", "Love these smoothies. Have one everyday",
     "Ella Nixon calls them great, GEORGE MORAITIS really fresh, and Anya Pasko great and tasty."),
    ("A gem inside the Royal Exchange", "An absolute gem inside the Royal Exchange. As someone who works in the City, Elevate hits the mark",
     "Vibeke Skage calls it a gem too, and Erica McCullagh simply the best in the biz."),
    ("Robert and Ana Maria, by name", "The staff Robert and Anna Marie were extremely friendly. The drinks looked beautiful and delish too",
     "Sabilone Sabilone names the friendly staff, and Untu Robert left five stars with a video."),
    ("First visits that landed", "Great experience, first time trying it. Staff was kind, the day was lovely",
     "Madina Samyratova, Zaure Seitcali and Gemma Chanthawong all left five stars the same week."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to work"],
  "quiet_chips": ["nothing at all", "something about the drink", "how busy it was"],
  "love_chips": ["the smoothies", "the people", "all of it"],
  "staff_topics": "the menu, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ a smoothie ] &nbsp; [ a coffee ] &nbsp; [ takeaway ] &nbsp; [ something else ]",
  "lanes": [
    ("a smoothie", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a coffee", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("takeaway, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking through the Royal Exchange ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: владелец отвечает на КАЖДУЮ оценку, и в одном
  # ответе прямо написал, что комментария не было. Десятки оценок приходят
  # вообще без слов
  "gap": "You answer every rating that arrives, and to one of them you wrote that you had noticed no comments "
         "were left. A great many of them carry no words at all, only stars.",
  "asks": [
    "Whether a first visit came from walking through the Royal Exchange, a friend, or Google.",
    "What the guests who leave stars and no words would say, if it took one tap.",
    "Whether people know the drinks are made to order, one at a time.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different smoothie", "something to eat", "something I&rsquo;ve not tried"],
  "dyk": "Did you know every smoothie is made to order?",
  "dyk_cap": "already true: one review describes the ingredients going into the blender",
  "ps": "",
 },
 {
  "slug": "okja-liverpool-street-ec2",
  "kind": "food",
  "name": "Okja Bakery", "short": "Okja",
  "kicker": "liverpool street ec2",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "THE best bakery in London",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("Tina, named more than anyone", "Special thanks to Tina for always being so friendly and making every visit a pleasure",
     "Nat, Chandrika Darbari, isabelle, Robbie Bennett and Aswathi Padmanabhan all name her too."),
    ("Pastries with a name attached", "The pain au chocolat is hands down the softest nicest I&rsquo;ve ever had. Their coffee also was delicious",
     "Evelyn Burr names the pistachio citrus bun, and Lucy Brand the chocolate and almond swirl."),
    ("The sausage roll, quietly the best", "The sausage roll was incredibly delicious, I want to dare and say it was the best I&rsquo;ve ever had",
     "Marc Jacquemond calls it amazing, and Lola Siebert says the cheese and pesto hits the spot."),
    ("People who walked past and came in", "I spotted Okja on my way into Liverpool Street station and I&rsquo;m so glad I stopped by",
     "Michael Wilkinson walked in for the bright blue, and Steven Zhou over from his hotel."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way to the train"],
  "quiet_chips": ["nothing at all", "something about the bake", "how busy it was"],
  "love_chips": ["the pastries", "the people", "all of it"],
  "staff_topics": "the bakes, the specials, what&rsquo;s new, anything at all",
  "router_chips": "[ something sweet ] &nbsp; [ something savoury ] &nbsp; [ a drink ] &nbsp; [ something else ]",
  "lanes": [
    ("something sweet", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("something savoury", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("a drink, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking to Liverpool Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: одна гостья публично написала, что надеется на
  # появление несладкого. Оно уже есть: sausage roll назван «лучшим в жизни»,
  # cheese and pesto хвалят ещё двое
  "gap": "One guest wrote that she hopes you will bring in some savoury options soon. They are already there: "
         "the sausage roll is called the best one guest has ever had, and two more name the cheese and pesto.",
  "asks": [
    "Whether a first visit came from walking to Liverpool Street, a friend, or Google.",
    "Whether guests know there are savoury bakes as well as sweet.",
    "Which of the pastries people would come back for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["something savoury", "a different pastry", "something I&rsquo;ve not tried"],
  "dyk": "Did you know we make the matcha and the smoothies here too?",
  "dyk_cap": "already true: guests name the maple cereal matcha and the Golden Hour",
  "ps": "",
 },
 {
  "slug": "leos-bun-commercial-street-e1",
  "kind": "food",
  "name": "Leo&rsquo;s Bun", "short": "Leo&rsquo;s",
  "kicker": "commercial street e1",
  "guests": "guests", "guest": "guest",
  "card_place": "at the counter",
  "q1": "What brought you in today?",
  "hook": "Their bun is absolutely stunning",
  "n_reviews": None, "count_sentence": None,
  "themes": [
    ("The triple matcha, in three layers", "the Triple Matcha adds matcha cream and matcha panna which elevates it to the next level",
     "Avene has tried them all and picks it, and Kateryna Winteler calls the idea unusual and good."),
    ("The lemon tea that turned someone", "I&rsquo;ve never been an iced tea enjoyer until today. I tried their signature lemon iced tea and it dropped my jaw",
     "Shirley calls it a real winner, Smhole e refreshing, and Hedy HAN perfect for the summer."),
    ("The taro, piped in front of you", "Delicious taro and panna cotta bun, assembled to order. It was lovely to see the taro being piped!",
     "Katerina calls the original taro super amazing, and Joyce Sun names it beside the lemon tea."),
    ("Buns that come with ice cream", "Didnt realise how good of a combo boluo bao and ice cream would be",
     "Shanna Zhang and Andra Ticu both call it perfect for summer, and Danny Chan is going back for it."),
  ],
  "reason_chips": ["just walked past", "a friend told me", "found you online or on maps", "I stop in on my way home"],
  "quiet_chips": ["nothing at all", "something about the bun", "how busy it was"],
  "love_chips": ["the buns", "the drinks", "all of it"],
  "staff_topics": "the buns, the drinks, what&rsquo;s new, anything at all",
  "router_chips": "[ a bun ] &nbsp; [ a drink ] &nbsp; [ both ] &nbsp; [ something else ]",
  "lanes": [
    ("a bun", "Would you come back for the same, and who would you bring for it?",
     "[ same again ] [ I&rsquo;d try something else ] &middot; and why, in their own words"),
    ("a drink", "What decided it today: the place itself, the price, or someone&rsquo;s word?",
     "[ I always come ] [ someone told me ] [ it looked good ]"),
    ("both, or something else", "Did we have everything you wanted today?",
     "[ yes, all sorted ] [ not quite ] &middot; in their own words"),
  ],
  "first_chips": "[ walking down Commercial Street ] [ a friend ] [ Google or maps ]",
  # честно из ФОРМЫ отзывов: владелец лично сказал одному гостю, что таро —
  # самая популярная позиция, но в написанном матчу называют заметно чаще
  "gap": "You told one guest in person that the taro is the most popular thing you make. In what is written "
         "about you, the matcha is named far more often than the taro is.",
  "asks": [
    "Whether a first visit came from walking down Commercial Street, a friend, or Google.",
    "Whether guests know they can choose how sweet a drink is.",
    "Which of the buns people would come back for.",
  ],
  "extra_q": "What would you like to try here next time?",
  "extra_chip": ["a different bun", "a different drink", "something I&rsquo;ve not tried"],
  "dyk": "Did you know you can choose how sweet your drink is?",
  "dyk_cap": "already true: one review picked three quarters",
  "ps": "",
 },
]


def render_pdf(slug):
    v = next(x for x in VENUES_V5 if x["slug"] == slug)
    html_path = os.path.join(OUT_DIR, f"{slug}-v5.html")
    pdf_path = os.path.join(PDF_DIR, f"08-{slug}-v5.pdf")
    with open(html_path, "w") as f:
        f.write(build_v5(v))
    subprocess.run([
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
        "--virtual-time-budget=15000", f"--print-to-pdf={pdf_path}",
        f"file://{html_path}"], capture_output=True)
    pages = len(re.findall(rb"/Type\s*/Page[^s]", open(pdf_path, "rb").read()))
    print(f"{slug:22s} {pages}pp  ->  {pdf_path}")
    return pages


if __name__ == "__main__":
    for s in (sys.argv[1:] or [v["slug"] for v in VENUES_V5]):
        render_pdf(s)
