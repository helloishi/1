#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
stress_test.py — прогон шаблона на местах не из еды. ТЕСТОВЫЕ данные:
выдуманы целиком, живут только здесь, в генератор и в печать не попадают.

Три случая:
  eshk-hair-ec2      салон, clients, ничего «своего» не заполнено (как
                     будто забыли) и 0 из 12: ловим утечки шаблона и неправду
  chiave-e2          бар, всё заполнено
  shoreditch-inn-e2  отель (pilot), всё заполнено, 5 из 12
Запуск: python3 stress_test.py  (HTML и PDF кладутся в ./stress/)
"""
import os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location("cv", os.path.join(HERE, "check_venue.py"))
cv = importlib.util.module_from_spec(sp); sp.loader.exec_module(cv)
g4 = cv.g4

N = lambda s: ("n", s)
FIX = {
 "eshk-hair-ec2": {  # ⚠️ намеренно неполный: проверка обязана это поймать
  "sample": True, "date": "November 2026", "assistants": ["ChatGPT", "Gemini", "Claude"], "langs": ["English"],
  "questions": [("A good colourist near Shoreditch?", "", [N("Salon A"), N("Salon B"), N("Salon A")]),
                ("Balayage in East London?", "", [N("Salon B"), N("Salon C"), N("Salon A")]),
                ("Hair salon near Old Street open late?", "", [N("Salon A"), N("Salon D"), N("Salon C")]),
                ("Curly hair specialist in Hackney?", "", [N("Salon D"), N("Salon A"), N("Salon B")])],
  "leaders": [("Salon A", 5), ("Salon B", 3), ("Salon C", 2), ("Salon D", 2), ("Eshk", 0, "you")],
  "closeup": ("ChatGPT", "A good colourist near Shoreditch?",
              [("Salon A", "colour specialists", ""), ("Salon B", "walk-ins welcome", ""), ("Salon C", "near the station", "")],
              ["google.com/maps", "treatwell.co.uk", "instagram.com"]),
  "gap": [("Colour", "best colour I've had", 0, "Salon A gets every colour answer")],
  "passport": [("Colour and balayage", "confirm", "from your reviews")],
 },
 "chiave-e2": {
  "sample": True, "date": "November 2026", "assistants": ["ChatGPT", "Gemini", "Claude"], "langs": ["English", "Italian"],
  "questions": [("A cocktail bar in Hackney for a date?", "", [N("Bar A, B"), ("y", "#3"), N("Bar A")]),
                ("Where to drink an aperitivo near Broadway Market?", "asked in English and in Italian", [N("Bar B"), N("Bar A, C"), N("Bar C")]),
                ("A bar with good music on a Thursday?", "", [N("Bar A"), N("Bar D"), N("Bar A, D")]),
                ("Late bar in East London that does small plates?", "", [N("Bar C"), N("Bar B"), N("Bar A")])],
  "leaders": [("Bar A", 6), ("Bar B", 4), ("Bar C", 4), ("Bar D", 2), ("Chiave", 1, "you")],
  "closeup": ("Gemini", "A cocktail bar in Hackney for a date?",
              [("Bar A", "candlelit, booking advised", ""), ("Bar B", "natural wine list", ""), ("Chiave", "Italian cocktails, small plates", "you")],
              ["google.com/maps", "timeout.com", "instagram.com", "designmynight.com"]),
  "scene_place": "near Broadway Market", "scene_q": "where to go for a drink tonight",
  "job": "an aperitivo in Hackney", "first_fix": "The aperitivo hour",
  "tonight": "add <b>aperitivo, Italian cocktails, small plates</b> to the description of your Google Business Profile",
  "who_asks": ["A couple asks for a cocktail bar for a first date.", "A visitor from Milan asks for an aperitivo, in Italian.",
               "Friends after work ask for a late bar with small plates."],
  "gap": [("Aperitivo done properly", "the best negroni outside Italy", 0, "Bar A gets every aperitivo answer"),
          ("Music on Thursdays", "the DJ on Thursday was brilliant", 0, "no answer knows the Thursday nights"),
          ("Small plates", "the arancini were perfect", 1, "one answer, and only in Gemini")],
  "passport": [("Aperitivo hour, Italian cocktails", "confirm", "from your reviews"),
               ("DJ on Thursday nights", "check", "no AI answer knows it yet"),
               ("Small plates until late", "confirm", "from your reviews")],
 },
 "shoreditch-inn-e2": {
  "sample": True, "date": "November 2026", "assistants": ["ChatGPT", "Gemini", "Claude"], "langs": ["English", "Spanish"],
  "questions": [("Quiet hotel near Shoreditch High Street?", "", [("y", "#1"), ("y", "#2"), N("Hotel A")]),
                ("Boutique hotel in East London under £150?", "asked in English and in Spanish", [N("Hotel A, B"), ("y", "#3"), N("Hotel B")]),
                ("Hotel near Brick Lane with breakfast included?", "", [("y", "#2"), N("Hotel C"), ("y", "#1")]),
                ("Family room near Columbia Road?", "", [N("Hotel A"), N("Hotel C"), N("Hotel A, B")])],
  "leaders": [("Hotel A", 6), ("Shoreditch Inn", 5, "you"), ("Hotel B", 4), ("Hotel C", 2)],
  "closeup": ("ChatGPT", "Quiet hotel near Shoreditch High Street?",
              [("Shoreditch Inn", "quiet rooms at the back, breakfast included", "you"), ("Hotel A", "rooftop bar", ""), ("Hotel B", "near the station", "")],
              ["booking.com", "tripadvisor.co.uk", "google.com/maps", "timeout.com"]),
  "scene_place": "arriving at Liverpool Street", "scene_q": "where to stay for the weekend",
  "job": "a quiet hotel in Shoreditch", "first_fix": "The quiet rooms and the breakfast",
  "tonight": "add <b>quiet rooms, breakfast included, family rooms</b> to the description of your Google Business Profile",
  "who_asks": ["A couple asks for a quiet weekend hotel near Shoreditch.", "A family from Madrid asks for a family room, in Spanish.",
               "A business traveller asks for a hotel near Liverpool Street with breakfast."],
  "gap": [("Quiet rooms at the back", "slept like a baby, so quiet", 2, "the quiet is in two answers"),
          ("Breakfast", "the breakfast was a highlight", 2, "Hotel A gets the breakfast credit"),
          ("Family rooms", "perfect for our two kids", 0, "no answer knows the family rooms")],
  "passport": [("Quiet rooms at the back of the building", "confirm", "from your reviews"),
               ("Breakfast included in every rate", "check", "Booking.com and your site disagree"),
               ("Family rooms", "confirm", "from your reviews")],
 },
}

if __name__ == "__main__":
    g4.AI_CHECKS.update(FIX)          # только в памяти этого процесса
    bad = cv.main(list(FIX) + ["post-room-w4", "pitfield-coffee-n1"])
    os.makedirs(os.path.join(HERE, "stress"), exist_ok=True)
    for slug in FIX:
        v = g4.find_venue(slug)
        try:
            html = g4.build_letter(v, FIX[slug])
            open(os.path.join(HERE, "stress", f"{slug}.html"), "w").write(html)
        except Exception as e:
            print(slug, "не собирается:", repr(e))
    sys.exit(bad)
