# ТЗ: страница аналитики AI check, v2 (удобство и понятность)

20 Oct 2026 · контракт zeroeight-api-air-v1 1.1.0
21 Oct 2026 · применён раунд 2 (UX-исследователь + UX-редактор): тексты, соседние точки, прокрутка к графику на телефоне.
21 Oct 2026 · раунд 3, свежий взгляд (другие модели): сквозной путь от входа до выхода (раздел 11), тексты без обещаний, одна статичная метка у последней точки, вопрос и ассистент переключаются без перерисовки, срезаны Г6, С3, Э2 и шесть вариантов строки источника. Добавлены решения Р5–Р7 (подпись Save, галочки после ошибки, строка пути).

## Коротко для владельца

Функции, запросы и данные не меняются. Меняется подача.

Словарь: **offer** — то, что предлагает отель (`Sea view`); **фраза-итог** — одно предложение над графиком, сколько раз ИИ назвал отель; **паспорт** — строка «отель · offer · ассистент» над графиком.

Что вы увидите на экране:
1. **Видно, что точку можно нажать.** Прямо над графиком строка `Click any dot to read the answer` (на телефоне `Tap…`) со значком точки. Последняя точка обведена кольцом и подписана `Latest · named 3rd`; наведение на любую точку показывает её дату и результат. Замеры в 07:00 и 20:00 одного дня не сливаются в одну точку.
2. **На оси время.** Под каждой подписью дата и час (`20 Oct` / `15:57`), под графиком одна строка: время показано в вашем часовом поясе.
3. **У графика есть паспорт.** Вопрос, строка `Hyatt Regency Sochi · Sea view · ChatGPT (gpt-4o)` и фраза-итог `ChatGPT named Hyatt Regency Sochi in 3 of its 4 answers to this question.` (сборка «harmony»: видимая фраза только «k из n»; последний ответ показывает превью под ней, последний и предыдущий читает диктор в `#chart-summary`)
4. **Окно ответа читается сверху вниз:** что это (отель, что вы предлагаете, вопрос, ассистент, когда) → крупно `Your hotel was named 3rd` → какие отели назвал ИИ, его словами → полный ответ.
5. **Спокойный вид.** Тёплый светлый фон, системный шрифт для интерфейса, Georgia только для вопросов и слов ИИ, тонкие линии вместо двойных.
6. **Тексты без тупиков и без обещаний.** Нет ответов → подсказка, какого ассистента выбрать; нет вопросов → подсказка выбрать другой offer; на телефоне после выбора вопроса страница сама докручивает до ассистентов и графика. Кнопка на экране offers остаётся `Save`.
7. **Весь путь, от входа до выхода.** На каждом экране понятно, что делать дальше; ошибки названы и стоят рядом с полем; с offers можно вернуться к графику без сохранения (раздел 11).

Макеты: окно в разделе 2, страница в разделе 4, путь по экранам в разделе 11.

Что решаете вы (раздел 12): **Р1** показывать ли последний ответ ИИ сразу, без клика (рекомендуем: нет); **Р2** ссылка `Read the latest answer` под фразой-итогом (рекомендуем: да); **Р3** открывать ли сразу график, если отель один (по умолчанию: нет); **Р4** перенести ли галочку в начало строки offers (по умолчанию: нет); **Р5** подпись `Save and continue` вместо `Save` (рекомендуем: да); **Р6** после неудачного сохранения оставлять ваши галочки с пометкой `Not saved yet` (рекомендуем: да); **Р7** строка пути `Hotel · What you offer · Answers` над заголовком до аналитики (рекомендуем: да).

---

## 1. Цель и рамки

**Цель.** Владелец отеля за 10 секунд понимает три вещи: что он смотрит (отель, offer, вопрос, ассистент), каков результат (назвали или нет, на каком месте, когда) и что точку можно нажать и прочитать ответ ИИ. На остальных экранах за те же 10 секунд понятно, что делать дальше.

**Не меняем:**
- **Запросы.** Те же `GET /places`, `/offerings`, `/questions`, `/llms`, `GET /analytics_data.json?air_place_id&air_question_id&air_llm_id` и `GET /analytics_data/<id>.json`. Новых вызовов, параметров и полей нет.
- **Когда и где загружается ответ.** `GET /analytics_data/<id>.json` уходит только по клику (или Enter, Space) на точку, ответ показывается во всплывающем окне (`<dialog>`, `showModal`). Наведение и фокус запросов не делают. Всё, что это меняет, вынесено в раздел 12.
- **Расположение.** Колонки «offer, вопросы, ассистент и график», шапка и строки offers остаются на своих местах. Новых экранов нет; в колонке графика добавляются подписи (список в П3), на offers — рубрика над `h1` и ссылка `Back to answers` (раздел 11).
- **Хранение.** В браузере только cookie с JWT. Никакого localStorage или sessionStorage, поэтому подсказки видны всегда.
- **Внешние ресурсы.** Только `/api/air/v1/*` и `/ai-connect/*`. Никаких Google Fonts и CDN, шрифты системные.

**Какие данные есть.** По точке графика: `id`, `created_at` (ISO, UTC, со временем), `mentions_count`, `min_position` (может быть `null`). По ответу, после клика: `mentions[]` (`position`, `context`, `recognized.title/id/category`), `question.text`, `response_text`, `created_at`. Названия отеля, offer, вопроса и ассистента страница уже загрузила.

---

## 2. Иерархия данных

Один порядок чтения на странице и в окне:

| № | Что | Ответ на вопрос | Откуда |
|---|---|---|---|
| 1 | Что это | «Как ИИ называет мой отель» | заголовок страницы |
| 2 | Откуда | отель, что он предлагает (offer) | `/places`, `/offerings` |
| 3 | Какой замер | вопрос, ассистент, когда (дата, время, пояс) | `/questions`, `/llms`, `created_at` |
| 4 | Результат | назван или нет, на каком месте | точки графика |
| 5 | Доказательства | какие отели назвал ИИ, его словами | `mentions[]` |
| 6 | Первоисточник | полный ответ ИИ | `response_text` |

**На странице:** шаги 1–3 задают пункты 2–3. Шаг 4 показывает их ещё раз у графика: вопрос, строка «отель · offer · ассистент (модель)» (П3). Затем фраза-итог (4), график, строка про часовой пояс. Пункты 5–6 открываются по клику на точку.

**В окне:** `About this answer` (2–3) → результат (4) → `Hotels named in this answer (3)` (5) → `Read Claude's full answer` (6). Пункты 2–4 видны сразу при открытии (данные уже есть), 5–6 после ответа сервера.

### Окно на примере владельца

**Было:** `desktop-08-answer-named.png` (строка «дата — ассистент» вместо заголовка, `Your hotel: position 3` строкой 15 px, номер отдельно от названия, метка приклеена к названию).

**Стало** (вид на экране; `░` обозначает фон строки вашего отеля):

```
Answer from Claude                                              Close
─────────────────────────────────────────────────────────────────────
ABOUT THIS ANSWER
Hotel        Hyatt Regency Sochi
You offer    Sea view
Question     “What is best near-the-sea five star hotels in Sochi?”
AI assistant Claude (claude-opus-5-5)
Answered     20 Oct 2026, 15:57 (GMT+3)
─────────────────────────────────────────────────────────────────────
Your hotel was named 3rd
─────────────────────────────────────────────────────────────────────
HOTELS NAMED IN THIS ANSWER (3)

1.  Rodina Grand Hotel & SPA
    │ “Rodina Grand Hotel & SPA - Widely considered Sochi's most
    │  exclusive hotel.”
2.  Swissôtel Resort Sochi Kamelia
    │ “Swissôtel Resort Sochi Kamelia (may be rebranded) - On
    │  Kurortny Prospekt with a private beach.”
░3.  Hyatt Regency Sochi  Your hotel                               ░
░    │ “Hyatt Regency Sochi (may be rebranded) - Near the Sea Port  ░
░    │  and promenade.”                                             ░
─────────────────────────────────────────────────────────────────────
+ Read Claude's full answer
```

**Как текст** (при копировании и для экранного диктора кавычек нет, они рисуются стилями; смысл «это слова ИИ» передают курсив и линия слева):

```
Answer from Claude
Close
About this answer
Hotel
Hyatt Regency Sochi
You offer
Sea view
Question
What is best near-the-sea five star hotels in Sochi?
AI assistant
Claude (claude-opus-5-5)
Answered
20 Oct 2026, 15:57 (GMT+3)
Your hotel was named 3rd
Hotels named in this answer (3)
1. Rodina Grand Hotel & SPA
Rodina Grand Hotel & SPA - Widely considered Sochi's most exclusive hotel.
2. Swissôtel Resort Sochi Kamelia
Swissôtel Resort Sochi Kamelia (may be rebranded) - On Kurortny Prospekt with a private beach.
3. Hyatt Regency Sochi — Your hotel
Hyatt Regency Sochi (may be rebranded) - Near the Sea Port and promenade.
Read Claude's full answer
```

Необязательная строка: если результат `named, not ranked`, сразу после `Your hotel was named, not ranked` идёт `Claude mentioned your hotel but didn't give it a place in a list.` (О2). В примере её нет.

`GMT+3` для примера: это часовой пояс браузера зрителя. `Sea view` это offer, к которому относится вопрос на стейджинге.

---

## 3. Что сейчас мешает

1. **Непонятно, что точку можно нажать.** Подсказка последняя, серая, 13 px, под ключом, и на компьютере говорит «Tap». `desktop-07-analytics.png`, `15.jpg`. → П4, Г1
2. **На оси нет времени.** Только дата: замер в 07:00 и в 20:00 выглядит одинаково, два замера за день теряют подпись. `15.jpg`. → Г2
3. **У графика нет «паспорта».** Вопрос стоит голой курсивной строкой, отель, offer и ассистент рядом не названы, нет итога. `desktop-07`. → П3
4. **Линия спускается в полосу «No position» (будет `Not ranked`).** Читается как «упали ниже 10-го места». → Г3
5. **В окне нет блока «что это и откуда».** Строка «дата — ассистент» стоит без подписи рядом с Close и выглядит как бессмысленный заголовок. Отель и offer не показаны. `desktop-08`, текст владельца. → О2
6. **Результат мелкий.** «Your hotel: position 3» набран строкой 15 px. → О2
7. **Строки списка неверно читаются как текст.** «1.» отдельно от названия, метка приклеена («Hyatt Regency SochiYour hotel»), цитата повторяет название и не помечена как слова ИИ. → О3
8. **Шаги не видны, вид устаревший.** Колонки без номеров, двойные линии, жирный Georgia везде, рамка фокуса после клика мышью. `desktop-07`, `phone-07`. → П1, С1, С2
9. **Остальные экраны не ведут дальше.** Вход без шапки и с кнопкой в полуметре от текста, старт без подсказки, пустой список offers просит «отметить», ошибка Save не говорит, что не сохранилось, 404 без объяснения. `desktop-01…06`, `desktop-14`. → раздел 11

---

# Для разработчика (разделы 4–11, 14)

Нумерация: П страница, Г график, О окно, С стиль, Э другие экраны.

## 4. Страница аналитики

**Десктоп (≥960 px), колонки 220 | 280 | 1fr, как сейчас:**

