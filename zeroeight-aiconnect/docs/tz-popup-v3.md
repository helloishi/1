# ТЗ: окно ответа v3 и колонка 4 (AI check)

21 Oct 2026 · база: сборка «55-21-3» (ТЗ v2 + chart harmony), копия в
`/private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/baseline-55-21-3/` · контракт 1.2.0 (строгий).
Решения владельца от 21 Oct 2026, пункты 1–6. Всё, что здесь не названо, остаётся как есть.

## 0. Рамки (не меняются)

- **Релиз — те же 10 файлов.** Новых файлов нет: печать и лента живут в `app.js`, `texts.js`, `styles.css`. Библиотек нет.
- **CSP `style-src 'self'`.** Без `style=""`. Динамика только через классы или `el.style.setProperty`.
- **DOM только из текста.** `h()`/`svg()` из `dom.js`, без `innerHTML` с данными.
- **Запросы.** Только `/api/air/v1/*` и `/ai-connect/*`.
  - `GET /analytics_data/<id>.json` уходит только по явному действию для этого ответа: клик, Enter или Space на точке графика, на точке ленты, на стрелке, на вкладке ассистента в окне, на `Read the latest answer`, на кнопке PDF.
  - Никогда по наведению или фокусу. Соседей заранее не грузим.
  - Новых эндпоинтов и параметров нет. `GET /analytics_data.json?air_place_id&air_question_id&air_llm_id` — тот же вызов, что делает страница при смене вкладки.
- **Хранение.** Только cookie с JWT. Кэш в памяти на время жизни окна разрешён (см. Б.6). Никакого localStorage, sessionStorage или IndexedDB.
- **Слушатели.** Ни одного hover- или focus-слушателя: правило `static.test.js` остаётся. Подсветка при наведении только через CSS.
- **Вид.** Газетный NYT/FT, без «AI-вида»: без градиентов, свечения и неона.

---

## A. Колонка 4: сокращаем

| Элемент | ≥ 960 px (три колонки) | < 960 px (колонки друг под другом) |
|---|---|---|
| `.chart-question` (вопрос над графиком) | скрыт: `display:none` в `@media (min-width:960px)` | **одна короткая строка**: serif 16/22, не больше 2 строк (`-webkit-line-clamp:2`; весь текст остаётся в DOM), без отступа под ней |
| `.chart-context` (паспорт «WOLK · cheesecake · Claude (…)») | удалён из DOM | удалён из DOM |
| фраза-итог, превью, ключ и подсказка, график, строка про часовой пояс | без изменений | без изменений |

- **`head()` в `loadChart`.** Возвращает только `.chart-question`. Порядок одинаков во всех состояниях: загрузка, ошибка, нет данных, график. `T.chartContext` удаляется.
- **Превью.** Ассистент из строки убран: `Latest answer · 21 Oct, 22:16 · not named`.
  - Разметка: `.latest-label` · `time.latest-when` · `span.latest-tail` > `strong.latest-result`.
  - `.latest-tail` теперь содержит только результат (`white-space:nowrap`).
  - `T.latestInside` («The businesses it named, with quotes, and the full answer») и `Read the latest answer` не меняются.
- **Без изменений:** `#chart-summary` (текст для экранного диктора), `aria-describedby` графика и ссылка `See the latest answer`.

**Порядок блоков в `.chart-area` (DOM):** `chart-question`, `chart-standfirst`, `latest-preview`, `chart-key`, `svg.chart`, `chart-source`. На ≥ 960 первый блок не виден.

---

## Б. Окно ответа: раскладка

### Б.1 Макеты

Десктоп (две колонки):
```
┌ Answer from Claude ─────────────────────────────── Save as PDF ▾   Close ┐  .dialog-head
│ ChatGPT · gpt-4o   Claude · claude-opus-5-5                               │  .popup-tabs (если ассистентов ≥ 2)
│ Answer 4 of 5 · 21 Oct, 22:16      ‹  ·  ·   ·  ◉            ·  ›        │  .answer-nav (лента)
├───────────────────────────────────────────────────────────────────────────┤
│ WOLK · cheesecake · “Where can I eat cheesecake in Richmond, London?”     │  .answer-headline
│ Claude (claude-opus-5-5) · 21 Oct 2026, 22:16 (BST)                       │
│ Your business was not named                                               │  .dialog-ours (22px)
├──────────────────────────────┬────────────────────────────────────────────┤
│ BUSINESSES NAMED (6)         │ FULL ANSWER                                │  заголовки колонок липкие
│ 1. Gail's Bakery             │ Here are some places in Richmond where …   │
│    “…sometimes stocks …”     │ ▌**Gail's Bakery**: This bakery chain …    │  ← подсветка после клика
│ 2. Paul                      │ **Paul**: This French bakery …             │
│ …   (прокрутка своя)         │ …   (прокрутка своя)                       │
└──────────────────────────────┴────────────────────────────────────────────┘
```
Телефон (< 600 px, лист на весь экран): вверху липко шапка, вкладки и лента; ниже прокручивается одна колонка: заголовок, результат, список, полный текст.

