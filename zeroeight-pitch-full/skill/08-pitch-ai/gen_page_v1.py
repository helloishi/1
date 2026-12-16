#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_page_v1.py — страница места «что ИИ говорит гостям о {место}» (итерация 04). Два режима из одних данных:

  public  открытая страница на zeroeight.app для поиска: владелец, гость или журналист находит место по названию.
          Индексируется. Ответы ИИ с именами мест, как их назвал ИИ (это цитата ИИ, не наша оценка).
          Внизу «Это ваше место?»: проверка и исправления за £99 в месяц, кнопка WhatsApp, «попросить исправить
          или убрать страницу». Явно: страницу ведёт 08, не заведение.
  owner   частная страница владельца после «да» (noindex): то же + «эта неделя» в рамке + что исправлено и что дальше.

Данные (контракт — PAGE.md, образцы — examples/demo-kitchen-e8.page-*.json):
  вопросы и ежедневные ответы ИИ ............ бэкенд 08 (ежедневный сбор по районам и местам)
  неверные факты (часы, адрес, меню) ........ Icebreaker «собери» / research_pack.py
  за что хвалят гости (без имён и критики) .. разбор отзывов (skill 08-pitch-ai, раздел про отзывы)
  исправления ............................... журнал Icebreaker (только owner)

  python3 gen_page_v1.py examples/demo-kitchen-e8.page-public.json --out /tmp/08-pages