```
AI check                                                  Back to start   Sign out
──────────────────────────────────────────────────────────────────────────────────
How AI names your hotel                            HOTEL [ Hyatt Regency Sochi ▾ ]
Choose something you offer, a question and an AI assistant. Each dot on the
chart is one answer: the higher the dot, the higher the assistant ranked your hotel.

1  WHAT YOU OFFER   2  QUESTIONS             3  AI ASSISTANT
────────────────    ────────────────────     ChatGPT · gpt-4o   Claude · claude-opus-5-5
▌Sea view           ▌What is best near-the-  ────────────────
 Dog-friendly        sea five star hotels…   ──────────────────────────────────────
                     What is hotels with     4  ANSWERS OVER TIME
Edit what you offer  best sea views…         “What is best near-the-sea five star
                                              hotels in Sochi?”
                                             Hyatt Regency Sochi · Sea view ·
                                             ChatGPT (gpt-4o)

                                             ChatGPT named Hyatt Regency Sochi in
                                             3 of its 4 answers to this question.
                                             Latest answer (20 Oct, 15:57): named
                                             3rd. Previous answer (17 Oct, 09:12):
                                             named 1st.

                                             ● Named  ○ Not named │ ◉ Click any dot to read the answer
                                             [ график, раздел 5 ]
                                             ──────────────────────────────────────
                                             Times are in your time zone (GMT+3).
```

**Телефон (<480 px), одна колонка, порядок тот же:**

```
AI check    Back to start  Sign out
────────────────────────────────
How AI names your hotel
HOTEL
[ Hyatt Regency Sochi ▾ ]
Choose something you offer, a
question and an AI assistant. Each
dot on the chart is one answer: the
higher the dot, the higher the
assistant ranked your hotel.

1  WHAT YOU OFFER
▌Sea view
 Dog-friendly
Edit what you offer

2  QUESTIONS
▌What is best near-the-sea five
 star hotels in Sochi?
 What is hotels with best sea
 views in Sochi?

3  AI ASSISTANT
ChatGPT · gpt-4o   Claude · claude-opus-5-5
────────────────
4  ANSWERS OVER TIME
“What is best near-the-sea five
 star hotels in Sochi?”
Hyatt Regency Sochi · Sea view ·
ChatGPT (gpt-4o)

ChatGPT named Hyatt Regency Sochi
in 3 of its 4 answers to this
question. Latest answer (20 Oct,
15:57): named 3rd. Previous answer
(17 Oct, 09:12): named 1st.

● Named  ○ Not named
◉ Tap any dot to read the answer
[ график ]
Times are in your time zone (GMT+3).
```

Шапка на всех ширинах: `AI check · Back to start · Sign out` (`shell({deep:true})`, app.js:125). У select остаётся подпись `HOTEL` (`span.switch-label`, app.js:569), при одном отеле вместо select — `p.hotel-name`. `…` в макете десктопа условное: вопросы переносятся целиком (`.switch{overflow-wrap:anywhere}`, styles.css:253). Выбор отеля — как в текущем коде.

**П1. Шаги 1–4 и строка вступления.**
- Сделать: номера CSS-счётчиком, текст `h2` не трогать. `.analytics{counter-reset:step}`; `.step::before{counter-increment:step; content: counter(step) "\2003"; font: 600 12px var(--sans); font-variant-numeric: tabular-nums}`, следующей строкой `content: counter(step) "\2003" / "Step " counter(step) ", ";` (браузер без alt-синтаксиса отбрасывает только её). Класс `step` у трёх `h2.col-title` и у нового `h3.chart-title`. На экране `1  WHAT YOU OFFER` … `4  ANSWERS OVER TIME`, диктор читает «Step 1, What you offer».
- Под `h1` строка `p.analytics-intro`, sans 15/22, `--ink-2`, max-width 640 px: `Choose something you offer, a question and an AI assistant. Each dot on the chart is one answer: the higher the dot, the higher the assistant ranked your hotel.` Текст переносится, не обрезается на 375 px. Заголовка оси нет: эта фраза объясняет высоту точки. Не писать «below» (на десктопе график справа) и «the earlier the AI named» («earlier» прочтут как «левее»).
- `aria-labelledby` на свой `h2` ставить на `section.col`; `role="group"` на `ul.switch-list` не ставить (снимает семантику списка).
- Не делать: стрелки, соединители, подзаголовки под колонками.

**П2. Шапка (только стиль, раскладка прежняя).** Высота 56 px, снизу одна линия 1 px `--rule`. Выбор отеля остаётся справа от `h1`, как в `desktop-07`. Select: высота 40 px, рамка 1 px `--field-border`, radius 2px, фон `--surface`, sans 15, max-width 360 px, фокус 2 px `--ink`. Классы `.analytics-head .hotel-name` и `.analytics-head select` сохраняются.

**П3. Блок графика.** Разметка `.col-chart`:

```
div.llm-bar                                   шаг 3, как сейчас
h3#chart-title.chart-title.step               "Answers over time", виден всегда
p#chart-summary.sr-only                       aria-live="polite" aria-atomic="true", есть всегда
div.chart-area
  p.chart-question                            если есть sel.question
  p.chart-context                             если есть sel.question и sel.llm
  p#chart-standfirst.chart-standfirst         если есть точки
  div.chart-key  (p.legend + p#chart-hint)    если есть точки, см. П4
  svg                                         раздел 5
  p.chart-source                              если есть точки (строка про пояс)
```

- `h3.chart-title` стиль как у `.col-title`, но класс `col-title` не ставить (на нём держится `analytics.test.js:48`).
- `p.chart-question` (класс сохраняем): serif 400 20/28 (телефон 18/26), не курсив, `text-wrap: balance`. Кавычки через `::before`/`::after` (`“` `”`), `textContent` равен тексту вопроса.
- **Имя ассистента, одно правило.** `productName(llm)` = `PROVIDERS[provider] || provider || T.assistant` (`AI assistant`); provider как пришёл, без правила «с заглавной». `assistantText(llm)` = `${productName} (${model})`, без модели просто `${productName}`. Используется во вкладке (через `llmLabel`, там разделитель ` · `), паспорте, фразе-итоге, `Answer from …`, `Read …'s full answer`, `noData`, `notRankedNote`. Юнит-кейсы: `openai`, `mistral`, `''`, `null`, без модели.
- `p.chart-context`, sans 13/18, `--ink-2`: `${place.title} · ${offering.title} · ${assistantText(llm)}`, например `Hyatt Regency Sochi · Sea view · ChatGPT (gpt-4o)`; средняя точка только между пунктами. Тот же порядок, что в `About this answer` окна. Строка сознательно повторяет шапку и вкладку: на телефоне они уже за верхом экрана, а у графика должен быть свой паспорт. Вкладка ассистента остаётся в одну строку (С2).
- **Сборка «harmony» (21 Oct 2026):** видимый `p.chart-standfirst` (sans 16/24, отступ сверху 16) строится из `findingPieces()` и содержит только «k из n»: `${A} named ${hotel} in ${k} of its ${n} answers to this question.` / `… in all ${n} of its answers …` / `${A} did not name ${hotel} in any of its ${n} answers to this question.` / n=1 `${A} has answered this question once so far.` (жирным `k of its n`, `all n`, `any of its n`, `once`). Шаблоны ниже (`standfirstPieces`) остаются целиком и теперь идут только в `#chart-summary`. Ритм блока: 4 px внутри уровня, 16 между уровнями, 24 перед ключом, 8 внутри группы «ключ, график, строка пояса»; у `.chart-source` нет линии сверху.
- `p.chart-standfirst`, sans 15/22, `--ink`, max-width 60ch. Счёт (`3 of its 4`) и результаты в `<strong>` (вес 600, кегль тот же). Шаблоны, где `${A}` = `productName(llm)`, `k` = число названных (правило «назван» = `min_position ≥ 1 || mentions_count > 0`), `${res}` = `resultShort(latest)` (Г4):
  - n>1, 0<k<n: `${A} named ${hotel} in ${k} of its ${n} answers to this question. Latest answer (${when}): ${res}. Previous answer (${whenPrev}): ${resPrev}.`
  - n>1, k=n: `${A} named ${hotel} in all ${n} of its answers to this question. Latest answer (${when}): ${res}. Previous answer (${whenPrev}): ${resPrev}.`
  - n>1, k=0: `${A} did not name ${hotel} in any of its ${n} answers to this question. Latest answer: ${when}.` Фразы о предыдущем ответе нет.
  - n=1: `${A} has given one answer to this question so far (${when}): ${res}. Each new answer adds a dot.`
  - Отдельных веток для n=2 (`both`, `either`) нет: `in 2 of its 2 answers` / `in any of its 2 answers`.
  - `${when}` = `fmtWhen(latest.created_at)`, `${whenPrev}` = `fmtWhen(prev.created_at)`; `latest` и `prev` по порядку Г1 (`created_at`, затем `id`), `${resPrev}` = `resultShort(prev)`. Год только если он не текущий (`28 Dec 2025, 10:00`), иначе `20 Oct, 15:57`. Месяцы как отдаёт платформа en-GB (`Sept`), вручную не форматировать.
  - «answers to this question» обязательно: у одного offer несколько вопросов.
- `p#chart-summary` дублирует для диктора фразу-итог или текст уведомления (П5). Во время загрузки пуст: объявляет только `.loading-line[role=status]`, иначе два live-региона скажут одно и то же. `aria-live` с `.chart-area` снять.
- `p.chart-source` (класс сохраняем), sans 12/18, `--ink-2`, сверху линия 1 px `--hairline`, padding-top 6px. Одна фраза: `Times are in your time zone (${zone}).`; `zoneName()` не получен → `Times are your local time.` Ассистент, n и диапазон дат здесь не повторяются: они видны на вкладке, оси и во фразе-итоге; пояс каждой точки остаётся в `aria-label` (Г4).
- `p.chart-caption` удалить.
- **Бюджет высоты.** `.col-chart` при одной строке вопроса ≤ 700 px (llm-bar 44, шаг 30, вопрос 28–56, строка паспорта 18, итог 66, ключ 28, SVG 330, строка пояса 24). Sticky у `.col-chart` (styles.css:368) включать только при `@media (min-width:960px) and (min-height:820px)`, иначе колонка статична и прокручивается страница.
- Не делать: ячейки с цифрами (`LATEST ANSWER | NAMED IN | BEST POSITION`), лучшее место отдельной цифрой (оно видно как самая высокая точка), средние, стрелки роста и падения, варианты строки пояса под «один день», «разные годы», «n=1», «BST/GMT».

**П4. Ключ и подсказка.** Главная жалоба владельца.
- Разметка: `div.chart-key` сразу над SVG, внутри `p.legend` и `p#chart-hint.chart-hint` (класс `chart-hint` сохранить, на нём `resize.test.js`).
- Ключ: sans 13/18 `--ink-2`, `● Named  ○ Not named` (точки `legend-dot`, цвета как у точек графика, Г1). Третьего пункта нет: полоса `Not ranked` подписана сама.
- Подсказка: sans 500 14/20 `--ink` (не серая). Перед текстом inline-SVG 16×16, `aria-hidden="true"`: точка r 5 `--ink` и кольцо r 7.5, 1 px, как у последней точки. Текст выбирается один раз при отрисовке: `matchMedia('(hover: hover) and (pointer: fine)').matches` → `Click any dot to read the answer`, иначе `Tap any dot to read the answer`.
- ≥480 px: одна строка, flex, gap 24 px, перед подсказкой вертикальная линия 1 px `--hairline` (border-left, padding-left 24 px). <480 px: ключ первой строкой, подсказка второй, без линии.
- `aria-describedby="chart-hint"` на точки не ставить: диктор прочёл бы подсказку после каждой из n точек, а `role="button"` уже говорит, что элемент нажимается. SVG описан через `chart-standfirst` (Г5).