### Б.2 Размеры и сетка

| Ширина окна браузера | Окно | Колонки | Что прокручивается |
|---|---|---|---|
| ≥ 840 и высота ≥ 600 | `width: min(1100px, 100% - 48px)`, `height: min(88dvh, 920px)` (высота фиксирована, чтобы при листании окно не прыгало) | `.answer-cols`: `grid-template-columns: minmax(300px, 4fr) minmax(0, 6fr)`, между колонками 1px `--hairline` | только `.answer-col-list` и `.answer-col-text`, каждая сама (`overflow-y:auto; overscroll-behavior:contain`); всё выше колонок неподвижно |
| 600–839 или высота < 600 | `width: min(720px, 100% - 32px)`, `max-height: min(88dvh, 920px)` | одна колонка: список, затем текст | всё окно, как сейчас; `.dialog-top` (шапка, вкладки, лента) липкий |
| < 600 | лист на весь экран (как сейчас, с safe-area) | одна колонка | всё окно; `.dialog-top` липкий; при высоте < 560 липкая только `.dialog-head` |

- **Раскладка окна.**
  - `.answer-dialog[open]{display:flex; flex-direction:column}`. Для `:not([open])` сохраняется UA-правило `display:none`.
  - В режиме двух колонок у `.answer-cols` стоит `flex:1; min-height:0`.
- **Поля.** Колонки 24px, на телефоне 16px. Текст справа ограничен `max-width: 64ch`.
- **`.answer-col-text`.** `tabindex="0"`, `role="region"`, `aria-labelledby` на её заголовок. Без этого с клавиатуры не прокрутить колонку без ссылок. Фокус-кольцо: `outline-offset:-2px`.
- **Заголовки колонок.** `Businesses named (6)` и `Full answer` липкие внутри своих колонок (`position:sticky; top:0`, фон `--surface`), в стиле `.mentions-title`.
- **Убираем:** `About this answer`, сетку `dl.answer-meta` и `details.full-answer` со `summary`.

### Б.3 Блок «что это и итог» (`.answer-headline`)

- **Строка 1.** `WOLK · cheesecake · “question”`. Вопрос в `span.q` (serif, кавычки ставит CSS).
- **Строка 2.** `Claude (claude-opus-5-5) · 21 Oct 2026, 22:16 (BST)`, через `assistantText` и `when()`.
- **Итог.** `.dialog-ours` (`Your business was named 3rd`) и при необходимости `.not-ranked-note`, как сейчас.
- **Источник данных.** Дата и итог берутся из точки сразу. Вопрос и `created_at` могут уточниться из деталей ответа (`showMeta(r)`, как сейчас).

### Б.4 Фокус, Esc, закрытие

- **При открытии.** Фокус на самом `dialog` (`tabindex=-1`), как сейчас.
- **Порядок Tab.**
  1. `Save as PDF`, затем `Close`.
  2. Вкладки ассистентов.
  3. `‹`, текущая точка ленты (бегущий tabindex), `›`.
  4. Кнопки бизнесов в списке.
  5. Колонка полного текста.
- **Esc (событие `cancel`, `preventDefault`, где нужно), по приоритету:**
  1. Открыто меню PDF: меню закрывается, фокус на кнопке PDF.
  2. Идёт подготовка PDF: подготовка отменяется (как кнопка Cancel), окно остаётся.
  3. Иначе окно закрывается.
- **Закрыть окно также можно** кнопкой `Close` или кликом по фону (как сейчас). Подготовка PDF и отчёт в DOM отменяются и удаляются.
- **Куда возвращается фокус.** На элемент, который открыл окно (точка графика или `Read the latest answer`). Если график перерисован: на `g.pt[data-id]` **исходной** точки, даже если в окне листали другие ответы или другого ассистента.
- **Страница после закрытия не меняется:** адрес, выбранный ассистент, график и прокрутка. Синхронизации со страницей нет.

