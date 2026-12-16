# ТЗ v6: подсказка «What you offer», цвета ассистентов, ссылка на карту, «что AI говорит о вас» и идеи предложений (AI check)

23 Oct 2026 · база: сборка «55-23», копия для отката
`/private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/baseline-55-23/` · контракт 1.2.0 (строгий, без изменений).
Решения владельца от 23 Oct 2026, пункты 1–4. Скриншоты: `images/24.jpg` (предложения The Petersham Hotel: место «Richmond Hill», дубли «Thames views» / «River views», общее «Classic English hotel»), `images/25.jpg` (окно ответа, «Businesses named (5)», в цитатах улицы и почтовые индексы UK: «1 Station Parade, Kew TW9 3PS», «24 Hill Street, TW9 1TW»).
Всё, что здесь не названо, остаётся как есть (README «Source of truth», ТЗ v2–v5). Пункт 5 владельца: больше ничего не меняется.

## 0. Рамки (не меняются)

- **Релиз — те же 10 файлов.** Правки в `app.js`, `texts.js`, `styles.css`. `api.js`, `auth.js`, `dom.js` и 3 копии `index.html` не трогаем. Библиотек нет. Вне релиза: `mock/server.js` (данные для проверки, §4.9), тесты, README.
- **CSP `style-src 'self'`.** Никаких `style=""`. Цвет серии задаётся классом (`series-1` … `series-6`), а не атрибутом; динамика только через `el.style.setProperty`.
- **DOM только из текста** (`h()` / `svg()`), без `innerHTML`. Ссылка на карту строится так же, `href` — строка из `mapsUrl()` (§3.2).
- **Запросы.** Только `/api/air/v1/*` и `/ai-connect/*`, только эндпоинты контракта 1.2.0. Новых фоновых запросов нет. Единственные новые запросы — `POST /offerings` и следом `GET /offerings`, и только по нажатию «Add as something you offer» (§4.6). Ссылка на карту — переход, который делает сам человек; фронт по ней ничего не запрашивает (§3.1). Никаких hover/focus/prefetch, правило `static.test.js` остаётся.
- **Хранение.** Только cookie с JWT. Память страницы (`mem`) как в ТЗ v5 §1.
- **Вид.** FT/NYT: волосяные линии, тона чернил, бумага. Цвет появляется только в метках данных (точки, линии, значки серий). Текст никогда не красится в цвет серии. Бирюзовый `--accent` с этой сборки значит только «твой бизнес» (§2.6). Тёмной темы в приложении нет (`color-scheme: light`), палитра подобрана под светлую бумагу.
- **Тексты.** Простой деловой английский, одинаковый для любой категории (Hotel, Cafe, Restaurant, Company и будущие). Ни одного слова, которое подходит только отелю или кафе.

---

## 1. Подсказка на экране «What you offer»

### 1.1 Что не так сейчас

Над списком стоит общее `Tick what your business offers, or add your own. This is what people ask AI assistants about.` Владелец не знает, сколько пунктов отмечать и какие. На скриншоте 24 видно, что получается: место («Richmond Hill»), дубли («Thames views» и «River views»), общие слова («Classic English hotel», «Independent hotel»). По таким пунктам вопросы к AI бесполезны: графики пустые или «not named».

### 1.2 Новые строки (`texts.js`)

| Ключ | Было | Стало |
|---|---|---|
| `offerHint` (есть пункты) | `Tick what your business offers, or add your own. This is what people ask AI assistants about.` | `Tick 5–8 things people choose you for, in the words they'd use: a dish, a service, a view, an occasion.` |
| `offerHintEmpty` (пунктов нет) | `Add what your business offers, one at a time. For example: Breakfast, Dog-friendly, Free Wi-Fi.` | `Add 5–8 things people choose you for, one at a time, in the words they'd use: a dish, a service, a view, an occasion.` |

- Текст владельца взят как есть. Он отвечает на «сколько?» (5–8), «что?» (то, за что выбирают) и «какими словами?» (как сказал бы гость или клиент). Примеры — категории («a dish, a service, a view, an occasion»), а не слова одной отрасли. Поэтому строка подходит и отелю, и кафе, и компании.
- **Про район ничего не пишем.** Бэкенд не подтвердил, что район входит в каждый вопрос (README, вопрос бэкенду). Фраза «Skip your location: it is already part of every question» из черновика владельца не используется.
- Тире в «5–8» — короткое (en dash, U+2013), апостроф в «they'd» — прямой `'`, как в остальных строках `texts.js`.
- Место и вид прежние: `main h1 + p.muted` под названием бизнеса, 15/22 `--ink-2`. Плейсхолдер поля `e.g. Breakfast` не меняется.
- `ownPlaceholder`, кнопки, счётчик, логика Save, запросы — без изменений.

### 1.3 Тесты

- `tests/unit/texts.test.js:247–248` — новые строки.
- `tests/unit/static.test.js:56` — новая `offerHint`.
- `tests/e2e/offers.test.js:437, 466` — новые `hint` (пустой бизнес и бизнес с пунктами).

---

## 2. Цвет у каждого ассистента

### 2.1 Правило

- **Цвет — это ассистент.** Он определяется индексом ассистента среди *активных* (порядок `GET /llms`), как сейчас форма и линия (`styleOf`). Цвет не зависит от того, кто ещё выбран: у Claude один и тот же цвет, когда он один на графике, рядом с ChatGPT или во всплывающем окне.
- **Формы и стили линий остаются.** Это вторая, независимая от цвета подсказка (для дальтоников, ч/б печати и forced-colors).
- **Назван — заливка цветом ассистента. Не назван — полая фигура:** заливка `--paper` (на белом в окне — `--surface`), обводка цветом ассистента. Назван без места — тоже заливка, как сейчас.
- **Бирюзовый `--accent` больше не значит «назван»** ни на одной метке данных (§2.6).
- **Поддерживаем до 6 ассистентов.** Седьмой и дальше идут по кругу (цвет и стиль вместе, `(index % 6)`): так в одной группе никогда не встречаются два одинаковых *набора* цвет+форма+линия, пока ассистентов не больше 6.

**Отступление от формулировки владельца, на подтверждение.** В решении 2 сказано: «single-assistant view uses the first colour». Если понимать буквально (один на графике — всегда цвет 1), Claude в одиночку был бы синим, а вместе с ChatGPT стал бы ржавым. Это перекрашивание выживших серий (правило dataviz «colour follows the entity, never its rank») и путает: человек запоминает «Claude — ржавый». Поэтому один ассистент на графике рисуется **своим** цветом. Когда активен только один ассистент, это и есть цвет 1, то есть буквальный случай решения выполняется. Вопрос записан в README (§5, вопрос 27).

### 2.2 Палитра

Токены в `:root` (`styles.css`), рядом с `--accent`:

| Токен | Hex | Оттенок | OKLCH L / C / h | Контраст: `--paper` #FAF9F6 | `--surface` #FFFFFF | `--tint` #F1EFE9 (полоса «Not ranked») | ΔE до `--accent`: обычное / протан / дейтан / тритан |
|---|---|---|---|---|---|---|---|
| `--series-1` | `#5188CD` | васильковый синий | 0.620 / 0.120 / 255 | 3.47:1 | 3.65:1 | 3.17:1 | 18.2 / 17.5 / 16.9 / 13.6 |
| `--series-2` | `#823B15` | ржавый | 0.440 / 0.110 / 45 | 7.71:1 | 8.12:1 | 7.06:1 | 18.4 / 13.6 / 10.5 / 22.1 |
| `--series-3` | `#593F91` | глубокий фиолетовый | 0.439 / 0.130 / 295 | 7.84:1 | 8.25:1 | 7.18:1 | 17.5 / 14.4 / 11.2 / 10.0 |
| `--series-4` | `#AC7D1B` | охра | 0.621 / 0.120 / 80 | 3.50:1 | 3.68:1 | 3.20:1 | 21.8 / 15.1 / 20.8 / 22.8 |
| `--series-5` | `#C95A8B` | розово-винный | 0.620 / 0.150 / 355 | 3.75:1 | 3.95:1 | 3.43:1 | 26.9 / 6.5 / 15.2 / 28.5 |
| `--series-6` | `#499537` | листовой зелёный | 0.600 / 0.150 / 140 | 3.54:1 | 3.73:1 | 3.24:1 | 16.8 / 16.5 / 16.8 / 11.6 |