**П5. Пустые состояния, загрузка, ошибки.** Что видно в `.col-chart` (шаг 4 `h3` есть всегда):

| Состояние | Внутри `.chart-area` |
|---|---|
| нет offer | уведомление `Nothing to show yet. Start by adding what your hotel offers.` (колонка 1: `Nothing added yet` и кнопка `Add what you offer`) |
| у offer нет вопросов | уведомление `No questions for “${offering}” yet`; при `placeOfferings.length > 1` вторая строка `Choose something else you offer.`; в колонке 2 коротко `No questions yet` |
| нет ассистентов (`noModels`) | уведомление `noModels` (текст прежний) |
| загрузка | вопрос, строка паспорта, `p.skeleton.loading-line` с текстом `Loading answers…` (sans 13 `--ink-2`, `role="status"`); `#chart-summary` пуст |
| ответов нет | вопрос, строка паспорта, уведомление `${Product} hasn't answered this question yet. Try ${others} or another question.` |
| ошибка | вопрос, строка паспорта, уведомление `Couldn't load the answers` и кнопка `Try again`; при `ApiError.status === 0` вторая строка `Check your internet connection.` |

`${others}` = продукты остальных активных ассистентов из уже загруженного `/llms`, через запятую и `or` (`A, B or C`). Других нет → `${Product} hasn't answered this question yet. Try another question.` Не писать «Answers will appear here once…», «We ask AI assistants…», «to see answers here»: создания вопросов и расписания в контракте нет, это было бы обещание (вопрос к бэкенду в разделе 13; вернуть обещание можно решением в разделе 12).

Класс `skeleton` на строке загрузки нужен тестам (`ui.js:166, :183` ждут его исчезновения); styles.css: `.loading-line.skeleton{display:block;margin:12px 0 0}`, иначе `.skeleton` тянет `display:grid` (styles.css:350). Полосы-скелеты на графике и в окне не делать. Текст уведомления дублируется в `#chart-summary`.

---

## 5. График

**Схема (несколько точек):**

```
                                             Latest · named 5th
               ●                                                   1st
             ╱   ╲
           ╱       ╲
  ●──────╱           ●                                ◎            5th
                                                    ╱
                                                  ╱
                                                ●                  10th

  ┌ Not ranked ────────────────○──────────────────────────────────┐
  └───────────────────────────────────────────────────────────────┘
  8 Sept                    29 Sept                     20 Oct
  07:29                     14:02                       15:57
```

Ключ к схеме: `●` назван, `○` не назван, `◎` последняя точка (кольцо). Линия рвётся у точки без места.

**Одна точка:** точка с кольцом и меткой без `Latest` (`Named 1st` / `Named, not ranked` / `Not named`), под ней `19 Oct 2026` / `19:07`, фраза-итог для n=1, линии нет.

**Г1. Точки видимо нажимаются.** Три состояния, одна статичная метка.
- Обычная: r 7 (было 6), зона касания r 22 без изменений. Верхний отступ области 16 → 32 px (сборка «harmony»: 40 px, сверху отдельный ряд для метки).
- Последняя: класс `pt-latest`, постоянное кольцо r 12, 1 px `--ink`.
- Активная: только CSS, `g.pt:hover .dot, g.pt:focus-visible .dot{r:9}` и сплошное кольцо r 12, 2 px `--ink` (на последней точке заменяет её кольцо). JS-класса `.pt-active` и слежения за курсором нет.
- Цвета: назван (с местом или без) — заливка `--accent`; не назван — заливка `--paper`, обводка `--ink-2` 2 px; линия `--accent` 1.5 px; кольца `--ink`. Ключ П4 теми же знаками.
- **Одна метка** `<g class="callout" aria-hidden="true">`, всегда у последней точки: `Latest · named 3rd` (`Latest · named, not ranked`, `Latest · not named`); при n=1 без `Latest` и с заглавной (`Named 3rd`). Sans 600 12 `--ink`, обводка цвета бумаги (`paint-order: stroke; stroke: var(--paper); stroke-width: 4px`), на 16 px выше точки (под точкой, если `cy < 44`). Горизонталь своя, не через `anchor()` подписей оси: `text-anchor: start`, ширина `w` через `getComputedTextLength()` (запасная оценка `6.6 · len`), `x = clamp(cx − w/2, 8, W − 8 − w)`. **Сборка «harmony»:** метка стоит в своём ряду над областью (базовая линия y 13), `text-anchor: end`, правый край на правом краю кольца последней точки (`x = max(cx + 12, 7 · len)`), от неё вниз к кольцу волосяная линия `line.leader` (`--hairline-strong`, y 20 → cy − 15). Замер ширины и выбор «над/под» убраны. CSS `g.callout{pointer-events:none}`, иначе метка перекроет зону соседней точки.
- `<title>` у точки остаётся, текст тот же, что `aria-label` (одна функция, Г4): мышь получает дату и результат нативной подсказкой без кода. `data-id=point.id` на `g.pt`.
- **Порядок и соседние точки.** Сортировка по `(created_at, id)`: `latest` — последняя, `prev` — перед ней (в образце контракта ids 6 и 7 имеют одинаковый `created_at`). Разведение: существующий код групп (app.js:691-703) остаётся, но ключ равенства `${Math.round(cx)}:${Math.round(cy)}` заменяется порогом: точки идут по cx, точка входит в текущую группу, если `|Δcx| < 18 && |Δcy| < 18` к предыдущей по cx. Группа раскладывается по времени вокруг своего центра с шагом `min(18, ширина области/(m−1))`, в пределах plotLeft/plotRight. **Сборка «harmony»:** правило одномерное, `|Δcx| < 26`, шаг 26, точки двигаются только по горизонтали; последняя всегда крайняя справа. Если все точки с шагом 26 не помещаются (больше ~10 на телефоне, ~19 на десктопе), они идут равномерно по порядку времени, последняя на 26 px правее остальных. Линия (Г3) идёт по новым cx.
- Не делать: пульсацию, свечение, анимацию, состояние «прочитано», метку у активной точки, изменение радиусов от плотности (исключение сборки «harmony»: в плотном режиме выше точки уменьшаются, чтобы не касаться друг друга). `prefers-reduced-motion: reduce` отключает переходы.
- Запрет: наведение и фокус не делают запросов. `GET /analytics_data/<id>.json` только по click, Enter или Space.

**Г2. Время на оси.**
- Общий форматтер `fmtWhen(iso,{year})` = `toLocaleString('en-GB',{day:'numeric',month:'short',year?:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})`. Дня недели нет. Используется во фразе-итоге, `Answered` окна и `aria-label`.
- Пояс: `zoneName(iso)` = `Intl.DateTimeFormat('en-GB',{timeZoneName:'short'}).formatToParts(new Date(iso)).find(p=>p.type==='timeZoneName')?.value` (`GMT+3`, `BST`). Не получен → `your local time` (под графиком `Times are your local time.`, П3). Время в поясе браузера, пояс назван под графиком, в окне и в `aria-label`. Пояса отеля в контракте нет.
- Ось X: шкала времени и подписи у первой, средней и последней точки остаются. Подпись = один `<text class="axis">` с двумя `tspan` на одном x: дата `8 Sept` (12 px `--ink-2`) и под ней время `07:29` (12 px tabular, `dy 14`).
- Нижний отступ 56 → 70 px (H 316 → 330 на десктопе, 276 → 290 при ≤479 px).
- **Сборка «harmony»:** первая подпись начинается у левого края кольца первой точки (`start`), последняя кончается у правого края кольца последней (`end`), средняя по центру; коробка подписи оценивается как 7 px на символ более длинной строки, подпись ближе 12 px к уже принятой не выводится (первой отпадает средняя).
- Дубли отсеиваются по строке «дата время» с прежним порогом 64 px, где «предыдущая подпись» значит соседняя по x, а не по порядку обхода [0, last, mid]. Если дата совпадает с датой соседней слева подписи, `tspan` с датой не выводится. Если все точки в один местный день, на оси только время; дата видна во фразе-итоге (`Latest answer (20 Oct, 15:57)`).

**Г3. Честный показ пропусков.**
- Линия: отдельная ломаная для каждой серии подряд идущих точек с местом. Точки в полосе линией не соединяются, одна точка с местом линии не даёт. `--accent`, 1.5 px, `stroke-linejoin: round`, под точками.
- Полоса: прямоугольник `--tint` высотой 28 px на всю ширину, над ней зазор ≥14 px. Пунктир и «–» убрать. Подпись `Not ranked` внутри полосы, 6 px от левого края, sans 12 `--ink-2`, без капители. **Сборка «harmony»:** полоса на всю ширину, подпись `Not ranked` в правом поле (там же `1st/5th/10th`) двумя строками, куда точки не заходят; линии сетки кончаются на `W − 56`.
- Подписи Y справа `1st`, `5th`, `10th` через `ord()`: `th`, если `n%100` ∈ {11,12,13}, иначе `{1:'st',2:'nd',3:'rd'}[n%10] || 'th'`. Юнит-кейсы: 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, 22nd, 23rd, 101st, 111th, 112th, 113th. Правый отступ 40 → 48 px. Заголовка оси `Position` нет. Шаги делений прежние.

**Г4. Один словарь результата.** `resultShort(point)`: есть место → `named ${ord(pos)}`; `mentions_count>0` → `named, not ranked`; иначе `not named`. В окне `Your hotel was ` + `resultShort` (О2), в метке при n=1 с заглавной. Одни и те же слова в ключе, метке, фразе-итоге, окне, `<title>` и `aria-label`. Слово «position» в текстах интерфейса не встречается.
- `aria-label` точки (и её `<title>`): `Answer ${i} of ${n}, ${fmtWhen(iso,{year:true})} (${zone}): ${status}`, например `Answer 3 of 7, 20 Oct 2026, 15:57 (GMT+3): named 3rd`. У последней: `Answer 7 of 7 (latest), …: named 3rd`. Статус всегда после последнего `: `.
- Убрать `statusPosition` («position N»), строку с префиксом `yourHotel`, `axisCaption` и `T.position` (единственное место, `aria-label` SVG, заменяет `aria-labelledby` в Г5).

**Г5. Доступность графика.** SVG: `role="group"` вместо `role="img"`, `aria-labelledby="chart-title"`, `aria-describedby="chart-standfirst"`. Сетка, подписи осей, полоса и метка `g.callout` с `aria-hidden="true"`, слой `.hits` скрыт. `tabindex=0` у каждой точки. Клавиши: ArrowRight/ArrowDown следующая по времени, ArrowLeft/ArrowUp предыдущая, Home/End первая/последняя (`preventDefault`, `focus({preventScroll:true})`).

