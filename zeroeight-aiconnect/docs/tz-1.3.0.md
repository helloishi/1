# ТЗ 1.3.0 — подсказки из ответов AI, редактор вопросов, «Not asked yet», Findings

Дата: 28.10.2026. База: билд «55-25» (откат: `/private/tmp/claude-501/-Users-hereiam-dev-AICONNECT/3576c69f-9cc6-4bba-89a1-3625b07266ab/scratchpad/baseline-55-25/`).
Контракт (строгий источник правды): `ai-connect/zeroeight-api-air-v1-contract-1.3.0-202610261000.txt` (далее `c:N` — строка этого файла). Предыдущий: `…-1.2.0-202610201900.txt`.
> **Заменено частично (30.10.2026):** контракт 1.3.1 (`:active,` в параметрах `question:`, c:191) и решения владельца от 29.10.2026 заменяют здесь всё про «`active` не отправляем»: create шлёт `{"question":{"text","air_offering_id","active":true}}`, PATCH по-прежнему без `active`; новый вопрос активен и до ответов помечен «Asked tonight»; «Not asked yet» — только для неактивных. Действующее описание — README «Source of truth» и `docs/contract-functions-1.3.1.md`; Δ2, §B.4, §C и строки ниже про `active` читать с этой поправкой.

> **Заменено (05.11.2026, решение владельца (1) «Paused», пакет P1):** `active: false` значит только «исключён из ночных автообновлений», а не «ни разу не спрашивали». Весь §C («Not asked yet», без запроса) отменён: неактивный вопрос грузится и рисуется как активный (те же правила запросов, матрица тоже грузит), метка «Paused» вместо «Not asked yet»; в шаге 4 с ответами — тихая строка «Paused: AI check isn't asking this question now. Answers up to 12 Oct.», без ответов — «Paused» / «AI check isn't asking this question now. No answers yet.». «Compare all questions» считает и такие вопросы. Действующее описание — README «Source of truth».
>
> **Заменено (05.11.2026, решение владельца (2), пакет P2):** блок «Suggested from AI answers» убран из диалога «Who else gets named» (вместе с его `GET /suggested_offerings`) и перенесён в карточку под шагом 1 на странице аналитики: один `GET /suggested_offerings` при загрузке страницы, параллельно остальным; смена бизнеса фильтрует из памяти; Add как раньше. Экран «What you offer» не менялся. Описание §A ниже про диалог — историческое; действующее — README «Source of truth».

> **Заменено (05.11.2026, решение владельца, пакет P3, правки ревью b29):** карточка под шагом 1 — одна строка-раскрывашка «Suggested from AI answers · N», закрыта по умолчанию на любой ширине; раскрытая — все подсказки бизнеса чипсами в блоке с собственной прокруткой, деталь (заголовок, цитата дословно, Add) открывается сразу после чипса, после Add чипс уходит. Запросы те же, что в P2. Экран «What you offer» не менялся. Действующее описание — README «Source of truth» и раздел «Owner's decision of 5 Nov 2026 (package P3 …)».

Решения владельца A–D от 28.10.2026. Всё, что здесь не названо, не меняется: 10 файлов релиза (три копии `index.html` побайтно одинаковые, `index.html` не трогаем), CSP `style-src 'self'` (никаких `style=""`, CSSOM как сейчас), DOM только текстом (`h()`/`replace()`, без innerHTML), никаких hover/focus-слушателей, запросы только к `/api/air/v1/*` и `/ai-connect/*`, в хранилище только JWT-кука. Интерфейс на простом английском, слово «business», стиль FT/NYT.

---

## 0. Дельта контракта 1.2.0 → 1.3.0 (проверено `diff`)

| # | Что | Где | Влияние на фронт |
|---|---|---|---|
| Δ1 | Questions CRUD: `POST /questions`, `GET /questions/new`, `GET /questions/:id/edit`, `PATCH`/`PUT /questions/:id`, `DELETE /questions/:id` (раньше только index и show) | c:154-161 | §B. Используем POST, PATCH, DELETE. new/edit/show/PUT не вызываем |
| Δ2 | Параметры `question: :text *обязательно, :air_offering_id *обязательно`. Параметра `active` нет | c:188-190 | Тело `{"question":{"text","air_offering_id"}}` и на create, и на update |
| Δ3 | `GET /suggested_offerings` (index, без параметров) + пример: 10 записей, все `air_place_id: 4`, `air_offering_id: null`, `comments: null`, `argumentation` по-русски | c:163, c:272-404 | §A |
| Δ4 | `GET /analytics_data/:id` получил `"findings": [{id, created_at, text, updated_at}]` | c:441-448 | §D |
| Δ5 | Схема: новые таблицы `air_categories` (title, code — оба not null), `air_findings` (air_response_id, text not null), `air_suggested_offerings` (title и argumentation **nullable**, air_offering_id nullable, comments) | c:28-38, c:115-125 | title может быть null → такие записи пропускаем |
| Δ6 | `air_questions.user_id` (bigint, nullable). В примере `GET /questions` его нет | c:90, c:252-270 | Не читаем. Вопрос бэкенду 35 |
| Δ7 | `air_responses.suggested` (bool, default false) | c:113 | Не читаем. Вопрос бэкенду 44: такие ответы не должны попадать в точки графика |
| Δ8 | `air_prompts`: `air_category_id`, `air_llm_id`, `prompt_type` | c:80-82 | Не используем |
| Δ9 | `air_places.air_category_id` и `air_recognizeds.air_category_id` теперь nullable. Параметр place по-прежнему `air_category_id *обязательно` | c:73, c:97 | Без изменений: фронт поле не читает, в `POST /places` отправляет как раньше |
| Δ10 | Строка версии `zeroeight-api-air-v1-contract-1.3.0-202610261000.txt`: совпадает с именем файла, но с хвостом `.txt` | c:1 | Версия 1.3.0. Вопрос 10 из README закрыт |
| Δ11 | Отступы схемы изменились (4 → 2 пробела), остальные примеры (categories, llms, offerings, places, questions, точки) не изменились | — | Сдвигаются номера строк: фикстура контракта пишется заново |