ΔE — евклидово расстояние в OKLab ×100 (метод skill dataviz). При 4 ассистентах на сегодня (ChatGPT, Claude, Deepseek, Grok по порядку `GET /llms`) это синий, ржавый, фиолетовый, охра.

**Как подбиралась.** Цвета не на глаз. Перебор по сетке OKLCH (L 0.44–0.64, C 0.10–0.155) для шести семейств оттенков, кандидаты отбирались так:

- контраст к бумаге ≥ 3.3:1;
- обычное ΔE до `--accent` ≥ 16, CVD ΔE до него ≥ 6.

Цель максимизации — наихудшее расстояние на парах, которые встречаются на деле:

- все пары первых четырёх слотов (сегодня 4 ассистента, на графике любые двое могут оказаться рядом);
- соседние пары всех шести.

Порядок семейств (синий, ржавый, фиолетовый, охра, розовый, зелёный) выбран из перебранных порядков по тому же критерию. Тёмные ржавый и фиолетовый стоят между светлыми, поэтому соседей разводит и светлота, а не только оттенок. Хроматичность ограничена 0.15, чтобы цвета оставались спокойными, газетными.

**Проверка валидатором skill dataviz** (`scripts/validate_palette.js`, Machado–Oliveira–Fernandes 2009, тяжесть 1.0; поверхность `#FAF9F6`):

```
node validate_palette.js "#5188CD,#823B15,#593F91,#AC7D1B,#C95A8B,#499537" --mode light --surface "#FAF9F6"
  [PASS] Lightness band       all 6 inside L 0.43–0.77
  [PASS] Chroma floor         all 6 >= 0.1
  [PASS] CVD separation       worst adjacent #499537↔#C95A8B ΔE 9.3 (deutan) · tritan 7.3
  [PASS] Normal-vision floor  worst adjacent #C95A8B↔#AC7D1B ΔE 18.5
  [PASS] Contrast vs surface  all 6 >= 3:1                     → exit 0

node validate_palette.js "#5188CD,#823B15,#593F91,#AC7D1B" --mode light --surface "#FAF9F6" --pairs all
  [PASS] CVD separation       worst all-pairs #593F91↔#5188CD ΔE 18.0 (deutan) · tritan 14.6
  [PASS] Normal-vision floor  worst all-pairs #AC7D1B↔#823B15 ΔE 19.4 → exit 0

node validate_palette.js "<все 6>" --pairs all
  [FAIL] CVD separation       worst all-pairs #499537↔#AC7D1B ΔE 3.6 (protan)
  [FAIL] Normal-vision floor  #499537↔#AC7D1B ΔE 13.9
```

Что это значит:

- **До 4 ассистентов** любые два цвета различимы и при протанопии/дейтанопии (≥ 18), и при обычном зрении (≥ 19). Это с запасом выше цели 8 и порога 15.
- **5–6 ассистентов:** соседние слоты проходят все проверки. Но охра (4) и зелёный (6) при протанопии почти сливаются. По методу skill все 6 цветов попарно различить нельзя при любом порядке. Поэтому пара 4↔6 различается вторым каналом: треугольник вершиной вверх против круга с точечной линией (§2.3). Цвет здесь — усиление, а не единственный признак. Пару 1↔5 (ΔE 11 протан) тоже держат форма и линия.
- **Контраст ≥ 3:1** для линий и меток (WCAG 1.4.11) на всех трёх фонах, где лежат метки: бумага, белое окно, серая полоса «Not ranked». Самый слабый — синий на полосе, 3.17:1.

Цифры для README и тестов — эти. При любой правке hex прогнать оба вызова валидатора снова и обновить таблицу.

### 2.3 Стили серий (`app.js`)

`SERIES_STYLES` получает 6 записей. Поле `tone` удаляется (тона чернил у линий больше не нужны), добавляется `slot`:

```js
export const SERIES_STYLES = [
  { slot: 1, shape: 'circle', dash: null },
  { slot: 2, shape: 'square', dash: '6 4' },
  { slot: 3, shape: 'diamond', dash: '2 3' },
  { slot: 4, shape: 'triangle', dash: '10 3 2 3' },
  { slot: 5, shape: 'triangle-down', dash: '14 4' },
  { slot: 6, shape: 'circle', dash: '1 3' },
];
export const seriesOf = (llm, activeLlms) =>
  SERIES_STYLES[Math.max(0, activeLlms.findIndex((l) => l.id === llm.id)) % SERIES_STYLES.length];
```

- `styleOf` в `analyticsScreen` вызывает `seriesOf(llm, activeLlms)`. Окну ответа (`openAnswer`) и матрице нужен тот же `seriesOf`: у них есть `activeLlms`.
- Шестой слот — снова круг, но другого цвета (зелёный против синего: ΔE 23 обычное, 21 CVD) и с точечной линией `1 3`. От слота 1 его отличают цвет и линия. `SHAPE_K`, геометрия, ореолы, кольца фокуса, инварианты M2/M6/M7 не меняются: новых форм нет.
- `.series-N` объявляет цвет для потомков:

```css
.series-1 { --series: var(--series-1); }  /* … до .series-6 */
```

Все правила ниже берут `var(--series, var(--ink-2))`. Запасной цвет `--ink-2` — на случай, если класс не поставлен.

### 2.4 Где появляется цвет