### Б.5 Сигнатура

`openAnswer(point, snap, points, activeLlms)`:
- `points` — уже отсортированный массив точек графика: `created_at`, затем `id`.
- `activeLlms` — с `GET /llms`, только `active`.

Оба вызова (точка графика и превью) передают их из `loadChart`.

### Б.6 Состояние окна (только память)

```
state = { llm, points, index, seq, details: Map<id, detail>, pointsByLlm: Map<llmId, points[]> }
```
- **`pointsByLlm`.** Сразу содержит точки ассистента со страницы.
- **`details`.** Ответ, загруженный по явному действию, повторно не запрашивается: возврат стрелкой и PDF берут его из кэша. Кэш живёт, пока открыто окно.

---

## В. Переход к упоминанию (клик по бизнесу слева)

### В.1 Разметка

- **Строки полного текста.** `answerText()` строит каждую строку `response_text` как `span.answer-line` (`display:block`). Пустая строка — блок высотой в одну строку. Правила `**x**` → `strong`, `#`, `-` → `•` не меняются.
- **Имя бизнеса в списке слева.** Это `button.mention-jump` (вид ссылки, подчёркивание при наведении через CSS). Через `::after` кнопка растянута на всю строку `li`, так что цитата тоже кликабельна.
  - Текст кнопки: имя, затем `span.sr-only` с `T.showInAnswer`.
  - Нет `response_text`: имена остаются обычным текстом, кнопок нет.

### В.2 Поиск (чистая функция `findMention(lines, mention)`, экспорт для тестов)

**`norm(s)`:**
1. убрать `**`, `__`, ведущие `#`, `-`, `*`, `+`, `•`, `1.`;
2. кавычки `‘’‚‛′` → `'`, `“”„‟″«»` → `"`, тире `–—−` → `-`, `…` → `...`, NBSP → пробел;
3. схлопнуть пробельные символы в один пробел и обрезать края;
4. перевести в нижний регистр (`toLocaleLowerCase('en')`).

`lines` — тексты строк `.answer-line` после `answerText`. Строки склеиваются через пробел, и для каждой запоминается смещение начала.

**Шаги (первый найденный выигрывает):**
1. **Контекст целиком.** `norm(m.context)` как подстрока.
2. **Начало контекста.** Если контекст длиннее 80 символов: первые 80 символов `norm`, обрезанные по границе слова (сервер мог укоротить или переписать конец).
3. **Название.** `norm(m.recognized.title)`, с проверкой границы слова по краям. Из нескольких вхождений берётся:
   - первое, которое стоит в `strong` (ИИ выделил его жирным);
   - иначе первое по тексту.

**Результат.** Диапазон строк `[first, last]`, которых касается совпадение. Подсвечиваются эти строки целиком: это и есть «место». Если совпало название, подсвечивается одна строка с ним.

**Не найдено, или нет контекста и названия:** `null`.

### В.3 Поведение

- **Найдено.**
  - Со строк прошлого клика снимается `.is-hit`, новым строкам ставится `.is-hit`.
  - Первая строка прокручивается к началу своего контейнера с отступом 24px: в двух колонках — `.answer-col-text`, в одной — всё окно.
  - `scroll-margin-top`: 24px. В одной колонке — `calc(var(--top-h) + 16px)`, где `--top-h` — высота `.dialog-top`, её задаёт `setProperty` при открытии и смене ширины.
  - Прокрутка `behavior: smooth`, при `prefers-reduced-motion: reduce` — `auto`.
  - Фокус переходит на первую подсвеченную строку (`tabindex=-1`, `preventScroll`), чтобы диктор прочитал место.
- **Вид подсветки (газетный, не неон).**
  - `.answer-line.is-hit { background: var(--hit); box-shadow: inset 2px 0 0 var(--ink); }`, `--hit: #F3ECD8` (бледная газетная плашка).
  - Если это наш бизнес: `--accent-tint` и полоса `--accent`, как у строки «Your business».
  - Подсветка держится до следующего клика или смены ответа. Без анимации и без затухания.
- **Не найдено.**
  - Без прокрутки. Под строкой этого бизнеса появляется `p.mention-note`: `Couldn't find this in the full answer.` (13px, `--ink-2`).
  - То же объявляется в `#answer-status` (`aria-live=polite`, sr-only).
  - Заметка исчезает при следующем клике.

---

## Г. Лента ответов сверху окна