---

## 6. Всплывающее окно

**О1. Где какие данные.**

| Где | Что видно | Когда | Запрос |
|---|---|---|---|
| Фраза-итог (П3) | k из n, результат последнего и предыдущего ответа с датой и временем | сразу | нет, из точек |
| Метка и подсказка точки (Г1) | `Latest · named 3rd` у последней; у любой точки нативный `<title>` с датой и результатом | сразу / наведение | нет |
| Окно: About и результат (О2) | отель, offer, вопрос, ассистент, когда, `Your hotel was named 3rd` | сразу при открытии | нет |
| Окно: список и полный ответ (О2, О3) | отели с цитатами, полный ответ | после ответа | `GET /analytics_data/<id>.json` по клику |

Владелец видит данные сразу, а ответ ИИ по-прежнему загружается по клику и в окне, как требует контракт.

**Снимок выбора.** `openAnswer(point, {llm, place, offering, question})`. В `loadChart` рядом с `const llm = sel.llm, place = sel.place` (app.js:627) снимать `offering = sel.offering, question = sel.question` и передавать их, а не `sel.*`: `sel` меняется на месте при `resolve()`, и окно иначе может подписать ответ чужим offer или вопросом.

**О2. Окно как подписанная запись.**
- **Шапка** (липкая, min-height 52 px, padding 0 24px, снизу одна линия 1 px `--hairline`). Слева `h2#answer-title`, sans 600 15/1.3, `Answer from ${productName(llm)}`. Справа текстовая кнопка `Close`, не меньше 48×44 px, без рамки, подчёркивание при наведении. У `dialog` `aria-labelledby="answer-title"` вместо `aria-label`.
- **About this answer.** Подпись раздела `p.answer-label`, sans 600 12/16 uppercase .06em `--ink-2`. `<dl class="answer-meta">`: `grid-template-columns: 112px 1fr` (≤479 px: `84px 1fr`), gap 8px 16px, padding 12px 0 16px, снизу линия 1 px. `dt` sans 13/22 `--ink-2`, все `dd` sans 15/22 `--ink`, margin 0. Строки:
  - `Hotel` → `place.title`
  - `You offer` → `offering.title`
  - `Question` → `span.q`, serif 400 17/24, кавычки через `::before`/`::after`. Сначала `question.text` из снимка, после ответа `r.question.text`, если не пустой.
  - `AI assistant` → `assistantText(llm)` (П3), например `Claude (claude-opus-5-5)`. Подпись совпадает с шагом 3 и помещается в колонку 84 px.
  - `Answered` → `${fmtWhen(r.created_at ?? point.created_at,{year:true})} (${zone})`, например `20 Oct 2026, 15:57 (GMT+3)`. `created_at` — время записи ответа ассистента, другого времени в контракте нет, поэтому `Answered`.
  - Строка с пустым значением не выводится.
- **Результат.** `p.dialog-ours` (класс сохраняем), sans 600 22/28, tabular lining, `--ink`, padding 16px 0, снизу линия 1 px. Текст один раз из точки: `Your hotel was ` + `resultShort(point)` → `Your hotel was named 3rd`, `Your hotel was named, not ranked` или `Your hotel was not named`. После ответа сервера не меняется. Подписи раздела нет. Если `resultShort(point) === 'named, not ranked'`, под `.dialog-ours` строка `p.not-ranked-note` sans 13/18 `--ink-2`: `${Product} mentioned your hotel but didn't give it a place in a list.` Больше нигде это не поясняется.
- **Hotels named in this answer.** `h3` в стиле подписи раздела, текст `Hotels named in this answer` и `span.count` ` (3)`, где 3 = число строк `mentions[]`. При 0 строк счётчика нет, под заголовком `No hotels named in this answer`. Заметки «In the order … gave them» нет: заголовок, нумерация и `Your hotel was named 3rd` уже говорят, что порядок — ответа ИИ. Строки в О3.
- **Полный ответ.** `details.full-answer`, закрыт. `summary` `Read ${Product}'s full answer`, `display:block`, min-height 48 px, padding 12px 0 12px 24px, сверху линия 1 px, маркер `+`/`−` средствами CSS (не absolute). Открытый: serif 16/26, max-width 64ch, слева линия 2 px `--hairline`, padding-left 16px. Нет текста → `The full answer isn't available`.
- **Загрузка:** на месте списка и полного ответа `p.skeleton.loading-line` `Loading the answer…` (класс `skeleton` нужен `ui.js:219`), у тела окна `aria-busy="true"`.
- **Ошибка:** на месте списка `Couldn't load this answer` и кнопка `Try again` (при `status 0` вторая строка `Check your internet connection.`). About и результат остаются.
- Не делать: ссылку `See it in the list`, варианты `The only hotel named`, `Named 3rd of N`, подпись `Result`, хвост `answer i of n · latest`, переименование `named, not ranked`.

**О3. Строки списка.**
- `ol.mentions role="list"`, `li` без сетки, padding 12px 0, снизу линия 1 px.
- Разметка строки:
  ```html
  <li class="ours">
    <p class="mention-title"><span class="mention-pos">3.</span> <span class="mention-name">Hyatt Regency Sochi<span class="sr-only"> — </span><span class="tag">Your hotel</span></span></p>
    <blockquote class="mention-context">Hyatt Regency Sochi (may be rebranded) - Near the Sea Port and promenade.</blockquote>
  </li>
  ```
- `p.mention-title{display:grid;grid-template-columns:32px 1fr;column-gap:12px}`, sans 600 16/22 tabular. `.mention-pos` `--ink-2`. Места нет → `<span class="mention-pos" aria-hidden="true">–</span><span class="sr-only">Not ranked. </span>`. `textContent` нашей строки: `3. Hyatt Regency Sochi — Your hotel`.
- `blockquote.mention-context`: margin 6px 0 0 44px, padding-left 12px, слева линия 2 px `--hairline`, serif italic 15/23 `--ink-2`, max-width 62ch. Кавычки через `::before`/`::after`, `textContent` равен `m.context`. Цитата дословно.
- Наша строка: фон `--accent-tint` (монохром: `--tint`), padding 12px, margin 0 -12px. Метка `.tag` `Your hotel`: sans 600 12/16 `--accent`, без рамки и капители, margin-left 8px. Строка на своём месте по порядку.
- `.sr-only` (добавить в styles.css): `position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0`. Не `display:none`, иначе разделитель пропадёт для диктора.

**О4. Механика окна.**
- Десктоп: ширина `min(640px, 100% - 32px)`, max-height `min(88dvh, 920px)` (запасной `85vh`), фон `--surface`, рамка 1 px `--hairline-strong`, radius 2px, тень `0 8px 24px rgba(20,20,19,.10)`, поля тела 0 24px 32px, подложка `rgba(20,20,19,.40)`. Прокручивается сам `dialog` (`overflow-y:auto`, `overscroll-behavior:contain`), `.dialog-body` без своей прокрутки; шапка липкая внутри `dialog`.
- <600 px: лист во весь экран, ширина 100%, высота `100dvh`, margin 0, radius 0, без рамки и тени. Шапка `padding-top: env(safe-area-inset-top)`, бока 16 px, тело `padding-bottom: calc(24px + env(safe-area-inset-bottom))`.
- Прокрутку страницы через `overflow:hidden` на `html` не блокировать: смена ширины скроллбара перерисует график, и точка для возврата фокуса пропадёт.
- После `showModal`: `dialog.tabIndex=-1; dialog.focus({preventScroll:true})`. При закрытии, если фокус на `body`, вернуть на `g.pt[data-id=<id>]`.

---

## 7. Визуальный стиль

**С1. Токены и шрифты.** Спокойно, точно, просторно. Без градиентов, свечения, стекла, эмодзи, неона.

| Токен | Значение | Где |
|---|---|---|
| `--paper` | `#FAF9F6` | фон `body` |
| `--surface` | `#FFFFFF` | окно, поля, select |
| `--ink` | `#141413` | основной текст, основная кнопка |
| `--ink-2` | `#4D4B46` | подписи, цитаты (8.3:1 на paper, 8.7 на surface, 7.6 на tint, 7.4 на accent-tint) |
| `--ink-3` | `#72706B` | только неактивные элементы |
| `--rule` | `#141413` | линия под шапкой |
| `--hairline` | `#E6E3DC` | разделители |
| `--hairline-strong` | `#CFCAC0` | рамка окна |
| `--field-border` | `#8A857B` | рамки полей и select (3.7:1 на белом, WCAG 1.4.11) |
| `--tint` | `#F1EFE9` | выбранный переключатель, наведение, полоса, уведомления |
| `--accent` | `#0E6B66` | **только «ваш отель»**: линия и точки, метка `Your hotel` (5.4:1 на accent-tint) |
| `--accent-tint` | `#E4EFEC` | фон нашей строки в окне |
| `--error` | `#A3161A` | ошибки |
| `--radius` | ≤ 2px | всё |
| `--tap` | 44px (48px при `pointer: coarse`) | зоны нажатия |

- **Шрифты.** `--serif: Georgia,'Times New Roman',Times,serif`, `--sans: system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif`. Ноль байт, ноль запросов. Serif только для слов: `h1`, вопросы, текст ИИ (цитаты, полный ответ). Всё остальное, включая все числа, sans с `font-variant-numeric: tabular-nums lining-nums`.
- **Шкала.** `h1` serif 400 34/40 (28/34 при <480 px); вопрос на странице serif 400 20/28 (18/26); вопрос в окне serif 17/24; результат в окне sans 600 22/28, единственный крупный элемент окна; основной текст sans 15/22 (было serif 17); подписи разделов sans 600 12/16 uppercase .06em `--ink-2` (шаги 1–4, рубрика над `h1` на offers и два раздела окна); сноски 12–13 px. Минимум 12 px.
- Отступы кратны 4 px. `body` явный фон `--paper`, `color-scheme: light`.
- Обе двойные линии 3 px убрать: под шапкой 1 px `--rule`, в шапке окна 1 px `--hairline`.
- Кнопки: основная фон `--ink`, sans 600 15/20, наведение `#2E2D2A`, неактивная фон `--tint` и текст `--ink-3`. Ссылки подчёркнуты 1 px с отступом 3 px.
- Уведомления: sans 15/22 `--ink` на `--tint`, поля 16px 20px, без курсива. Ошибка с линией 3 px `--error` слева.
- Placeholder не светлее `#767676`. Глобальное `prefers-reduced-motion: reduce`.
- Футер: `.footer{position:sticky}` остаётся на старте и offers (длинный список, Save и счётчик должны быть видны); на входе и в форме нового отеля статичный: `.main-center .footer, .form .footer{position:static;margin-top:24px}`.