Ещё несостыковки: в `air_responses` колонка называется `base_air_response_id`, а в `air_suggested_offerings` — `air_base_response_id`. Пример suggestions относится к place 4, а пример places — к place 1, так что «одной истории» примеры уже не рассказывают. Эти места учтены в тестах на примерах (§6.2).

---

## A. Подсказки из ответов AI (заменяют «Ideas for what you offer»)

### A.1 Что удаляем
- `texts.js`: `offerIdeas()` и всё, что использует только он: `BUSINESS_WORDS`, `TIME_WORDS`, `PLACE_WORDS`, `cleanPiece`, `fold`, `stem`, `wordKey`, `STOP_KEYS`, `BUSINESS_KEYS`, `TIME_KEYS`, `isStop`, `keyParts`, `clauses`, `tokensOf`, `termKeyOf`. Перед удалением каждого проверить grep'ом. **Оставить** `STOP_WORDS` (его использует `isQuestionStop` в `mapQuery`) и `capital` (используется вне блока). Ключи `T.ideas*` заменяются на `T.suggest*` (§A.6).
- `app.js`: `ideasSection`, `ideaAdds`, `repaintIdeas`, `keepKeys`, импорт `offerIdeas`. `addIdea` превращается в общий `addSuggestion` (логика та же).
- `styles.css`: `.ideas*`, `.idea*` переименовать в `.suggest*` (§A.5). Остальной CSS «Who else gets named» не трогаем.
- «What AI says about you» остаётся как есть.

### A.2 Данные и фильтр (одна функция `suggestionsFor(data, place, titles)` в `texts.js`, чистая, с unit-тестами)
1. Берём только записи-объекты с целым `id` и `air_place_id === place.id` (целое число, без приведения строки).
2. `title` после trim не пустой (в схеме он nullable). Пустая `argumentation` допустима: тогда цитату не показываем.
3. Скрываем запись, если `air_offering_id` не `null`/не отсутствует (любое другое значение = уже связана с предложением).
4. Скрываем, если заголовок совпадает с уже существующим (trim, схлопнутые пробелы, `toLocaleLowerCase('en')`):
   - на аналитике — с любым `offering` этого бизнеса из памяти страницы;
   - на экране offers — с любой строкой на экране (сохранённой или набранной, с галочкой или без).
5. Одинаковые заголовки (по тому же сравнению) показываем один раз: оставляем самую новую запись.
6. Порядок: новые сверху (`created_at` по убыванию, при равенстве `id` по убыванию). Невалидная дата идёт в конец.
7. `comments` не показываем (смысл поля не описан, вопрос 41). `air_prompt_id`, `air_response_id` и `air_base_response_id` не читаем (см. A.7).

`argumentation` и `title` выводим дословно, как текстовые узлы, без перевода и без правки опечаток («Об этом сказанно…» остаётся как есть). Атрибут языка: новая `langOf(s)` в `texts.js` возвращает `'ru'`, если кириллических букв больше, чем латинских, иначе `null`. Ставим `lang` на цитату и на заголовок, чтобы скринридер читал правильным голосом.

### A.3 Где и как выглядит

**Экран offers (`/ai-connect/hotels/:id/offers`).** Новая секция `section.suggest` (`aria-labelledby="suggest-title"`) между полем «Add your own» (с `#add-error`) и футером.
- `h2#suggest-title.suggest-head` — рубрика (sans 600 12/16, .06em, uppercase, `--ink-2`, как легенды), над ней hairline `--hairline-strong`, отступ сверху 32px.
- `p.sheet-note.suggest-intro` — интро.
- `ul.suggest-list` → `li.suggest-item`. В строке `div.suggest-row`: слева `span.suggest-title` (sans 600 15/22, `--ink`), справа кнопка `button.button.button-secondary.button-inline.suggest-add` (высота 32px, 44px на touch). Под строкой во всю ширину `blockquote.suggest-quote`: serif 16/24, `--ink-2`, слева линия 2px `--hairline-strong`, отступ 12px. Кавычки CSS-ом **не добавляем**: в тексте часто свои кавычки. Под ней `p.suggest-error` (hidden).
- Видно первые 6. Если больше — `button.link.suggest-more` «Show all N» (N — общее число). По нажатию раскрываются остальные, фокус уходит на кнопку Add седьмой строки, сама ссылка исчезает.
- `p.suggest-status` (`role=status`) под списком.
- Телефон (<600): та же раскладка, кнопка Add остаётся справа от заголовка (как Ideas после ревью F3), цитата под ними, без горизонтального скролла на 375px.

**Диалог «Who else gets named».** Секция занимает место бывших Ideas: `section.rivals-extra` с `h3#rivals-suggest-title.rivals-extra-title`, разметка строк та же, что на offers. Секция живёт **в своём контейнере после `.rivals-area`** в `sheet.body`, а не внутри `render()`. Поэтому её не стирают «Load the rest», Try again и Cancel загрузки деталей, и она видна при любом состоянии таблицы (даже «nobody named» или ни одного прочитанного ответа). В диалоге видно 4, дальше «Show all N».

На самом шаге 1 аналитики подсказок нет.