### Г.1 Геометрия: `stripLayout(points, {width, narrow})`, чистая функция, экспорт

- **Переиспользуем код графика.** Из `chartLayout` выносятся без изменения поведения:
  - `timeXs(times, lo, hi, G)` → `{cxs, mode, gap}`: x по времени, `spreadAcross` и сжатый режим;
  - `rankScale(positions)` → `{maxPos, ticks}`.
  - Вывод `chartLayout` должен совпасть байт в байт: проверки `chart-geometry.js` и fuzz-тест проходят без правок.
- **Размеры ленты.**
  - `W = clamp(width, 200, 900)`.
  - `H = 56`, на телефоне `narrow` — `48`.
  - Без осей, сетки и подписей.
- **Точки.**
  - Назван с местом: `y` от 8 (1-е место) до `H - 22` (`maxPos`), по шкале `rankScale`.
  - Без места («Not ranked»): `y = H - 8`, на тонкой полосе `--tint` высотой 12.
  - Линия `--accent` 1px соединяет только идущие подряд точки с местом, как на графике.
  - Минимальный шаг `G = 14`. Если точки не помещаются — сжатый режим, как в графике, `r` не меньше 2.5.
- **Вид точек.**
  - Назван: заливка `--accent`, `r 4`.
  - Не назван: `--paper` с обводкой 1.5 `--ink-2`, `r 4`.
  - **Текущая:** кольцо `r 8`, обводка 1.5 `--ink`, точка `r 5`, `aria-current="true"`.
  - Hover и `:focus-visible` (только CSS): кольцо `--ink` 2px.
- **Зона нажатия.** Круг `r = min(gap/2, 22)`, в своём слое под точками, как `.hits` у графика.
- **Перерисовка.** По `ResizeObserver` на `.answer-nav`. Отключается при закрытии окна.

### Г.2 Строка ленты (`.answer-nav`)

- **Сетка:** `[позиция] [‹] [svg] [›]`. Позиция: `p#answer-pos`, 13px, tabular-nums.
- **Текст позиции:** `Answer 4 of 5 · 21 Oct, 22:16`, у последнего ответа `Answer 5 of 5 (latest) · …`.
- **Телефон:** позиция над рядом `‹ svg ›`.
- **Стрелки.**
  - `button.nav-arrow`, 44×44 (на coarse 48), глиф `‹`/`›` (`aria-hidden`), `aria-label` `Previous answer` / `Next answer`.
  - На концах `aria-disabled="true"`, а не `disabled`, чтобы фокус не терялся. Цвет `--ink-3`, клик ничего не делает.

### Г.3 Управление

- **Клик:**
  - по `‹`/`›` — соседний ответ;
  - по точке — этот ответ.
- **Клавиши в окне** (`keydown` на `dialog`), `←`/`→` — предыдущий и следующий ответ. Не срабатывают, если:
  - нажаты Alt, Ctrl, Meta или Shift;
  - `e.repeat` (зажатая клавиша не шлёт пачку запросов);
  - цель внутри `.popup-tabs` или `.pdf-menu`;
  - идёт подготовка PDF.
- **Home / End.** Первый и последний ответ, только когда фокус на точке ленты: в колонках Home и End прокручивают.
- **Точки ленты.**
  - `g.sp`, `role="button"`, бегущий tabindex: `0` только у текущей.
  - `aria-label` и `<title>` = `pointLabel(i, n)`, тот же текст, что у графика.
  - Enter и Space на точке открывают её ответ. Стрелка с фокусом на точке открывает соседний ответ, фокус переходит на новую текущую точку.
- **Фокус после перехода:**
  - со стрелки — остаётся на стрелке;
  - с точки — на новой текущей точке.

### Г.4 Переход и загрузка

`go(i)`:
1. **Сразу из точки, без ожидания сети:**
   - `state.index = i`, `seq += 1`;
   - перерисовать ленту: новая текущая точка, состояние стрелок;
   - обновить `#answer-pos`;
   - в `.answer-headline` — дату и итог.
2. **Ответ уже в `details`:** показать его сразу, без запроса.
3. **Иначе загрузка:**
   - `.answer-cols` получает `aria-busy="true"` и класс `.is-loading`: старое содержимое с `opacity: .45`, `pointer-events:none`, подсветка снята;
   - в `.answer-headline` строка `Loading the answer…` (`.loading-line`, `role=status`);
   - запрос `GET /analytics_data/<id>.json`.