| Место | Сейчас | Стало |
|---|---|---|
| **График, один ассистент** (`positionChart`, single) | линия и заливка `--accent`, полые — обводка `--ink-2` | `svg.chart` получает класс `series-N` своего ассистента. `.line` — `stroke: var(--series)`. `.pt-named .dot` — `fill: var(--series)`. `.pt-not .dot` — `fill: var(--paper); stroke: var(--series)`. Кольцо и выноска последнего ответа, кольцо фокуса — `--ink`, как были. |
| **График, 2+ ассистента** (`multiChart`) | линии в тонах чернил с пунктиром, заливка `--accent` | `polyline.line-multi` и каждый `g.pt` получают `series-N` (класс вместо `tone-*`). Линия — цвет серии + её пунктир, на бумажной подложке (`line-casing`) как сейчас. Фигура: назван — заливка цветом серии, не назван — `--paper` + обводка цветом серии. `.dot-hover` — так же. Ореол `--paper` прежний. |
| **Таблица сравнения** (`#chart-compare`, значок `seriesIcon`) | отрезок линии в тоне чернил, фигура `--ink-2` | `svg.series-icon series-N`: отрезок 28px цветом серии с её пунктиром, фигура залита цветом серии. Имя ассистента рядом — `--ink` (текст не красим). Это **единственная легенда «кто есть кто»**: цвет + форма + линия в одном значке. |
| **Ключ над графиком** (`chartKey`, «Named / Not named») | заливка `--accent` / полый с `--ink-2` | Один ассистент: `.chart-key` получает `series-N`, заливка и обводка — цвет этого ассистента. 2+ ассистента: метки ключа нейтральные (`--ink-2` заливка / `--ink-2` обводка). Ключ объясняет только «залито = назван, пусто = не назван», а «чей цвет» — таблица выше. Строки `legendNamed` / `legendNotNamed` прежние. |
| **Окно ответа: полоса ответов** (`svg.strip`) | линия и заливка `--accent`, полые `--ink-2` | `svg.strip` получает `series-N` ассистента, чья вкладка нажата; при смене вкладки класс меняется вместе с перерисовкой. Точки остаются кругами (в полосе один ассистент). Кольцо текущего ответа — `--ink`. |
| **Окно ответа: календарь** (`.cal-mark`, 5px) | `--accent` / обводка `--ink-2` | Корень календаря получает `series-N` того же ассистента. `.cal-mark-named` — `background: var(--series)`, `.cal-mark-not` — обводка 1.5px `var(--series)`. Размер прежний. |
| **Матрица** (`.cell-mark` в «Compare all questions») | круг 10px `--accent` / полый `--ink-2` | Метка — фигура ассистента этого столбца: `svg.cell-mark series-N` 12×12, `shapePath(shape, 6, 6, 4.4)`. Назван хоть раз в периоде — заливка цветом, ни разу — полая обводка 1.5px. Имя ассистента в клетке и шапке — текст `--ink`. |
| **Конкуренты** (`.rivals`) | меток серий нет | Без изменений: разбивка `ChatGPT 4 of 10 · Claude 0 of 5` — текст. |
| **Шаг 3, переключатели ассистентов** | чёрные чекбоксы | Без изменений. Ключ один, в таблице сравнения (ТЗ v5 A.1). Цветные квадраты на чекбоксах были бы второй легендой. |
| **PDF** (`buildReport`) | меток серий нет | Без изменений. |

### 2.5 Состояния

- **Hover и фокус** на точке: увеличенная фигура того же цвета + кольцо `--ink` 2px. Так же, как сейчас.
- **Неактивная точка полосы** (`aria-disabled`, opacity 0.45) — как сейчас, поверх цвета.
- **`@media (forced-colors: active)`:** `--series-*` не используются. Заливка `CanvasText`, полые — `Canvas` + обводка `CanvasText`, линии `CanvasText`. Ассистентов различают форма и пунктир, этого достаточно.
- **Печать графика** не предусмотрена (печатается только `#print-report`). Правил для печати не добавляем.

### 2.6 Бирюзовый = «твой бизнес»