### A.4 Запросы и состояния

| Действие | Запросы |
|---|---|
| Открытие экрана offers (обычная загрузка) | `GET /places/:id`, `GET /offerings` (как сейчас, `Promise.all`) **+ параллельно** `GET /suggested_offerings` — итого 3. Ошибка подсказок экран не роняет |
| Нажатие «Who else gets named» | 1× `GET /suggested_offerings` в момент нажатия, параллельно очереди деталей (очередь деталей не меняется: по одной). В полёте не больше 2 запросов. Кэша между открытиями нет: каждое нажатие — новый GET |
| Загрузка страницы аналитики, смена вопроса или периода, popup, matrix | 0 запросов к suggested_offerings |
| Add | ровно 1× `POST /offerings {"offering":{"title":<title как показан>,"air_place_id":<place.id>}}`. На аналитике после успеха 1× `GET /offerings` и перерисовка только шага 1 (`drawOfferings`, как сейчас). На offers см. ниже |
| Try again у подсказок | 1× `GET /suggested_offerings` |
| Поллинг, prefetch, запросы на hover/focus | нет |

Состояния секции:
- **Загрузка:** `p.skeleton.loading-line` «Loading suggestions…». На offers секция показывается со skeleton, только когда сам экран уже отрисован.
- **Пусто после фильтра:** на offers секции нет вовсе (не засоряем экран нового бизнеса). В диалоге — тихая заметка `p.notice.rivals-extra-notice`: «No suggestions yet.» + «They appear here when AI answers mention something your business offers that isn't on your list.»
- **Ошибка (не 401/403):** «Couldn't load suggestions.» (+ «Check your internet connection.» при status 0) и одна кнопка «Try again». На offers это блок внутри секции, футер не трогаем. 401/403 обрабатываются как везде (выход на sign-in).
- **Диалог закрыт или ушли с экрана до ответа:** ответ не рисуем, повторный запрос не шлём.
- **Ответ — не массив:** считаем пустым списком.

Add (правила Ideas сохраняются):
- Одна запись за раз **на страницу**. Пока POST в полёте, у остальных Add стоит `aria-disabled="true"`, нажатие ничего не делает. Состояние «adding/added» хранится на уровне страницы (ключ `${place.id} ${title.toLocaleLowerCase('en')}`), поэтому диалог, закрытый и открытый снова во время POST, показывает «Adding…» и второй раз не отправляет.
- Перед POST проверяем, нет ли уже такого заголовка (любой регистр, только этот бизнес). Если есть — сразу «Added», без запроса.
- Подписи: `Add` → `Adding…` → `Added` (`aria-disabled`, фокус остаётся на кнопке). Статус: на аналитике «“X” is now in What you offer (step 1).», на offers «“X” is now in your list.»
- 422: сообщение поля вместо кнопки. Для формы-хеша — «Title has already been taken», для списка — само сообщение, без сообщения — «Couldn't add “X”. It may already be in What you offer.». Фокус переводим на сообщение (`tabindex=-1`), GET не шлём.
- Другие ошибки: «Couldn't add “X”.» (+ connection) и кнопка превращается в «Try again», которая шлёт ещё один POST.
- Закрыли диалог во время POST: шаг 1 всё равно обновится.
- Добавленная строка остаётся на месте как «Added» до следующей загрузки (список не прыгает). При следующем открытии её скроет фильтр по заголовку.

Особенности экрана offers (пакетный экран «Save and continue»):
- Add шлёт POST сразу (решение владельца), а не ставит строку в пакет.
- Пока идёт Save (`busy`), все Add подсказок `aria-disabled`. Пока идёт POST подсказки, кнопка «Save and continue» заблокирована. На экране одна запись за раз.
- Успех: если в ответе целый `id` и `air_place_id === placeId`, добавляем в `items` `{id, savedTitle: title, title, ticked: true}` и вызываем `renderItems()` (фокус остаётся на «Added»). Повторный Save эту строку не отправит. Если записи в ответе нет, делаем 1× `GET /offerings` и существующий `reconcile()`. Если и этот GET упал — строку **не** добавляем (иначе Save сделает дубль), статус: «“X” was added. It will show in your list when you reload the page.»
- Подсказки перефильтровываются при каждом `renderItems()`: набрал в «Add your own» тот же заголовок — подсказка исчезает. Исключение — уже «Added»/«Adding…».
- Счётчик «N selected» и подсказка под кнопкой работают как сейчас: добавленная строка идёт с галочкой.

### A.5 Клавиатура и a11y
- Add: `aria-label` «Add “X” to what you offer». Пока «Adding…»/«Added», `aria-label` снимается (как у Ideas). Ссылка `aria-describedby` на `span.suggest-title`.
- Цитата — `blockquote` с `lang` по `langOf`. Порядок Tab: Add → (ошибка, если есть) → следующая строка → «Show all N».
- Цвет: акцент (`--accent`) не используем, он означает только «your business».

