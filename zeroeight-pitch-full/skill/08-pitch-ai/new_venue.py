#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
new_venue.py — чистая заготовка для нового места: каждый документ с нуля.

  python3 new_venue.py <slug> <kind> "<Name>" "<район, напр. chiswick w4>"

Печатает два блока: в VENUES_AI и в AI_CHECKS (gen_ai_v4.py). Ничего из
других мест в заготовке нет; каждое TODO заполняется данными ЭТОГО места
(отзывы, живая проверка). Пока TODO есть, check_venue.py не пропустит печать.
kind: food / stay / salon / barber / fitness / shop / service / theatre / club
"""
import sys

KIND = {  # только слова типа, никаких данных мест
 "food":    ("guests", "guest", "on the table", "Caf&eacute;"),
 "stay":    ("guests", "guest", "at reception", "Hotel"),
 "salon":   ("clients", "client", "at reception", "Salon"),
 "barber":  ("clients", "client", "by the chair", "Barber"),
 "fitness": ("clients", "client", "at the desk", "Studio"),
 "shop":    ("customers", "customer", "at the till", "Shop"),
 "service": ("clients", "client", "on the invoice", "Company"),
 "theatre": ("guests", "guest", "at the box office", "Venue"),
 "club":    ("guests", "guest", "at the bar", "Bar"),
}

if len(sys.argv) != 5 or sys.argv[2] not in KIND:
    sys.exit(__doc__)
slug, kind, name, kicker = sys.argv[1:]
G, Gs, card, X = KIND[kind]
print(f'''
# ── в VENUES_AI ───────────────────────────────────────────────────────────
 {{
  # TODO адрес, откуда отзывы, дата. Критику записать сюда комментарием, в письмо НЕ берём.
  "slug": "{slug}", "kind": "{kind}",
  "name": "{name}", "short": "TODO короткое имя", "word": "TODO СЛОВОДЛЯWHATSAPP",
  "kicker": "{kicker}",
  "guests": "{G}", "guest": "{Gs}",
  "card_place": "{card}",
  "themes": [   # 4-5 тем: (тема, ДОСЛОВНАЯ цитата из отзыва, пояснение из отзывов)
    ("TODO тема", "TODO цитата", "TODO пояснение"),
  ],
  "router_chips": "[ TODO ] [ TODO ] [ TODO ] [ something else ]",
  "love_chips": ["TODO", "TODO", "TODO"],
  "first_chips": "[ TODO как узнали ] [ a friend ] [ Google or maps ] [ TODO ]",
  "ps": "",
 }},

# ── в AI_CHECKS ───────────────────────────────────────────────────────────
 "{slug}": {{
  "sample": True,   # снять, когда ответы ниже заданы вживую по PROCESS.md
  "date": "TODO Month 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "TODO язык гостей из отзывов"],
  "questions": [   # 4 вопроса из банка PROCESS.md под kind={kind}; ("y","#2") | ("n","{X} A, B")
    ("TODO вопрос 1", "asked in English and in TODO", [("n", "{X} A"), ("n", "{X} A"), ("n", "{X} A")]),
    ("TODO вопрос 2", "", [("n", "{X} A"), ("n", "{X} A"), ("n", "{X} A")]),
    ("TODO вопрос 3", "", [("n", "{X} A"), ("n", "{X} A"), ("n", "{X} A")]),
    ("TODO вопрос 4", "", [("n", "{X} A"), ("n", "{X} A"), ("n", "{X} A")]),
  ],
  "leaders": [("{X} A", 0), ("TODO short", 0, "you")],   # каждое имя во ВСЕХ ответах, по убыванию
  "closeup": ("ChatGPT", "TODO вопрос", [("{X} A", "TODO что сказал", ""), ("{name}", "TODO", "you")],
              ["TODO источники из ответов"]),
  "scene_place": "TODO near <станция или ориентир>", "scene_q": "TODO where to ...",
  "job": "TODO <главное предложение> in <район>",
  "first_fix": "TODO The <то, что гости хвалят чаще всего>",
  "tonight": "add <b>TODO три слова из отзывов</b> to the description of your Google Business Profile",
  "who_asks": ["TODO аудитория 1 из отзывов", "TODO аудитория 2", "TODO гость на своём языке"],
  "gap": [("TODO тема", "TODO цитата", 0, "TODO почему ИИ не повторяет")],
  "passport": [("TODO факт из отзывов", "confirm", "from your reviews")],
  # "ps_owner": "TODO только если проверено по отзывам",
 }},
''')
