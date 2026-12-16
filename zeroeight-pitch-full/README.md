# zeroeight-pitch

Документы 08 «Be the answer» для владельцев заведений в Лондоне: книжка A5 с проверкой ИИ,
короткие презентации на 1, 2 и 4 листа A4 и сообщения владельцам.

| папка | что |
|---|---|
| `HISTORY.md` | журнал: что делали, для каких мест, все решения и правила |
| `skill/08-pitch-ai/` | скилл для Claude: генераторы, проверки, образцы данных мест (`examples/`), инструкции |
| `skill/08-pitch-ai/venues/` | данные мест для `make_doc.py` (создаётся с первым документом) |
| `AGENTS.md` | правила для агентов (Claude Code читает через `CLAUDE.md`) |
| `_bmad/`, `.claude/skills/` | BMad 7.2.0: агенты и настройки; результаты планирования — `_bmad-output/` |
| `08-icebreaker/` | агент вторых касаний: ТЗ, правила, плейбук, журнал, скилл и артефакт «08 Icebreaker» с A/B |

## Быстрый старт

claude.ai: собрать архив скилла и загрузить в Settings → Capabilities → Skills:

    cd skill && zip -r ../08-pitch-ai-skill.zip 08-pitch-ai -x '*.html' '*/__pycache__/*' '*/node_modules/*' '*/stress/*' && cd ..

Готовые PDF и сообщения владельцам в репозитории не хранятся.
Потом в чате: «Сделай для <название> “с чего начнём” на 2 страницы» + отзывы.

Руками:

    cd skill/08-pitch-ai
    pip3 install -r ../../requirements.txt
    python3 make_doc.py --list
    cp examples/crispy-town-w11.kickoff.json venues/<slug>.json   # заменить все поля
    python3 make_doc.py venues/<slug>.json                        # PDF в ~/Downloads

Подробно: `skill/08-pitch-ai/SKILL.md`, поля форматов: `FORMATS.md`.