**С2. Переключатели, вкладки, фокус, докрутка.**
- `.switch`: sans 400 15/22, padding 12px 12px 12px 16px, min-height `var(--tap)`, прозрачная линия 3 px слева, снизу 1 px. Наведение `--tint`. Выбранный: `--tint`, линия слева `--ink`, вес 600. `:focus-visible`: outline 2px `--ink`, offset -2px.
- Вкладки ассистентов: одна строка, `textContent` прежний (`ChatGPT · gpt-4o`, `llmLabel`, app.js:173; его сравнивают `analytics.test.js:15`, `mutants.test.js:269`, `flow.test.js:77`, `quality.test.js:138`). Стиль sans 600 15/20, `--ink` у выбранной, `--ink-2` у остальных, модель отдельной строкой не выделять. У выбранной подчёркивание 2 px.
- **Смена вопроса или ассистента без перерисовки.** В `choose(key, value)` при `key === 'question' | 'llm'` не вызывать `show()`: `resolve({...ids(), [key]: value})`, обновить на месте `aria-pressed` у кнопок списка вопросов и вкладок, `history.replaceState(null, '', paths.analytics(ids()))`, затем `loadChart()`. Фокус остаётся на нажатой кнопке сам, рамки после мыши нет (`:focus-visible` её не рисует), прокрутка не прыгает. Полная перерисовка `show()` только при смене отеля или offer; там возврат фокуса по `data-focus` остаётся как сейчас (app.js:556, 604). Никакой модальности ввода, `data-pointer` и восстановления `scrollY` не нужно. В браузере ничего не хранится.
- **Телефон: шаг 3 и график в поле зрения.** При ширине <960 px после касания вопроса или вкладки (в `onclick` условие `e.detail > 0`: Enter/Space на кнопке и программный `.click()` дают `detail === 0`), если верх `#chart-title` ниже низа окна: `document.getElementById('assistant-title').scrollIntoView({block:'start', behavior: reduced-motion ? 'auto' : 'smooth'})`, у `#assistant-title` `scroll-margin-top: 8px`. Цель — шаг 3, а не `#chart-title`: иначе вкладки ассистентов уходят за верх экрана, а сравнить ChatGPT и Claude по одному вопросу — основной сценарий. Не прокручивать после смены offer и с клавиатуры.

---

## 8. Тексты интерфейса

**Правила словаря и пунктуации.**
- Слова «offer», «offering», «option» как существительное в интерфейсе не используем: `what you offer`, `something you offer` или название пункта (`Sea view`). Тексты `h2` не меняются.
- Связный текст (вступление, фраза-итог, строка пояса, подсказки и уведомления из нескольких фраз) заканчивается точкой. Однофразовые заголовки, подписи, кнопки, уведомления, ошибки и подсказка у графика без точки. Многоточие только `…`. В системных сообщениях сокращения (`hasn't`, `Couldn't`), во фразах с данными полные формы (`did not name`).
- Ничего не обещаем: ни «we ask AI assistants», ни «answers will appear». Создание вопросов и расписание замеров в контракте не описаны.

| Где (ключ в `texts.js`) | Было | Стало | Пункт |
|---|---|---|---|
| вступление (`analyticsIntro`) | — | `Choose something you offer, a question and an AI assistant. Each dot on the chart is one answer: the higher the dot, the higher the assistant ranked your hotel.` | П1 |
| шаг 4 (`chartTitle`) | — | `Answers over time` | П3 |
| строка паспорта (`chartContext`) | — | `${hotel} · ${offering} · ${assistantText}`, `assistantText` = `${productName} (${model})` | П3 |
| `assistant` | `AI assistant` | без изменений; запасное имя в `productName(llm)` при пустом provider | П3 |
| фраза-итог (`chartStandfirst*`) | — | шаблоны в П3 (0<k<n, k=n, k=0, n=1), все с `answers to this question` | П3 |
| строка пояса (`chartZone`) | — | `Times are in your time zone (${zone}).` / `Times are your local time.` | П3 |
| загрузка | полосы-скелеты | `Loading answers…` / `Loading the answer…` | П5, О2 |
| `axisCaption` | `Position in the answer: 1 = named first` | удалить; деления `1st 5th 10th` | Г3 |
| `position` | `Position` | удалить | Г4, Г5 |
| `noPosition` (полоса) | `No position` | `Not ranked` | Г3 |
| `chartHint` | `Each point is one answer. Tap a point to read it` | `Click any dot to read the answer` / `Tap any dot to read the answer` | П4 |
| `legendNamed`, `legendNotNamed` | `Named`, `Not named` | без изменений | П4 |
| метка у последней точки (`g.callout`) | — | `Latest · named 3rd`; при n=1 `Named 3rd` | Г1 |
| `<title>` точки | `20 Oct 2026, 15:57: position 3` | тот же текст, что `pointLabel` | Г1, Г4 |
| `pointLabel` | `${date}: ${status}` | `Answer ${i} of ${n}, ${when} (${zone}): ${status}`, у последней `(latest)` после `of ${n}` | Г4 |
| `statusPosition` | `position 3` | `named 3rd` | Г4 |
| `statusNamed` | `named, no position` | `named, not ranked` | Г4 |
| `notRankedNote` (окно) | — | `${Product} mentioned your hotel but didn't give it a place in a list.` | О2 |
| `chartNeedsOption` | `The chart appears once you add what your hotel offers` | `Nothing to show yet. Start by adding what your hotel offers.` | П5 |
| `chartNeedsQuestion` | `The chart appears once this option has questions` | удалить, использовать `noQuestions` | П5 |
| `noQuestions` | `No questions for this option yet` | в графике `No questions for “${offering}” yet`, при нескольких offer вторая строка `Choose something else you offer.`; в колонке 2 `No questions yet` | П5 |
| `noOptions` | `No options yet. Add what your hotel offers` | `Nothing added yet` | П5 |
| `addOptions` | `Add options` | `Add what you offer` | П5 |
| `noData` | `No answers yet for this question` | `${Product} hasn't answered this question yet. Try ${others} or another question.` (других нет: `…Try another question.`) | П5 |
| ошибка графика (`couldntLoadAnswers`) | `Couldn't load this. Try again` | `Couldn't load the answers` + кнопка `Try again` | П5 |
| ошибка окна (`couldntLoadAnswer`) | `Couldn't load this. Try again` | `Couldn't load this answer` + кнопка `Try again` | О2 |
| `couldntLoad` (только app.js:141: старт, offers, аналитика) | `Couldn't load this. Try again` | `Couldn't load this page` + кнопка `Try again` | Э3 |
| `couldntCreate` (app.js:252, вместо `couldntLoad`) | — | `Couldn't create the hotel` + кнопка `Try again` | Э1 |
| `somethingWrong` (app.js:199) | `Something went wrong` | удалить, использовать `couldntLoad` | Э3 |
| `checkConnection` | — | `Check your internet connection.` второй строкой при `ApiError.status === 0`, на любом экране | Э3 |
| шапка окна | `20 Oct 2026, 15:57 — Claude · claude-opus-5-5` | `Answer from Claude` | О2 |
| раздел окна | — | `About this answer`; строки `Hotel`, `You offer`, `Question`, `AI assistant`, `Answered` | О2 |
| результат в окне | `Your hotel: position 3` | `Your hotel was named 3rd` / `…named, not ranked` / `…not named` | О2 |
| `hotelsNamed` | `Hotels named in this answer` | тот же текст + ` (${N})` | О2 |
| `fullAnswer` | `Full answer` | `Read Claude's full answer` | О2 |
| `noAnswerText` | `The answer text is not available` | `The full answer isn't available` | О2 |
| `offerHint` | `List what your hotel offers. This is what guests ask AI about` | `Tick what your hotel offers, or add your own. This is what guests ask AI assistants about.` | Э1 |
| `offerHintEmpty` | — | `Add what your hotel offers, one at a time. For example: Sea view, Dog-friendly, Spa.` | Э1 |
| `pickAtLeastOne` | `Pick at least one` | `Tick at least one` | Э1 |
| `addAtLeastOne` | — | `Add at least one` (список пуст) | Э1 |
| `addOption` (видимая подпись поля) | `Add an option` (aria-label) | `Add your own` (`label for`) | Э1 |
| `couldntSave` | `Couldn't save. Try again` | `(title) => Couldn't save “${title}”. The ticks show what is saved now; press Save to finish.`; для удаления `couldntRemove`: `Couldn't remove “${title}”…` | Э1 |
| `nameTaken` | — (был `checkField`) | `(t) => “${t}” is already in the list` | Э1 |
| `backToAnswers` | — | `Back to answers` | Э1 |
| `creating` | `Creating...` | `Creating…` | Э1 |
| `signInText` | `…Please sign in to get a new one` | `Your access link is missing or has expired. Please sign in to get a new one.` | Э3 |
| `signInAgain` | — | `Please sign in again to continue.` (при `sessionExpired`) | Э3 |
| `hotelNotFoundHint` | — | `It may have been removed, or the link is wrong.` | Э3 |
| старт (`chooseHotel`) | — | `Choose a hotel to see how AI assistants name it`; в строке отеля только `<span aria-hidden="true">→</span>` | Э1 |
| `document.title` | `AI check` везде | `${screen} · AI check` (раздел 9) | §9 |

Без изменений: `save` (`Save`), `backToStart` (`Back to start`), `noHotelsNamed`, `yourHotel`, `close`, `noModels`, `saving`, `hotelNotFound`, `checkField` (только для 422), тексты `h2`.

---

## 9. Доступность и телефон (сводка)

- Точки: `role="button"`, `tabindex=0`, Enter/Space, зоны касания 44 px, `<title>` = `aria-label` (Г4), стрелки (Г5). `aria-describedby` на точках нет (П4).
- Объявление для экранного диктора: одна фраза в `#chart-summary` (П3), без `aria-live` на весь блок; во время загрузки говорит только `.loading-line[role=status]`.
- Окно: `aria-labelledby`, `dl`, `blockquote`, скрытый разделитель у `Your hotel`, `aria-busy` (О2, О3), фокус (О4).
- Переключатели: `aria-labelledby` на `section.col` (П1); вопрос и ассистент меняются без перерисовки, фокус не теряется (С2).
- **Заголовок вкладки и фокус после перехода.** `document.title = '${screen} · AI check'`: `Sign in`, `Your hotels`, `New hotel`, `${hotel} — what you offer`, `How AI names ${hotel}`, `Hotel not found`. После `shell()` при смене маршрута (`navigate`, `popstate`): `h1.tabIndex = -1; h1.focus({preventScroll:true})`; не делать при `show()` и `loadChart()`. Проверить `static.test.js` и `quality.test.js` на ожидание `<title>AI check</title>`.
- Контраст: `--ink-2` ≥7:1 на всех фонах, рамки полей ≥3:1, placeholder ≥4.5:1, минимум 12 px (С1).
- Телефон: ключ и подсказка в две строки (П4), докрутка к `#assistant-title` после касания вопроса (С2), метаданные окна 84 px (О2), окно на весь экран (О4), горизонтальной прокрутки нет.

---

## 10. Другие экраны

Что видит владелец и что меняется на каждом экране — в разделе 11. Здесь только привязка к коду.

**Э1. Старт, новый отель, offers (P1).** Блоки «Старт», «Новый отель», «Offers» раздела 11. Строка offer: чекбокс на прежнем месте (перенос — Р4), `accent-color: var(--ink)`, min-height 52 px, разделители 1 px, `Rename` с `aria-label` `Rename ${title}`. Неактивная `Add` в стиле disabled из С1. Save уже ведёт на аналитику (app.js:500), навигацию не меняем.

**Э3. Вход, 404, выход (P1).** Блоки «Вход», «Выход», «Ошибки» раздела 11. Статичный футер на входе и в форме нового отеля (С1).