### A.6 Тексты (`texts.js`)
```
suggestTitle: 'Suggested from AI answers'
suggestIntro: (name) => `Found in AI answers about ${name}. Add the ones that are true.`
suggestLoading: 'Loading suggestions…'
suggestCouldntLoad: "Couldn't load suggestions."
suggestNone: 'No suggestions yet.'
suggestNoneMore: "They appear here when AI answers mention something your business offers that isn't on your list."
suggestShowAll: (n) => `Show all ${n}`
suggestAdd: 'Add'   suggestAdding: 'Adding…'   suggestAdded: 'Added'
suggestAddLabel: (t) => `Add “${t}” to what you offer`
suggestAddedNote: (t) => `“${t}” is now in What you offer (step 1).`
suggestAddedHere: (t) => `“${t}” is now in your list.`
suggestAddedLater: (t) => `“${t}” was added. It will show in your list when you reload the page.`
suggestCouldntAdd: (t) => `Couldn't add “${t}”.`
suggestRefused: (t) => `Couldn't add “${t}”. It may already be in What you offer.`
suggestTitleField: 'Title'
```

### A.7 Ссылка «к ответу» — не делаем в 1.3.0
Пример подсказки: `air_prompt_id: 3`, `air_response_id: 46`, `air_base_response_id: 28`. В схеме у ответов есть `suggested` и `base_air_response_id`. Похоже, `air_response_id` — это ответ промпта-анализатора (`suggested = true`), а не ответ ассистента, который видит владелец. Тогда `GET /analytics_data/46.json` покажет вывод анализатора. Нужный ответ — скорее 28, но и его popup показать нормально не сможет:
- в детали нет llm, а заголовок popup, вкладки ассистентов, полоса ответов и PDF строятся вокруг ряда (бизнес × вопрос × ассистент);
- ответ на промпт может быть без вопроса (`air_question_id` nullable);
- на экране offers нет памяти рядов, из которой можно найти llm.

Поэтому ссылки нет: цитата `argumentation` и так говорит, откуда подсказка. Вопрос бэкенду 42. Когда в деталь добавят `air_llm_id` (и вопрос), ссылку можно открыть через тот же `openAnswer` по `air_base_response_id`.

---

## B. Редактор вопросов (шаг 2 аналитики)

### B.1 Вход
- Под списком вопросов шага 2: сначала «Compare all questions» (как сейчас, условие показа в §C.4), затем новая `button.link.col-link.edit-questions` «Edit questions». Это кнопка, а не ссылка: она открывает диалог. CSS: `.col-link + .col-link { margin-top: 0 }`, каждая 44px.
- У предложения 0 вопросов: вместо прочерка в шаге 2 — `button.button.button-secondary.col-link.edit-questions` «Add a question» (как «Add what you offer» в шаге 1). Это отменяет L4(c) для шага 2. Текст шага 4 меняется: `noQuestionsMore` = «Questions are what people ask AI assistants about it. Add one in step 2.»
- Нет выбранного предложения — нет и кнопки.
- Открытие: **0 запросов** (вопросы уже в памяти страницы).

### B.2 Диалог
`sheetDialog({ cls: 'questions-dialog', titleId: 'questions-dialog-title', title: 'Edit questions', fallback: '.edit-questions' })`, модальный, на <600px полноэкранный (готовый паттерн).
- Строка контекста: `<business> · <offer>`.
- Интро `p.sheet-note`: «The questions AI check asks AI assistants about “<offer>”. A new one shows as Not asked yet until AI check starts asking it.»
- Список `ul.qe-list` (`aria-labelledby` на заголовок диалога): **все** вопросы предложения, сначала активные, потом неактивные, внутри групп порядок `GET /questions`. Строка `li.qe-row`:
  - `p.qe-text` (sans 15/22, `--ink`, `overflow-wrap:anywhere`);
  - у неактивного под ним `span.qe-status` «Not asked yet» (13/18, `--ink-2`);
  - справа `button.link` «Edit» (`aria-label` «Edit “<text>”») и «Delete» (`aria-label` «Delete “<text>”»). На телефоне они переносятся под текст, 44px.
- Пустой список: `p.muted` «No questions yet.»
- Внизу `form.qe-add`:
  - `label` «Add a question» (рубрика как «Add your own»), под ней `p.field-hint` «As a customer would ask it.» (`aria-describedby`);
  - `input type=text` без placeholder, `autocomplete=off`, ширина 100%, кнопка «Add»;
  - `p#qe-add-error.field-error` (`role=alert`).
- `p.qe-status` (`role=status`, sr и видимый, 13/18) — итог последней операции.

**Edit** (одна строка за раз): строка превращается в `form.qe-edit`.
- Поле с текстом, выделенным целиком (`aria-label` «Question»), кнопки «Save» и «Cancel», `p#qe-edit-error.field-error`.
- У **активного** вопроса над кнопками `p.field-hint`: «Answers already collected stay with this question, though they were given to the earlier wording.»
- Текст не изменился → Save закрывает форму без запроса.

**Delete:** строка превращается в `div.qe-confirm`.
- `p` (600) «Delete this question?» + `p.muted` «Answers already collected for it may no longer be shown.»
- Кнопки «Delete» (`button-secondary`) и «Keep it» (`link`). Фокус на «Keep it». Нативный `confirm()` не используем.

### B.3 Проверка на клиенте (до запроса, без запроса)
Нормализация для сравнения: trim, пробелы схлопнуты, `toLocaleLowerCase('en')`, хвостовые `?.!` отброшены.
- Пусто после trim: «Type a question.»
- Дубль среди вопросов **этого** предложения (активных и неактивных; для Edit — кроме самого вопроса): «“<text>” is already in the list» (`T.nameTaken`).
- Ошибка показывается под полем (`aria-describedby`), фокус остаётся в поле, гаснет при следующем вводе.
- Отправляем текст после trim. Регистр и пунктуацию не меняем.

### B.4 Запросы (одна запись за раз на диалог; другие действия на время — `aria-disabled`)