"sample": true — пробная сборка: красная плашка SAMPLE, noindex в любом режиме, lint не запускается.
Без sample страница проходит lint.py (запрещённые слова; цена разрешена).
"""
import argparse, datetime, html as H, importlib.util, json, os, sys, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = {"yes": ("&#9632;", "named"), "no": ("&#9633;", "not named"), "wrong": ("&times;", "wrong facts"),
        "na": ("&middot;", "no answer that day")}
STATUS = {"done": "Done", "week": "This week", "next": "Next"}
PROMISE = ("We don't control what AI says. But working in the right direction together, {name} can come up "
           "more often, and that brings more guests through the door.")
PRICE = "A daily check and the fixes: £99 a month. Month by month; to stop, one message on WhatsApp is enough."
LIVE_DAYS = 14


def _lint():
    spec = importlib.util.spec_from_file_location("lint", os.path.join(HERE, "lint.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def e(s):
    return H.escape(str(s if s is not None else ""), quote=True)


def day(iso, year=False):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d.strftime('%B' if year else '%b')}" + (f" {d.year}" if year else "")


def last_known(daily):
    for r in reversed(daily):
        if r != "na":
            return r
    return "na"


def headline(d, v):
    """Главное: instead (соседей назвали, а вас нет), change (что изменилось, для owner) или неверный факт."""
    h = d.get("headline")
    if not h:
        return ""
    src = f"<p class='small'>{e(h['ai'])} &middot; {e(day(h['date'], True))}</p>"
    if h.get("kind") == "change":
        return (f"<p class='q'>&ldquo;{e(h['question'])}&rdquo;</p><p><b>{e(h['text'])}</b></p>"
                + (f"<p>{e(h['next'])}</p>" if h.get("next") else "") + src)
    if h.get("kind") == "instead":
        names = h.get("names") or []
        lst = "".join(f"<li>{e(n)}</li>" for n in names)
        return (f"<p class='k'>A guest asks {e(h['ai'])}:</p><p class='q'>&ldquo;{e(h['question'])}&rdquo;</p>"
                f"<p>{e(h['ai'])} names {len(names)} places. <b>{e(v['name'])} is not one of them.</b></p>"
                f"<ol class='names'>{lst}</ol>{src}")
    g = f"<p>{e(h['guest_sees'])}</p>" if h.get("guest_sees") else ""
    return (f"<p class='k'>A guest asks {e(h['ai'])}:</p><p class='q'>&ldquo;{e(h['question'])}&rdquo;</p>"
            f"<p><span class='k'>{e(h['ai'])} says:</span> {e(h['says'])}</p>"
            f"<p><span class='k'>In fact:</span> <b>{e(h['truth'])}</b></p>{g}{src}")


def live_table(d, v):
    days = d["live"]["days"][-LIVE_DAYS:]
    rows = []
    for q in d["questions"]:
        daily = (q.get("daily") or [])[-len(days):]
        daily = ["na"] * (len(days) - len(daily)) + daily
        strip = "".join(f"<span title='{e(day(x))}: {MARK[r][1]}'>{MARK[r][0]}</span>" for x, r in zip(days, daily))
        named = sum(1 for r in daily if r == "yes")
        checked = sum(1 for r in daily if r != "na")
        rows.append(f"<tr><td class='qq'>{e(q['q'])}<br><span class='small'>{e(q['ai'])} &middot; named on "
                    f"{named} of {checked} days</span></td><td class='strip'>{strip}</td></tr>")
    last = [last_known(q.get("daily") or []) for q in d["questions"]]
    yes = sum(1 for r in last if r == "yes")
    return (f"<p class='small'>Live: the same guest questions every day. Last check {e(day(days[-1], True))}. "
            f"Each square is one day, oldest on the left.</p>"
            f"<table>{''.join(rows)}</table>"
            f"<p>On the last check, AI named {e(v['name'])} for <b>{yes} of {len(last)}</b> guest questions.</p>"
            f"<p class='small'>&#9632; named &nbsp; &#9633; not named &nbsp; &times; wrong facts &nbsp; &middot; no answer</p>")


def answers(d, v):
    """Последний ответ ИИ по каждому вопросу: кого назвал (цитата ИИ)."""
    out = []
    for q in d["questions"]:
        if not q.get("last_named"):
            continue
        names = ", ".join(q["last_named"])
        out.append(f"<li><b>&ldquo;{e(q['q'])}&rdquo;</b> {e(q['ai'])} named: {e(names)}.</li>")
    if not out:
        return ""
    return (f"<h2>Who AI names near {e(v['area'])}</h2><p class='small'>Names exactly as AI gave them, on the last "
            f"check. This is what AI says, not our rating.</p><ul>{''.join(out)}</ul>")


def facts(d, v):
    f = d.get("facts") or []
    if not f:
        return ""
    li = "".join(f"<li><b>{e(x['what'])}.</b> {e(x['ai'])} says: {e(x['ai_says'])} Should be: {e(x['truth'])}"
                 f" <span class='small'>({e(day(x['date']))})</span></li>" for x in f)
    return f"<h2>What AI gets wrong about {e(v['name'])}</h2><ul>{li}</ul>"


def praise(d, v):
    p = d.get("praise") or []
    if not p:
        return ""
    li = "".join(f"<li>{e(x)}</li>" for x in p)
    return (f"<h2>What guests love at {e(v['name'])}</h2><p class='small'>From recent Google reviews. "
            f"This is what AI should know about you.</p><ul>{li}</ul>")


def fixes(d):
    li = []
    for f in d.get("fixes", []):
        when = f" &middot; {e(day(f['date']))}" if f.get("date") else ""
        li.append(f"<li><b>{STATUS.get(f.get('status'), '')}</b>{when}: {e(f['text'])}</li>")
    return "<h2>What I fix</h2><ul>" + "".join(li) + "</ul>" if li else ""


def wa_button(d, v, label):
    if not d.get("whatsapp"):
        return ""
    text = urllib.parse.quote(v.get("word") or v["name"].upper())
    return f"<p><a class='btn' href='https://wa.me/{e(d['whatsapp'])}?text={text}'>{label}</a></p>"


def build(d):
    v, mode, sample = d["venue"], d.get("mode", "public"), bool(d.get("sample"))
    public = mode == "public"
    robots = "index,follow" if public and not sample else "noindex,nofollow"
    title = f"{v['name']}, {v['area']}: what ChatGPT and Gemini tell guests"
    desc = (f"What AI assistants answer when guests ask about places near {v['area']}, checked every day, "
            f"and whether they name {v['name']}.")
    rating = ""
    if v.get("google_rating"):
        rating = f" Google rating {e(v['google_rating'])} from {e(v.get('google_reviews', ''))} reviews."
    sample_bar = "<div class='sample'>SAMPLE: invented place and answers, test build only</div>" if sample else ""
    if public:
        top = f"<p class='top'>{e(v.get('type', ''))} &middot; {e(v['area'])} &middot; {e(v.get('postcode', ''))}</p>"
        intro = (f"<p>More guests now ask ChatGPT or Gemini where to go. We ask AI the same questions about "
                 f"{e(v['area'])} every day and record which places it names.{rating}</p>")
        main = headline(d, v)
        main = f"<div class='box'><h2>Latest</h2>{main}</div>" if main else ""
        claim = (f"<div class='box'><h2>Is this your place?</h2><p>Kirill from 08 can show you what AI reads "
                 f"about {e(v['name'])} and fix it with you: your Google profile, website text and listings. "
                 f"You check every fix in your own profile.</p><p>{e(PROMISE.format(name=v['name']))}</p>"
                 f"<p>{e(d.get('price_line', PRICE))}</p>{wa_button(d, v, 'Message Kirill on WhatsApp')}</div>")
        tail = (f"<p class='small'>This page is made by 08 (zeroeight.app), an independent service. It is not run by "
                f"or connected to {e(v['name'])}. Answers come from {e(', '.join(d['live']['engines']))} with web "
                f"search, as labelled. Owner of {e(v['name'])}? Ask us to correct this page or take it down, "
                f"and we will.</p>")
        body = f"""{top}<h1>What AI tells guests<br>about <u>{e(v['name'])}</u></h1>{intro}{main}