4. **Защита от устаревших ответов.**
   - Запрос запоминает свой `seq`. После `await` результат рисуется, только если `mySeq === state.seq` и окно ещё в DOM.
   - В кэш он кладётся в любом случае.
   - Отменять запрос не нужно: `api.js` не поддерживает `signal`.
5. **После отрисовки:**
   - обе колонки прокручены в начало;
   - `#answer-status` объявляет `pointLabel` нового ответа.
6. **Ошибка.** В `.answer-cols` вместо содержимого `errorBlock(T.couldntLoadAnswer)`, `Try again` повторяет этот `id`. Итог в заголовке остаётся: он из точки.

**Заголовки:**
- `h2#answer-title` = `Answer from <Product>`, меняется только при смене ассистента;
- `document.title` не меняется (кроме печати, Е.5).

---

## Д. Вкладки ассистентов в окне

- **Вкладки.** `.popup-tabs` — те же кнопки `.switch .switch-tab` с `aria-pressed`, что на странице, `role="group"`, `aria-label` `AI assistant`.
  - Порядок и подписи как в `/llms`, только `active` (через `llmTab`).
  - При одном активном ассистенте ряда вкладок нет.
- **Клик по другой вкладке:**
  1. `aria-pressed` переключается сразу; `seq += 1`; меняется `h2`; строка 2 заголовка показывает нового ассистента.
  2. **Точки.**
     - Если они есть в `pointsByLlm`, берутся оттуда.
     - Иначе `GET /analytics_data.json?air_place_id=<place>&air_question_id=<q>&air_llm_id=<llm>`. Пока он идёт, вместо svg ленты стоит `Loading answers…`, колонки затемнены.
     - Сортировка: `created_at`, затем `id`; отбрасываются записи с битой датой и без целого `id` (правило `records` и Г1).
  3. **Ближайший по времени ответ.**
     - Выбирается минимальный `|t − t_cur|`, где `t_cur` — `created_at` ответа, открытого до переключения.
     - **Ничья — более ранний ответ** (затем меньший `id`): тот, что уже существовал в момент сравниваемого ответа.
     - Затем `go(index)` (Г.4). Вкладка — явное действие для этого ответа, поэтому запрос его деталей разрешён.
  4. **Ответов нет.**
     - Окно не закрывается.
     - В ленте `p.notice`: `${Product} hasn't answered this question yet.`; стрелок, позиции и колонок нет.
     - Итог в заголовке скрыт, строка 2 показывает ассистента без даты.
     - `Save as PDF` с `aria-disabled`.
     - Вкладки работают, можно вернуться.
  5. **Ошибка загрузки точек.** В ленте `errorBlock(T.couldntLoadAnswers)` с `Try again`. Колонки пустые.
- **Возврат на исходного ассистента.** Точки берутся из `pointsByLlm`, без запроса.
- **Страница не синхронизируется.** После закрытия окна вкладка на странице, адрес и график остаются прежними.

---

## Е. Сохранение в PDF

### Е.1 Меню

- **Кнопка.** `button.pdf-button` в `.dialog-head` слева от `Close`: `Save as PDF`, `aria-expanded`, `aria-controls="pdf-menu"`.
- **Меню.** `div#pdf-menu.pdf-menu` под кнопкой. Это раскрывающийся блок, а не `role=menu`: обычные кнопки, Tab по ним, Esc закрывает. Клик вне меню закрывает его.
- **Пункты.** `n` — число ответов текущего ассистента в окне.

| n | Пункты |
|---|---|
| 1 | `This answer` |
| 2–6 | `This answer`, `All n answers` |
| 7–13 | `This answer`, `Last 7 answers`, `All n answers` |
| ≥ 14 | `This answer`, `Last 7 answers`, `Last 14 answers` |

  Так «меньше N — берём все доступные» видно прямо в подписи.
- **«Last N».** Последние N по времени, независимо от того, какой ответ сейчас открыт.

### Е.2 Подготовка

- **`This answer`.** Детали текущего ответа берутся из кэша. Если их нет (ошибка или ещё грузятся), сначала один запрос, затем печать.
- **7 / 14 / All.**
  - Меню заменяется полосой `.pdf-progress` под `.dialog-head`: `Preparing 3 of 7…` (`role=status`) и `button` `Cancel`.
  - Запросы по одному, строго последовательно, от новых к старым. Ответ из кэша берётся сразу, без запроса и без паузы.
  - Пока идёт подготовка: стрелки, точки ленты, вкладки и кнопка PDF стоят с `aria-disabled`, ←/→ не работают. Окно можно читать, переход к упоминанию работает.
  - `Cancel`, Esc или закрытие окна: `prepRun += 1`, результат текущего запроса игнорируется (в кэш он попадает), печати нет. Полоса исчезает, фокус на кнопке PDF.