Э2 (запрос Google Fonts «Inter» на стейджинге) — не изменение кода `ai-connect`, перенесён в вопросы к бэкенду (раздел 13).

---

## 11. Сквозное удобство: все экраны от входа до выхода

Один формат на экран: что видно сейчас, что экран велит делать дальше, принятые правки и как их принять. Запросы, параметры и хранение нигде не меняются.

### Вход (`signInScreen`, app.js:181; `desktop-01-sign-in.png`)
- **Сейчас.** Без шапки. `h1` `You are not signed in` или `Your session has expired`, одна серая строка на оба случая, кнопка `Sign in` прижата к низу: на 1280×900 между текстом и кнопкой ~600 px пустоты.
- **Дальше.** Одно действие: `Sign in` → `/users/sign_in`.
- **Правки.** Над `h1` `span.brand` `AI check` (без `Sign out`; `auth.test.js` это допускает). Не вошёл или плохой `/authorized` → `signInText` с точкой. Сессия истекла → `Please sign in again to continue.` (`signInAgain`). Третьего текста «This link has expired» нет: различение expired/malformed потребовало бы менять `acceptToken` и `auth.test.js:44-54`. Футер статичный (С1). `document.title` `Sign in · AI check`.
- **Приёмка.** На 1280×900 зазор между текстом и кнопкой ≤ 48 px. `/authorized?token=<истёкший exp>` → `You are not signed in` + текст про access link. 401 на любом экране → `Your session has expired` + `Please sign in again to continue.`

### Ссылка `/authorized?token=…` (`authorize`, app.js:72)
- **Сейчас.** Токен снимается из адреса (`history.replaceState` на старт), открывается старт; `GET /places` служит проверкой токена. Ошибка `GET /places` сразу после входа подписана `Something went wrong`, позже тот же сбой — `Couldn't load this. Try again`.
- **Дальше.** Как на старте.
- **Правки.** Один текст на оба случая: `Couldn't load this page` + `Try again` (`somethingWrong` удалить). Автопереход на аналитику при одном отеле — Р3, по умолчанию нет.
- **Приёмка.** После `/authorized` адрес `/ai-connect/`, в истории токена нет, `localStorage` и `sessionStorage` пусты, одна cookie `air_jwt`. Мок 500 на `GET /places` сразу после входа → `Couldn't load this page`.

### Старт (`startScreen`; `desktop-02-start.png`)
- **Сейчас.** Шапка `AI check · Sign out`, `h1` `Your hotels`, список названий, внизу `Add another hotel`. Ничто не говорит, что строка ведёт к ответам ИИ. При нуле отелей — сразу форма нового отеля (без `Back to start`).
- **Дальше.** Выбрать отель.
- **Правки.** Под `h1` `p.muted` 15 px `Choose a hotel to see how AI assistants name it`. В строке справа стрелка `<span aria-hidden="true">→</span>`, без `span.row-status` и текста `See answers` (одинаковый текст в каждой строке не несёт информации). `document.title` `Your hotels · AI check`, фокус на `h1` (раздел 9).
- **Приёмка.** Строка `Choose a hotel…` есть; `.row-status` нет; стрелка не попадает в имя ссылки для диктора; `document.activeElement` = `h1` после перехода со страницы аналитики по `Back to start`.

### Новый отель (`newHotelScreen`; `desktop-03-new-hotel.png`)
- **Сейчас.** `h1`-label `Which hotel are we checking?`, поле с placeholder, подсказка `We'll check what AI assistants say about this hotel`, `Continue` неактивна до ввода и прижата к низу. Ошибка создания подписана `Couldn't load this. Try again` — это не загрузка.
- **Дальше.** Ввести название → `Continue` → экран offers нового отеля.
- **Правки.** Футер статичный под подсказкой (С1). `Creating…`. Сбой `POST /places` → `Couldn't create the hotel` + `Try again` (`couldntCreate`); 422 — как сейчас, текст у поля. `status 0` → вторая строка `Check your internet connection.` `document.title` `New hotel · AI check`.
- **Приёмка.** Зазор между подсказкой и кнопкой ≤ 48 px на 1280×900. Мок 500 на `POST /places` → `Couldn't create the hotel`, одна кнопка `Try again`, она повторяет POST с тем же телом. При `status 0` вторая строка есть, при 500 — нет.

### Offers (`offersScreen`; `desktop-04…06`)
- **Сейчас.** `h1` = название отеля, серая строка `List what your hotel offers…`, строки «название · Rename · галочка», поле `Add an option…` + `Add`, внизу `2 selected` и `Save`. Три тупика: у нового отеля список пуст, а под Save стоит `Pick at least one` (отмечать нечего, каталога в 1.1 нет); ошибка сохранения `Couldn't save. Try again` не говорит, какой пункт не сохранился, хотя `pending` знает упавший шаг (app.js:494); дубль при Rename даёт `Please check the field` в футере, далеко от поля (app.js:404). Вернуться к графику без сохранения можно только через `Back to start`.
- **Дальше.** Отметить или добавить → `Save` → аналитика.
- **Правки.**
  - Над `h1` рубрика `T.offerings` (`WHAT YOU OFFER`, sans 600 12 uppercase `--ink-2`), `h1` остаётся `place.title`: та же рубрика, что шаг 1 на аналитике, и задача экрана видна (сейчас `T.whatOffer` живёт только в `aria-label` fieldset).
  - `offerHint`: при `items.length > 0` — `Tick what your hotel offers, or add your own. This is what guests ask AI assistants about.`; при пустом списке — `offerHintEmpty` `Add what your hotel offers, one at a time. For example: Sea view, Dog-friendly, Spa.`, фокус в поле `Add your own` при открытии, подсказка под Save `Add at least one`; иначе `Tick at least one`.
  - Видимая подпись `Add your own` над полем (`label for`, sans 13 `--ink-2`); `aria-label` поля не нужен.
  - Неудачный Save: `couldntSave(steps[i].item.title)` → `Couldn't save “Rooftop bar”. The ticks show what is saved now; press Save to finish.`; для шага `remove` — `couldntRemove`. Поведение (честная перечитка `/offerings`, `pending`) не меняется.
  - Дубль при Rename или Add: `nameTaken(t)` в `p.field-error` рядом с формой `.own-rename` (или под полем `Add your own`), связана `aria-describedby`; `checkField` только для 422 с сервера.
  - Если у отеля есть хотя бы один сохранённый offering (`ofPlace(offerings).length > 0` при загрузке), рядом с `Save` текстовая ссылка `Back to answers` = `navLink(paths.analytics({place: placeId}))`: без запроса и без сохранения, несохранённое отбрасывается, как и при `Back to start`. У нового отеля ссылки нет.
  - `document.title` `${hotel} — what you offer · AI check`.
- **Приёмка.** Новый отель: рубрика `WHAT YOU OFFER`, текст `offerHintEmpty`, `Add at least one`, фокус в поле, ссылки `Back to answers` нет. Отель с offerings: `Tick at least one` при нуле галочек, ссылка есть и ведёт на `/ai-connect/analytics?place=<id>` без POST/PATCH/DELETE. Мок 500 на `PATCH /offerings/<id>` для `Rooftop bar` → текст `Couldn't save “Rooftop bar”…`, галочки по перечитке, повторный `Save` продолжает с упавшего шага. Rename `Pool` → `Dog-friendly` → `“Dog-friendly” is already in the list` рядом с полем, футер пуст, поле остаётся открытым. `Save` ведёт на аналитику, чекбокс на прежнем месте (`offers.test.js`, `ui.js:131`).

### Аналитика (`analyticsScreen`; `desktop-07…13`)
- **Сейчас.** Разделы 3–7.
- **Дальше.** Шаг 1 offer → 2 вопрос → 3 ассистент → 4 точка → окно → `Close` → другая точка, вопрос или ассистент; `Edit what you offer` → offers → `Back to answers`.
- **Правки.** Все пункты П, Г, О, С. Из сквозных: вступление без «below» (П1); пустые состояния без обещаний и без тупика «нет вопросов» (П5); вопрос и ассистент переключаются без перерисовки, на телефоне страница докручивает до шага 3 (С2); смена отеля через select `HOTEL` в шапке, при одном отеле — название строкой, после смены полная перерисовка и фокус на select (как сейчас). `document.title` `How AI names ${hotel} · AI check`.
- **Приёмка.** Раздел 14.

### Выход (`signOutForm`, app.js:104)
- **Сейчас.** `Sign out` в шапке на всех экранах, кроме входа: форма POST `/users/sign_out` (`_method=delete`), cookie очищается до отправки.
- **Дальше.** Страница Rails.
- **Правки.** Нет. Куда редиректит `/users/sign_out` и отдаёт ли шаблон `/ai-connect` `csrf-token` (index.html:8 — плейсхолдер, код его пропускает) — вопросы к бэкенду (раздел 13).
- **Приёмка.** После `Sign out` cookie `air_jwt` нет; открытие `/ai-connect/` показывает экран входа.

### Ошибки (`handleLoadError`, `notFound`, `setAuthLostHandler`; `desktop-14`)
- **Сессия истекла** (401/403 в любом запросе): экран входа с `Your session has expired` / `Please sign in again to continue.`; после входа — старт. Прежний экран без хранения вернуть нельзя, это принято.
- **Отель не найден** (404 на `/places/<id>` или `?place=` не из списка): `h1` `Hotel not found` остаётся (`analytics.test.js:395`, `flow.test.js:203`); под ним `p.muted` `It may have been removed, or the link is wrong.`, затем `Back to start`. `document.title` `Hotel not found · AI check`.
- **Сервер.** Старт, offers, аналитика (app.js:141): `Couldn't load this page` + `Try again`. График: `Couldn't load the answers` + `Try again` внутри `.chart-area`. Окно: `Couldn't load this answer` + `Try again`, About и результат остаются. Создание отеля: `Couldn't create the hotel`.
- **Сеть** (`ApiError.status === 0`, api.js:8): к любому из этих сообщений вторая строка `Check your internet connection.` Реализация: `errorBlock(text, buttonText, onRetry, err)` добавляет `p` при `err?.status === 0`.
- **Приёмка.** Четыре текста ошибок различаются и совпадают с разделом 8; у каждого ровно одна кнопка `Try again`; при `status 0` вторая строка есть, при 500 — нет. На 404 видны `h1`, подсказка и ссылка `Back to start`.

---

## 12. Решения за владельцем

**Решено владельцем 21 Oct 2026** (это главнее вариантов ниже):

| | Решение | Что делаем |
|---|---|---|
| Р1 | нет, но превью | Ответ ИИ без клика не загружаем. Рядом с графиком превью последнего ответа только из данных точки (без запроса): когда, ассистент, результат, что внутри (`The businesses it named, with quotes, and the full answer`) и действие `Read the latest answer` (Р2). Превью явно показывает: данные тут, достаточно нажать. Запрос `GET /analytics_data/<id>.json` по-прежнему только по клику, ответ в окне. |
| Р2 | да | Ссылка `Read the latest answer` открывает то же окно для последней точки (живёт в превью Р1). |
| Р3 | да | Если у компании ровно один бизнес, после `/authorized` сразу аналитика (`replace`). `Back to start` показывает список, цикла нет. |
| Р4 | нет | Галочка справа, как сейчас. |
| Р5 | да | `Save and continue`. |
| Р6 | да | После неудачного сохранения галочки и новые пункты остаются как поставлены, у несохранённых `Not saved yet`, счётчик `2 selected · 1 not saved`, повторный Save досылает только несохранённое. Правило «честной перечитки» отменено. |
| Р7 | да | Строка пути `Business · What you offer · Answers` на экранах до аналитики. |

