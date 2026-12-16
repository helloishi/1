<!-- bmad:context -->
<!-- Verified 2026-12-05 against 5d42e4d. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## zeroeight-pitch

Документы 08 «Be the answer» для владельцев заведений в Лондоне (книжка A5, короткие форматы A4, сообщения) и агент вторых касаний 08 Icebreaker. Python-генераторы собирают HTML и печатают PDF через headless Chrome; Node нужен для снимков сайтов. Журнал и решения Кирилла — `HISTORY.md`, планы и задачи BMad — `_bmad-output/`.

## Policy

- Один бизнес — один набор данных: всё, что собрано и написано для заведения, принадлежит только ему. Никогда не переносить в документ другого места его цитаты, вопросы, факты, формулировки, улицы, языки; новый документ начинать только с образца из `skill/08-pitch-ai/examples/`, никогда с файла другого места в `venues/`.
- Никогда не печатать имена авторов отзывов, сотрудников и владельца в цитатах — вырезать имя или взять другую цитату. Критику из отзывов в документ не брать, перечислить Кириллу отдельно.
- Ответы ИИ со штампом SAMPLE владельцам не печатать; живыми считаются только ответы, которые проверил Кирилл.
- Уже отправленные документы не пересобирать (список — таблицы в `HISTORY.md`); правки шаблона действуют только на следующие. Этим местам больше не пишем — только новым компаниям; их данные годятся лишь для пробной сборки в временную папку.
- Перед любым текстом для заведения прочитать правила тона, слов, цифр и дизайна: `HISTORY.md` раздел 4 и `skill/08-pitch-ai/SKILL.md` раздел 3; для сообщений Icebreaker — `08-icebreaker/reference/rules.md`.
- Ключи API только из переменных окружения (`OPENAI_API_KEY`), никогда в файлах.

## Where things are

- Короткие форматы: вход `skill/08-pitch-ai/make_doc.py`, поля форматов — `FORMATS.md`, данные мест — `venues/<slug>.json`.
- Презентация после визита (2–4 листа, EN+RU, панель с сообщениями): формат `short`, что присылает Кирилл — `skill/08-pitch-ai/SHORT.md`.
- Книжка A5: `gen_booklet_v1.py`; её тексты и данные правятся в `gen_ai_v4.py`.
- Проверки: `leaks.py` (чужие данные), `lint.py` (запрещённые слова) — обе встроены в сборку; `check_venue.py`, `stress_test.py`, перелив — `fit.js`, вид — `snapshot.py`.
- Микроплан улучшений и вопросы Кириллу: `_bmad-output/epic-01-poryadok-i-kachestvo.md`.
- **Итерация 04 (страница места вместо PDF):** начать с `08-icebreaker/reference/server-data.md` — пройти его с Кириллом до любых текстов и страниц. Эпик `_bmad-output/epic-04-ulitsa-i-zhivaya-stranitsa.md`, шаблон страницы `skill/08-pitch-ai/PAGE.md` (`gen_page_v1.py`), касания `08-icebreaker/reference/touches-v3.md`, рынок `research/ai-visibility-market-2026-11.md`.
- Icebreaker: `08-icebreaker/` — ТЗ `SPEC.md`, плейбук и журнал в `reference/`, артефакт `app/icebreaker.html`, инструменты `tools/`.

## Running and verifying

- Перед сборкой: `pip3 install -r requirements.txt` (в корне есть `.venv` с ними: `.venv/bin/python`) — без `segno` и `pypdf` собирается только формат `langs`.
- Пробные сборки не класть в `~/Downloads`: `python3 make_doc.py <json> --out <временная папка>` (или `ZE_OUT_DIR=<папка>`, так же для книжки).
- Готовый PDF не перезаписывается — это защита отправленных; `--force` (или `ZE_FORCE=1`) только для черновика.
- Перелив `make_doc.py` проверяет сам до печати (нужен `npm install` в `skill/08-pitch-ai`, иначе только предупреждение); HTML лежит рядом с PDF. Для книжки вручную: `node fit.js <папка PDF>/08-<slug>-booklet-read.html ".pg:not(.blank)"`.
- Перед коммитом, который трогает генераторы: `python3 snapshot.py`; изменение вида — только задуманное и посмотренное глазами, потом `--update`.
- Фраза шаблона, которую `leaks.py` принял за чужую, вносится в `shared_phrases.txt`; цитаты гостей и вопросы туда не вносить, улицу — только если на ней стоят оба места.
- PDF смотреть чтением файла (Read): `pdftoppm` на этом Mac не установлен.
- Node-инструменты: `cd 08-icebreaker/tools && npm install` (playwright).

## Known pitfalls

- В `gen_legend_v5.py` около 226 строк с именами авторов отзывов и сотрудников — его данные не брать как образец.

<!-- /bmad:context -->