- **Ошибки (кроме 401/403, которые обрабатываются глобально).**
  - Цикл не останавливается.
  - В конце полоса показывает `2 of 7 answers couldn't be loaded: 18 Oct, 09:12; 19 Oct, 21:00.` и кнопки `Try again` (запросить только неудачные) и `Save without them`.
  - В отчёте на месте такого ответа раздел с датой и строкой `This answer couldn't be loaded.`.
- **Лимиты.**
  - Не больше 14 запросов за одно нажатие.
  - Ни одного запроса до нажатия пункта меню.
  - Одна подготовка за раз.

### Е.3 Отчёт (`section#print-report`, прямой потомок `body`, строится из `h()`)

На экране `display:none` и `aria-hidden="true"`.

- **Обложка** (только для 7 / 14 / All; у одного ответа обложки нет, сразу раздел ответа):
  - `h1` (serif): `How AI names WOLK`;
  - `dl`:
    - `Business`;
    - `You offer`;
    - `Question`;
    - `AI assistant` (`assistantText`);
    - `Period` (`15 Oct 2026, 09:12 – 21 Oct 2026, 22:16`);
    - `Answers` (`Last 7` / `All 5`);
    - `Generated` (`21 Oct 2026, 22:40 (BST)`);
  - таблица-сводка: `Answer` (`5 of 5`) · `Answered` · `Result`, по строке на ответ;
  - строка `Times are in your time zone (BST).`
- **Раздел ответа** (`section.pr-answer`), от новых к старым:
  - `h2` `Answer 5 of 5 · 21 Oct 2026, 22:16 (BST)`; номер — позиция в полном ряду ассистента;
  - для одного ответа над ним ещё строка с бизнесом, предложением, вопросом и ассистентом;
  - итог `Your business was named 3rd` и при необходимости not-ranked note;
  - `Businesses named (6)`: нумерованный список с цитатами; наш бизнес жирный, с меткой `Your business` и левой линией 2pt;
  - `Full answer`: `answerText(response_text)`, `**` → жирный.

### Е.4 Стили печати (в `styles.css`)

```
#print-report { display: none; }
@media print {
  @page { size: A4; margin: 18mm 16mm 20mm;
          @top-left { content: "AI check"; font: 8pt system-ui; color: #000; }
          @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt system-ui; } }
  body > :not(#print-report) { display: none !important; }   /* app, the open dialog, its backdrop */
  #print-report { display: block; color: #000; background: #fff; font: 10pt/1.45 system-ui; }
  #print-report * { color: #000 !important; background: transparent !important; box-shadow: none !important; }
  .pr-cover { break-after: page; }
  .pr-answer + .pr-answer { break-before: page; }
  .pr-answer h2, .pr-answer h3 { break-after: avoid; }
  .pr-mention { break-inside: avoid; }
  .pr-text { font: 10.5pt/1.5 Georgia, serif; white-space: pre-wrap; orphans: 3; widows: 3; }
}
```
- **Колонтитулы.** `@page`-поля с динамическим текстом браузеры не поддерживают. Поэтому сверху только `AI check`, снизу номер страницы; бизнес и вопрос есть на обложке и в шапке каждого ответа. Где margin-box не поддерживается, колонтитулов просто нет, отчёт остаётся полным. Колонтитулы самого браузера — на выбор пользователя в диалоге печати.

### Е.5 Печать и уборка

1. Отчёт добавляется в `body`. Старый `document.title` сохраняется, затем `document.title = T.pdfFileTitle(...)` → `WOLK – Claude – Last 7 – 2026-10-21` (без `/ : ?`; Chrome берёт его как имя файла).
2. Вешается `addEventListener('afterprint', cleanup, {once:true})`, затем вызывается `window.print()`.
3. `cleanup`: удалить `#print-report`, вернуть заголовок, убрать полосу, фокус на кнопку PDF.
   - Вызывается по `afterprint`, а также при закрытии окна и перед следующей подготовкой.
   - **Не** вызывается сразу после возврата из `print()`: на iOS он возвращается до печати.

---

## Тексты (texts.js, английский)