| Действие | Запросы | Тело |
|---|---|---|
| Add | 1× `POST /questions` + 1× `GET /questions` | `{"question":{"text":"…","air_offering_id":<offer.id>}}` (`active` не шлём) |
| Save (Edit) | 1× `PATCH /questions/:id` + 1× `GET /questions` | `{"question":{"text":"…","air_offering_id":<offer.id>}}` |
| Delete (подтверждение) | 1× `DELETE /questions/:id` + 1× `GET /questions` | — |
| Удалили выбранный на странице вопрос | + загрузка графика для нового выбора: 1 `GET /analytics_data.json` на каждого выбранного ассистента, если ряда нет в памяти, по 2 одновременно. Для неактивного вопроса 0 (§C) | |
| Открытие, Cancel, Keep it, проверка на клиенте | 0 | |

`:id` в пути — только целое число из ответа API. PUT, `questions/new`, `:id/edit` и `GET /questions/:id` не вызываем.

Состояния кнопок: Add → «Adding…», Save → «Saving…», Delete → «Deleting…».

Ответы сервера:
- **Успех.** Затем `GET /questions`, массив `questions` страницы заменяется, список диалога и шаг 2 перерисовываются. Если GET упал (не 401/403), правим локально: POST — добавляем запись из ответа, если у неё целый `id` и `air_offering_id === offer.id`, иначе статус «Question added. It will show when you reload the page.»; PATCH — новый текст; DELETE — убираем.
- **422.** Сообщение у поля. Форма-хеш `errors.text` → «Question <msg>». Список → сообщение как есть. `errors.air_offering`/`air_offering_id` → «This offer is no longer there. Close this and reload the page.». Без сообщения → «Please check the question.»
- **404.** DELETE — считаем выполненным. PATCH — «This question was removed elsewhere.», затем `GET /questions` и перерисовка.
- **Другое.** «Couldn't add the question.» / «Couldn't save the question.» / «Couldn't delete the question.» (+ «Check your internet connection.» при 0) и «Try again», которая шлёт тот же запрос.
- **401/403** — выход на sign-in, как везде. Это важно: см. вопрос бэкенду 35.

Статусы: «Question added. It shows as Not asked yet.», «Question saved.», «Question deleted.»

Диалог закрыли во время запроса: запрос доводим до конца, затем `GET /questions` и перерисовка шага 2 (как Ideas «Close during the POST»).

### B.5 Перерисовка шага 2 без перезагрузки
- Новый `drawQuestions()` по образцу `drawOfferings()`: заменяет только колонку шага 2 и возвращает фокус на элемент с тем же `data-focus` (или на `.edit-questions`).
- Выбор сохраняется, если выбранный вопрос остался (даже переименованный). Тогда `drawChart()` из памяти, без запроса, чтобы обновить текст вопроса над графиком.
- Выбранный вопрос удалён: `resolve()` берёт первый активный (если активных нет — первый), адрес через `replaceState`, `loadChart()`.
- Добавленный вопрос сам не выбирается.

### B.6 Клавиатура
- Enter в поле Add или Edit = отправка.
- Esc по порядку: открытая форма Edit → закрыть (фокус на «Edit» строки); открытое подтверждение → «Keep it» (фокус на «Delete» строки); иначе закрытие диалога, фокус на «Edit questions» (`fallback`).
- После Save фокус на «Edit» этой строки. После Delete — на «Edit» следующей строки, если её нет — предыдущей, если и её нет — на поле Add. После Add поле очищается, фокус остаётся в нём.
- Открыли с пустым списком — фокус в поле Add, иначе на диалоге (паттерн sheet).

---

## C. Неактивные вопросы: «Not asked yet»

### C.1 Шаг 2
- `resolve()`: `offeringQuestions` = все вопросы предложения, сначала активные, потом неактивные (внутри — порядок API). Выбор по умолчанию — первый активный, если активных нет — первый.
- `question=<id неактивного>` в адресе валиден и выбирается. Раньше вопрос отбрасывался — меняется тест `analytics.test.js:115`.
- Кнопка неактивного: `span.q-text` + `span.sr-only` «, » + `span.q-status` «Not asked yet» (блок на своей строке, 13/18, `--ink-2`). Текст вопроса остаётся `--ink`. В нажатом состоянии всё как у остальных.

### C.2 Шаг 4 для неактивного — без запроса
Решение: **0 `GET /analytics_data.json`**.
- По схеме новый вопрос создаётся с `active = false`, параметра `active` нет, и нет ответов, пока его не включат. Запрос почти всегда вернёт `[]` и стоит по одному на ассистента.
- Риск: вопрос, который был активным, накопил ответы и потом выключен. Его старые ответы мы не покажем. Отличить такой вопрос по контракту нельзя → вопрос бэкенду 38.

Notice — тот же блок `p.notice.notice-first`, без svg, ключа, периода, превью «Latest answer» и «Who else gets named»:
- заголовок (600): «Not asked yet»;
- текст: «AI check hasn't asked AI assistants this question yet. Their answers will appear on the chart once it has.»;
- хвост (только если у предложения есть активный вопрос): «Choose another question to see answers.»
- `#chart-summary` — те же предложения. Над графиком строка вопроса (телефон) — как обычно.

Переключатели ассистентов в шаге 3 работают (состояние в адресе), но `addSeries`/`loadChart` для неактивного вопроса ничего не запрашивают. Сроков нигде не обещаем.

### C.3 Popup, «Who else gets named», PDF
Для неактивного вопроса точек нет, поэтому эти места недоступны. Код не меняется.