<h2>Guest questions near {e(v['area'])}</h2>{live_table(d, v)}{answers(d, v)}{facts(d, v)}{praise(d, v)}{claim}{tail}"""
    else:
        top = f"<p class='top'>For the team at {e(v['name'])} &middot; {e(v['area'])}</p>"
        main = headline(d, v)
        main = f"<div class='box'><h2>This week</h2>{main}</div>" if main else ""
        how = (f"<h2>How this goes</h2><p>Every day the same guest questions go to AI again and this page updates. "
               f"Every week I fix what AI reads about {e(v['name'])}: your Google profile, website text and "
               f"listings. You check each fix in your own profile.</p><p>{e(PROMISE.format(name=v['name']))}</p>"
               + (f"<p>{e(d['price_line'])}</p>" if d.get("price_line") else ""))
        body = f"""{top}<h1>What AI tells guests<br>about <u>{e(v['name'])}</u></h1>
<p class='small'>A private page: only people with this link can see it.</p>{main}
<h2>What guests ask near {e(v['area'])}</h2>{live_table(d, v)}{answers(d, v)}{facts(d, v)}{fixes(d)}{how}
{wa_button(d, v, 'Reply on WhatsApp')}<p class='sig'>Kirill</p>"""
    canon = f"<link rel='canonical' href='{e(d['url'])}'>" if public and d.get("url") else ""
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="{robots}">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">{canon}<style>
body{{margin:0;background:#fff;color:#111;font:17px/1.5 Georgia,'Times New Roman',serif}}
main{{max-width:560px;margin:0 auto;padding:28px 20px 48px}}
h1{{font-size:30px;line-height:1.15;margin:6px 0 10px;font-weight:normal}} h1 u{{text-decoration-thickness:2px}}
h2{{font-size:19px;margin:30px 0 8px}} .top{{margin:0;color:#444}} .small{{font-size:14px;color:#555}}
.box{{border:2px solid #111;padding:4px 16px 10px;margin:22px 0}} .box h2{{margin-top:12px}}
.k{{color:#444}} .q{{font-size:19px;margin:2px 0 10px}} ol.names{{margin:0 0 8px;padding-left:22px}}
table{{border-collapse:collapse;width:100%}} td{{border-bottom:1px solid #111;padding:8px 4px;vertical-align:top}}
td.qq{{font-size:15px}} td.strip{{font-size:15px;letter-spacing:1px;white-space:nowrap;text-align:right}}
ul{{padding-left:20px}} li{{margin:6px 0}}
.btn{{display:inline-block;background:#111;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px}}
.sig{{margin-top:26px}} .sample{{background:#c00;color:#fff;text-align:center;padding:6px;font:14px sans-serif;position:sticky;top:0}}
</style></head><body>{sample_bar}<main>{body}</main></body></html>"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("json")
    ap.add_argument("--out", default=os.environ.get("ZE_OUT_DIR", ""))
    a = ap.parse_args()
    if not a.out:
        sys.exit("укажите --out (временная папка для пробы, не ~/Downloads)")
    with open(a.json, encoding="utf-8") as f:
        d = json.load(f)
    html = build(d)
    if not d.get("sample"):
        errs = _lint().errors(html, money_ok=True)
        if errs:
            sys.exit("lint: " + "; ".join(map(str, errs)))
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, f"08-{d['venue']['slug']}-{d.get('mode', 'public')}.html")
    with open(path, "w", encoding="utf-8") as f:
        f.write(html)
    print(path)


if __name__ == "__main__":
    main()