- **Убираем:** `chartContext`, `aboutAnswer`, `fullAnswer(p)`.
- **Меняем:** `hotelsNamed` → `'Businesses named'`.
- **Добавляем:**
```
fullAnswerTitle: 'Full answer',
showInAnswer: ', show it in the full answer',
notInAnswer: "Couldn't find this in the full answer.",
prevAnswer: 'Previous answer', nextAnswer: 'Next answer',
stripLabel: (p) => `${p}'s answers to this question`,
stripPosition: (i, n, latest, when) => `Answer ${i} of ${n}${latest ? ' (latest)' : ''} · ${when}`,
popupNoAnswers: (p) => `${p} hasn't answered this question yet.`,
savePdf: 'Save as PDF', pdfThis: 'This answer',
pdfLast: (n) => `Last ${n} answers`, pdfAll: (n) => `All ${n} answers`,
pdfPreparing: (i, n) => `Preparing ${i} of ${n}…`, cancel: 'Cancel',
pdfFailed: (k, n, whens) => `${k} of ${n} answers couldn't be loaded: ${whens}.`,
pdfSaveWithout: 'Save without them', pdfMissing: "This answer couldn't be loaded.",
reportTitle: (place) => `How AI names ${place}`,
reportPeriod: 'Period', reportAnswers: 'Answers', reportGenerated: 'Generated', reportAnswered: 'Answered', reportResult: 'Result',
reportScope: (kind, n) => (kind === 'last' ? `Last ${n}` : kind === 'all' ? `All ${n}` : 'This answer'),
reportAnswerHead: (i, n, when) => `Answer ${i} of ${n} · ${when}`,
pdfFileTitle: (place, product, scope, ymd) => `${place} – ${product} – ${scope} – ${ymd}`.replace(/[\/\\:*?"<>|]/g, ' '),
```

---

## Критерии приёмки (проверяемые)

**A. Колонка 4**
1. При 1440×900 у `.chart-question` вычисленный `display:none`, `.chart-context` в DOM нет. При 375 и 800 `.chart-question` виден, высота не больше 2 строк, `.chart-context` нет.
2. `#latest-meta` = `Latest answer · <when> · not named` (без имени ассистента). `latest-inside` и `Read the latest answer` на месте.

**Б. Раскладка окна**

3. При 1440×900 ширина окна 1100 ± 1. Левая и правая колонки рядом, у каждой `overflow-y:auto`. Прокрутка правой не меняет `scrollTop` левой и положение `.answer-headline`.
4. Полный текст виден сразу, `details`/`summary` в окне нет. `**x**` → `strong`.
5. При 375 окно на весь экран, одна колонка (список выше текста), без горизонтальной прокрутки. `.dialog-top` липкий.
6. Esc закрывает окно, фокус возвращается на исходную точку или ссылку, даже после листания и смены ассистента. Адрес, `aria-pressed` на странице и `#chart-summary` такие же, как до открытия.

**В. Переход к упоминанию**

7. Клик или Enter по бизнесу из образца контракта (Pullman…) ставит `.is-hit` строке с `**Pullman Sochi Centre**`. Эта строка в видимой области `.answer-col-text`, фокус на ней.
8. Тесты `findMention` (unit):
   - совпадение по контексту с `’` вместо `'` и двойными пробелами;
   - контекст с `**` внутри;
   - контекст, переписанный после 80 символов → совпадение по началу;
   - только название, в `strong` и без;
   - ничего не найдено → `null`.
9. Ничего не найдено: прокрутки нет (`scrollTop` не меняется), под строкой `Couldn't find this in the full answer.`, тот же текст в `#answer-status`.

**Г. Лента**

10. Детальный запрос уходит только по явному действию. Наведение и фокус на точках и стрелках дают ноль `GET /analytics_data/<id>.json`. Открытие окна — ровно один запрос.
11. `→` грузит следующий `id` (ровно один запрос), `#answer-pos` = `Answer k+1 of n · …`. На последнем ответе у `›` `aria-disabled="true"` и запроса нет. Возврат `←` к уже загруженному ответу — без запроса.
12. Защита от устаревших ответов: в моке ответ A медленный, B быстрый, нажатия A→B. Рисуется B, поздний A не перезаписывает его.
13. Пока грузится: `.answer-cols[aria-busy=true]` с классом `.is-loading`, итог в заголовке уже от новой точки.
14. Удержание `→` (`repeat:true`) не шлёт запросов. Alt+← не листает.
15. `chartLayout` выдаёт то же, что в базе (снимок на 3 фикстурах). `stripLayout`: точки не пересекаются, текущая внутри `W`, последняя справа.

**Д. Вкладки**

16. Клик по второй вкладке: один `GET /analytics_data.json?...&air_llm_id=<2>`, затем один детальный запрос ответа, ближайшего по времени. Ничья → более ранний. Повторный клик по первой вкладке запросов не шлёт.
17. Ассистент без ответов: окно открыто, `${Product} hasn't answered this question yet.`, у PDF `aria-disabled`, вкладки работают.

**Е. PDF**

18. Пункты меню соответствуют таблице Е.1 для n = 1, 5, 9, 14.
19. `Last 7` при 9 ответах (детали не в кэше) и заглушке `window.print`: ровно 7 последовательных детальных запросов (каждый начинается после конца предыдущего), прогресс `Preparing i of 7…`. Во время `print()`: `document.title` = `WOLK – Claude – Last 7 – <ymd>`, в отчёте 1 обложка и 7 `.pr-answer`. После `afterprint` отчёта нет, заголовок прежний.
20. `Cancel` на 3 из 7: больше запросов нет, `print` не вызван, отчёта нет.
21. Ответ 500 на один id: `1 of 7 answers couldn't be loaded: …`. `Try again` запрашивает только его. `Save without them` печатает с `This answer couldn't be loaded.`.
22. Эмуляция `media: print` (CDP `Emulation.setEmulatedMedia`): `#app` и `dialog` с `display:none`, `#print-report` с `display:block`, цвет текста `rgb(0, 0, 0)`.

**Общее**

23. Ни одного нового файла (релиз из 10 файлов), нет `style="`, `innerHTML`, `localStorage`, `sessionStorage`, `indexedDB`. Запросы только `/api/air/v1/*`, `/ai-connect/*`. Hover- и focus-слушателей нет.

---

## Какие тесты меняются

| Файл | Что меняется |
|---|---|
| `tests/e2e/ui.js` | Читатель окна: убрать `.answer-meta dt/dd`, `summary`, `details .answer-text`; добавить `.answer-headline` (строки 1–2), `.answer-col-text .answer-text`, `#answer-pos`, вкладки. `chartQuestion` остаётся, `context` убрать. |
| `tests/e2e/answer-popup.test.js` | О2: новый порядок (`dialog-head` → вкладки → лента → заголовок → итог → колонки). `POPUP_TEXT`: без `.answer-label` и `summary`, с `.answer-headline`, `.mention-jump`, `#answer-pos`. О4 на 375: клик по `summary` убрать, проверить одну колонку. Проверка на `.dialog-body` заменяется на `.answer-dialog`/`.answer-cols`. |
| `tests/e2e/analytics-page.test.js` | Порядок (стр. ~542) без `chart-context`. Чтение `context` (82–83) и стили `.chart-context` (176) убрать. Текст `#latest-meta` без ассистента. Новые проверки A1 на 1440 и 375. |
| `tests/e2e/chart.test.js` | Список селекторов (~468) без `.chart-context`; ожидание `meta` без «Claude»; ожидание `dialog details.full-answer` (~591) → `.answer-col-text .answer-text`. |
| `tests/e2e/analytics.test.js` (287–288), `tests/e2e/quality.test.js` (92, 147), `tests/contract/consumer.test.js` (235), `tests/contract/samples.test.js` (250) | Клик по `details.full-answer > summary` убрать: текст виден сразу. |
| `tests/unit/texts.test.js` | Убрать `fullAnswer`, `chartContext`; добавить новые строки (`stripPosition`, `pdfLast/pdfAll`, `pdfFileTitle` без запрещённых символов). |
| `tests/e2e/mutants.test.js` | Проверить мутанты, завязанные на `summary` и `.answer-meta`; добавить: «детальный запрос по фокусу на точке ленты», «←/→ без защиты от устаревших ответов». |
| **Новые** | `tests/e2e/popup-nav.test.js` (Г, Д), `tests/e2e/popup-pdf.test.js` (Е, с заглушкой `window.print`), `tests/unit/find-mention.test.js` (В.2), `stripLayout` в `chart-geometry.js` и fuzz. |
| `tests/helpers/mock.js` | Задержка ответа по id (для п. 12), 500 по id (п. 21), ≥ 14 точек для одного вопроса и ассистента. |

Набор запускать отдельно, `npm test` из `/Users/hereiam/dev/AICONNECT`.