### C.4 Matrix «Compare all questions»
- Ссылка показывается, если есть ≥ 1 **активный** вопрос и (активных вопросов ≥ 2 или активных ассистентов ≥ 2).
- Строки: сначала активные (как сейчас), затем неактивные. Строка неактивного: `th.matrix-q` + одна `td.matrix-cell.is-inactive colspan=<число ассистентов>` с текстом «Not asked yet». Не кнопка, без `cell-who`, на телефоне — блок под вопросом.
- Неактивные **не грузятся** и не входят ни в «Loading k of n», ни в «Named least», ни в условия note/empty.
- Если это вопрос, который сейчас на странице, ячейка получает `aria-current` и штриховку.
- Когда все активные пары загружены без ответов, notice заменяет всю сетку, включая неактивные строки (как сейчас).

### C.5 Текст
`notAskedYet: 'Not asked yet'`, `notAskedTitle: 'Not asked yet'`, `notAskedBody: "AI check hasn't asked AI assistants this question yet. Their answers will appear on the chart once it has."`, `notAskedTail: 'Choose another question to see answers.'`

---

## D. Findings в popup ответа

### D.1 Данные
- `r.findings`: берём элементы-объекты, у которых `text` — строка, не пустая после trim. Порядок как в API.
- Не массив или ничего не осталось → секции нет.
- Текст выводим дословно: текстовые узлы, `white-space: pre-line`, без Markdown-обработки и перевода, `lang` по `langOf`.

### D.2 Размещение
Решение: **вверху левой колонки** (`.answer-col-list`), перед шапкой «Businesses named».
- Почему не в `.answer-headline`: на ≥ 960px шапка неподвижна, и длинный список отнимал бы высоту у обеих колонок.
- На ≥ 960px Findings прокручиваются вместе с левой колонкой, а sticky-шапка «Businesses named / Copy summary» прилипает как раньше. На < 960px (одна колонка) порядок: результат → Findings → Businesses named → Full answer. Это и есть «под строкой результата, над Businesses named».

Разметка: `section.answer-findings` (`aria-labelledby="answer-findings-title"`) → `h3#answer-findings-title.mentions-title` «Findings» (та же рубрика, что «Businesses named») → `ul.findings` → `li`.
- Стиль `li`: sans 15/22, `--ink`, слева линия 2px `--hairline-strong`, отступ 12px, между пунктами 8px. Не акцент.
- Пока ответ грузится или после ошибки секции нет: прошлые findings не показываем на новом ответе.
- Секцию пересобирают те же места, что список упоминаний: смена ответа, вкладки, полосы.
- Запросов не добавляется. Поиск «Search the full answer» Findings не ищет.

### D.3 Copy summary (`summaryText`)
После строки результата (и not-ranked note), только если findings есть:
```

Findings
– <text 1>
– <text 2, вторая строка с отступом 2 пробела>
```
Дальше пустая строка и «Businesses named (n)…» как сейчас. Нет findings — ничего не добавляем.

### D.4 PDF (`buildReport`)
В каждой секции ответа после `pr-result`/`pr-note`, только если findings есть: `h3` «Findings» + `ul.pr-findings > li`, дословно. Обложка и таблица обложки не меняются. В секции «не загружен» findings нет.

### D.5 Текст
`findingsTitle: 'Findings'`

---

## 1. Сводка изменений по файлам
- **app.js** — `offersScreen` (подсказки, Add); `analyticsScreen`: `resolve`, шаг 2, `drawQuestions`, кнопки, диалог вопросов, notice неактивного в `drawChart`, защита в `loadChart`/`addSeries`/`showCell`, matrix, секция подсказок в `openRivals`, удаление Ideas; `openAnswer` (Findings); `buildReport` (Findings).
- **texts.js** — `suggestionsFor`, `langOf`, findings в `summaryText`, новые ключи, удаление `offerIdeas` с хелперами, `noQuestionsMore`.
- **styles.css** — `.suggest*`, `.q-status`, `.questions-dialog`/`.qe-*`, `.answer-findings`/`.findings`, `.pr-findings` (print), `.matrix-cell.is-inactive`, `.col-link + .col-link`. Удалить `.idea*`.
- **api.js, auth.js, dom.js, index.html (+ 3 копии)** — без изменений.

## 2. Мок `mock/server.js` → 1.3.0
- **Questions CRUD.**
  - `POST /questions`: создаёт `active: false`. 201 + `questionJson` (без `user_id`, как в примере). Пустой text → 422 `{"errors":{"text":["can't be blank"]}}`; нет `air_offering_id` → 422 `{"errors":{"air_offering":["must exist"]}}`; чужое или неизвестное предложение → 404. Хуки: text с `error500` → 500, с `taken` → 422 `{"errors":{"text":["has already been taken"]}}`. Дубли мок **не** отвергает: проверяет клиент.
  - `PATCH`/`PUT /questions/:id`: text (пустой → 422), `air_offering_id` (только предложение той же компании); `active` не меняется.
  - `DELETE` → 204, повтор → 404; удаляет ответы вопроса (`purgeResponses`).
  - `GET /questions/new` (пустой шаблон), `/questions/:id/edit` (= show).
  - Авто-вопросы при создании предложения («simulated superadmin», 2 активных + 1 неактивный) остаются.
- **`GET /suggested_offerings`**: только места компании. Для The Ned (12) — 8 записей, из них:
  - 5 видимых, EN и RU `argumentation` в духе примера, например: «Об этом сказано: 'The Ned has a rooftop pool with views of St Paul's.'» и «Guests mention the vaulted bar in the old bank hall.»;
  - 1 с `air_offering_id` = id «Dog-friendly» (скрыта);
  - 1 с заголовком «rooftop bar» (совпадает с предложением в другом регистре, скрыта);
  - 1 дубль заголовка постарше;
  - 1 с `title: null`.
  `comments: null`, ссылочные id правдоподобные. Компания 1 → `[]`. Env `SUGGESTED=error500|empty`. После `POST /offerings` мок подсказку не связывает (как в контракте).