**Тексты: «business», не «hotel»** (решение 21 Oct 2026, уже в сборке 55-21). Все строки интерфейса в этом ТЗ, где написано hotel / your hotel / hotels, при сборке пишутся как business / your business / businesses: `Your business was named 3rd`, `Add what you offer to see answers here`, `Choose a business to see how AI assistants name it`, метка `Your business`, `Business not found`. Пример с `Hyatt Regency Sochi` в макетах остаётся: это название бизнеса. Форма нового бизнеса уже сделана по контракту 1.2.0 (выбор категории из `GET /categories.json`); блок «Новый отель» раздела 11 применяется к ней только в части стиля, футера, ошибок и `document.title`.

По умолчанию делается вариант по контракту. Отступление только после явного «да».

**Р1. Показывать ли последний ответ ИИ без клика?**
- *По контракту (по умолчанию):* данные точек видны сразу (фраза-итог, метка `Latest · named 3rd`, подсказка), ответ ИИ — по клику на точку, в окне.
- *Отступление:* после загрузки точек сразу `GET /analytics_data/{latest.id}.json` и секция под графиком; меняет момент и место запроса из контракта, добавляет запрос на каждое переключение и вторую зону ошибок.
- *Рекомендация:* нет.

**Р2. Ссылка `Read the latest answer` под фразой-итогом?**
- *По контракту (по умолчанию):* ответ открывают только точки, к ним ведут подсказка и кольцо у последней точки.
- *Отступление:* текстовая ссылка (15 px, зона 44 px) вызывает тот же `openAnswer(latestPoint, …)` по клику: тот же запрос, то же окно, без предзагрузки, но нажимают не на точку.
- *Рекомендация:* да, если вы согласны. Помогает тем, кто не догадается нажать на точку, и клавиатуре.

**Р3. Сразу график, если отель один?**
- *По умолчанию:* после `/authorized` всегда старт со списком, как сейчас.
- *Отступление:* при ровно одном отеле сразу `navigate(paths.analytics({place}), {replace:true})`; `Back to start` по-прежнему показывает список, цикла нет, запросы те же. Меняет поведение входа: владелец перестаёт видеть стартовый экран.
- *Рекомендация:* пока нет.

**Р4. Галочку в начало строки offers?**
- *По умолчанию:* справа, как сейчас (раскладка строки прежняя).
- *Отступление:* CSS `order:-1` у `.check` внутри `.check-row`, селекторы `ui.js` не затронуты; галочка слева от названия, `Rename` справа.
- *Рекомендация:* нет; строка читается «название → действие → состояние».

**Р5. Кнопка `Save` → `Save and continue`?**
- *По умолчанию:* `Save`. Человек не ждёт, что после сохранения его уведут на другой экран (app.js:500).
- *Отступление:* подпись `Save and continue` (`T.save`; `saving` остаётся `Saving 1 of 3…`). Ничего не обещает про ответы, только говорит, что будет переход. Правка текста и четырёх мест в тестах (`ui.js:131`, `flow.test.js:38, :48`, `offers.test.js`).
- *Рекомендация:* да. Это самая дешёвая правка на пути «offers → ответы».

**Р6. Галочки после неудачного сохранения: оставлять ваши или показывать серверные?**
- *По умолчанию (старое ТЗ, «честная перечитка»):* после ошибки список перечитывается с сервера, и на экране ровно то, что сохранено. Отмеченные, но не сохранённые пункты теряют галочку; текст `Couldn't save “Rooftop bar”. The ticks show what is saved now; press Save to finish.` объясняет это, повторный `Save` продолжает с упавшего шага.
- *Отступление:* после ошибки галочки и новые пункты остаются как вы их поставили; у несохранённых строк пометка `Not saved yet` (sans 12 `--ink-2`), счётчик `2 selected · 1 not saved`, кнопка `Save` повторяет только несохранённое. Данные те же, запросы те же, меняется только то, что показано между ошибкой и повтором.
- *Рекомендация:* да, если вы готовы отменить правило честной перечитки. На стейджинге именно состояние «0 selected» после ошибки вас сбило с толку. Если оставить по умолчанию, текст из раздела 11 обязателен.

**Р7. Строка пути над заголовком на экранах до аналитики?**
- *По умолчанию:* на offers рубрика `WHAT YOU OFFER` (раздел 11), на старте и в форме отеля рубрики нет.
- *Отступление:* одна и та же строка на трёх экранах, в слоте рубрики: `Hotel · What you offer · Answers`, текущий шаг `--ink` и вес 600, остальные `--ink-2`, разделитель `·`, без ссылок и без стрелок. На аналитике не показывается: там свои шаги 1–4. Новых блоков нет: это та же рубрика, что уже добавляется на offers, с двумя соседями.
- *Рекомендация:* да. Это единственное место, где человек до графика видит, сколько шагов впереди и что `Continue` и `Save` ведут вперёд, а не в тупик.

**Принято по умолчанию, скажите, если против:**
- Цитата ИИ показывается дословно, даже если повторяет название отеля (обрезку повтора не делаем).
- Линия рвётся у точек без места (на наброске уходит вниз): отсутствие места не равно 11-му месту.
- Время в часовом поясе вашего браузера, с подписью (`GMT+3`).
- Фон тёплый `#FAF9F6`, бирюзовый акцент `#0E6B66` только для вашего отеля. Системные шрифты.
- Раскладка шапки и строки offer прежняя; выбор отеля под заголовок не переносим.
- Разница «named 3rd» / «named, not ranked» поясняется одной строкой в окне; словарь не переименовываем.
- Тексты пустых состояний ничего не обещают, пока бэкенд не ответил, создаются ли вопросы для нового offer (раздел 13). Вернуть фразу вроде «we ask AI assistants about each one» можно отдельным решением здесь.
- После истечения сессии возвращаемся на старт, а не на прежний экран (хранить его негде).

---

## 13. Вне рамок

Без изменения контракта или бэкенда:
- Время по поясу отеля (контракт его не отдаёт).
- Сравнение ассистентов рядом, тренды конкурентов, share of voice, тональность, советы «почему не назвали» (требуют деталей каждой точки без клика).
- Расписание замеров, явный признак «это ваш отель» (пока определяем по названию).

Отложено ради простоты MVP:
- Ячейки с цифрами и «лучшее место», состояние точки «прочитано», полосы-скелеты, ширина 1200 px при ≥1280, ось с календарными делениями, навигация `Previous / Next answer` в окне, roving tabindex (ломает `analytics.test.js:170`), тёмная тема.
- Плотность при n > 30 (радиусы и зоны от шага между точками): на стейджинге 1–7 точек. Свой шрифт Source Serif 4: системные шрифты приняты.
- Метка, следующая за курсором, и её события на касаниях: нативный `<title>` даёт то же.
- Предзагрузка деталей при наведении или фокусе запрещена (Г1).
- Итог «что изменилось» по всем вопросам offer сразу: нужны дополнительные вызовы `analytics_data.json` при загрузке. Возможное будущее решение владельца, не MVP.
- Переход после Save сразу на новый offer (пользователь попадёт в пустое состояние, меняет поведение).

**Вопросы к бэкенду:**
- Может ли один `recognized.id` встретиться в ответе дважды (тогда счётчик `(N)` в списке завышен; N считаем по строкам `mentions[]`).
- Попадают ли в точки неудачные или неразобранные ответы (README Q5). Если да, «k of n» во фразе-итоге занижено.
- Создаются ли вопросы для только что добавленного offer и когда. Не блокирует: пока тексты без обещаний (П5, Э1).
- Почему на стейджинге все `analytics_data.json` вернули 500 (`13.jpg`), не регрессия ли это контракта.
- Куда редиректит `/users/sign_out` после выхода.
- Отдаёт ли Rails-шаблон `/ai-connect` настоящий `csrf-token` (index.html:8 — плейсхолдер `__CSRF_TOKEN__`, код его пропускает).
- Запрос Google Fonts «Inter» на стейджинге: в коде `ai-connect` ссылки нет, инициатор `about:client` похож на расширение браузера. Проверить Rails-шаблон в чистом профиле; `quality.test.js` внешние запросы уже запрещает.

---

## 14. Приоритеты, порядок, приёмка

| Пункт | Что | Приоритет | Объём |
|---|---|---|---|
| П4 | Ключ и подсказка над графиком | P0 | S |
| Г1 | Точки: три состояния, статичная метка, порядок и разведение соседних | P0 | M |
| Г2 | Время на оси, пояс | P0 | S |
| Г4 | Словарь результата, `ord()` (основа для О2 и Г1) | P0 | S |
| О2 | Окно как подписанная запись | P0 | M |
| О3 | Строки списка | P0 | S |
| С1 (минимум) | Фон, sans для интерфейса, одинарные линии, токены `--ink-2` и `--field-border` | P0 | S |
| Э1 | Старт, новый отель, offers: рубрика, три состояния, `Back to answers` | P1 | S |
| Э3 | Вход, 404, выход, тексты ошибок, статичный футер | P1 | S |
| П3 | Паспорт графика, `productName`, фраза-итог, строка пояса, бюджет высоты | P1 | M |
| П1 | Шаги и вступление | P1 | S |
| П5 | Пустые состояния, загрузка, ошибки | P1 | S |
| Г3 | Разрыв линии, полоса, 1st/5th/10th | P1 | S |
| Г5 | Доступность графика | P1 | S |
| О4 | Механика окна, телефон | P1 | S |
| С1 (остальное), С2, §9 | Шкала, кнопки, вкладки в одну строку, переключение без перерисовки, докрутка, `document.title` | P1 | S |
| П2 | Стиль шапки | P2 | S |
| Р1–Р7 | Только после решения владельца | P2 | M / S / S / S / S / M / S |

**Порядок:** С1 минимум → Г4 → О2 + О3 → Э1 + Э3 → Г2 → П4 + Г1 → остальные P1 → P2.

### Критерии приёмки

Общее: `quality.test.js` проходит; запросы только к `/api/air/v1/*` и `/ai-connect/*`; набор и порядок запросов прежние; localStorage и sessionStorage пусты. Тесты со временем запускаются с `Emulation.setTimezoneOverride({timezoneId:'Europe/Moscow'})`; ожидаемые даты в тестах считаются тем же `Intl`-вызовом (helper `fmt`), а не литералом `Sept` (названия месяцев зависят от ICU).

**Тестовый ряд A** (для П3, Г1, Г2): 4 точки с `created_at` и `min_position / mentions_count`:
`2026-09-08T04:29:00Z` 4/1 · `2026-09-29T11:02:00Z` null/0 · `2026-10-17T06:12:00Z` 1/1 · `2026-10-20T12:57:00Z` 3/1, ассистент ChatGPT, отель Hyatt Regency Sochi.