- `--accent` (#0E6B66) и `--accent-tint` (#E4EFEC) остаются **только** для «Your business»: тег `.tag`, подложка `.mention-ours`, строка `.rival-row.is-ours`, подсветка `.answer-line.is-hit-ours`, а также для новой секции «What AI says about you» (§4.4).
- **На метках данных `--accent` не встречается нигде:** ни в заливке, ни в обводке, ни в линии. Это проверяет тест (§6).
- **Столкновений нет:** ни один цвет серии не похож на бирюзовый. Обычное ΔE до `--accent` ≥ 16.8 у всех шести (таблица §2.2). Зелёный и синий взяты с запасом: зелёный тёплый (h 140), синий светлый (L 0.62), а бирюзовый тёмный (L ≈ 0.48, h ≈ 190).
- Подписи «Named / Not named» по-прежнему означают «назван *твой* бизнес». Но теперь они говорят это через заливку/пустоту, а не через бирюзовый.
- Комментарии в `styles.css` (`--accent: … /* only "your business" */`) и в `app.js` у `SERIES_STYLES` / `multiChart` переписать: «the accent fills named dots» больше неверно.

### 2.7 Тексты для экранных читалок

Без изменений. Подписи точек (`pointLabel`, `pointLabelOf`) уже называют ассистента и результат, цвет в них не нужен.

---

## 3. Ссылка «Map ↗» на Google Maps

### 3.1 Что и почему так

- У каждого бизнеса в «Businesses named» (окно ответа) и в строке таблицы «Who else gets named» есть маленькая текстовая ссылка `Map ↗`. Она открывает поиск Google Maps в новой вкладке.
- **Фронт не делает запроса.** Это обычная ссылка (`<a href target="_blank">`). Браузер переходит по ней только по нажатию человека, страница ничего не загружает с google.com. CSP (`connect-src 'self'`) не затрагивается.
- **Серая зона контракта, принятая владельцем 23 Oct 2026.** Контракт разрешает запросы только к `/api/air/v1/*` и `/ai-connect/*`. Переход по ссылке — не запрос фронта, но это адрес вне наших префиксов. Записать в README «Source of truth» как решение владельца от 23 Oct 2026 (§5).
- `rel="noopener noreferrer"`: новая вкладка не получает `window.opener`, а Google не получает Referer с адресом нашей страницы (в адресе — id бизнеса, вопроса и ассистентов).

### 3.2 Почтовый индекс и запрос (`texts.js`, чистые функции)

```js
// A UK postcode as AI assistants write it: upper case, the space optional (an NBSP too). Not a full validator:
// it stops "Kew TW9 3PS" and "24 Hill Street, TW9 1TW" from being lost; lower case is never taken.
export const UK_POSTCODE = /(?<![\p{L}\p{N}])(GIR[  ]?0AA|[A-PR-UWYZ](?:[0-9][0-9A-HJKPSTUW]?|[A-HK-Y][0-9][0-9ABEHMNPRV-Y]?)[  ]?[0-9][ABD-HJLNP-UW-Z]{2})(?![\p{L}\p{N}])/u;

// The first postcode in a text, written "TW9 3PS" (one plain space before the last three characters), or ''.
export const ukPostcode = (s) => {
  const m = UK_POSTCODE.exec(str(s));
  if (!m) return '';
  const pc = m[1].replace(/[  ]/g, '');
  return `${pc.slice(0, -3)} ${pc.slice(-3)}`;
};

// Google Maps search for a named business: its title, and the postcode its quote gives (if any). Nothing else is
// guessed (no area, no city). '' when there is no title.
export const mapsUrl = (title, postcode = '') => {
  const t = str(title).replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!t) return '';
  const pc = str(postcode).trim();
  const q = pc && !t.toUpperCase().replace(/\s/g, '').includes(pc.replace(/\s/g, '')) ? `${t} ${pc}` : t;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
};
```

- **Окно ответа:** `postcode = ukPostcode(m.context)` — только из цитаты этого упоминания. Не из всего ответа: там может стоять чужой индекс.
- **Конкуренты:** `rivalRows` добавляет каждой строке `postcode` — самый частый индекс среди цитат этого бизнеса в загруженных ответах; при равенстве берётся индекс из самого нового ответа; если индекса нет — `''` (§4.2).
- **Ни района, ни города не угадываем.** Нет индекса — в запросе только название. Если название уже содержит индекс, второй раз он не добавляется.
- Проверено на данных скриншота 25:
  - `ukPostcode('… Kew TW9 3PS. Dedicated…')` → `TW9 3PS`;
  - `mapsUrl('Megan’s Richmond', 'TW9 1TW')` → `https://www.google.com/maps/search/?api=1&query=Megan%E2%80%99s%20Richmond%20TW9%201TW`;
  - `mapsUrl('The Cheesecake Shop, Kew', 'TW9 3PS')` → `…query=The%20Cheesecake%20Shop%2C%20Kew%20TW9%203PS`.

### 3.3 Разметка

```js
const mapLink = (title, postcode) => {
  const href = mapsUrl(title, postcode);
  return href ? h('a', {
    class: 'map-link', href, target: '_blank', rel: 'noopener noreferrer',
    'aria-label': T.mapLabel(str(title).trim()),
  }, T.mapLink, h('span', { class: 'map-arrow', 'aria-hidden': 'true' }, ' ↗')) : null;
};
```

| Ключ `texts.js` | Значение |
|---|---|
| `mapLink` | `'Map'` |
| `mapLabel` | `(t) => \`Open ${t} in Google Maps (new tab)\`` |

Доступное имя: `Open The Cheesecake Shop, Kew in Google Maps (new tab)`. Видимый текст `Map ↗` входит в доступное имя (WCAG 2.5.3): имя начинается не с «Map», но содержит «Maps». Это допустимо, а голосовая команда «click Map» сработает.

### 3.4 Где стоит

**Окно ответа, `li.mention`:**

- Сетка заголовка `.mention-title` меняется с `32px 1fr` на `32px 1fr auto`. Ссылка — третья колонка, по правому краю, на базовой линии имени.
- У ссылки `position: relative; z-index: 1`: она выше растянутого `::after` кнопки `.mention-jump`, который накрывает строку заголовка. Нажатие на «Map» не подсвечивает упоминание в тексте ответа, нажатие на остальную строку — подсвечивает, как сейчас.
- Есть у **всех** бизнесов, включая строку «Your business». Владельцу полезно проверить, как его находит карта.
- Нет, если у упоминания пустое название.

**«Who else gets named», `th.rival-business`:**

- Ссылка после имени (и тега `Your business`), через 8px, в той же ячейке. На телефоне строка таблицы становится карточкой, ссылка остаётся в той же ячейке после имени.
- Для строки без упоминаний (`row.x === 0`, только своя строка) ссылки нет: в загруженных ответах нечего искать.

**Вид:** `font: 600 13px/18px var(--sans)`, цвет `--ink-2`, подчёркивание 1px `--hairline-strong` со сдвигом 3px; на hover/focus — `currentColor`. Перенос внутри запрещён (`white-space: nowrap`). Цель нажатия: `display: inline-flex; align-items: center; min-height: 32px`, на `(pointer: coarse)` — 44px. Высоту строки она не меняет: в `.mention-title` `margin-block: -5px` (coarse: `-11px`). Фокус — общий `:focus-visible` (2px `--ink`).

### 3.5 Чего нет

- **В PDF ссылок нет.** `buildReport` не меняется. Индекс и так виден в цитате, которая уже печатается.
- **В «Copy summary» / «Copy answer» ссылок нет.** `summaryText` и `plainAnswer` не меняются.
- **В матрице и на графике ссылок нет.**

---

## 4. «Who else gets named»: две новые секции

Окно уже по нажатию загружает детали до 14 ответов на ассистента (ТЗ v5 D). Новые секции строятся **только из этих загруженных деталей** (`mem.details`), без единого нового GET. Строятся там же, где таблица: в `render()` после окончания загрузки, Cancel или Try again. Пока идёт загрузка, их нет, как и таблицы.

### 4.1 Порядок в окне

```
Who else gets named                                        Close
“question” · From all 10 ChatGPT answers and all 5 Claude answers
[progress bar]
┌ table: Business | Named in | Usually | Best   (+ Map ↗ у имён)
│ Show all 23
│ footnote (“Usually” appears when …)
├──────────── hairline ────────────
│ WHAT AI SAYS ABOUT YOU                                  (h3)
│ In the AI's own words, from these answers.
│ “Riverside terrace with views of the Thames …”
│   Said in 3 answers: ChatGPT, 22 Oct, 01:01 · Claude, 21 Oct, 15:29 · …
├──────────── hairline ────────────
│ IDEAS FOR WHAT YOU OFFER                                (h3)
│ Words AI used most when it recommended other businesses in these answers.
│ A rough word count, not advice from AI.
│ Takeaway slices · 3 answers          [Add as something you offer]
│ Basque · 2 answers                   [Add as something you offer]
└
```

- Обе секции — `section` с `aria-labelledby` на свой `h3` (`#rivals-about-title`, `#rivals-ideas-title`). Подпись — рубрика шагов (sans 600 12/16, 0.06em, капитель, `--ink-2`), отступ сверху 32px, над ней волосяная линия `--hairline`.
- Если в загруженных ответах не назван ни один бизнес (`rivalsNone`), остаётся только эта строка, секций нет.
- Если не загружен ни один ответ (`!read.length`), область пуста, как сейчас.

### 4.2 Данные: расширение `rivalRows` (`texts.js`)

Каждой строке добавляется:

- `quotes: [{ p, llm, text }]` — непустые `context` всех упоминаний этого бизнеса в загруженных ответах (`trim`, исходное написание), от новых к старым. Одно упоминание = одна цитата; два упоминания в одном ответе = две записи.
- `postcode` — §3.2: самый частый `ukPostcode(text)` среди `quotes`; при равенстве — из самого нового; иначе `''`.

Своя строка (`ours`) собирается по прежнему правилу `oursOf` + `oursKeys`. Сортировка, `x`, `usual`, `best`, `hits` не меняются.

### 4.3 «What AI says about you» — `aboutQuotes(oursRow)`

Чистая функция в `texts.js`. Берёт `oursRow.quotes`, возвращает группы `[{ text, hits: [{ p, llm }] }]`.

- **Ключ для сравнения:**
  - `normMention(text)`;
  - всё, что не буква и не цифра, → пробел;
  - пробелы схлопнуть, `trim`.
- **Дубли:**
  - *точный* — ключи равны;
  - *почти точный* — короткий ключ входит в длинный целиком, а длина короткого ≥ 90% длинного (одна и та же фраза с другой точкой, кавычками, регистром, «and» вместо «&» не ловится — и не надо).
- **Склейка:** проход по цитатам от новых к старым; цитата идёт в первую группу, с которой совпала, иначе открывает новую. Текст группы — самая новая формулировка, `hits` — все ответы группы, без повторов одного ответа.
- **Порядок групп:** число ответов (больше выше), затем самый новый ответ, затем текст.
- **Без лимита:** показываются все группы. Это решение владельца «every quote». На деле их немного: одна цитата на ответ, не больше 14 ответов на ассистента.

**Вид одной группы:**

- `blockquote.about-quote` как `.mention-context`: serif italic 15/23, `--ink-2`, кавычки из CSS, слева 2px `--accent` (это «твой бизнес», §2.6) вместо `--hairline`, без отступа 44px.
- Под ним `p.about-said`, 13/18 `--ink-2`: `Said in 3 answers: ` и кнопки-ссылки ответов через ` · `.
  - Один ассистент в окне — кнопка `22 Oct, 01:01`. Несколько — `ChatGPT, 22 Oct, 01:01`.
  - `aria-label`: `Open ChatGPT's answer of 22 Oct, 01:01`.
  - Нажатие — тот же `openAnswer(hit.p, { ...base, llm }, part.pts, activeLlms, mem, { days, now })`, что у `rival-answer`. Окно ответа открывается поверх, деталь берётся из памяти, ноль запросов.
  - Кнопок больше 4 — показываются 4 самые новые и кнопка `4 more`. Она раскрывает остальные на месте и уходит; фокус переходит на первую раскрытую.
- Кнопки — класс `link`, 13/18 600, `min-height: 32px` (coarse 44px), подчёркивание волосяной линией, как у `.rival-answer`.

**Пустые состояния** (`p.notice`, без кнопок):

- Своя строка `x === 0`: `AI didn't name The Petersham Hotel in these answers.`
- `x > 0`, цитат нет: `AI named The Petersham Hotel in 3 of 15 answers but said nothing more about it.`

Имя — `place.title`, как в таблице.

### 4.4 «Ideas for what you offer» — `offerIdeas()`

Чистая функция в `texts.js`:

```js
offerIdeas({ answers, place, question, offers, keep = new Set() })
  → { n, ideas: [{ key, title, count, by }] }   // n — ответов в расчёте; by — сколько разных бизнесов
```

- `answers` — те же `[{ p, r, llm }]`, что для `rivalRows` (только загруженные).
- `offers` — названия предложений этого бизнеса из `offerings` страницы на момент `render()`.
- `keep` — ключи, добавленные из этого окна (§4.6): их не отфильтровывать как «уже есть», показывать с состоянием `Added`.

**Шаг 1. Источник текста — только чужие рекомендации.** Для каждого ответа и каждого упоминания *не своего* бизнеса (не `isOurs` и не в `oursKeys`) берутся:

- `m.context`;
- строки полного ответа, где AI назвал этот бизнес: `findMention(lines, m)` по `answerLines(r.response_text)`. В `findMention` передаются `{ text, strong: parts.filter((_, i) => i % 2) }`; если `[first, last]` найдены, берутся их тексты.

Одинаковые куски одного ответа берутся один раз. Вступление и заключение ответа («When choosing…») не попадают: их нет в строках упоминаний.

**Шаг 2. Очистка куска:**

1. Вырезать почтовые индексы (`UK_POSTCODE`, глобально), URL (`https?://\S+`, `www\.\S+`) и e-mail (`\S+@\S+`) — каждый заменяется на `" , "`, то есть на границу фразы.
2. Кавычки и апострофы к `'`, тире `–—` к ` - `, Markdown `**`/`__` убрать (как в `normMention`). Регистр пока сохраняется: он нужен для показа.

**Шаг 3. Токенизатор:**

- Разбить на клаузы по `[.,;:!?()\[\]"“”/|•…]` и по ` - ` (тире с пробелами). Дефис внутри слова — не граница: «dog-friendly», «Greek-style».
- В клаузе — слова по пробелам. У слова срезать `'` и `-` по краям и окончание `'s`.
- Слово, где есть цифра или любой символ кроме букв, `'` и `-`, **выбрасывается и рвёт фразу** («24», «1–3», «£15», «5pm», «TW9»).
- Слово короче 3 букв выбрасывается и рвёт фразу.
- Ключ слова: `toLowerCase('en')`, затем простое снятие множественного `s`: если длина ≥ 4 и слово кончается на `s`, но не на `ss`, `us`, `is` — `s` отрезается («views» → «view», «slices» → «slice»; «glass», «menus», «basis» не трогаем). Грубо, но предсказуемо.

**Шаг 4. Фильтры.** Слово с ключом из любого списка ниже — не содержательное, выбрасывается и рвёт фразу:

- **`STOP_WORDS`** (константа в `texts.js`, сравнение по ключу и по исходному lower-case):

```
a about above after again against all almost along already also although always am among an and another any
anyone anything are around as at away back be because been before being below best better between both but by
can could did do does doing done down during each either else enough even ever every few for from further get
gets getting go goes good great had has have having he her here hers him his how however i if in into is it its
itself just keep kind least less like likely little lot lots made make makes many may me might more most much
must my near nearby neither never new next nice no nor not now of off often on once one only or other others our
out over own perhaps quite rather really right same see seen several she should since so some something
sometimes still such sure than that the their them then there these they thing things this those though through
thus to too toward towards under until up upon us usually very via was way we well were what when where whether
which while who whom whose why will with within without would yet you your yours
able absolutely available area areas big choice choices close closest consider dedicated definitely especially
excellent experience famous favourite favorite fine highly ideal include includes including known large local
located location lovely main menu offer offered offering offers option options overall particularly place places
plenty popular range recommend recommended reliable serve served serves serving small solid special spot spots
style top try typically various visit visitors worth
street road lane parade hill square avenue station borough high town city centre center district minutes minute
walk walking side end north south east west central greater uk england british london
```

  Первые три строки блока — служебные английские слова. Дальше — общие слова рекомендаций («popular», «excellent», «recommended»): они есть у всех и ничего не говорят. Последние две строки — слова адреса. «terrace», «garden», «view», «river» **не** стоп-слова: это то, за что выбирают.
- **Слова вопроса:** все ключи из `question.text`. «cheesecake» в вопросе «Where can I eat cheesecake in Richmond, London?» не станет «идеей».
- **Слова названий:** ключи из `recognized.title` всех упоминаний в загруженных ответах и из `place.title`. Это убирает «Kew», «Richmond», «Greek», «Shop».
- **Слова уже существующих предложений:** ключи из каждого `offers` (кроме ключей из `keep`). Если есть «Afternoon tea», то ни «afternoon», ни «tea», ни «afternoon tea» не предлагаются.

**Шаг 5. Термины:**

- униграммы — каждое содержательное слово;
- биграммы — два содержательных слова подряд в одной клаузе (ключ `"riverside terrace"`).

Триграмм нет.

**Шаг 6. Счёт.** Внутри одного ответа — множество терминов: термин считается **один раз на ответ**, сколько бы раз он ни встретился. `count` — число ответов с этим термином. `by` — число разных бизнесов, у которых он встретился.

**Шаг 7. Отбор и порядок:**

1. Оставить `count ≥ 2`.
2. Отбросить термины, чей ключ совпадает с ключом существующего предложения (без учёта регистра), кроме `keep`.
3. Сортировать: `count` по убыванию → биграмма раньше униграммы → `by` по убыванию → алфавит (`localeCompare('en', { sensitivity: 'base' })`).
4. Брать сверху. Униграмма пропускается, если уже взята биграмма с этим словом и `count` униграммы не больше её `count` (слово встречается только в этой фразе). Биграмма после своей униграммы берётся, только если её `count` равен `count` униграммы.
5. Не больше **8**.

**Шаг 8. Название для показа и для POST:** самое частое исходное написание термина (при равенстве — первое встреченное), первая буква заглавная: «takeaway slices» → `Takeaway slices`, «Basque» → `Basque`. Обрезать до 60 символов.

**Прогон на данных скриншота 25 + три ответа-образца** (прототип алгоритма, вопрос про cheesecake в Richmond):

```
Takeaway · 3 answers, Slices · 3, Takeaway slices · 2, Desserts · 2, Seasonal · 2, Basque · 2, Riverside · 2
```

Адреса («Station Parade», «Hill Street»), индексы, «Kew», «Richmond», «cheesecake» и «closest thing» не попали.

**Вид:**

- Вступление `p.sheet-note`, две строки: `ideasIntro` + `ideasRough`.
- Список `ul.ideas`, строка `li.idea` — flex, по краям:
  - слева `span.idea-term` (600 15/22 `--ink`) и `span.idea-count` (13/18 `--ink-2`): `Basque · 2 answers`;
  - справа кнопка (`button.button.button-secondary.button-inline`, 32px, coarse 44px) `Add as something you offer`.
- Между строками волосяная линия. Под 480px кнопка уходит на вторую строку, выравнивание по левому краю.
- `aria-label` кнопки: `Add “Basque” as something you offer`.

**Пустые состояния** (`p.notice`):

| Условие | Текст |
|---|---|
| загружено меньше 2 ответов | `Ideas need at least two answers.` |
| нет терминов с `count ≥ 2` (до фильтра предложений) | `No word came up in two or more answers.` |
| были, но все уже есть в предложениях | `Every word that came up is already in what you offer.` |

### 4.5 Строки (`texts.js`)

| Ключ | Значение |
|---|---|
| `aboutTitle` | `'What AI says about you'` |
| `aboutIntro` | `"In the AI's own words, from these answers."` |
| `aboutSaidIn` | `(k) => (k === 1 ? 'Said in 1 answer: ' : \`Said in ${k} answers: \`)` |
| `aboutAnswer` | `(who, when) => (who ? \`${who}, ${when}\` : when)` |
| `aboutAnswerLabel` | `(who, when) => \`Open ${who}'s answer of ${when}\`` |
| `aboutMore` | `(k) => \`${k} more\`` |
| `aboutNone` | `(name) => \`AI didn't name ${name} in these answers.\`` |
| `aboutNoQuotes` | `(name, x, n) => \`AI named ${name} in ${x} of ${n} answers but said nothing more about it.\`` |
| `ideasTitle` | `'Ideas for what you offer'` |
| `ideasIntro` | `'Words AI used most when it recommended other businesses in these answers.'` |
| `ideasRough` | `'A rough word count, not advice from AI.'` |
| `ideasCount` | `(k) => \`${k} answers\`` (k ≥ 2 всегда) |
| `ideasAdd` | `'Add as something you offer'` |
| `ideasAddLabel` | `(t) => \`Add “${t}” as something you offer\`` |
| `ideasAdding` | `'Adding…'` |
| `ideasAdded` | `'Added'` |
| `ideasAddedNote` | `(t) => \`“${t}” is now in What you offer (step 1).\`` |
| `ideasCouldntAdd` | `(t) => \`Couldn't add “${t}”.\`` |
| `ideasTooFew` | `'Ideas need at least two answers.'` |
| `ideasNone` | `'No word came up in two or more answers.'` |
| `ideasAllOffered` | `'Every word that came up is already in what you offer.'` |

Существующие `tryAgain`, `checkConnection`, `checkField` переиспользуются.

### 4.6 Добавление предложения: `POST /offerings`

Эндпоинт контракта (`offerings#create`), тело как на экране предложений: `{ offering: { title, air_place_id: place.id } }`. `title` — название идеи (шаг 8), `place` — бизнес из снимка `base`.

**Состояния одной идеи:** `idle → adding → added | failed | refused`.

1. **Нажатие (`idle`).**
   - Кнопка остаётся тем же элементом (фокус не теряется): `aria-disabled="true"`, текст `Adding…`.
   - Остальные кнопки «Add…» в списке на это время `aria-disabled="true"`, их нажатие ничего не делает. Один POST за раз, как Save на экране предложений.
   - Шлём `api('POST', '/offerings', body)`.
2. **Успех (2xx).**
   - Кнопка: текст `Added`, `aria-disabled="true"` навсегда. Строка не исчезает, список не прыгает.
   - Под списком `p.ideas-status` (`role="status"`) говорит `ideasAddedNote(title)`. Новый текст заменяет старый.
   - Ключ идеи кладётся в `added` (Set в замыкании `openRivals`), он переживает `render()` (Load the rest, Try again): идея снова показывается как `Added`.
   - Затем **обновить предложения страницы** (§4.7).
3. **422 (`refused`).**
   - Кнопка убирается, на её месте `p.idea-error` (`--error`, 13/18): `fieldError(err, 'title') || T.checkField`. Пример: `Title has already been taken` — Rails-сообщение как пришло, с полем впереди, по правилу README.
   - Фокус — на строку ошибки (`tabindex=-1`).
   - Повтор бессмыслен, кнопки нет.
4. **Другая ошибка (`failed`).**
   - Под термином `p.idea-error`: `ideasCouldntAdd(title)`; при `status === 0` добавляется ` ${T.checkConnection}`.
   - Кнопка снова активна, текст `Try again`, `aria-label` = `ideasAddLabel(title)`.
5. **401/403** — общий обработчик `api.js` (потеря входа), как везде.
6. **Остальные кнопки** снова активны после любого исхода.

**Окно закрыто во время POST** (Close, Esc, фон, смена маршрута):

- `ctx.alive()` ложно — ничего.
- `ctx.alive()` истинно, `sheet.alive()` ложно — окно не трогаем, но при успехе §4.7 всё равно выполняется. Предложение создано, страница должна его показать.

**Повторное открытие окна** создаёт новый `added` (пустой). Добавленное раньше теперь среди `offers` и просто не предлагается.

**Дубли не предлагаются:**

- §4.4 шаг 7.2 убирает термины, совпадающие с существующими предложениями (без учёта регистра, после снятия `s`);
- два термина с одинаковым названием показа (`title.toLowerCase()`) в одном списке не встречаются (берётся первый по порядку);
- проверка ещё раз перед POST: если `offerings` страницы уже содержит такое название этого бизнеса (без учёта регистра), POST не шлётся, а строка сразу получает `Added`.

### 4.7 Обновление списка «What you offer» на странице

- После успешного POST — один `GET /offerings` (как при загрузке страницы, без параметров). Результат через `records()` заменяет массив `offerings` в замыкании `analyticsScreen`.
- Перерисовывается **только колонка шага 1**: построение `offeringsCol` выносится в функцию `offeringsColumn()`, старый узел заменяется через `replaceWith`.
  - `sel.offering` не меняется, нажатое предложение остаётся нажатым.
  - `show()` **не** вызывается: вопросы, ассистенты, график, период, адрес не перерисовываются, `loadChart` не запускается, запросов `analytics_data` нет.
- Порядок — как вернул `GET /offerings`.
- Новое предложение без вопросов: при нажатии на него срабатывает существующий экран `No questions for “Basque” yet …`. Вопросы к новому предложению фронт не создаёт (контракт этого не даёт), их добавляет бэкенд/суперадмин (README, вопрос бэкенду 28).
- **`GET /offerings` не удался:**
  - если ответ POST — объект с целым `id`, `air_place_id === place.id` и непустым `title`, он добавляется в `offerings` и колонка перерисовывается;
  - иначе колонка не меняется, ошибку не показываем: предложение создано, при следующей загрузке страницы оно появится.
- Модальное окно над страницей не теряет ни состояния, ни фокуса: колонка шага 1 под ним инертна, фокус остаётся на кнопке `Added`.

### 4.8 Клавиатура и Esc

- Порядок Tab в окне: таблица → `Show all` → сноска → кнопки ответов в «What AI says about you» (и `N more`) → кнопки «Add…».
- Esc — прежняя цепочка: открытое окно ответа поверх → раскрытый список ответов бизнеса → загрузка → окно. POST не отменяется: его нельзя отозвать, он просто завершится.

### 4.9 Данные мока (`mock/server.js`, вне релиза)

- В контексты 3–4 конкурентов добавить адреса с индексами (`1 Station Parade, Kew TW9 3PS`, `24 Hill Street, TW9 1TW`).
- Повторяющиеся слова в рекомендациях: «takeaway slices», «Basque», «riverside terrace» в 2+ ответах.
- У своего бизнеса — одинаковая цитата в двух ответах (с разной точкой в конце) и одна отдельная.
- `POST /offerings` с названием, содержащим `error500`, отвечает 500, `taken` — 422 `{"errors":{"title":["has already been taken"]}}`.
- Существующий хук `FAIL_POOL=1` не трогать.

---

## 5. README «Source of truth» и вопросы

Дописать или исправить:

- **Offerings screen hint** (owner, 23 Oct 2026): строки из §1.2; про район не говорим, пока бэкенд не подтвердит.
- **Assistant colours** (owner, 23 Oct 2026):
  - шесть токенов `--series-1…6` (hex из §2.2), цвет по индексу среди активных в порядке `GET /llms`, тот же при одном ассистенте;
  - заливка = назван, полая = не назван;
  - формы и пунктиры сохранены как второй канал, 6-й стиль — круг + `1 3`;
  - где применяется — таблица §2.4;
  - валидатор: соседние пары 6 слотов и все пары первых 4 проходят; пара 4↔6 различима только формой.
  - Пункт «Several AI assistants on one chart» исправить: «ink tones…», «filled accent = named» больше неверны.
- **«`--accent` only means "your business"»** — вместо прежнего «named».
- **Map links** (owner's decision 23 Oct 2026, a grey zone of the contract):
  - `Map ↗` у каждого бизнеса в окне ответа и в «Who else gets named»;
  - `https://www.google.com/maps/search/?api=1&query=<title[ + UK postcode from its quote]>`, `target=_blank`, `rel="noopener noreferrer"`;
  - фронт ничего не запрашивает, переход делает человек; адрес вне `/api/air/v1` и `/ai-connect` — принят владельцем;
  - не в PDF и не в копируемом тексте.
- **What AI says about you / Ideas for what you offer** (§4): из уже загруженных деталей, без запросов. Идеи — грубый счёт слов, не совет AI. `POST /offerings` + `GET /offerings` только по нажатию, обновляется только шаг 1.

Новые вопросы:

- **27 (владельцу).** Один ассистент на графике рисуется своим цветом, а не всегда цветом 1 (§2.1). Подтвердить.
- **28 (бэкенду).** Что делает `POST /offerings`: создаёт вопросы к новому предложению автоматически (из названия, через `air_prompts`) или их добавляет человек? От этого зависит, полезно ли добавлять «Basque» из окна. Если генерирует — сколько это стоит в запросах к AI?
- **29 (бэкенду).** Входит ли район/город бизнеса в каждый вопрос (`request_text`)? Если да, в подсказку §1 можно вернуть «Skip your location».

---

## 6. Тесты

Прогон: `cd /Users/hereiam/dev/AICONNECT && caffeinate -i npm test`, только **отдельно** от других задач (~578 тестов, станет больше). Инварианты геометрии (`tests/e2e/chart-geometry.js`, `tests/fuzz/chart-layout-property.test.js`) должны остаться зелёными без изменения допусков: новых форм и размеров нет.

**Unit (`tests/unit/texts.test.js`, `static.test.js`)**

- §1: новые `offerHint` / `offerHintEmpty` (`texts.test.js:247–248`, `static.test.js:56`).
- `ukPostcode`:
  - находит: `TW9 3PS`, `Kew TW9 3PS.`, `24 Hill Street, TW9 1TW.`, `SW1A 1AA`, `EC1A 1BB`, `W1J 7NT`, `M1 1AE`, `B33 8TH`, `CR2 6XH`, `DN55 1PT`, `N1C 4AG`, `GIR 0AA`, NBSP внутри; `TW93PS` → `TW9 3PS`;
  - не находит: `tw9 3ps`, `TW9`, `1–3 Hill Street`, `ABC 123`, `Q1 1AA`, `V1 1AA`, `12 3AB`, `in 2024`, `TW9 3PSX`, `XTW9 3PS`.
- `mapsUrl`: три URL из §3.2; без индекса — только название; название, уже содержащее индекс, не дублирует его; пустое название → `''`; длинное обрезается до 200.
- `rivalRows`: `quotes` (порядок от новых, пустые контексты пропущены), `postcode` (самый частый; ничья → новейший; нет → `''`). Старые ожидания (`x`, `usual`, `best`, `hits`) не меняются.
- `aboutQuotes`:
  - точный дубль склеен;
  - почти точный (другая точка, кавычки, регистр) склеен;
  - короткий кусок длинной цитаты < 90% не склеен;
  - `hits` без повторов ответа;
  - порядок групп.
- `offerIdeas`:
  - фикстура §4.4 → ровно список из прогона;
  - слова вопроса, названий, предложений, стоп-слова, числа, индексы, URL не попадают;
  - `count` — ответы, а не вхождения (слово 5 раз в одном ответе = 1);
  - `count ≥ 2`; не больше 8;
  - правило поглощения униграммы биграммой;
  - снятие `s` («views»/«view» — один термин, показ — частое написание);
  - свои упоминания не учитываются;
  - `keep` возвращает добавленное.
- `SERIES_STYLES`: 6 записей, `slot` 1–6, нет двух одинаковых пар (shape, dash). `seriesOf` по индексу среди активных, с кругом после 6.
- `static.test.js`:
  - единственный внешний адрес в `app.js` / `texts.js` — литерал `https://www.google.com/maps/search/?api=1&query=`;
  - `fetch` / `api()` с ним нигде не вызываются;
  - в `styles.css` все `--series-*` из таблицы §2.2;
  - `--accent` не встречается в правилах `.chart`, `.strip`, `.cal-mark`, `.cell-mark`, `.legend-dot`.

**E2E**

- `chart.test.js` Г1 (сейчас «named accent … line in accent»), переписать:
  - один ChatGPT — заливка/линия/обводка полых = `--series-1`;
  - один Claude (`llm=2`) — `--series-2`;
  - ни одна заливка или обводка в `svg.chart` не равна `--accent`.
- `compare.test.js` A.3:
  - у каждой серии точки и линия в своём цвете, форма и пунктир прежние;
  - значок в таблице — тот же цвет и форма;
  - Claude один и Claude с ChatGPT — один цвет;
  - «no line in the accent» остаётся, добавить «no mark in the accent».
- `chart-geometry.js`: `STYLES` с `slot` вместо `tone`; проверка M2 «линия не в accent» остаётся, добавить «цвет линии = цвет её серии».
- `mutants.test.js`: новый мутант «две серии одного цвета» и мутант «назван = accent» должны падать.
- `popup-nav.test.js:157`: заливки полосы — бумага/цвет ассистента; переключение вкладки на Claude меняет цвет на `--series-2`.
- `popup-calendar.test.js`: метки календаря в цвете ассистента.
- `matrix.test.js:93`: метки — фигура и цвет столбца, залито/пусто как было.
- Ссылки на карту (новый `maps.test.js` или в `answer-popup.test.js` / `competitors.test.js`):
  - у каждой строки «Businesses named», включая «Your business», есть `a.map-link` с точным `href`, `target="_blank"`, `rel="noopener noreferrer"`, `aria-label`;
  - индекс из цитаты попадает в `href`, без индекса — только название;
  - `document.elementFromPoint` в центре ссылки возвращает ссылку (она над `::after`);
  - нажатие на имя по-прежнему подсвечивает строки ответа;
  - журнал запросов: ни одного запроса не к `/api/air/v1` / `/ai-connect` (ссылку не нажимать, только проверять атрибуты);
  - в `#print-report` нет `a`;
  - в конкурентах: ссылка у строк с `x > 0`, `postcode` из цитат, у своей строки с `x === 0` ссылки нет.
- `competitors.test.js`:
  - «What AI says about you»: группы склеены, `Said in 2 answers: …`, кнопка ответа открывает окно ответа без запроса (деталь из памяти), `N more` раскрывает; оба пустых состояния;
  - «Ideas…»: термины и счёт из мока, `Basque · 2 answers`; существующее предложение не предлагается; меньше 2 ответов → `ideasTooFew`;
  - POST:
    - ровно один `POST /offerings` с телом `{"offering":{"title":"Basque","air_place_id":<id>}}`, затем один `GET /offerings`, ни одного `analytics_data`;
    - кнопка `Adding…` → `Added`, фокус на ней;
    - в шаге 1 появился `Basque`, выбранное предложение и график не изменились, окно открыто;
    - `ideasAddedNote` в `role=status`;
  - пока POST летит, остальные «Add…» `aria-disabled`;
  - 422 → сообщение поля, кнопки нет;
  - 500 → `Couldn't add “…”.` + `Try again`, повтор шлёт ещё один POST;
  - Close во время POST → после ответа шаг 1 всё равно обновлён;
  - Load the rest после Added — идея остаётся `Added`.
- `offers.test.js:437, 466` — новые подсказки.

---

## 7. Критерии приёмки

1. На экране предложений над списком стоит `Tick 5–8 things people choose you for, in the words they'd use: a dish, a service, a view, an occasion.`, у нового бизнеса — `Add 5–8 things people choose you for, one at a time, in the words they'd use: a dish, a service, a view, an occasion.` Больше на экране ничего не изменилось.
2. На графике у каждого ассистента свой цвет из `--series-1…6`: в порядке `GET /llms`, тот же в одиночку и вместе с другими. Форма и пунктир прежние, 6-й — круг с пунктиром `1 3`.
3. Залито цветом ассистента = назван, полая с обводкой его цвета = не назван. Бирюзового на метках данных нет нигде: график, полоса, календарь, матрица, ключ.
4. Цвет + форма + линия объяснены один раз — значком в таблице сравнения. Ключ «Named / Not named» при одном ассистенте в его цвете, при нескольких — нейтральный.
5. «Your business» по-прежнему бирюзовый (тег, подложка строки, подсветка в тексте ответа, рамка цитат в §4.3). Ни один цвет серии не ближе ΔE 16.8 к `--accent`.
6. Контраст каждой метки ≥ 3:1 к бумаге, белому окну и полосе «Not ranked» (минимум 3.17:1). Валидатор: соседние пары 6 слотов и все пары первых 4 — PASS.
7. У каждого бизнеса в окне ответа и в «Who else gets named» (кроме своей строки без упоминаний) есть `Map ↗`. Она открывает Google Maps в новой вкладке с названием и индексом UK из цитаты, если он есть. `rel="noopener noreferrer"`, доступное имя `Open <title> in Google Maps (new tab)`.
8. Страница по ссылке ничего не запрашивает. В PDF и копируемом тексте ссылок нет.
9. В «Who else gets named» после загрузки есть «What AI says about you»: все цитаты о своём бизнесе без дублей, у каждой ответы-ссылки, открывающие окно ответа без запроса. Пустые состояния — по §4.3.
10. Там же «Ideas for what you offer»: до 8 терминов с `count ≥ 2` в формате `Basque · 2 answers` и пометкой «A rough word count, not advice from AI.» Без слов вопроса, названий, адресов, чисел, стоп-слов и уже существующих предложений.
11. «Add as something you offer» шлёт один `POST /offerings` (тело контракта), затем один `GET /offerings`. Шаг 1 обновляется на месте, окно, выбор и график не трогаются. Состояния `Adding…` / `Added` / ошибка + `Try again` / 422 по §4.6. Дубли не предлагаются.
12. Новых запросов, кроме этих двух по нажатию, нет. Хранения, кроме cookie JWT, нет. `style=""` нет. Все тесты зелёные (`caffeinate -i npm test`, отдельно от других задач).
13. README «Source of truth» и вопросы 27–29 дописаны по §5.
