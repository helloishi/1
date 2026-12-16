#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_ai_v4.py — «08 · BE THE ANSWER»: двухстраничное письмо владельцу.

v4 (2026-10-28): чистая версия v3 после всех правок Кирилла.
  · ВСЕ фиксированные строки письма в таблице STRINGS (пока только en;
    tr добавляется переводом той же таблицы, код не трогаем);
  · ничего про конкретное место в коде нет: сцена, «the answer should be…»,
    первый фикс, совет на вечер, «кто спрашивает» приходят из AI_CHECKS
    или из дефолтов по типу места (KD), как чипсы в v5;
  · полоса страницы не сжимается (flex-shrink:0): перелив виден и
    измеряется node fit.js <html>;
  · остальное как в v3: данные места из VENUES_V5 боевого v5, штамп и
    суффикс -SAMPLE пока ответы не живые, линты.

Стр.1  ЧТО ЭТО и ЗАЧЕМ МНЕ: находка в заголовке, боль, отправитель;
       экран ChatGPT + табло с лидерами; «гости уже написали, ИИ не прочитал»;
       полоса 01-04 как на сайте; что от вас / что стоит; CTA.
Стр.2  КАК ЭТО ПОМОЖЕТ: первый месяц в три строки; паспорт со штампами и
       совет на вечер + text DONE; почему сейчас и кто спрашивает; что вы
       получаете; сетка вопросов + что измеряем; оффер; честная строка;
       подпись; P.S.

⚠️ ЧЕСТНОСТЬ:
  · цитаты и темы: только из реальных отзывов места;
  · ответы ИИ: только живые, заданные перед письмом. Конкурентов не называем:
    Café A, B. Пока "sample": True, штамп SAMPLE и файл -SAMPLE.pdf;
  · числа полной проверки не называем: вопросов и ассистентов столько,
    сколько нужно месту;
  · день 90 и 180 в таблице «что измеряем» подписаны как пример направления;
  · слов promise и guarantee нет (скрипт падает);
  · ps_owner печатается только там, где это проверено;
  · ни одного длинного тире.