- **П1.** На экране `1 … 4`, `textContent` у `h2.col-title` не изменился, `.col-title` по-прежнему три. Вступление не обрезано на 375 px. `ul.switch-list` без `role`.
- **П3.** Ряд A: видимая фраза-итог `ChatGPT named Hyatt Regency Sochi in 3 of its 4 answers to this question.`, `#chart-summary` = `ChatGPT named Hyatt Regency Sochi in 3 of its 4 answers to this question. Latest answer (20 Oct, 15:57): named 3rd. Previous answer (17 Oct, 09:12): named 1st.` (сборка «harmony»); под графиком `Times are in your time zone (GMT+3).` Одна точка ряда A (последняя): на экране `ChatGPT has answered this question once so far.`, в `#chart-summary` `ChatGPT has given one answer to this question so far (20 Oct, 15:57): named 3rd. Each new answer adds a dot.` Строка паспорта `Hyatt Regency Sochi · Sea view · ChatGPT (gpt-4o)`. Точка из прошлого года даёт дату с годом. Без пояса строка `Times are your local time.` `productName`: `openai` → `ChatGPT`, `mistral` → `mistral`, `''`/`null` → `AI assistant`; вкладка `mistral · mistral-large` (`analytics.test.js:383`) не меняется. `#chart-summary` обновляется при каждой смене выбора и пуст во время загрузки. При 1280×800 sticky выключен, у `.col-chart` нет своей прокрутки; при 1440×900 SVG и `.chart-source` видны без прокрутки колонки.
- **П4.** `.chart-key` стоит перед SVG. Десктоп (без эмуляции касаний): `#chart-hint` содержит `Click any dot to read the answer`, цвет `--ink`, 14 px. Телефон с эмуляцией касаний: `Tap any dot to read the answer`, ключ и подсказка на разных строках. Ни у одной `g.pt` нет `aria-describedby`. В ключе ровно два пункта.
- **П5.** По таблице П5 для каждого из шести состояний: виден `h3.chart-title`; `.chart-question` и `.chart-context` есть только в состояниях «загрузка», «ответов нет», «ошибка» и с данными; текст уведомления совпадает с таблицей и есть в `#chart-summary`. Нет offer: `Nothing to show yet. Start by adding what your hotel offers.` Нет вопросов: в колонке 2 `No questions yet`, в графике `No questions for “Sea view” yet`; при двух offers вторая строка `Choose something else you offer.`, при одном её нет. «Ответов нет» при ChatGPT и Claude в `/llms`: `ChatGPT hasn't answered this question yet. Try Claude or another question.`; при одном ассистенте `…Try another question.` Ошибка: `Couldn't load the answers` и одна кнопка `Try again`; при `status 0` вторая строка `Check your internet connection.`
- **Г1.** Точки в порядке `(created_at, id)`: для двух точек с одинаковым `created_at` latest — с большим `id`. У последней класс `pt-latest` и кольцо, метка `Latest · named 3rd`; при n=1 `Named 3rd`. Элемент `g.callout` один, `pointer-events:none`, не меняется при наведении и фокусе; `callout.getBBox()` целиком внутри `0…W` на 375 и 1280 px для последней точки у правого края, для n=1 и для метки `Latest · named, not ranked`. Ряд `2026-09-08T04:29Z` 4/1, `2026-10-20T04:00Z` 3/1, `2026-10-20T17:00Z` 3/1 на 1280 и 375 px: центры двух последних точек ≥ 26 px друг от друга (сборка «harmony»; было 18), `elementFromPoint` в каждом центре возвращает свою `g.pt`; две группы разведения не перекрываются. У каждой точки `<title>` равен `aria-label`. Назван → заливка `--accent`, не назван → заливка `--paper` с обводкой `--ink-2`. При наведении нет запроса `/analytics_data/<id>`, при клике ровно один.
- **Г2.** Ряд ровно из двух точек `2026-10-20T04:00:00Z` и `2026-10-20T17:00:00Z` даёт подписи оси `07:00` и `20:00` без даты. Ряд A: подписи `8 Sept/07:29`, `29 Sept/14:02`, `20 Oct/15:57`, не перекрываются (M31). Пояс назван под графиком, в `Answered` и в `aria-label`.
- **Г3.** Ни один сегмент линии не заканчивается на уровне полосы. Деления `1st`, `5th`, `10th`, полоса `Not ranked`. `ord()` проходит юнит-кейсы из Г3.
- **Г4.** `aria-label` точек ряда A: `Answer 3 of 4, 17 Oct 2026, 09:12 (GMT+3): named 1st` и `Answer 4 of 4 (latest), 20 Oct 2026, 15:57 (GMT+3): named 3rd`; `statusOf` извлекает статус. Строка `named, not ranked` одинакова в метке, окне, `<title>` и `aria-label`; слова `position` нет ни в одном тексте интерфейса.
- **Г5.** У SVG `role="group"`. Стрелки, Home, End переводят фокус по времени.
- **О2.** Для примера владельца массив `[...dialog.querySelectorAll('#answer-title, .dialog-head button, .answer-label, dt, dd, .dialog-ours, h3, .mention-title, .mention-context, summary')].map(e => e.textContent.trim())` совпадает построчно с блоком «Как текст» раздела 2. Для точки `null/1` после `.dialog-ours` есть `.not-ranked-note` `Claude mentioned your hotel but didn't give it a place in a list.`; для `3/1` и `null/0` её нет. Пока запрос деталей идёт (задержка ответа через `ui.js`), видны все строки `About this answer` и `Your hotel was named 3rd`, есть `Loading the answer…`; при ошибке они остаются, ниже `Couldn't load this answer` и одна кнопка `Try again`. `.mentions-note` нет. Текст `.dialog-ours` до и после ответа одинаковый. `dialog` назван через `#answer-title`.
- **О3.** `textContent` у `.mention-title` нашей строки `3. Hyatt Regency Sochi — Your hotel`; у `.mention-context` равен `m.context`. Номер и название на одной строке (одинаковый `offsetTop` у `.mention-pos` и `.mention-name`). Строка не переносится наверх.
- **О4.** На 375 px окно на весь экран, без горизонтальной прокрутки; прокручивается `dialog`, не `.dialog-body`. Esc и клик по подложке закрывают окно, фокус возвращается на точку, даже если график перерисовался.
- **С1.** Ноль запросов шрифтов, двойных линий нет, ни одного текста меньше 12 px. Контраст `--ink-2` ≥7:1 на paper, surface, tint и accent-tint; рамка select и полей ≥3:1 к фону.
- **С2.** После клика мышью по вопросу или вкладке `document.activeElement` — нажатая кнопка, `outline-style` `none`, `h1` и колонки не пересоздавались (ссылка на `h1` до клика `isConnected`), адрес обновлён, ушёл ровно один `analytics_data.json`. С клавиатуры рамка видна; `regressions.test.js:60-77` зелёный, в том числе «keeps the scroll position» с программным кликом по llm-2. Смена offer и отеля по-прежнему перерисовывают и возвращают фокус по `data-focus`. На 375×667 касание второго вопроса: видны `#assistant-title` и `.chart-key`, `document.activeElement` — нажатый переключатель; после смены offer и с клавиатуры прокрутки нет.
- **§9.** `document.title` по экранам совпадает со списком раздела 9; после `navigate()` `document.activeElement` = `h1`; после `show()` фокус остаётся на переключателе.
- **П2.** Классы `.analytics-head .hotel-name` и `select` на месте, select справа от `h1`, подпись `HOTEL` есть при двух и более отелях.
- **Э1, Э3.** По блокам раздела 11 («Приёмка» в каждом).
- **Р1–Р7.** По решению владельца, по описанию в разделе 12.

### Какие тесты обновить

- `tests/e2e/cdp.js:190`: при `mobile:true` дополнительно `Emulation.setTouchEmulationEnabled({enabled:true,maxTouchPoints:5})`, иначе `(pointer: coarse)` и `(hover: none)` не срабатывают. Затрагивает M34, телефонные проверки в `regressions.test.js` и `flow.test.js` (текст `Tap…`), `--tap` 48 px. Прогнать их после изменения.
- `tests/e2e/ui.js`:
  - `readDialog`: `head` из `#answer-title` и `dd` строки `AI assistant` (значение `Claude (claude-opus-5-5)`) вместо `.dialog-head p`;
  - название строки (ui.js:232): `.mention-name` → `firstChild`, а не `firstChild` у `.mention-title`;
  - `expectedPoints`: статус `named Nth` через `ord()`, `named, not ranked`;
  - `b.textContent === 'Save'` (ui.js:131) не меняется;
  - `chartQuestion` и ожидание `.skeleton` не меняются (кавычки рисуются стилями, строка загрузки сохраняет класс `skeleton`).
- `analytics.test.js`: `:211, :232` вместо `d.head.endsWith(' — LLM')` проверять строку Assistant; `d.ours` (`:204, :230, :259, :272, :314, :437`) → `Your hotel was named 3rd` / `Your hotel was named, not ranked` / `Your hotel was not named`; `:239` summary `Read <Product>'s full answer`; `:348` новый `noData` (с `Try …`); ретраи около `:430` новые тексты ошибок без `Try again` в строке; `:383` вкладка `mistral · mistral-large` без изменений; `:395` `Hotel not found` без изменений, добавить проверку подсказки.
- `mutants.test.js`: `:40, :53, :202, :221` тексты результата, включая `d.ours` с `Your hotel was`. M31 (`:117-137`): после Г2 подписи одного дня содержат только время, и фильтр `/\d+ [A-Z][a-z]{2}/` их отбросит, тест «one day» станет пустым. Добавить проверку подписей-времени по `/\d\d:\d\d/`: не повторяются и не перекрываются.
- `flow.test.js`: `:84-85` тексты ключа и подсказки (`Click any dot…` / `Tap any dot…`); `:38, :48` `Save` не трогать; `:203` `Hotel not found` не трогать.
- `offers.test.js`: `:219, :254` и новые тексты `offerHint`, `couldntSave(title)`, `nameTaken`, ссылка `Back to answers`. `auth.test.js`: `span.brand` на экране входа, текст `signInAgain`. `quality.test.js`: `:208`; вместе со `static.test.js` проверить ожидание `<title>AI check</title>`.
- `resize.test.js`: класс `chart-hint` сохранён; кейс 1280×460 перевести на прокрутку страницы (sticky при высоте <820 выключен).
- **Новые тесты:** ряд A (фраза-итог с предыдущим ответом, строка пояса, подписи оси, `aria-label`, `<title>`); два замера одного дня; одинаковый `created_at` (порядок по `id`); разведение соседних точек (07:00 и 20:00 в многонедельном ряду); `callout.getBBox()` в пределах viewBox; `ord()`; `productName` на пяти входах; `noData` с другими ассистентами и без; все шесть состояний П5 и вторая строка при `status 0`; переключение вопроса и ассистента без перерисовки; докрутка к `#assistant-title` на 375×667; `document.title` и фокус на `h1` по экранам; метаданные окна до ответа и при ошибке; `.not-ranked-note`; наведение без запросов; линия не заходит в полосу; стрелки на графике; `Tap` при эмуляции касаний; три состояния offers (пустой список, неудачный Save с именем, дубль у поля); `Back to answers` есть/нет; подсказка на 404; статичный футер на входе и в форме нового отеля.