- **Findings** в `responseJson`: ключ всегда есть; у каждого третьего ответа (`r.id % 3 === 1`) 1–2 записи (EN, одна по-русски), у остальных `[]`.
- Шапка-комментарий, хуки и README «Mock hooks» обновить. Версия в логах и комментариях — 1.3.0.

## 3. Фикстура контракта и docs
- **Фикстура.** Папка AICONNECT не под git (корень репозитория — `$HOME`, файлы untracked), поэтому `git mv` невозможен. Решение: новый `tests/contract/contract-1.3.0.json`, выведенный заново из текста 1.3.0 (все `quote`/`line` по c:N). `check.js` читает его. Старый `contract-1.2.0.json` удаляем из `tests/` (копию кладём в scratchpad рядом с baseline): две фикстуры — два источника правды. Текст контракта 1.2.0 остаётся в `ai-connect/` как справка.
  - Содержимое: `version` 1.3.0 с `$comment` про хвост `.txt` в c:1; 29 маршрутов в порядке c:129-163; `params.question` (text, air_offering_id, оба required, column-ссылки на c:85/c:89); `samples` + `suggested_offerings#index` и `analytics#show` с findings; поля записей; `formats` (title/argumentation/comments nullable).
- **`docs/contract-functions-1.3.0.md`**: формат как в 1.2.0.
  - Шапка: дельта §0 и динамические доказательства (полный прогон).
  - F01–F42 перепроверены с новыми строками.
  - Новые: F43 `POST /questions`, F44 `PATCH /questions/:id`, F45 `DELETE /questions/:id`, F46 тело `question` (text + air_offering_id, без active), F47 не вызываемые маршруты questions (new/edit/show/PUT), F48 `GET /suggested_offerings` (когда и сколько), F49 поля suggestion (что читаем и что нет, nullable), F50 findings в show, F51 `active` default false → «Not asked yet», F52 изменения схемы без влияния (Δ7–Δ9), F53 версия c:1.
  - Итог «N MATCH, 0 deviations» + «Not verifiable locally».
- **README**:
  - шапка → 1.3.0;
  - «Screens» (offers: секция подсказок);
  - Source of truth: заменить пункт «What AI says about you / Ideas» на «What AI says about you / Suggested from AI answers»; новые пункты «Questions editor», «Not asked yet», «Findings»; «Questions shown» → все вопросы с отметкой; L4(c) для шага 2;
  - раздел тестов;
  - вопросы: 10 — закрыт, 11 — частично закрыт (колонки есть, остальное открыто), 28 и 32 — сняты (Ideas больше нет); новые вопросы — ниже.

## 4. Тесты: что меняется
Запуск: `cd /Users/hereiam/dev/AICONNECT && caffeinate -i npm test` (отдельно от всего, ~671 тест). Если файл висит > 5 мин — убить и прогнать этот файл отдельно.

Удаляются или переписываются:
- `unit/v6-ideas.test.js`: describe «ТЗ v6 §4.4: offerIdeas» (6 тестов) и тесты offerIdeas из «review v6: offerIdeas quality» (F1, F4, F5, F8, F9, F1/mut-1, F3/F10) — удалить. **Сохранить** F11 `mentionPostcode` и F7 `postcodePieces` (перенести в describe про postcode). Тест «texts: the map link and the two sections» — на ключи `suggest*`. Проверку `STOP_WORDS` оставить.
- `e2e/v6-maps-ideas.test.js`: тесты Ideas переписать под подсказки, тесты карт оставить:
  - §4.3 — оставить половину про «What AI says about you»;
  - §4.4 → «фильтр подсказок в диалоге»;
  - §4.6–4.7 Add, failures, Close during POST, phone 375 (половина про ideas), F2 reopen, F7 focus, mut-18/mut-25/F5 → те же сценарии для подсказок.
  - Файл можно переименовать в `v6-maps-suggest.test.js`.
- `e2e/analytics.test.js:43` (неактивный теперь виден с «Not asked yet»), `:115` (неактивный 3 выбирается), `:393-395` (текст `noQuestionsMore`).
- `e2e/analytics-page.test.js:321-329` (текст), `unit/texts.test.js:165` (текст).
- `e2e/review-v5.test.js:289` (пустой шаг 2: кнопка «Add a question» вместо прочерка).
- `e2e/matrix.test.js:94` (появляется строка «Not asked yet»); `:69` остаётся (compare-all сразу после списка).
- Фикстура WOLK (`e2e/wolk.js`, вопрос 34 неактивный): все проверки, которые считают кнопки шага 2 или строки matrix у предложения 5. Найти grep'ом `An old question`, `questionsText`, `switch-list`.
- `api/contract.test.js`: describe questions («read-only» → CRUD), «every v1.2.0 endpoint is behind auth» → 1.3.0 со списком новых маршрутов.
- `contract/*`: фикстура; правило тел (+ `{"question":{text, air_offering_id}}`); правило id в путях (+ `questions/:id`); coverage (новые вызываемые маршруты, список невызываемых).
- Тесты на популярные ответы мока: у части деталей мока теперь есть findings. Перепроверить геометрию popup на mock-ответах (WOLK-фикстура findings не содержит).

