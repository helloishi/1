# zeroeight-pitch

Документы 08 «Be the answer» для владельцев заведений в Лондоне: книжка A5 с проверкой ИИ,
короткие презентации на 1, 2 и 4 листа A4 и сообщения владельцам.

| папка | что |
|---|---|
| `HISTORY.md` | журнал: что делали, для каких мест, все решения и правила |
| `skill/08-pitch-ai/` | скилл для Claude: генераторы, проверки, образцы данных мест (`examples/`), инструкции |
| `dist/08-pitch-ai-skill-v2.zip` | тот же скилл одним архивом, чтобы загрузить в claude.ai |
| `pdf/booklets/` | книжки A5 (read и print), ответы ИИ в них пример (SAMPLE) |
| `pdf/short/` | короткие форматы: intro, why, langs, next, start, kickoff, four |
| `messages/` | письма и сообщения в WhatsApp, отправленные или подготовленные |

## Быстрый старт

claude.ai: Settings → Capabilities → Skills → загрузить `dist/08-pitch-ai-skill-v2.zip`.
Потом в чате: «Сделай для <название> “с чего начнём” на 2 страницы» + отзывы.

Руками:

    cd skill/08-pitch-ai
    pip3 install segno pypdf
    python3 make_doc.py --list
    cp examples/crispy-town-w11.kickoff.json venues/<slug>.json   # заменить все поля
    python3 make_doc.py venues/<slug>.json                        # PDF в ~/Downloads

Подробно: `skill/08-pitch-ai/SKILL.md`, поля форматов: `FORMATS.md`.