Запуск:  python3 gen_ai_v4.py pitfield-coffee-n1
HTML -> <slug>-ai.html, PDF -> ~/Downloads/08-<slug>-ai[-SAMPLE].pdf,
текст для емейла -> <slug>-email.txt
"""
import os, re, sys, subprocess, importlib.util, base64, io, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = HERE
# куда класть PDF: переменная окружения ZE_OUT_DIR (пробные сборки), иначе ~/Downloads
PDF_DIR = os.environ.get("ZE_OUT_DIR") or os.path.expanduser("~/Downloads")


def guard_new(path):
    """Отправленные документы не пересобираем: готовый PDF не перезаписываем молча.
    Перезапись черновика: ZE_FORCE=1 (или --force у make_doc.py)."""
    if os.path.exists(path) and os.environ.get("ZE_FORCE") != "1":
        sys.exit(f"!! {path} уже есть, не перезаписываю (отправленные документы не пересобираем).\n"
                 "   Это черновик? Запусти с ZE_FORCE=1 или make_doc.py --force.")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PHONE_WA = "447586533390"
PHONE_UK = "07586 533390"
PHONE_INTL = "+44 7586 533390"

_argv = sys.argv[:]
sys.argv = ["gen_legend_v5.py", "--import-only"]
_spec = importlib.util.spec_from_file_location("gl", os.path.join(HERE, "gen_legend_v5.py"))
gl = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gl)
sys.argv = _argv

# ── цены (источник правды: сайт). Меняются здесь и только здесь ─────────────
# Одна цена (rules.md PRICE, решение 05.12.2026): только по просьбе (show_price), без VAT в тексте,
# месячных цен в документах нет.
PRICES = "<b>The full check across ChatGPT, Gemini, Claude and Google, and every fix from it: &pound;99.</b> Monthly work we discuss after that, in person."
PRICES_SHORT = "<b>The full check and every fix from it: &pound;99.</b>"

# ── дефолты по типу места (kind из v5). Переопределяются в AI_CHECKS ────────
KD = {
 "_": {
  "scene_q": "where to go", "job": "a place like yours",
  "first_fix": "The fact people repeat most in your reviews",
  "tonight": "add the three words your {G} use most to the description of your Google Business Profile",
  "who_asks": ["A neighbour asks, in English.", "A visitor asks, in their own language.",
               "Someone passing through asks on their phone."],
  "place_word": "place", "review_src": "Google reviews", "ask_examples": "a place like yours",
 },
 "food":    {"scene_q": "where to eat", "place_word": "caf&eacute;", "ask_examples": "a coffee, a sandwich, a dessert"},
 "stay":    {"scene_q": "where to stay", "place_word": "hotel", "ask_examples": "a quiet room, a hotel with breakfast",
             "review_src": "Google and Booking.com reviews",
             "pilot": "<span class=\"mark\">A pilot place is open for {short}.</span> The first step is the full check, and every fix that comes out of it."},
 "salon":   {"scene_q": "where to get their hair done", "place_word": "salon", "ask_examples": "a colourist, a haircut, a nail bar"},
 "barber":  {"scene_q": "where to get a haircut", "place_word": "barber", "ask_examples": "a haircut, a beard trim, a walk-in barber"},
 "fitness": {"scene_q": "where to take a class", "place_word": "studio", "ask_examples": "a yoga class, a pilates studio, a gym"},
 "shop":    {"scene_q": "where to buy it", "place_word": "shop", "ask_examples": "a gift, a good deli, a shop open late"},
 "service": {"scene_q": "who to call", "place_word": "company", "ask_examples": "a plumber, a florist, a builder"},
 "theatre": {"scene_q": "what is on tonight", "place_word": "venue", "ask_examples": "a show tonight, a comedy night"},
 "club":    {"scene_q": "where to go tonight", "place_word": "venue", "ask_examples": "a cocktail, a late bar, live music"},
}


def _kd(v, ai, key):
    """значение поля: сначала AI_CHECKS места, потом тип, потом общий дефолт."""
    if ai.get(key) is not None:
        return ai[key]
    k = KD.get(v.get("kind") or "_", {})
    return k.get(key, KD["_"].get(key))


# ── язык письма: все фиксированные строки здесь ────────────────────────────
# tr: перевести ту же таблицу, "lang": "tr" в AI_CHECKS места. Недостающие
# ключи берутся из en.
STRINGS = {"en": {
 "rail": "For the owner of {name} &middot; {kicker} &middot; checked {date} &middot; page 1 of 2",
 "finding_hi": "AI already sends people to {short}. Here is how to keep it that way.",
 "finding0": "Your {G} already love <b>{short}</b>. AI hasn&rsquo;t discovered it yet, and that is the easy part to change.",
 "finding": "We asked AI {total} times about a place like yours. It said &ldquo;<b>{short}</b>&rdquo; {times}.",
 "cover_kick": "Does AI recommend your business?",
 "cover_sub": ("What AI says about you today.", "What your {G} already wrote.", "What we would do about it."),
 "brand1": "helping people find great places through AI",
 "brand2": "AI visibility + {Gs} surveys. Work you can measure.",
 "gl_price_k": "price", "gl_price": "&pound;99, the full check and every fix from it",
 "gl_time_k": "your time", "gl_time": "a little, each week",
 "gl_why_k": "today",
 "gl_why": ("People now use ChatGPT, Gemini and Claude to find places to go: {ask_examples}. They ask from "
            "different countries, in different languages. We look at every way people might search for a place like "
            "yours, check whether {short} comes up, and find how to make it appear, in English and in other languages."),
 "gl_get_k": "you get",
 "gl_get": ("<b>More people finding {short} when they ask AI where to go</b>, in English and in their own "
            "language. A clear view of how AI answers and what it knows about you, the numbers and a strategy. "
            "We do part of the work; the rest we do together with you."),
 "lede1": "Right now someone {scene_place} is asking ChatGPT {scene_q}. <b>{short} deserves to be the answer.</b>",
 "lede2": "Your {G} already love it. <b>We help more people find it</b>: the right {G}, in their own language, at the moment they ask AI where to go.",
 "sender": ("I&rsquo;m <b>Kirill</b>, and <b>08</b> is my startup: I help people find great places through AI, "
            "and help great places get found. For {short}, I read your reviews "
            "and asked ChatGPT, Gemini and Claude {nq_w} questions a {Gs} might ask, in {langs}. Here is what we found, "
            "and how we can help."),
 "sample": "sample answers &middot; the live check replaces these",
 "act1": "what AI tells people about {short} today",
 "chat_lead": "Here are a few good options:",
 "lb_you": "that&rsquo;s you", "lb_instead": "also named",
 "srcs": "where the answers come from", "srcs_more": "and {n} more",
 "askline": "You&rsquo;re welcome to ask the same question yourself, any time. Answers vary a little from one day to the next: that is why we asked {total} times, not once.",
 "board_k": "{nq} questions &middot; ChatGPT, Gemini, Claude &middot; {total} answers",
 "board_of": "answers say &ldquo;{short}&rdquo;",
 "lbh": "who gets named, and how often",
 "kind0": "<b>A great place to start:</b> your {G} already know {short}. Now it&rsquo;s AI&rsquo;s turn, and being named is how new guests find you.",
 "kind_hi": "<b>A strong start:</b> AI already names {short} often. The job now is first place, for the things your {G} actually love.",
 "kind": "<b>A good start:</b> AI already knows {short}. Being named is how new guests find you.",
 "who_k": "who is asking, and in which language", "act_num": "the numbers",
 "act2": "your {G} already wrote the answer",
 "gh1": "what your {G} write in {review_src}", "gh2": "how often AI says it so far",
 "gan": "<b>in {n} of {total}</b> AI answers &middot; {why}",
 "gapline": "<b>When someone asks for {job}, the answer should be {short}.</b> We do it with you, one fact at a time.",
 "f1_t": "AI check",
 "f1_b": "Every month: what ChatGPT, Gemini and Claude say when someone asks for a place like yours, and whether the answer is you.",
 "f2_t": "{GsCap} survey",
 "f2_b": "A five-tap survey, from a card {card_place}. What your {G} love, anything to improve while they are still with you, and how many came from AI.",
 "f3_t": "Reviews by theme",
 "f3_b": "Every review read and sorted. What your {G} praise becomes clear facts.",
 "f4_t": "Your passport",
 "f4_b": "One page of facts AI can quote, written from your reviews, signed off by you. One fact a week goes where AI reads.",
 "f4_stamp": "confirmed",
 "howline": "<b>How it works:</b> 03 and 02 feed 04 &middot; 04 is what AI reads &middot; 01 checks every month whether it worked",
 "cA_q": "What it takes from you",
 "cA": "Simple and light: we work through <b>WhatsApp or your dashboard</b>, whichever suits you. A little of your time each week, and no logins to learn.",
 "cB_q": "What it costs",
 "cB": "{prices_short}",
 "cta1": ("Scan, or text <b>{word}</b> to <b>{phone}</b>. I&rsquo;ll run the full check, make the first fix within a week, "
          "and send you the results."),
 "cta2": "Kirill replies personally, and tells you which {place_word} is {top}. No card, nothing to sign, and everything we write is yours to keep.",
 "be": "Be the answer.",
 "masthead": "{name} &middot; 08 &middot; page 2 of 2",
 "act3": "how you become the answer &middot; your first month, week by week",
 "mh_when": "when", "mh_we": "what we do", "mh_you": "what you do",
 "m1": ("this week", "<b>The check, and the first fix:</b> {first_fix_lc}, in your {G}&rsquo; words, where AI reads.",
        "Approve the wording, if you&rsquo;re happy with it."),
 "m2": ("month 1", "<b>Analysis and strategy.</b> The full check, and a plan: what to fix first, and why. Some fixes we make and write ourselves.",
        "The rest we hand over to you or your team, with clear step-by-step notes."),
 "m3": ("every month", "<b>Fixes and advice:</b> what moved, the next fix, ideas worth trying.",
        "A little of your time on WhatsApp or the dashboard."),
 "act4": "what we build for you", "act_how": "How it works &middot; four parts",
 "lang_k": "they ask in their own language",
 "lang_b": ("A visitor asks ChatGPT in Turkish, Spanish or Korean, and the answer comes back in that language, built from "
            "different pages. For {short} we asked in {langs}. The full check asks in the languages your {G} actually speak."),
 "lang_chips": ["English", "Turkish", "Spanish", "Italian", "French", "Polish", "Portuguese", "German", "Arabic", "Korean", "Chinese", "Japanese"],
 "lang_chips_k": "languages we check in",
 "pass_h": "passport &middot; {short} &middot; {k} facts to start",
 "pass_d": "Plain facts about {short} that AI can quote. They start in your reviews, and nothing goes out without your yes.",
 "st_ok": "confirmed", "st_confirm": "to confirm", "st_check": "needs checking",
 "pfoot": ("<b>A first step, if you like:</b> {tonight} (Google Business Profile &rarr; Edit profile &rarr; Description). "
           "Done it? Text <b>DONE</b> and I will check whether AI picked it up."),
 "why_k": "why now, and who is asking",
 "why_t": "First it was the window. Then Google Maps. Now it is a question typed into ChatGPT.",
 "why_b": ("The answer is built from pages across the web, and <b>AI reads pages about {short} every day.</b> "
           "Let&rsquo;s make those pages clear. We asked the way your {G} would:"),
 "get_k": "what you get, in plain words",
 "get1": "<b>You see who is looking for you.</b> Who asks AI for a place like yours, where it sends them, and how often that is you. Counted every month, not guessed.",
 "get2": "<b>AI gets your facts, not someone else&rsquo;s guess.</b> Your passport, your Google profile, your replies: written from your reviews, in your words, put where the answers come from.",
 "get3": "<b>You see it move.</b> The same questions at 3 months, 6 months, a year, two years. Numbers side by side.",
 "next_k": "what happens after you text {word}",
 "next1": ("<b>Kirill replies personally,</b> usually the same day, tells you which {place_word} is {top}, and asks three things: "
           "your opening hours, your website, and the one thing you would want AI to say about {short}."),
 "next2": "<b>Within a week, the first fix is done.</b> {first_fix}, in your {G}&rsquo; words, on the pages AI reads.",
 "next3": "<b>After the full check,</b> we go on month by month, or you keep what we wrote and stop.",
 "act5": "the evidence, and how we will measure it",
 "ev_h": "asked {date}", "ev_lg": "&#9679; you were named, and in which position &nbsp; &#9675; you were not, and who was (letters as on page 3)", "ev_q": "a {Gs} asks",
 "trk_h": "what we measure", "d1": "day 1", "c3": "3 months", "c6": "6 months", "c12": "1 year",
 "trk_ex": "example of the direction, not a forecast",
 "trk_f": ("What changes along the way: more questions, more assistants, your {G}&rsquo; languages, more facts in your "
           "passport. Your numbers fill in as we go."),
 "t_named": "Answers that name {short}", "t_named_s": "same questions, same assistants",
 "t_first": "Answers that put you first",
 "t_link": "Answers that link to your site or Google profile",
 "t_wrong": "Facts to correct", "t_wrong_s": "each one fixed at the source",
 "t_survey": "{Gcap} who found you by asking AI", "t_survey_s": "from the survey",
 "close_k": "what we will work on for {short}",
 "close": ("Find out how people search for a place like yours, in English and in other languages.",
           "Help {short} appear in the answers, for the things your {G} already love.",
           "Reach new audiences: neighbours, visitors, people with a special request.",
           "Look for every way to bring more {G} through your door, and show you the numbers as we go."),
 "offer_l": "The offer",
 "offer_pf": "<span class=\"mark\">The first step: the full check, and every fix that comes out of it.</span> Month by month after that, stop any month.",
 "offer_sub": "{prices} <b>Every month I check what AI says about {short}, and fix what I can.</b>",
 "contact_t": "Text <b>{word}</b> to <b>{phone}</b> on WhatsApp, or scan.",
 "contact_s": "Kirill replies personally. Any question, any idea, any day.",
 "ql": "WhatsApp &middot; {word}", "qls": "already written",
 "honest": ("<b>Understanding, strategy, work, results.</b> We don&rsquo;t control what AI says. We can shape "
            "what it reads, and we check every month what changed."),
 "cta_p2": "Text <b>{word}</b> to <b>{phone}</b>, and I&rsquo;ll tell you which {place_word} is {top}. <i>{be}</i>",
 "sig": "<span class=\"nm\">Kirill</span>",
 "contacts": "hello@zeroeight.app &middot; www.zeroeight.app/start &middot; WhatsApp {phone}",
 "ps": "P.S. {ps_owner}",
 "once": {1: "once", 2: "twice", 3: "three times", 4: "four times", 5: "five times", 6: "six times"},
 "email": ("Subject: What ChatGPT says about {name} (checked {date})\n\n"
           "{finding_plain}\n"
           "Your {G} write: \"{quote}\". Let's help AI read it too.\n"
           "I can send the full pages if you would like them.\n\n"
           "Text {word} to {phone} on WhatsApp, and I'll tell you which {place_word} is {top}.\n\n"
           "Kirill\nhello@zeroeight.app\n"),
}}

EXTRA_CSS = """
<style>
  /* блоки страницы не сжимаются: перелив виден и измеряется (node fit.js) */
  .page > *{flex-shrink:0;}
  .sample{border:1px dashed var(--ink);padding:.5mm 1.8mm;white-space:nowrap;
          font-family:var(--mono);font-size:7px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;}
  .act .sample{margin-left:auto;align-self:center;}
  .page .act{margin-top:2.4mm;}

  .find{font-family:var(--serif);font-weight:500;font-size:26px;line-height:1.14;letter-spacing:-.004em;max-width:184mm;margin-top:4mm;}
  .find b{font-weight:600;border-bottom:var(--w2) solid var(--ink);}
  .lede{font-family:var(--serif);font-size:12.4px;line-height:1.3;max-width:182mm;margin-top:2.4mm;color:#111;}
  .lede b{font-weight:600;}
  .lede + .lede{margin-top:.8mm;}
  .sender{font-size:10px;line-height:1.42;max-width:184mm;margin-top:1.8mm;color:#111;border-top:1px dotted #999;padding-top:1.2mm;}
  .sender b{font-weight:700;}

  .hero1{display:grid;grid-template-columns:1.2fr 1fr;gap:3.4mm;align-items:stretch;}
  .chat{border:var(--w3) solid var(--ink);background:#fff;display:flex;flex-direction:column;}
  .chat .dbar{display:flex;align-items:center;gap:1mm;padding:.7mm 2.4mm;border-bottom:var(--w1) solid var(--ink);
              background-image:var(--stiplite);background-size:6.5px 6.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .chat .ddot{width:1.6mm;height:1.6mm;border-radius:50%;border:1.2px solid var(--ink);background:#fff;}
  .chat .durl{font-family:var(--mono);font-size:7.8px;letter-spacing:.04em;border:1px solid #999;border-radius:2mm;padding:.1mm 2.2mm;margin-left:1.2mm;background:#fff;}
  .chat .dmeta{font-family:var(--mono);font-size:7px;color:var(--mute);margin-left:auto;}
  .chat .cb{padding:2.2mm 3mm 1.8mm;display:flex;flex-direction:column;flex:1;}
  .bub{align-self:flex-end;border:var(--w2) solid var(--ink);border-radius:3mm 3mm .6mm 3mm;padding:1.2mm 3mm;
       font-family:var(--serif);font-weight:600;font-size:12.6px;line-height:1.2;max-width:82%;margin-bottom:1.8mm;}
  .lead2{font-size:9.6px;color:#333;margin-bottom:1.2mm;}
  .opt2{display:grid;grid-template-columns:5mm 1fr auto;gap:1.4mm;align-items:baseline;border:1px solid #bbb;border-radius:1.6mm;
        padding:1mm 2.2mm;margin-bottom:.9mm;font-size:9.4px;}
  .opt2 .on{font-family:var(--mono);font-size:7.8px;font-weight:700;}
  .opt2 .lb2{font-family:var(--mono);font-size:7px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);}
  .opt2 b{font-weight:700;}
  .opt2.you{border:var(--w2) solid var(--ink);}
  .opt2.you .lb2{color:var(--ink);font-weight:700;}
  .srcs{font-family:var(--mono);font-size:7px;color:var(--mute);margin-top:.8mm;}
  .srcs .pm{font-family:var(--mono);color:var(--mute);}
  .srcs .p{display:inline-block;border:1px solid #999;border-radius:2mm;padding:0 1.6mm;margin:.3mm .6mm 0 0;color:#222;}
  .askline{margin-top:auto;padding-top:1mm;border-top:1px dotted #999;font-size:8.4px;line-height:1.34;color:#333;}

  .board{border:var(--w2) solid var(--ink);display:flex;flex-direction:column;}
  .board .bh{padding:1.8mm 2.8mm 1.4mm;border-bottom:var(--w1) solid var(--ink);background-image:var(--stip);background-size:var(--stipbg);
             -webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .board .bk{font-family:var(--mono);font-size:7.2px;font-weight:600;letter-spacing:.11em;text-transform:uppercase;color:var(--mute);}
  .board .bk span{background:#fff;padding:0 .8mm;}
  .board .big{font-family:var(--serif);font-weight:600;font-size:30px;line-height:1;margin:1mm 0 .6mm;}
  .board .big span{background:#fff;padding:0 1.2mm;}
  .board .of{font-family:var(--serif);font-size:11.6px;line-height:1.2;}
  .board .of span{background:#fff;padding:0 .8mm;}
  .lbs{padding:1.6mm 2.8mm 1mm;}
  .lbh{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.8mm;}
  .lb{display:grid;grid-template-columns:22mm 1fr 6mm;gap:1.6mm;align-items:center;padding:.3mm 0;font-size:8.8px;}
  .lb .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .lb .bar{height:2.7mm;border:1px solid var(--ink);background-image:var(--stip);background-size:3px 3px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .lb .ct{font-family:var(--mono);font-size:8.4px;font-weight:700;text-align:right;}
  .lb.you .nm{font-weight:700;}
  .lb.you .bar{background:var(--ink);}
  .kind{font-family:var(--serif);font-size:10.4px;line-height:1.26;padding:1.2mm 2.8mm 1.3mm;border-top:1px dotted #999;margin-top:auto;}
  .kind b{font-weight:600;}

  .gap{border-top:var(--w2) solid var(--ink);border-bottom:var(--w1) solid var(--ink);break-inside:avoid;}
  .gh{display:grid;grid-template-columns:1fr 52mm;padding:1.1mm 2mm .7mm;border-bottom:var(--w1) solid var(--ink);}
  .gh div{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);}
  .gr{display:grid;grid-template-columns:1fr 52mm;border-top:1px dotted #999;}
  .gr:first-of-type{border-top:none;}
  .gr .gt{padding:1.4mm 2mm 1.2mm;}
  .gr .gth{font-weight:700;font-size:10.2px;line-height:1.25;}
  .gr .gq{font-family:var(--serif);font-style:italic;font-size:11.8px;line-height:1.3;display:block;margin-top:.3mm;}
  .gr .ga{padding:1.4mm 2mm 1.2mm 2.8mm;border-left:1px dotted #999;display:flex;flex-direction:column;justify-content:center;}
  .sqs{display:flex;gap:.7mm;}
  .sq{width:2.6mm;height:2.6mm;border:1px solid var(--ink);}
  .sq.on{background:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .gan{font-family:var(--mono);font-size:7.4px;line-height:1.3;margin-top:.8mm;}
  .gan b{font-weight:700;}
  .gapline{font-family:var(--serif);font-size:11.8px;line-height:1.3;margin-top:1.6mm;max-width:186mm;}
  .gapline b{font-weight:600;}

  .f4{display:grid;grid-template-columns:1fr 3.2mm 1fr 3.2mm 1fr 3.2mm 1fr;align-items:stretch;margin-top:3.6mm;}
  .fc{border:var(--w1) solid var(--ink);padding:3.4mm 2.2mm 1.6mm;position:relative;display:flex;flex-direction:column;}
  .fc.res{border:var(--w2) solid var(--ink);background-image:var(--stiplite);background-size:6.5px 6.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .fc .n{position:absolute;top:-3mm;left:2.2mm;background:#fff;border:var(--w2) solid var(--ink);width:5.8mm;height:5.8mm;border-radius:50%;
         display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-weight:700;font-size:8px;}
  .fc .t{font-family:var(--serif);font-weight:600;font-size:14px;line-height:1;margin-bottom:1.1mm;}
  .fc .b{font-size:8.5px;line-height:1.28;color:#161616;padding-bottom:1mm;}
  .mini{margin-top:auto;border:1px solid #999;border-radius:1.6mm;background:#fff;padding:.9mm 1.6mm;font-family:var(--mono);font-size:7px;line-height:1.45;color:#222;}
  .mini b{font-weight:700;}
  .mini .pl{display:inline-block;border:1px solid #999;border-radius:2mm;padding:0 1.4mm;margin:.2mm .4mm 0 0;}
  .mini .u{border-bottom:1.2px solid var(--ink);}
  .mini .stp{display:inline-block;border:1.2px solid var(--ink);border-radius:.8mm;padding:0 1.2mm;font-size:7px;font-weight:700;letter-spacing:.1em;transform:rotate(-4deg);}
  .f4 .hlink::after{border-top-width:1.1mm;border-bottom-width:1.1mm;border-left-width:1.7mm;left:calc(50% - .85mm);transform:translateY(-1.1mm);}
  .howline{font-family:var(--mono);font-size:7.8px;line-height:1.5;color:#161616;margin-top:1.1mm;text-align:center;letter-spacing:.02em;}
  .howline b{font-weight:700;}

  .rail2{display:grid;grid-template-columns:.8fr 1.45fr;border-top:var(--w2) solid var(--ink);border-bottom:var(--w1) solid var(--ink);margin:3.4mm 0 0;}
  .rail2 .c4{padding:3.8mm 3.4mm 1.8mm;}
  .c4 .a{font-size:10px;line-height:1.3;}
  .c4 .a b{font-weight:700;}

  .sigbox{margin-top:auto;padding:1.8mm 3mm;gap:4mm;}
  .sigbox img{width:14mm;height:14mm;}
  .sigbox .st1{font-size:10.6px;line-height:1.32;}
  .sigbox .st2{font-size:8.8px;margin-top:.7mm;}
  .sigbox .be{font-family:var(--serif);font-style:italic;font-size:12px;margin-top:.9mm;}

  /* ── стр.2 ── */
  .month{border:var(--w2) solid var(--ink);break-inside:avoid;margin-top:1mm;}
  .mh{display:grid;grid-template-columns:22mm 1fr 56mm;padding:1.2mm 2.6mm .8mm;border-bottom:var(--w1) solid var(--ink);
      background-image:var(--stip);background-size:var(--stipbg);-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .mh div{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;}
  .mh div span{background:#fff;padding:0 .8mm;}
  .mr2{display:grid;grid-template-columns:22mm 1fr 56mm;border-top:1px dotted #999;}
  .mr2:nth-child(2){border-top:none;}
  .mr2 > div{padding:1.4mm 2.6mm 1.2mm;}
  .mr2 .wk{font-family:var(--mono);font-weight:700;font-size:8.2px;letter-spacing:.06em;text-transform:uppercase;padding-top:2.4mm;line-height:1.3;}
  .mr2 .we{font-size:10.4px;line-height:1.36;}
  .mr2 .we b{font-weight:700;}
  .mr2 .yo{border-left:1px dotted #999;font-size:9.8px;line-height:1.34;color:#161616;}
  .mr2 .yo .mins{display:inline-block;border:var(--w1) solid var(--ink);border-radius:2mm;padding:0 1.6mm;font-family:var(--mono);font-size:7px;font-weight:700;letter-spacing:.06em;margin-right:1.2mm;vertical-align:middle;}
  .mr2.first{background-image:var(--stiplite);background-size:6.5px 6.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}

  .two{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm;margin-top:1mm;align-items:stretch;}
  .pass{border:var(--w2) solid var(--ink);outline:1px solid var(--ink);outline-offset:-1.6mm;background:#fff;padding:1.6mm;display:flex;flex-direction:column;}
  .pass .ph{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;padding:1.4mm 2.4mm .8mm;border-bottom:var(--w1) solid var(--ink);margin:0 1mm;}
  .pass .pd{font-size:9px;line-height:1.34;color:#333;padding:1.4mm 3.4mm 0;}
  .pf2{padding:2.3mm 3.4mm 2.1mm;border-top:1px dotted #999;display:flex;align-items:center;justify-content:space-between;gap:2mm;}
  .pf2:nth-of-type(2){border-top:none;}
  .pf2 .ft{font-family:var(--serif);font-weight:600;font-size:12px;line-height:1.16;}
  .pf2 .fn{display:block;font-family:var(--mono);font-size:7px;color:var(--mute);margin-top:.5mm;font-weight:400;}
  .pass .pfoot{margin-top:auto;border-top:var(--w1) solid var(--ink);margin-left:1mm;margin-right:1mm;padding:1.4mm 2.4mm .6mm;font-size:9px;line-height:1.36;color:#333;}
  .pass .pfoot b{font-weight:700;color:var(--ink);}
  .stamp{flex:none;border:1.5px solid var(--ink);border-radius:1mm;padding:.3mm 1.6mm;font-family:var(--mono);font-size:7px;font-weight:700;letter-spacing:.12em;
         text-transform:uppercase;transform:rotate(-5deg);white-space:nowrap;}
  .stamp.dash{border-style:dashed;color:#444;border-color:#555;}
  .stamp.ghost{border-color:#888;color:#555;}

  .rcol{display:flex;flex-direction:column;gap:3.4mm;}
  .fixbox{border:var(--w2) solid var(--ink);padding:2mm 3mm 2.2mm;}
  .fixbox .fk{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:1mm;}
  .fixbox .ft2{font-family:var(--serif);font-weight:600;font-size:13px;line-height:1.2;}
  .fixbox .fb{font-size:9.6px;line-height:1.38;margin-top:1mm;color:#161616;}
  .fixbox .fb b{font-weight:700;}
  .whoasks{list-style:none;margin-top:1.4mm;}
  .whoasks li{position:relative;padding-left:4.2mm;font-size:9.6px;line-height:1.4;margin-top:.6mm;}
  .whoasks li::before{content:"";position:absolute;left:.4mm;top:1.5mm;width:1.8mm;height:1.8mm;border:1px solid var(--ink);border-radius:50%;}
  .nextbox{border:var(--w1) solid var(--ink);padding:2mm 3mm 2mm;flex:1;}
  .nextbox .fk{font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:1.2mm;}
  .nextbox ol{list-style:none;counter-reset:s;}
  .nextbox li{counter-increment:s;position:relative;padding-left:6mm;font-size:9.6px;line-height:1.36;margin-bottom:1mm;}
  .nextbox li::before{content:counter(s);position:absolute;left:0;top:.3mm;font-family:var(--mono);font-weight:700;font-size:7.4px;border:var(--w1) solid var(--ink);
                      border-radius:50%;width:4.2mm;height:4.2mm;display:flex;align-items:center;justify-content:center;}
  .nextbox li b{font-weight:700;}

  .ev{display:grid;grid-template-columns:1.1fr 1fr;gap:3.4mm;margin-top:1mm;align-items:stretch;}
  .bg2wrap{border:var(--w1) solid var(--ink);}
  .bg2h{display:flex;gap:3mm;align-items:baseline;padding:1.1mm 2.4mm .8mm;border-bottom:var(--w1) solid var(--ink);font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;}
  .bg2h .lg{margin-left:auto;font-weight:400;text-transform:none;letter-spacing:.02em;color:#333;}
  .bg2{display:grid;grid-template-columns:1fr repeat(var(--n),13mm);padding:0 1.4mm 0 2.4mm;}
  .bg2 > div{padding:.9mm 0;border-top:1px dotted #999;}
  .bg2 .h{font-family:var(--mono);font-size:7px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-top:none;text-align:center;padding-top:1.2mm;}
  .bg2 .h.l{text-align:left;}
  .bg2 .q{font-family:var(--serif);font-weight:500;font-size:9.6px;line-height:1.16;padding-right:1.5mm;}
  .bg2 .q .n2{display:block;font-family:var(--mono);font-size:7px;color:var(--mute);margin-top:.2mm;}
  .bg2 .d{text-align:center;font-size:10px;line-height:1;padding-top:1.3mm;}
  .bg2 .d .r{display:block;font-family:var(--mono);font-size:7px;color:var(--mute);margin-top:.3mm;}
  .trk{border:var(--w1) solid var(--ink);display:flex;flex-direction:column;}
  .trkh{display:grid;grid-template-columns:1fr 11mm 11mm 11mm 11mm;padding:1.1mm 2.4mm .4mm;font-family:var(--mono);font-size:7.2px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;}
  .trkh div:not(:first-child){text-align:right;}
  .trkx{display:grid;grid-template-columns:1fr 44mm;padding:0 2.4mm .8mm;border-bottom:var(--w1) solid var(--ink);}
  .trkx .ex{justify-self:end;border:1px dashed var(--ink);padding:0 1.4mm;font-family:var(--mono);font-size:7px;letter-spacing:.06em;white-space:nowrap;}
  .trkr{display:grid;grid-template-columns:1fr 11mm 11mm 11mm 11mm;align-items:center;padding:1.15mm 2.4mm;border-top:1px dotted #999;}
  .trkr:nth-of-type(3){border-top:none;}
  .trkr .tl{font-size:9px;line-height:1.22;font-weight:600;padding-right:1.5mm;}
  .trkr .ts{display:block;font-weight:400;font-size:7.4px;color:var(--mute);}
  .trkr .tv{font-family:var(--mono);font-size:9px;font-weight:700;text-align:right;}
  .trkr .tv.l8{color:#555;font-weight:400;}
  .trkf{margin-top:auto;font-family:var(--serif);font-style:italic;font-size:10.2px;color:#333;padding:1.2mm 2.4mm 1.4mm;border-top:1px dotted #999;}

  .offerwrap{margin-top:auto;padding-top:2.6mm;}
  .offerbox .pf{font-size:18px;}
  .offerbox .sub{margin-top:1.6mm;padding-top:1.6mm;font-size:9.8px;line-height:1.4;}
  .offerbox .sub b{font-weight:700;}
  .honest{font-family:var(--serif);font-size:11.4px;line-height:1.34;margin-top:1.8mm;max-width:182mm;}
  .honest b{font-weight:600;}
  .cta{margin-top:1.6mm;font-size:10px;}
  .sig{border-top:1px dotted #999;margin-top:1.2mm;padding-top:1mm;font-family:var(--serif);font-size:11.4px;line-height:1.4;}
  .sig .nm{font-weight:600;}
  .sig .co{font-family:var(--mono);font-size:8.6px;color:var(--mute);display:block;margin-top:.4mm;}
  .ps2{font-family:var(--serif);font-style:italic;font-size:11.4px;line-height:1.36;color:#242424;margin-top:1mm;}
</style>
"""


# ─────────────────────────────────────────────────────────────────────────────
# НОВЫЕ МЕСТА в формате VENUES_V5 (боевой v5 не трогаем). Правила те же:
# kind обязателен, цитаты только из реальных отзывов, критику в письмо не берём.
VENUES_AI = [
 {
  # Notting Hill W11: 147-149 Westbourne Grove, W11 2RS (по соседству с Taqueria, данные не
  # пересекаются). Отзывы Google, присланы 2026-11-02. Сотрудников по имени не печатаем.
  # ⚠️ критика есть и в письмо не идёт: цены и порции, «пресная» еда у части гостей, громкая
  # музыка, холодный приём у некоторых, 12% сервисный сбор, туалет только для гостей, муха и
  # пластик в двух отзывах, гигиена. Ответы владельца на критику бывают резкими: в разговоре
  # не поднимать, это не наша тема. Свежий отзыв ругает куриный суп, поэтому суп не в «gap».
  "slug": "jusu-brothers-w11", "kind": "food",
  "name": "Jusu Brothers Notting Hill", "short": "Jusu Brothers", "word": "JUSU",
  "kicker": "westbourne grove w11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "themes": [
    ("One of the healthiest places in London", "one of the healthiest places in London I know to go eat at",
     "Guests call it a Notting Hill gem, full of locals in the know."),
    ("Juices and shakes", "They have a long list of shakes with different types of protein.",
     "Fresh juices, a coffee and banana shake, and a stop after training."),
    ("Matcha and Japanese green tea", "The best Japanese green tea in London.",
     "Another guest calls it one of the best matcha spots in town."),
    ("Soups and comfort food", "Best chicken noodle soup I\u2019ve ever had.",
     "The mushroom soup of the day, the egg sando and the salmon bento box are named too."),
    ("A welcome people notice", "Love that they give you cucumber water complementary and always come and refill it.",
     "Dog friendly, seats outside, and easy with small children."),
  ],
  "router_chips": "[ a juice or a shake ] [ brunch ] [ lunch ] [ something else ]",
  "love_chips": ["the food", "the juices", "the welcome"],
  "first_chips": "[ walked past on Westbourne Grove ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "ps": "",
 },
 {
  # Lower Marsh, Waterloo SE1: Unit C, 101 Lower Marsh, SE1 7AB. Отзывы Google, присланы 2026-11-02.
  # Кафе и обжарщик, бар с пуровером. Барист гости называют по имени, в текст не печатаем.
  # ⚠️ критика есть и в письмо не идёт: цены (кофе дороже £5, пуровер £12-14, зерно от £60/кг),
  # несколько свежих отзывов про грубость одного бариста, мало мест, нет Wi-Fi, ноутбуки нельзя
  # за баром, бумажные стаканы перед закрытием, один отзыв, что общаются охотнее на мандаринском.
  "slug": "calico-coffee-se1", "kind": "food",
  "name": "Calico Coffee", "short": "Calico", "word": "CALICO",
  "kicker": "lower marsh se1",
  "guests": "guests", "guest": "guest",
  "card_place": "on the counter",
  "themes": [
    ("Coffee people call the best in London", "without doubt the best coffee I've had anywhere in a very long time",
     "One guest calls it their favourite coffee experience in London; another, the best shot of espresso they have had."),
    ("A pour-over bar people sit at", "I loved sitting at the counter watching the barista brew.",
     "Guests write about baristas who explain each bean and what makes it unique."),
    ("A roaster that cares about the craft", "a cafe and roaster that cares deeply about the craft",
     "Single origins from Ethiopia, Panama and Kenya are named by guests."),
    ("Banana bread people talk about", "you have to try the banana bread, soooo good",
     "The cinnamon bun, the Earl Grey muffin and the lemon polenta cake get their own reviews too."),
    ("A calm, beautiful room", "friendly staff, beautiful wooden interiors",
     "Guests mention the modern Japanese feel, and benches outside on sunny days."),
  ],
  "router_chips": "[ a flat white ] [ a pour-over ] [ something sweet ] [ beans to take home ]",
  "love_chips": ["the coffee", "the baristas", "the room"],
  "first_chips": "[ walked past on Lower Marsh ] [ a friend ] [ Google or maps ] [ a coffee list or blog ]",
  "ps": "",
 },
 {
  # Notting Hill W11. Отзывы Google, присланы Кириллом 2026-11-02. Адрес в запросе не
  # указан: в kicker только район. Сотрудников гости называют по имени, в текст не печатаем.
  # ⚠️ критика есть и в письмо не идёт: после смены меню «цены выше, порции меньше»,
  # тако приносят с большими интервалами, медленный сервис; несколько гостей-мексиканцев
  # спорят об аутентичности и названии; один отзыв про отравление, один про гигиену.
  # Поэтому слово «authentic» от себя не пишем, только в цитатах гостей.
  "slug": "taqueria-notting-hill-w11", "kind": "food",
  "name": "Taqueria Notting Hill", "short": "Taqueria", "word": "TAQUERIA",
  "kicker": "notting hill w11",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "themes": [
    ("Tacos people travel across London for", "if there\u2019s a better spot for authentic tacos in London I\u2019ve never heard of it",
     "A guest who lives in Los Angeles calls it their favourite Mexican place in the world."),
    ("Margaritas made from scratch", "margaritas with all ingredients made from scratch",
     "The Mescalita, the passion fruit margarita and the micheladas are all named by guests."),
    ("A team guests thank by name", "Great service, lovely staff, brilliant chefs.",
     "Servers are thanked by name in review after review."),
    ("Relaxed, and good with children", "Great food, lovely staff, kids friendly place.",
     "A chilled Sunday lunch, or a quick weekday bite."),
    ("Dishes worth asking for", "DO NOT FORGET TO TRY THE CORN",
     "The Milanese taco, the tostadas and the guacamole come up too."),
  ],
  "router_chips": "[ tacos ] [ cocktails ] [ lunch ] [ something else ]",
  "love_chips": ["the tacos", "the margaritas", "the team"],
  "first_chips": "[ walked past ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "ps": "",
 },
 {
  # Chiswick W4, 442 Chiswick High Rd, W4 5TT. Отзывы Google, присланы Кириллом 2026-11-02.
  # Владелец (имя в отзывах есть, в текст не печатаем) отвечает почти на каждый отзыв.
  # ⚠️ критика есть и в письмо не идёт: цены и порции («£6 avocado on toast»), громкая
  # музыка, медленный сервис в пик, холодный приём у части гостей, отменённая бронь
  # при опоздании, один отзыв про неравное отношение персонала. Материал для опроса
  # и разговора, не для листа.
  "slug": "jajo-chiswick-w4", "kind": "food",
  "name": "JAJO Chiswick", "short": "JAJO", "word": "JAJO",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table",
  "themes": [
    ("Coffee worth crossing the high road for", "Best coffee honestly in Chiswick",
     "One regular comes every day; another names the cortado the best in Chiswick."),
    ("Brunch people come back for", "Best brunch and hot drinks in west London",
     "Eggs Benedict, truffle and Parmesan scrambled eggs, a full English: all named by guests."),
    ("Drinks beyond coffee", "Their cold foam chai is insane.",
     "The rose lemonade and the smoothies get their own reviews too."),
    ("A garden at the back", "Great little garden area for sunny days",
     "Guests call it hidden, beautiful, and the reason they stay longer."),
    ("A room for celebrations", "I went here last night for a sip & paint event and had such a great experience.",
     "A baby shower and evening events are remembered as warmly as the brunch."),
  ],
  "router_chips": "[ a coffee ] [ brunch ] [ lunch ] [ something else ]",
  "love_chips": ["the coffee", "the brunch", "the garden"],
  "first_chips": "[ walked past on the high road ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "ps": "",
 },
 {
  # Chiswick W4, 2 Bedford Corner, South Parade, W4 1LD. Отзывы Google, присланы
  # Кириллом 2026-11-01. ⚠️ критика есть и в письмо не идёт: цены («croissant
  # for 5 pounds, a toastie for 15»), маленькие порции, заказ у кассы не очевиден
  # новичку, холодно при открытой двери, матча «уже не та». Это материал для
  # опроса и для разговора, не для листа.
  "slug": "post-room-w4", "kind": "food",
  "name": "The Post Room Cafe", "short": "The Post Room",
  "kicker": "chiswick w4",
  "guests": "guests", "guest": "guest",
  "card_place": "on the table", "word": "POSTROOM",
  "themes": [
    ("A weekend ritual since 2019", "cannot imagine weekend without a coffee time at Post room",
     "Regulars count the years, and the owner is named again and again for the welcome."),
    ("Turkish eggs people name", "the best Turkish eggs I&rsquo;ve tried in London",
     "Avocado toast, eggs Benedict and pancakes come up too: breakfast is what people come back for."),
    ("Cakes worth a detour, gluten-free too", "one of the best gluten free cakes I have ever had",
     "The lemon olive oil polenta cake and the pistachio almond cake are both named by guests."),
    ("A terrace set back from the road", "unique in the area because of its off street terrace",
     "Plants, trees and the common, moments from Turnham Green, and local artists on the walls."),
    ("Friday nights", "On Friday I went to the pop-up indian supper club and WOW!",
     "A pasta evening with gin cocktails gets its own review too."),
  ],
  "router_chips": "[ breakfast or brunch ] [ a coffee ] [ cake ] [ something else ]",
  "love_chips": ["the Turkish eggs", "the coffee", "the terrace"],
  "first_chips": "[ walked past from Turnham Green ] [ a friend ] [ Google or maps ] [ I live nearby ]",
  "ps": "",
 },
]


def find_venue(slug):
    return next((x for x in VENUES_AI + gl.VENUES_V5 if x["slug"] == slug), None)


# ─────────────────────────────────────────────────────────────────────────────
# ЖИВЫЕ ИИ-ПРОВЕРКИ. Ключ = slug из VENUES_V5. Формат описан в скилле 08-pitch-ai.
#   sample       True, пока ответы не живые (штамп SAMPLE, файл -SAMPLE.pdf)
#   lang         "en" (по умолчанию) | "tr" когда таблица STRINGS["tr"] появится
#   date, assistants, langs
#   questions    [(вопрос, пометка, [("y","#2") | ("n","Café A, B") по ассистентам])]
#   leaders      [(имя, сколько раз названо во ВСЕХ ответах)], своё место с "you"
#   closeup      (ассистент, вопрос, [(имя, что сказал, "you"|"")], [источники])
#   scene_place  «someone near Old Street»;  scene_q «where to have breakfast»
#   job          «a Turkish breakfast in Hoxton» (the answer should be {short})
#   first_fix    «The Turkish breakfast» (первое бесплатное исправление)
#   tonight      совет на вечер, своими руками
#   who_asks     три силуэта из района, в их языках
#   gap          [(тема, цитата гостя, в скольких из N ответов, пояснение)]
#   passport     [(факт, "ok"|"confirm"|"check", пометка)]
#   track        (необязательно) свои значения для «что измеряем»
#   ps_owner     строка P.S. про владельца. ТОЛЬКО если проверено.
AI_CHECKS = {
 "jusu-brothers-w11": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "November 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "French"],
  "lang_evidence": "two reviews written in French; one each in Spanish, Japanese, Norwegian, German and Italian",
  "ask_examples": "a fresh juice, a matcha, a healthy brunch",
  # вопросы = аудитории из отзывов: здоровая еда, матча, веган, соки и протеин
  "questions": [
    ("Where can I eat healthy in Notting Hill?", "asked in English and in French",
     [("y", "#2"), ("n", "Caf&eacute; A, B"), ("n", "Caf&eacute; A")]),
    ("Best matcha in West London?", "",
     [("n", "Caf&eacute; C"), ("y", "#2"), ("n", "Caf&eacute; C, D")]),
    ("A caf&eacute; in Notting Hill with a good vegan brunch?", "",
     [("n", "Caf&eacute; B, A"), ("n", "Caf&eacute; B"), ("y", "#3")]),
    ("Fresh juices and protein shakes near Westbourne Grove?", "",
     [("n", "Caf&eacute; E"), ("n", "Caf&eacute; A, E"), ("n", "Caf&eacute; E")]),
  ],
  "leaders": [("Caf&eacute; A", 5), ("Caf&eacute; B", 4), ("Caf&eacute; E", 3), ("Jusu Brothers", 3, "you"),
              ("Caf&eacute; C", 2), ("Caf&eacute; D", 1)],
  "closeup": ("ChatGPT", "Where can I eat healthy in Notting Hill?",
              [("Caf&eacute; A", "salads and bowls near Portobello Road", ""),
               ("Jusu Brothers", "fresh juices, soups and a Japanese-inspired menu", "you"),
               ("Caf&eacute; B", "plant-based brunch, busy at weekends", "")],
              ["google.com/maps", "timeout.com", "instagram.com", "happycow.net", "tripadvisor.co.uk",
               "theinfatuation.com", "tiktok.com"]),
  "scene_place": "on Westbourne Grove", "scene_q": "where to eat something healthy",
  "job": "healthy food in Notting Hill",
  "first_fix": "The juices and the matcha",
  "who_asks": ["A local asks for a healthy lunch near Westbourne Grove.",
               "Someone vegan asks for a brunch with real choice.",
               "A matcha lover asks for the best matcha in West London.",
               "Someone after the gym asks for a protein shake and a fresh juice.",
               "A visitor from Paris asks for a healthy caf&eacute; in Notting Hill, in French."],
  "gap": [
    ("One of the healthiest places in London", "one of the healthiest places in London I know to go eat at", 1, "ready for Jusu Brothers to claim"),
    ("Matcha and Japanese green tea", "One of the best matcha spots in town", 1, "a story AI has only just heard"),
    ("Vegan and raw vegan choice", "Incredible menu with excellent vegan and raw vegan options.", 0, "waiting to be told"),
  ],
  "passport": [
    ("Fresh juices and protein shakes", "confirm", "from your reviews"),
    ("Matcha and Japanese green tea", "confirm", "from your reviews"),
    ("Vegan and raw vegan options", "confirm", "from your reviews"),
    ("Dog friendly, seats outside", "check", "worth telling AI about"),
  ],
 },
 "calico-coffee-se1": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "November 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "Chinese"],
  "lang_evidence": "one review each in Korean, German and Arabic (no dominant one); a review notes the team speaks Mandarin, and Waterloo has a large flow of visitors from China",
  "ask_examples": "a pour-over, a flat white, a bag of beans to take home",
  # вопросы = аудитории из отзывов: ценители, пуровер, зерно домой, выпечка у вокзала
  "questions": [
    ("Where is the best specialty coffee near Waterloo?", "asked in English and in Chinese",
     [("y", "#1"), ("y", "#2"), ("n", "Caf&eacute; A")]),
    ("A caf&eacute; near the South Bank with pour-over coffee?", "",
     [("y", "#1"), ("n", "Caf&eacute; B"), ("y", "#2")]),
    ("Where can I buy single-origin coffee beans in London?", "",
     [("n", "Shop C, D"), ("y", "#3"), ("n", "Shop C")]),
    ("Best banana bread and flat white near Waterloo station?", "",
     [("y", "#2"), ("n", "Caf&eacute; A, B"), ("n", "Caf&eacute; B")]),
  ],
  "leaders": [("Calico", 6, "you"), ("Caf&eacute; A", 5), ("Caf&eacute; B", 4), ("Shop C", 3), ("Shop D", 1)],
  "closeup": ("ChatGPT", "Where is the best specialty coffee near Waterloo?",
              [("Calico Coffee", "a pour-over bar and single-origin beans on Lower Marsh", "you"),
               ("Caf&eacute; A", "a large roastery caf&eacute;", ""),
               ("Caf&eacute; B", "popular flat whites near the station", "")],
              ["google.com/maps", "instagram.com", "timeout.com", "tripadvisor.co.uk", "reddit.com",
               "europeancoffeetrip.com", "tiktok.com"]),
  "scene_place": "near Waterloo station", "scene_q": "where to find great specialty coffee",
  "job": "specialty coffee near Waterloo",
  "first_fix": "The pour-over bar and the single-origin beans",
  "who_asks": ["A commuter asks for the best flat white near Waterloo station.",
               "A coffee lover asks where to sit at a pour-over bar in London.",
               "Someone asks where to buy single-origin beans as a gift.",
               "A work visitor asks for a coffee worth the detour near the South Bank.",
               "A visitor from Shanghai asks for a calm caf&eacute; near Waterloo, in Chinese."],
  "gap": [
    ("A pour-over bar people sit at", "I loved sitting at the counter watching the barista brew.", 2, "ready for Calico to claim"),
    ("Banana bread people talk about", "you have to try the banana bread, soooo good", 0, "a story AI hasn&rsquo;t heard yet"),
    ("A decaf worth the trip", "The best decaf coffee I have had in a long time!!!", 0, "waiting to be told"),
  ],
  "passport": [
    ("A pour-over bar with single-origin beans", "confirm", "from your reviews"),
    ("Beans to take home, roasted by you", "confirm", "from your reviews"),
    ("Banana bread, cinnamon buns, lemon polenta cake", "confirm", "from your reviews"),
    ("Matcha, decaf and benches outside", "check", "worth telling AI about"),
  ],
 },
 "taqueria-notting-hill-w11": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "November 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "Spanish"],
  "lang_evidence": "several reviews written in Spanish (plus Catalan and French); one review notes the team speaks Spanish",
  "place_word": "restaurant",
  "ask_examples": "tacos, a margarita, a relaxed Sunday lunch",
  # вопросы = аудитории из отзывов: тако, коктейли, gluten-free (целиакия), семьи
  "questions": [
    ("Where can I get proper tacos in Notting Hill?", "asked in English and in Spanish",
     [("y", "#1"), ("y", "#2"), ("n", "Restaurant A")]),
    ("A Mexican restaurant in West London with great margaritas?", "",
     [("n", "Bar B, Restaurant A"), ("y", "#3"), ("n", "Bar B")]),
    ("Gluten-free Mexican food in London?", "",
     [("n", "Restaurant C"), ("n", "Restaurant A, C"), ("n", "Restaurant C")]),
    ("A family-friendly lunch in Notting Hill on a Sunday?", "",
     [("y", "#2"), ("n", "Restaurant D"), ("n", "Restaurant D, E")]),
  ],
  "leaders": [("Restaurant A", 5), ("Taqueria", 4, "you"), ("Restaurant C", 3), ("Bar B", 2),
              ("Restaurant D", 2), ("Restaurant E", 1)],
  "closeup": ("ChatGPT", "Where can I get proper tacos in Notting Hill?",
              [("Taqueria Notting Hill", "Mexico City-style tacos, margaritas made from scratch", "you"),
               ("Restaurant A", "a bigger menu near Portobello Road", ""),
               ("Restaurant C", "street-food tacos, good for a quick bite", "")],
              ["google.com/maps", "tripadvisor.co.uk", "timeout.com", "instagram.com", "theinfatuation.com",
               "hot-dinners.com", "reddit.com"]),
  "scene_place": "in Notting Hill", "scene_q": "where to get proper tacos",
  "job": "tacos in Notting Hill",
  "first_fix": "The tacos and the margaritas",
  "who_asks": ["Friends ask for tacos and margaritas on a Friday night in Notting Hill.",
               "A family asks for a relaxed Sunday lunch where children are welcome.",
               "Someone with coeliac disease asks for gluten-free Mexican food.",
               "A visitor from Madrid asks for tacos nearby, in Spanish.",
               "Someone on a lunch break asks for a quick, tasty bite."],
  "gap": [
    ("Tacos people travel across London for", "if there\u2019s a better spot for authentic tacos in London I\u2019ve never heard of it", 2, "ready for Taqueria to claim"),
    ("Margaritas made from scratch", "margaritas with all ingredients made from scratch", 0, "a story AI hasn&rsquo;t heard yet"),
    ("Relaxed, and good with children", "Great food, lovely staff, kids friendly place.", 1, "waiting to be told"),
  ],
  "passport": [
    ("Tacos, tostadas, guacamole and corn", "confirm", "from your reviews"),
    ("Margaritas and micheladas made from scratch", "confirm", "from your reviews"),
    ("Almost every dish gluten-free", "check", "from a review in Spanish: worth confirming"),
    ("Spanish spoken by the team", "check", "worth telling AI about"),
  ],
 },
 "jajo-chiswick-w4": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "November 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "Spanish"],
  "lang_evidence": "one review written in Spanish, the rest in English; Spanish is the only other language in the reviews",
  # вопросы = разные аудитории из отзывов: кофе (постоянные), сад и бранч, gluten free, события
  "questions": [
    ("Where is the best coffee in Chiswick?", "asked in English and in Spanish",
     [("y", "#2"), ("n", "Caf&eacute; A, B"), ("n", "Caf&eacute; A")]),
    ("A caf&eacute; on Chiswick High Road with a garden for brunch?", "",
     [("n", "Caf&eacute; B, C"), ("y", "#3"), ("n", "Caf&eacute; A, C")]),
    ("Gluten-free pancakes or waffles in Chiswick?", "",
     [("n", "Caf&eacute; C"), ("n", "Caf&eacute; A, E"), ("y", "#2")]),
    ("Where can I host a baby shower or a small party in Chiswick?", "",
     [("n", "Venue D"), ("n", "Venue D, Caf&eacute; E"), ("n", "Caf&eacute; A")]),
  ],
  "leaders": [("Caf&eacute; A", 6), ("Caf&eacute; B", 4), ("JAJO", 3, "you"), ("Caf&eacute; C", 3),
              ("Venue D", 2), ("Caf&eacute; E", 2)],
  "closeup": ("ChatGPT", "Where is the best coffee in Chiswick?",
              [("Caf&eacute; A", "flat whites and a busy weekend queue", ""),
               ("JAJO Chiswick", "a great cortado, cold foam chai, a garden at the back", "you"),
               ("Caf&eacute; B", "a specialty roaster off the high road", "")],
              ["google.com/maps", "tripadvisor.co.uk", "instagram.com", "timeout.com", "chiswickw4.com",
               "reddit.com", "tiktok.com"]),
  "scene_place": "on Chiswick High Road", "scene_q": "where to get a really good coffee",
  "job": "the best coffee in Chiswick",
  "first_fix": "The coffee and the garden",
  "ask_examples": "a cortado, a brunch in a garden, a gluten-free waffle",
  "who_asks": ["A regular on the way to work asks for the best coffee on the high road.",
               "Friends ask for a brunch spot with a garden for a sunny Saturday.",
               "Someone who eats gluten-free asks where the pancakes and waffles are good.",
               "A host asks where to hold a baby shower or a sip-and-paint night.",
               "A visitor from Madrid asks for a good caf&eacute; in Chiswick, in Spanish."],
  "gap": [
    ("Coffee worth crossing the high road for", "Best coffee honestly in Chiswick", 1, "ready for JAJO to claim"),
    ("Gluten-free pancakes and waffles", "Very tasty pancakes and waffles (Gluten Free)", 1, "a story AI has only just heard"),
    ("A room for celebrations", "I went here last night for a sip &amp; paint event", 0, "waiting to be told"),
  ],
  "passport": [
    ("Coffee: cortado, cold foam chai, rose lemonade", "confirm", "from your reviews"),
    ("Gluten-free pancakes and waffles", "confirm", "from your reviews"),
    ("A garden at the back", "confirm", "from your reviews"),
    ("Private events: baby showers, sip-and-paint nights", "check", "worth telling AI about"),
  ],
  # проверено по отзывам: владелец отвечает почти на каждый отзыв, тепло и по имени гостя
  "ps_owner": "You reply to almost every review, warmly and by name. It shows, and it is exactly the care we love to work with.",
 },
 "post-room-w4": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "November 2026",
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "Korean"],
  # в отзывах по одному на корейском, немецком и русском: доминирующего нет. Корейский
  # оставлен как ПРИМЕР; перед живой проверкой выбрать язык по правилу из PROCESS.md
  "lang_evidence": "sample: no dominant second language in reviews (one each in Korean, German, Russian)",
  # вопросы = «офферингс» для разных аудиторий, все из отзывов:
  # завтрак (все), терраса (соседи), gluten free (особый запрос), пятница (вечер)
  "questions": [
    ("Where can I get the best Turkish eggs in Chiswick?", "asked in English and in Korean",
     [("y", "#2"), ("n", "Caf&eacute; A, B"), ("n", "Caf&eacute; A")]),
    ("A caf&eacute; near Turnham Green with a terrace for brunch?", "",
     [("n", "Caf&eacute; B, C"), ("y", "#3"), ("n", "Caf&eacute; A, B")]),
    ("Where can I get a really good gluten-free cake in Chiswick?", "",
     [("n", "Bakery D"), ("n", "Bakery D, Caf&eacute; A"), ("n", "Caf&eacute; A, D")]),
    ("A supper club or pop-up dinner in Chiswick on a Friday?", "",
     [("n", "Bar E, F"), ("n", "Bar E"), ("n", "Bar F")]),
  ],
  "leaders": [("Caf&eacute; A", 6), ("Caf&eacute; B", 4), ("Bakery D", 3), ("The Post Room", 2, "you"),
              ("Caf&eacute; C", 2), ("Bar E", 2), ("Bar F", 2)],
  "closeup": ("ChatGPT", "Where can I get the best Turkish eggs in Chiswick?",
              [("Caf&eacute; A", "Turkish eggs on sourdough, on the High Road", ""),
               ("The Post Room Cafe", "Turkish eggs, a terrace by the common", "you"),
               ("Caf&eacute; B", "a big brunch menu, busy at weekends", "")],
              ["google.com/maps", "tripadvisor.co.uk", "timeout.com", "instagram.com", "facebook.com",
               "tiktok.com", "reddit.com", "chiswickcalendar.co.uk", "theinfatuation.com"]),
  "no_offer": True,    # решение Кирилла: задняя обложка без оффера, цен и QR (номер у владельца есть)
  # обложка без «We asked AI 12 times...»: владелец уже в разговоре, начинаем с главной мысли
  "cover_title": "Your guests have already written your best advertisement. AI just hasn&rsquo;t read it yet.",
  "no_sender": True,   # решение Кирилла: для The Post Room абзац «I'm Kirill...» не печатаем
  "scene_place": "near Turnham Green", "scene_q": "where to have brunch",
  "job": "Turkish eggs in Chiswick",
  "first_fix": "The Turkish eggs and the terrace",
  "tonight": "add <b>Turkish eggs, terrace, gluten-free cakes</b> to the description of your Google Business Profile",
  # кто спрашивает = разные аудитории и что им предложить (всё из отзывов)
  "who_asks": ["A neighbour asks for brunch with a terrace near Turnham Green.",
               "A runner on the common asks where to get a good coffee after.",
               "Someone who eats gluten-free asks where the cake is actually good.",
               "A freelancer with a dog asks for a quiet caf&eacute; with Wi-Fi and plugs.",
               "A visitor from Seoul asks for a cosy caf&eacute; in Chiswick, in Korean."],
  "gap": [
    ("Turkish eggs people name", "the best Turkish eggs I&rsquo;ve tried in London", 1, "ready for The Post Room to claim"),
    ("Cakes worth a detour, gluten-free too", "one of the best gluten free cakes I have ever had", 0, "a story AI hasn&rsquo;t heard yet"),
    ("Friday nights", "On Friday I went to the pop-up indian supper club and WOW!", 0, "waiting to be told"),
  ],
  "passport": [
    ("Turkish eggs, avocado toast, eggs Benedict", "confirm", "from your reviews"),
    ("Gluten-free cakes: pistachio almond, lemon olive oil polenta", "confirm", "from your reviews"),
    ("Dog friendly, Wi-Fi and plug points", "confirm", "from your reviews"),
    ("Friday supper clubs and pop-up evenings", "check", "worth telling AI about"),
  ],
  # проверено по отзывам: владельца называют за тёплый приём многие гости (имя не печатаем)
  "ps_owner": "Your guests keep writing about the owner&rsquo;s welcome. This is built for owners like that.",
 },
 "pitfield-coffee-n1": {
  "sample": True,   # ⚠️ ПРИМЕР ВЁРСТКИ: ответы ниже не заданы вживую
  "date": "October 2026",   # только месяц, без числа (решение Кирилла)
  "assistants": ["ChatGPT", "Gemini", "Claude"],
  "langs": ["English", "Turkish"],
  "lang_evidence": "турецкий завтрак и турецкие блюда во многих отзывах; гости из Турции пишут по-турецки",
  "questions": [
    ("Where can I get a Turkish breakfast in Hoxton?", "asked in English and in Turkish",
     [("y", "#2"), ("n", "Caf&eacute; A, B"), ("n", "Caf&eacute; A")]),
    ("A good brunch near Hoxton Square?", "",
     [("n", "Caf&eacute; B, C"), ("n", "Caf&eacute; A, C"), ("n", "Caf&eacute; A, B")]),
    ("A coffee shop near Old Street with a really good decaf?", "",
     [("n", "Caf&eacute; D"), ("y", "#3"), ("n", "Caf&eacute; A, D")]),
    ("Where can I have tapas in the evening in Hoxton?", "",
     [("n", "Bar E, F"), ("n", "Bar E"), ("n", "Bar F")]),
  ],
  "leaders": [("Caf&eacute; A", 7), ("Caf&eacute; B", 4), ("Pitfield", 2, "you"), ("Bar E", 2),
              ("Caf&eacute; C", 2), ("Caf&eacute; D", 2), ("Bar F", 2)],
  "closeup": ("ChatGPT", "Where can I get a Turkish breakfast in Hoxton?",
              [("Caf&eacute; A", "menemen and simit, ten minutes&rsquo; walk", ""),
               ("Pitfield Coffee &amp; Brunch", "Turkish eggs, homemade lemonade", "you"),
               ("Caf&eacute; B", "a big brunch menu, weekends only", "")],
              ["google.com/maps", "tripadvisor.co.uk", "timeout.com", "instagram.com", "facebook.com",
               "tiktok.com", "reddit.com", "hot-dinners.com", "theinfatuation.com"]),
  "scene_place": "near Old Street", "scene_q": "where to have breakfast",
  "job": "a Turkish breakfast in Hoxton",
  "first_fix": "The Turkish breakfast",
  "tonight": "add <b>Turkish breakfast, menemen, simit</b> to the description of your Google Business Profile",
  "who_asks": ["A neighbour asks for brunch near Hoxton Square, in English.",
               "A visitor from Istanbul asks for a Turkish breakfast, in Turkish.",
               "Someone off the train at Old Street asks for a really good decaf."],
  "gap": [
    ("A Turkish breakfast people plan around", "make sure you try the Turkish egg menemen", 1, "ready for Pitfield to claim"),
    ("Coffee that gets its own paragraph", "one of the best decafs I&rsquo;ve ever had", 1, "a story AI hasn&rsquo;t heard yet"),
    ("Made in house, down to the lemonade", "they make them themselves, and they were delicious", 0, "waiting to be told"),
  ],
  "passport": [
    ("A Turkish breakfast: menemen, mezze and simit", "confirm", "from your reviews"),
    ("Lemonade and iced tea made in house", "confirm", "from your reviews"),
    ("Tapas in the evening", "check", "worth telling AI about"),
    ("Opening hours and the evening menu", "check", "worth matching on Google and your site"),
  ],
  # проверено по v5: владелец отвечает на каждый отзыв лично (имя не печатаем)
  "ps_owner": "You answer every review yourself. This is built for owners like that.",
 },
}


# ── утилиты ──────────────────────────────────────────────────────────────────
def _qr_png_b64(text, scale=10, error="m"):
    try:
        import segno
    except ImportError:
        sys.exit("!! нет пакета segno (QR-коды): pip3 install -r requirements.txt в корне проекта")
    buf = io.BytesIO()
    segno.make(text, error=error).save(buf, kind="png", scale=scale, border=4)
    return base64.b64encode(buf.getvalue()).decode()


def _plain(s):
    s = s.replace("&amp;", "&")
    return re.sub(r"&[a-z]+;", "", s)


NUMW = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine"}


def kicker_tc(k):
    """«chiswick w4» -> «Chiswick W4»: имя места с заглавной, почтовый код прописными"""
    return " ".join(w.upper() if re.fullmatch(r"[a-z]{1,2}\d+[a-z]?", w) else w[:1].upper() + w[1:] for w in k.split())


def _counts(ai):
    answers = [a for _, _, row in ai["questions"] for a in row]
    return sum(1 for k, _ in answers if k == "y"), len(answers)


class _L:
    """строки языка письма: L('key', **fmt). Недостающий ключ берётся из en."""
    def __init__(self, lang, ctx):
        self.d = {**STRINGS["en"], **STRINGS.get(lang, {})}
        self.ctx = ctx
    def __call__(self, key, **kw):
        if key == "finding":
            n, t = self.ctx.get("named", 0), self.ctx.get("total", 1)
            key = "finding0" if n == 0 else "finding_hi" if n * 2 >= t else "finding"
        val = self.d[key]
        if isinstance(val, tuple):
            return tuple(x.format(**self.ctx, **kw) for x in val)
        return val.format(**self.ctx, **kw)
    def raw(self, key):
        return self.d[key]


# ── блоки ────────────────────────────────────────────────────────────────────
def _bars(ai, limit=None):
    rows = ai["leaders"][:limit] if limit else ai["leaders"]
    if limit and not any(f for *_, f in rows):   # своё место всегда в таблице
        rows = rows[:-1] + [next(x for x in ai["leaders"] if len(x) > 2)]
    mx = max(c for _, c, *_ in ai["leaders"])
    return "".join(
        f'<div class="lb{" you" if flag else ""}"><span class="nm">{nm}</span>'
        f'<div class="bar" style="width:{int(c / mx * 100)}%"></div><span class="ct">{c}</span></div>'
        for nm, c, *flag in rows)


def _board(L, v, ai, limit=None):
    named, total = _counts(ai)
    return f"""
    <div class="board">
      <div class="bh"><div class="bk"><span>{L('board_k')}</span></div>
        <div class="big"><span>{named} of {total}</span></div>
        <div class="of"><span>{L('board_of')}</span></div></div>
      <div class="lbs"><div class="lbh">{L('lbh')}</div>{_bars(ai, limit)}</div>
      <div class="kind">{L('kind0' if named == 0 else 'kind_hi' if named * 2 >= total else 'kind')}</div>
    </div>"""


def _closeup(L, v, ai):
    who, q, opts, srcs = ai["closeup"]
    rows = []
    for i, (name, said, you) in enumerate(opts, 1):
        lb = L("lb_you") if you else L("lb_instead")
        rows.append(f'<div class="opt2{" you" if you else ""}"><span class="on">0{i}</span>'
                    f'<span><b>{name}</b> &middot; {said}</span><span class="lb2">{lb}</span></div>')
    src = "".join(f'<span class="p">{s}</span>' for s in srcs[:5])
    if len(srcs) > 5:
        src += f' <span class="pm">{L("srcs_more", n=NUMW.get(len(srcs) - 5, len(srcs) - 5))}</span>'
    return f"""
    <div class="chat">
      <div class="dbar"><span class="ddot"></span><span class="ddot"></span><span class="ddot"></span>
        <span class="durl">{who}</span><span class="dmeta">{ai['date']}</span></div>
      <div class="cb">
        <div class="bub">{q}</div>
        <div class="lead2">{L('chat_lead')}</div>
        {"".join(rows)}
        <div class="srcs">{L('srcs')} {src}</div>
        <div class="askline">{L('askline')}</div>
      </div>
    </div>"""


def _gap(L, v, ai):
    _, total = _counts(ai)
    rows = []
    for th, q, n, why in ai["gap"]:
        sqs = "".join(f'<span class="sq{" on" if i < n else ""}"></span>' for i in range(total))
        rows.append(f'<div class="gr"><div class="gt"><div class="gth">{th}</div><span class="gq">&ldquo;{q}&rdquo;</span></div>'
                    f'<div class="ga"><div class="sqs">{sqs}</div><div class="gan">{L("gan", n=n, why=why)}</div></div></div>')
    return f"""
  <div class="gap">
    <div class="gh"><div>{L('gh1')}</div><div>{L('gh2')}</div></div>
    {"".join(rows)}
  </div>"""


def _four(L, v, ai):
    K = gl._kind(v)
    chips = re.findall(r"\[\s*(.*?)\s*\]", v["router_chips"])[:2]
    quote = ai["gap"][0][1]
    if len(_plain(quote)) > 44:
        quote = quote[:41].rsplit(" ", 1)[0] + "&hellip;"
    return f"""
  <div class="f4">
    <div class="fc"><span class="n">01</span><div class="t">{L('f1_t')}</div><div class="b">{L('f1_b')}</div>
      <div class="mini">{ai['closeup'][1]}<br>&rarr; {ai['leaders'][0][0]} &middot; <b>{v['short']}</b> &middot; {ai['leaders'][1][0]}</div></div>
    <div class="hlink"></div>
    <div class="fc"><span class="n">02</span><div class="t">{L('f2_t')}</div><div class="b">{L('f2_b')}</div>
      <div class="mini">{v.get('q1') or K['q1']}<br>{"".join(f'<span class="pl">{c}</span>' for c in chips)}</div></div>
    <div class="hlink"></div>
    <div class="fc"><span class="n">03</span><div class="t">{L('f3_t')}</div><div class="b">{L('f3_b')}</div>
      <div class="mini">&ldquo;<span class="u">{quote}</span>&rdquo;<br>&rarr; {" &middot; ".join(v.get('love_chips') or K['love'])}</div></div>
    <div class="hlink"></div>
    <div class="fc res"><span class="n">04</span><div class="t">{L('f4_t')}</div><div class="b">{L('f4_b')}</div>
      <div class="mini">{ai['passport'][0][0]}<br><span class="stp">{L('f4_stamp')}</span></div></div>
  </div>
  <div class="howline">{L('howline')}</div>"""


def _month(L, v, ai):
    rows = []
    for i, key in enumerate(("m1", "m2", "m3")):
        wk, we, yo = L(key)
        rows.append(f'<div class="mr2{" first" if i == 0 else ""}"><div class="wk">{wk}</div><div class="we">{we}</div>'
                    f'<div class="yo">{yo}</div></div>')
    return f"""
  <div class="month">
    <div class="mh"><div><span>{L('mh_when')}</span></div><div><span>{L('mh_we')}</span></div><div><span>{L('mh_you')}</span></div></div>
    {"".join(rows)}
  </div>"""


def _passport(L, v, ai):
    ST = {"ok": f'<span class="stamp">{L("st_ok")}</span>',
          "confirm": f'<span class="stamp ghost">{L("st_confirm")}</span>',
          "check": f'<span class="stamp dash">{L("st_check")}</span>'}
    rows = "".join(f'<div class="pf2"><div><div class="ft">{f}</div><span class="fn">{note}</span></div>{ST[s]}</div>'
                   for f, s, note in ai["passport"])
    return f"""
    <div class="pass">
      <div class="ph">{L('pass_h', k=len(ai['passport']))}</div>
      <div class="pd">{L('pass_d')}</div>
      {rows}
    </div>"""


def _track_rows(L, v, ai):
    named, total = _counts(ai)
    if ai.get("track"):
        return ai["track"]
    # день 1 из живых цифр; 3 мес / 6 мес / год: пример направления, посчитанный от
    # ЭТОГО места и подписанный на листе как пример, поэтому у двух мест не совпадает
    first = sum(1 for _, _, r in ai["questions"] for k, val in r if k == "y" and val == "#1")
    cap = total - max(1, total // 6)              # пример не обещает «все ответы»
    up = lambda x, d: max(x, min(cap, x + d))
    q = max(1, total // 4)
    n3, n6, n12 = up(named, q), up(named, 2 * q), up(named, 3 * q)
    return [
        (L("t_named"), L("t_named_s"), f"{named} of {total}", f"{n3} of {total}", f"{n6} of {total}", f"{n12} of {total}"),
        (L("t_first"), "", str(first), str(up(first, 1)), str(up(first, 2)), str(up(first, max(3, q)))),
        (L("t_link"), "", "__", str(max(1, n3 - 1)), str(max(2, n6 - 1)), str(max(3, n12 - 1))),
        (L("t_wrong"), L("t_wrong_s"), "__", "0", "0", "0"),
        (L("t_survey"), L("t_survey_s"), "__", f"{max(2, n3 // 2)} of 40", f"{max(4, n6 - 1)} of 40", f"{max(6, n12)} of 40"),
    ]


def _grid(L, v, ai):
    """сетка вопросов x ассистентов: доказательство"""
    A = ai["assistants"]
    rows = [f'<div class="h l">{L("ev_q")}</div>'] + [f'<div class="h">{a}</div>' for a in A]
    for q, note, row in ai["questions"]:
        n2 = f'<span class="n2">{note}</span>' if note else ""
        rows.append(f'<div class="q">{q}{n2}</div>')
        for k, val in row:
            if k == "n":   # в узкой клетке только буквы: «Restaurant A, C» -> «A, C»
                val = re.sub(r"(Caf&eacute;|Café|Restaurant|Bar|Pub|Salon|Barber|Hotel|Shop|Studio|Bakery|Venue|Place|Spa|Gym|Clinic)\s+", "", val)
            rows.append(f'<div class="d">{"&#9679;" if k == "y" else "&#9675;"}<span class="r">{val}</span></div>')
    return f"""
    <div class="bg2wrap">
      <div class="bg2h"><span>{L('ev_h')}</span><span class="lg">{L('ev_lg')}</span></div>
      <div class="bg2" style="--n:{len(A)}">{"".join(rows)}</div>
    </div>"""


def _track(L, v, ai):
    """что измеряем: день 1 живой, дальше пример направления"""
    trk = "".join(f'<div class="trkr"><div class="tl">{l}<span class="ts">{sub}</span></div><div class="tv">{d1}</div>'
                  f'<div class="tv l8">{a}</div><div class="tv l8">{b}</div><div class="tv l8">{c}</div></div>'
                  for l, sub, d1, a, b, c in _track_rows(L, v, ai))
    return f"""
    <div class="trk">
      <div class="trkh"><div>{L('trk_h')}</div><div>{L('d1')}</div><div>{L('c3')}</div><div>{L('c6')}</div><div>{L('c12')}</div></div>
      <div class="trkx"><span></span><span class="ex">{L('trk_ex')}</span></div>
      {trk}
      <div class="trkf">{L('trk_f')}</div>
    </div>"""


def _evidence(L, v, ai):
    return f"""
  <div class="ev">
    {_grid(L, v, ai)}
    {_track(L, v, ai)}
  </div>"""


def _context(v, ai):
    """всё, что подставляется в строки STRINGS."""
    named, total = _counts(ai)
    G = v["guests"]
    phone = PHONE_INTL if v.get("intl") else PHONE_UK
    once = STRINGS["en"]["once"]
    return dict(
        name=v["name"], short=v["short"], kicker=kicker_tc(v["kicker"]), date=ai["date"],
        G=G, Gcap=G[:1].upper() + G[1:], total=total, named=named,
        Gs=v.get("guest", G.rstrip("s")), GsCap=v.get("guest", G.rstrip("s"))[:1].upper() + v.get("guest", G.rstrip("s"))[1:],
        times=once.get(named, f"{named} times"), nq=len(ai["questions"]),
        langs=" and ".join(ai["langs"]), top=ai["leaders"][0][0],
        n_places=len(gl.VENUES_V5), phone=phone,
        # слово для WhatsApp: одно, без пробелов (поле "word" места, иначе из short)
        word=v.get("word") or re.sub(r"[^A-Z0-9]", "", _plain(v["short"]).upper().replace("THE ", "", 1)),
        card_place=v["card_place"], review_src=v.get("review_src") or _kd(v, ai, "review_src"),
        # цена не пишется на старте (решение Кирилла 05.12.2026): только если в проверке show_price
        prices=PRICES.replace("guest survey", v.get("guest", "guest") + " survey") if ai.get("show_price") else "",
        prices_short=PRICES_SHORT.replace("guest survey", v.get("guest", "guest") + " survey") if ai.get("show_price") else "",
        scene_place=_kd(v, ai, "scene_place") or "nearby", scene_q=_kd(v, ai, "scene_q"),
        job=_kd(v, ai, "job"), first_fix=_kd(v, ai, "first_fix"),
        tonight=_kd(v, ai, "tonight").format(G=G), place_word=_kd(v, ai, "place_word"),
        ask_examples=_kd(v, ai, "ask_examples"),
        nq_w=NUMW.get(len(ai["questions"]), str(len(ai["questions"]))),
        first_fix_lc=(lambda f: f[:1].lower() + f[1:])(_kd(v, ai, "first_fix")),
        ps_owner=ai.get("ps_owner", ""), be=STRINGS["en"]["be"], quote=ai["gap"][0][1],
    )


def lint_template():
    """наши строки (STRINGS, цены, дефолты типов): без free, без минут. Данные места не трогаем."""
    vals = []
    for d in (STRINGS["en"], *KD.values()):
        for x in d.values():
            vals += [x] if isinstance(x, str) else list(x) if isinstance(x, (list, tuple)) else []
    vals += [PRICES, PRICES_SHORT]
    blob = " ".join(str(x) for x in vals)
    if re.search(r"(?<!gluten[ -])(?<!dairy[ -])(?<!sugar[ -])(?<!nut[ -])\bfree\b", blob, re.I):
        raise SystemExit("!! слово free в шаблоне: бесплатное только на сайте")
    if re.search(r"\b(ten minutes|\d+ ?min)\b", blob, re.I):
        raise SystemExit("!! минуты в шаблоне: пишем «a little of your time»")


def build_letter(v, ai):
    ctx = _context(v, ai)
    L = _L(ai.get("lang", "en"), ctx)
    qr = _qr_png_b64(f"https://wa.me/{PHONE_WA}?text=" + urllib.parse.quote(ctx["word"]))
    sample = f'<span class="sample">{L("sample")}</span>' if ai.get("sample") else ""
    asks = "".join(f"<li>{a}</li>" for a in _kd(v, ai, "who_asks"))
    pilot = KD.get(v.get("kind") or "_", {}).get("pilot")
    offer_pf = pilot.format(short=v["short"]) if pilot else L("offer_pf")
    if ai.get("show_price"):          # цена только по просьбе владельца (rules.md PRICE)
        offer_pf += " " + PRICES_SHORT
    ps = ""   # P.S. в шаблоне больше не печатаем (решение Кирилла, 2026-11-02)

    head = gl.HEAD.replace("__TITLE__", f"{v['name']} &times; 08").replace("</head>", EXTRA_CSS + "</head>")
    body = f"""
<div class="page">
  <div class="rail">{L('rail')}</div>
  <div class="find">{L('finding')}</div>
  <p class="lede">{L('lede1')}</p>
  <p class="lede">{L('lede2')}</p>
  {'' if ai.get('no_sender') else f'<p class="sender">{L("sender")}</p>'}

  <div class="act"><span class="act-n">I</span><span class="act-t">{L('act1')}</span>{sample}</div>
  <div class="hero1">
    {_closeup(L, v, ai)}
    {_board(L, v, ai)}
  </div>

  <div class="act"><span class="act-n">II</span><span class="act-t">{L('act2')}</span></div>
  {_gap(L, v, ai)}
  <p class="gapline">{L('gapline')}</p>

  {_four(L, v, ai)}

  <div class="rail2">
    <div class="c4"><span class="n">A</span><div class="q">{L('cA_q')}</div><div class="a">{L('cA')}</div></div>
    {f'<div class="c4"><span class="n">B</span><div class="q">{L("cB_q")}</div><div class="a">{L("cB")}</div></div>' if ai.get("show_price") else ''}
  </div>

  <div class="sigbox">
    <div class="st"><div class="st1">{L('cta1')}</div><div class="st2">{L('cta2')}</div><div class="be">{L('be')}</div></div>
    <img src="data:image/png;base64,{qr}" alt="Scan to text {ctx['word']} on WhatsApp">
  </div>
</div>

<div class="pbreak"></div>
<div class="page">
  <div class="masthead">{L('masthead')}</div>

  <div class="act"><span class="act-n">III</span><span class="act-t">{L('act3')}</span>{sample}</div>
  {_month(L, v, ai)}

  <div class="act"><span class="act-n">IV</span><span class="act-t">{L('act4')}</span></div>
  <div class="two">
    {_passport(L, v, ai)}
    <div class="rcol">
      <div class="fixbox"><div class="fk">{L('why_k')}</div><div class="ft2">{L('why_t')}</div><div class="fb">{L('why_b')}</div>
        <ul class="whoasks">{asks}</ul></div>
      <div class="nextbox"><div class="fk">{L('get_k')}</div>
        <ol><li>{L('get1')}</li><li>{L('get2')}</li></ol></div>
    </div>
  </div>

  <div class="act"><span class="act-n">V</span><span class="act-t">{L('act5')}</span></div>
  {_evidence(L, v, ai)}

  <div class="offerwrap">
    <div class="offerbox">
      <div class="ol">{L('offer_l')}</div>
      <div class="pf">{offer_pf}</div>
      <div class="sub">{L('offer_sub')}</div>
    </div>
    <div class="qrbox"><img src="data:image/png;base64,{qr}" alt="Scan to text {ctx['word']} on WhatsApp"><div class="ql">{L('ql')}<br><span class="qls">{L('qls')}</span></div></div>
  </div>

  <p class="honest">{L('honest')}</p>
  <div class="cta">{L('cta_p2')}</div>
  <div class="sig">{L('sig')}<span class="co">{L('contacts')}</span></div>
  {ps}
</div>
</body></html>"""
    html = head + body
    if "&mdash;" in html or "—" in html:
        raise SystemExit("!! длинное тире в тексте: убери")
    text = re.sub(r"<[^>]+>", " ", re.sub(r"<style.*?</style>", " ", html, flags=re.S))
    if re.search(r"\b(promise|guarantee)", text, re.I):
        raise SystemExit("!! слово promise/guarantee в тексте: убери")
    lint_template()
    for field, w in gl.foreign_words(v):
        sys.stderr.write(f"!! {v['slug']}: чужое слово {w!r} в поле {field}\n")
    return html


def email_cover(v, ai):
    ctx = _context(v, ai)
    ctx = {k: (_plain(x) if isinstance(x, str) else x) for k, x in ctx.items()}
    ctx["phone"] = PHONE_INTL
    L = _L(ai.get("lang", "en"), _context(v, ai))
    import html as _h
    ctx["finding_plain"] = _h.unescape(re.sub(r"<[^>]+>", "", L("finding")))
    return STRINGS["en"]["email"].format(**ctx)


def _find_browser():
    """Chrome/Chromium в любом окружении: Mac, Linux, облако с Playwright."""
    import shutil, glob
    cands = [CHROME, "/Applications/Chromium.app/Contents/MacOS/Chromium", "/opt/pw-browsers/chromium"]
    cands += [shutil.which(x) for x in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome")]
    cands += sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-*/chrome")))
    cands += sorted(glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium")))
    return next((c for c in cands if c and os.path.exists(c)), None)


def _print_pdf(html_path, pdf_path):
    """HTML -> PDF через headless Chrome. Браузера нет: HTML остаётся, его можно
    открыть в Chrome и напечатать в PDF (A4, поля 0, фон включён)."""
    br = _find_browser()
    if not br:
        print(f"!! браузер не найден: PDF не собран. Открой {html_path} в Chrome -> Печать -> Сохранить как PDF "
              "(поля: нет, фоновая графика: да; для книжки альбомная ориентация)")
        sys.exit(1)
    cmd = [br]
    if not br.startswith("/Applications/"):
        cmd.append("--no-sandbox")
        if os.environ.get("HTTPS_PROXY"):
            cmd.append(f"--proxy-server={os.environ['HTTPS_PROXY']}")
    if os.path.exists(pdf_path):
        os.remove(pdf_path)          # старый файл не должен сойти за новый
    r = subprocess.run(cmd + ["--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                              "--virtual-time-budget=15000", f"--print-to-pdf={pdf_path}",
                              f"file://{html_path}"], capture_output=True, text=True)
    # Chrome на Mac выходит с кодом 2 даже после успешной печати, поэтому код не смотрим:
    # проверяем сам файл — он есть, это PDF и он не пустой
    ok = os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 10000
    if ok:
        with open(pdf_path, "rb") as f:
            ok = f.read(5) == b"%PDF-"
    if not ok:
        tail = (r.stderr or "").strip().splitlines()[-3:]
        sys.exit(f"!! Chrome не напечатал PDF {pdf_path} (код {r.returncode}). HTML: {html_path}\n   " + "\n   ".join(tail))


def gate(slug):
    """check_venue перед печатью: ошибки -> боевой PDF не собираем (SAMPLE можно)."""
    sp = importlib.util.spec_from_file_location("cv", os.path.join(HERE, "check_venue.py"))
    cv = importlib.util.module_from_spec(sp); sp.loader.exec_module(cv)
    cv.g4.AI_CHECKS.update(AI_CHECKS)
    err, warn = cv.check(slug)
    for x in err:
        print("  ОШИБКА  ", x)
    for x in warn:
        print("  внимание", x)
    if err and not AI_CHECKS.get(slug, {}).get("sample"):
        sys.exit(f"!! {slug}: {len(err)} ошибок, боевой PDF не собираю. Исправь и запусти снова.")


def render(slug):
    gate(slug)
    v = find_venue(slug)
    if not v:
        sys.exit(f"нет места {slug} в VENUES_V5")
    ai = AI_CHECKS.get(slug)
    if not ai:
        sys.exit(f"нет ИИ-проверки для {slug}: сначала задай вопросы и заполни AI_CHECKS")
    html_path = os.path.join(OUT_DIR, f"{slug}-ai.html")
    os.makedirs(PDF_DIR, exist_ok=True)
    pdf_path = os.path.join(PDF_DIR, f"08-{slug}-ai{'-SAMPLE' if ai.get('sample') else ''}.pdf")
    guard_new(pdf_path)
    html = build_letter(v, ai)
    sp = importlib.util.spec_from_file_location("lint", os.path.join(HERE, "lint.py"))
    lm = importlib.util.module_from_spec(sp); sp.loader.exec_module(lm)
    lm.lint(html + "\n" + email_cover(v, ai), ps_ok=True, money_ok=bool(ai.get("show_price")))
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html)
    with open(os.path.join(OUT_DIR, f"{slug}-email.txt"), "w", encoding="utf-8") as f:
        f.write(email_cover(v, ai))
    _print_pdf(html_path, pdf_path)
    pages = len(re.findall(rb"/Type\s*/Page[^s]", open(pdf_path, "rb").read()))
    flag = "  ⚠️ SAMPLE: не печатать" if ai.get("sample") else ""
    print(f"{slug:22s} {pages}pp  ->  {pdf_path}{flag}")
    return pages


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit("укажи slug. Готовые проверки: " + ", ".join(AI_CHECKS))
    for s in args:
        render(s)