Новые (минимум):
- **unit:** `suggestionsFor` (место, null-title, linked, совпадение в другом регистре, дедуп по новизне, порядок); `langOf`; `summaryText` с findings и без; нормализация дублей вопросов.
- **api (мок):** questions CRUD с кодами и формами 422; `active:false` на create; `suggested_offerings` scope и хуки; findings в show.
- **e2e offers:** 3 запроса на загрузку; секции нет при `[]`; ошибка + Try again (1 GET); Add = 1 POST, строка в списке с галочкой, Save её не шлёт; Add заблокирован во время Save и наоборот; ответ без id → 1 GET /offerings; «Show all N»; 375px без бокового скролла.
- **e2e диалог:** 1 GET на нажатие, параллельно деталям, ≤ 2 в полёте; секция видна при «nobody named»; Cancel деталей её не трогает; закрыли до ответа — не рисуется.
- **e2e редактор:** открытие = 0 запросов; Add/Edit/Delete — точные тела и ровно 2 запроса; пустое и дубль — 0 запросов; 422 у поля; 500 + Try again; 404 DELETE = успех; Esc-порядок и фокус; удалили выбранный → новый выбор и запросы графика; закрыли во время POST → шаг 2 обновлён.
- **e2e неактивный:** выбор → 0 `analytics_data` (и при переключении ассистентов), notice и `#chart-summary`; matrix — строка без запросов, не в счётчике.
- **e2e Findings:** секция есть или нет, порядок над «Businesses named» в 1 и 2 колонки, пустая при загрузке; Copy summary и PDF содержат Findings; RU-текст с `lang="ru"`.
- **contract samples:** пример show выводит Findings дословно; пример suggestions (place 4) на place 1 ничего не показывает; при подмене `air_place_id` на 1 показываются 10 заголовков, `argumentation` дословно.

## 5. Критерии приёмки
1. Полный прогон зелёный. Число тестов и время в README и docs.
2. Все запросы соответствуют таблицам A.4, B.4 и C.2 (consumer-тесты это записывают). Ни одного запроса вне `/api/air/v1` и `/ai-connect`, ни одного запроса на hover или focus, никакого хранения кроме JWT.
3. В коде нет `offerIdeas` и `T.ideas*`. `STOP_WORDS` и `mapQuery` работают (тесты map-query зелёные).
4. `static.test.js` зелёный: нет `style=`, нет storage, нет hover/focus-слушателей.
5. 375px: offers, диалоги и popup без горизонтального скролла, цели касания ≥ 44px.
6. Релиз: те же 10 файлов, 3 копии `index.html` побайтно равны. Zip на рабочий стол `ai-connect_ГГГГ-ММ-ДД_ЧЧ-ММ.zip`, старые не удалять.
7. README, `docs/contract-functions-1.3.0.md` и `tests/contract/contract-1.3.0.json` обновлены. Вопросы бэкенду внесены.

## 6. Вопросы бэкенду (в README, нумерация продолжается с 33)
33. Кто и когда включает новый вопрос (`active` создаётся false, параметра нет)? Будет ли признак «в очереди» или дата? Фронт сроков не обещает.
34. Отвергает ли бэкенд дубль текста в одном предложении (каким 422)? Фронт не даёт создать дубль без учёта регистра.
35. Может ли пользователь компании править и удалять вопросы, созданные суперадмином или другим пользователем (`user_id`)? В примере `GET /questions` нет `user_id`. Если нельзя — просим **422 с сообщением, не 403**: фронт считает 401/403 потерей сессии и разлогинивает.
36. `PATCH text`: ответы остаются при вопросе? `GET /analytics_data/:id` отдаёт текущий текст вопроса или тот, что задавали (`request_text`)?
37. `DELETE /questions/:id`: что с ответами, findings и подсказками? Удаляются, обнуляются или 422, если ответы есть?
38. Можно ли выключить вопрос, у которого уже есть ответы? Тогда фронт покажет «Not asked yet» и не загрузит старые ответы. Нужен признак (например, `last_asked_at`), чтобы различать «ещё не задавали» и «больше не задаём».
39. После «Add» (`POST /offerings`) подсказка остаётся с `air_offering_id = null`: эндпоинта связать или отклонить её нет. Свяжет ли бэкенд сам по заголовку? Нужны ли `PATCH /suggested_offerings/:id` и «dismiss»?
40. Язык `argumentation`: в примере по-русски (с опечатками), интерфейс английский. Будет ли английский или язык бизнеса? Фронт показывает дословно.
41. Что такое `comments` у подсказки, кто его пишет, должен ли владелец его видеть? Сейчас не показываем.
42. `air_response_id` — ответ анализатора (`suggested = true`), `air_base_response_id` — ответ ассистента? Чтобы открыть «ответ, откуда подсказка», в `GET /analytics_data/:id` нужны `air_llm_id` и вопрос. Ответы на промпты (`air_prompt_id`, без вопроса) — что показывать? Имена колонок различаются: `base_air_response_id` и `air_base_response_id`.
43. `GET /suggested_offerings` ограничен компанией вызывающего? Параметра `air_place_id` нет, фильтруем на клиенте. Список будет расти — нужен фильтр. Может ли `title` быть null (схема позволяет)? Такие пропускаем.
44. Попадают ли ответы с `suggested = true` (и ответы на `air_prompts`) в точки `GET /analytics_data.json`? Они должны быть исключены, иначе станут ложными точками «not named» (связано с вопросом 6).
45. Findings: кто их пишет, в каком порядке, привязаны ли к ответу ассистента (id точки графика), бывает ли Markdown или русский? Фронт показывает дословно, в порядке API.
46. Схема: `air_categories` появилась (вопрос 11 частично закрыт). Уникален ли `code`, в каком порядке отдаётся `GET /categories`? `air_places.air_category_id` стал nullable, а `POST /places` его по-прежнему требует — бывают ли места без категории? Фронт поле не читает.
47. `air_prompts.air_category_id`/`prompt_type`: вопросы и сравнение теперь идут по категории (вопрос 19)? На фронт не влияет.
