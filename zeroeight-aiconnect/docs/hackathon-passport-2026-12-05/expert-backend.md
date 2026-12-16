# Паспорт заведения: взгляд бэкенд-инженера

Хакатон 05.12.2026. Роль: бэкенд (Rails API `/api/air/v1/`). Основа: контракт 1.8.1 (дальше c181:NNN — строка контракта), дизайн фактов 55-49, список для бэкенда от 02.12.

## Коротко

1. **Идея ложится на то, что уже есть.** Таблица `air_facts` (c181:56) остаётся, ей добавляем поля: что это за факт, его значение, статус. Всё остальное — новые таблицы рядом с ней. Старые маршруты `/facts` и `/fact_checkings` продолжают работать как раньше.
2. **Главный риск — путаница двух проверок.** Сейчас `fact_checkings.status` (approved / rejected, c181:342) — это оценка владельцем **ответа ИИ** про его факт. В паспорте нужна другая проверка: правда ли **сам факт**. Это отдельная таблица `air_fact_answers` с ответами yes / no / fix / skip. Смешивать нельзя.
3. **Сайт фактов показывает снимок, а не базу.** При публикации собираем снимок с номером версии. Сайт фактов показывает только последний снимок. Так публикация идёт повторно без вреда, снятие делается чисто, и черновик никогда не утечёт на сайт.
4. **Очередь проверок строят правила, а не LLM.** LLM нужен в трёх местах: ответы моделей (это уже есть), разбор того, что приложил владелец, и сверка «что сказал ИИ ↔ паспорт». Часы, телефон, адрес разбираем кодом.
5. **Стоимость:** примерно $1,5–3 на заведение в неделю (оценка, проверить по прайсам). Основная доля — еженедельные вопросы к моделям, а они уже есть в AI check. Дороже LLM обходится время человека на разбор приложенных файлов: ~3 минуты на штуку.
6. **MVP за 2 недели:** паспорт, факты с версиями, очередь с лимитом, ответы, приложения (ставит LLM, решает человек), публикация снимком, код владения, журнал. Повторный вопрос «Still true?» в MVP — простая ежедневная задача.

---

## 1. Что есть сейчас (по контракту 1.8.1)

| Что | Где | Как использовать для паспорта |
|---|---|---|
| `air_places` — заведение | c181:103, `website_url` в параметрах c181:310 | Паспорт = одно заведение. Один к одному |
| `air_facts {air_place_id, title, description, user_id}` | c181:56, CRUD c181:226–233 | **Расширяем.** Факт паспорта = строка этой таблицы с новыми полями |
| `air_fact_checkings {air_fact_id, air_llm_id, air_response_id, status, comment, user_id}` | c181:46, PATCH c181:342 | Оставляем как есть: «как ИИ пересказал факт». Это сигнал «ИИ ошибается» для очереди |
| `air_offerings` — за что хотят, чтобы их нашли | c181:97 | Остаётся отдельно. Offering ≠ факт. Связь — по желанию: у факта `air_offering_id` |
| `air_web_offerings` — бэкенд прочитал сайт | c181:196, c181:1041 | Источник **кандидатов** в факты (то, что «найдено бэкендом») |
| `air_suggested_offerings` | c181:170 | Кандидаты в offerings, в паспорт напрямую не идут |
| `air_responses`, `air_mentions` | c181:146, c181:91 | Еженедельные ответы моделей → проверка «ИИ говорит не то» |

Чего нет совсем: типа и значения факта, статуса правды, версий, источников, приложений, очереди, публикации, кода владения, журнала.

Заметка: в схеме `air_places` нет столбца `website_url`, хотя он есть в параметрах и в ответах (c181:310, c181:672). Для проверки кода владения он обязателен, надо проверить, что столбец реально есть.

---

## 2. Модель данных (минимум)

### 2.1. Справочник полей — в коде, не в базе

Файл `config/passport_fields.yml`. Хранить его в базе не нужно: он меняется вместе с кодом, разбором и разметкой schema.org.

```yaml
hours:        { type: opening_hours, priority: 100, recheck_days: 90,  public: true, schema: openingHoursSpecification }
address:      { type: postal_address, priority: 95,  recheck_days: 180, public: true, schema: address }
booking:      { type: booking,        priority: 90,  recheck_days: 90,  public: true, schema: acceptsReservations }
phone:        { type: phone,          priority: 85,  recheck_days: 180, public: true, schema: telephone }
menu_url:     { type: url,            priority: 70,  recheck_days: 90,  public: true, schema: hasMenu }
kids_menu:    { type: boolean_note,   priority: 50,  recheck_days: 90,  public: true, schema: amenityFeature }
dogs_allowed: { type: boolean_note,   priority: 40,  recheck_days: 180, public: true, schema: amenityFeature }
step_free:    { type: boolean_note,   priority: 40,  recheck_days: 365, public: true, schema: amenityFeature }
custom:       { type: text,           priority: 20,  recheck_days: 90,  public: false }
```

Старые факты из 55-49 («best seats», «Лучшие десерты в округе») получают `field = custom`, в паспорт и на сайт фактов сами не попадают. Это маркетинговые слова, а не проверяемые факты.

### 2.2. Таблицы

**`air_passports`** — новая, одна на заведение.

| Поле | Тип | Зачем |
|---|---|---|
| `air_place_id` | bigint, unique | чьё |
| `slug` | string, unique | адрес на сайте фактов: `facts.<домен>/the-coffee-room-e8` |
| `public_status` | `draft` / `live` / `paused` / `removed` | показывать ли на сайте фактов |
| `ownership_code_digest` | string | хэш кода владения (сам код показываем один раз) |
| `ownership_verified_at` | datetime | когда последний раз нашли код на сайте владельца |
| `ownership_method` | `embed` / `dns_txt` / `in_person` | как подтвердили |
| `published_version` | integer | номер последнего опубликованного снимка |
| `weekly_cap` | integer, default 10 | лимит проверок в неделю |
| `burst_cap` | integer, default 40 | максимум за 5 дней с «Show 10 more» |

**`air_facts`** — существующая, добавляем столбцы (все допускают null, старые записи живут):

| Поле | Тип | Зачем |
|---|---|---|
| `field` | string | ключ из справочника (`hours`, `kids_menu`…) |
| `value` | jsonb | значение в форме типа (примеры ниже) |
| `truth_status` | `candidate` / `confirmed` / `rejected` / `stale` / `retracted` | правда ли факт по мнению владельца |
| `visibility` | `public` / `private` | идёт ли на сайт фактов |
| `version` | integer | текущая версия, растёт при каждой смене значения или статуса |
| `confirmed_at` | datetime | последнее «да» владельца |
| `recheck_due_at` | datetime | когда спросить «Still true?» |
| `air_offering_id` | bigint, null | связь с offering по желанию |

`title` остаётся подписью для людей («Opening hours»), `description` — пояснение. Поле назвал `truth_status`, а не `status`, чтобы его не путали со `status` у `fact_checkings`.

Примеры `value`:

```json
// hours
{"week": {"mon": [["08:00","17:00"]], "tue": [["08:00","17:00"]], "sun": []},
 "note": "Kitchen closes 30 min earlier"}

// booking
{"accepts": true, "url": "https://example.co.uk/book", "walk_in": true}

// kids_menu
{"value": true, "note": "Kids menu until 17:00"}
```

**`air_fact_versions`** — новая, только добавление, без правок и удаления.

`air_fact_id, version, value jsonb, truth_status, visibility, changed_by (user/system/staff), user_id, reason, air_fact_answer_id, air_evidence_id, created_at`

Каждая смена значения или статуса = новая строка. Отсюда история «было → стало» и ответ на вопрос «что видел владелец, когда отвечал».

**`air_fact_sources`** — новая. Кто и что говорил про факт.

`air_fact_id, kind, url, observed_value jsonb, observed_at, expires_at, air_response_id, air_web_offering_id, captured_by (job/staff/owner)`

`kind`: `owner_site`, `owner_input`, `in_person`, `owner_upload`, `ai_answer`, `google_profile`, `booking_page_public`, `social_manual`.

Правила (подробно скажет юрист, я задаю механику):
- `google_profile`: по условиям Places API бессрочно храним только `place_id`, остальное — с `expires_at` (не дольше, чем разрешают условия; сейчас это обычно 30 дней). Ночная задача удаляет просроченное `observed_value`. Если владелец подтвердил значение, это уже его слово: источник `owner_input`, а не Google.
- `social_manual` / `booking_page_public`: только то, что сотрудник увидел глазами как посетитель и ввёл руками, со ссылкой. Без автоматического сбора. Без имён авторов отзывов, текст отзывов не храним вообще.
- Разрешённые источники проверяет `sources.json` из site-check, его же и используем, чтобы не держать два списка.

Если у одного факта два источника с разными значениями, это **несостыковка**: она сразу попадает в очередь с высоким приоритетом.

**`air_check_items`** — новая. Очередь проверок.

| Поле | Тип | Зачем |
|---|---|---|
| `air_place_id`, `air_fact_id` | bigint | что проверяем |
| `kind` | `confirm_candidate` / `contradiction` / `ai_mismatch` / `still_true` / `evidence_followup` | почему спрашиваем |
| `priority` | integer | порядок показа |
| `reason` | jsonb | данные для текста: `{"ai": "Gemini", "said": "no kids menu", "ours": true}` |
| `fact_version` | integer | версия факта в момент вопроса |
| `state` | `queued` / `shown` / `answered` / `expired` / `superseded` | |
| `shown_at`, `answered_at` | datetime | |
| `dedupe_key` | string, unique где state in (queued, shown) | `fact:123:contradiction` — одно и то же не спрашиваем дважды |

**`air_fact_answers`** — новая, только добавление. Ответ владельца.

`air_check_item_id, air_fact_id, answer (yes/no/fix/skip), fix_value jsonb, comment text, user_id, fact_version_seen, channel (admin/in_person), idempotency_key unique, created_at`

Автор = `user_id`, время = `created_at`, версия = `fact_version_seen`. Если ответ пришёл от нашего сотрудника на встрече, то `channel = in_person`, а `user_id` = сотрудник. Тогда на сайте фактов пишем «Confirmed by the owner in person, 5 Dec 2026», а в журнале видно, кто нажал кнопку.

**`air_evidences`** — новая. Что приложил владелец.

| Поле | Тип | Зачем |
|---|---|---|
| `air_place_id`, `air_fact_id` (null), `air_fact_answer_id` (null) | | к чему |
| `kind` | `link` / `text` / `file` / `photo` | |
| `url`, `text` | | |
| `file` | ActiveStorage, приватно | PDF меню, фото |
| `sha256`, `mime`, `bytes` | | дубликаты, ограничения |
| `status` | `received` / `classifying` / `needs_review` / `done` / `rejected` | |
| `classification` | jsonb | то, что предложил LLM (ниже) |
| `decision` | `update_passport` / `publish` / `advise_site_fix` / `no_action` | что решил человек |
| `decided_by`, `decided_at` | | кто и когда |
| `site_fix_ref` | string, null | id находки site-check, например `read.no_kids_menu` |

Файлы никогда не идут на сайт фактов, они только доказательство. При загрузке удаляем EXIF (в нём бывает геолокация телефона). Ограничения: 10 МБ, JPEG / PNG / HEIC / PDF.

**`air_publications`** — новая. Снимки для сайта фактов.

`air_passport_id, version (растёт), payload jsonb, payload_sha256, kind (publish/unpublish), created_by, created_at`

**`air_audit_events`** — новая, только добавление.

`actor_type (user/staff/system/job), actor_id, action, subject_type, subject_id, before jsonb, after jsonb, request_id, created_at`

Можно взять gem `paper_trail` для `air_facts` и `air_passports`, а свои события (публикация, код владения, решение по приложению) писать в эту таблицу. IP-адреса не храним. Если всё же понадобятся для защиты, то не дольше 30 дней.

### 2.3. Как это связано

```
air_places 1─1 air_passports 1─N air_publications
     │
     └─N air_facts ─N air_fact_versions
            ├─N air_fact_sources
            ├─N air_fact_checkings   (как сейчас: ИИ пересказал факт)
            ├─N air_check_items ─1 air_fact_answers ─N air_evidences
            └─N air_evidences
```

---

## 3. Как работает очередь проверок

**Кто кладёт в очередь** (задачи, без LLM):
- найден новый кандидат (с сайта владельца, из `web_offerings`, введён сотрудником) → `confirm_candidate`;
- два источника расходятся → `contradiction`;
- в еженедельных ответах модель говорит не то, что в подтверждённом паспорте → `ai_mismatch`;
- подошёл `recheck_due_at` → `still_true`;
- человек разобрал приложение и нужен ответ владельца → `evidence_followup`.

**Приоритет** = приоритет поля из справочника + надбавка за причину:

| Причина | Надбавка |
|---|---|
| contradiction | +50 |
| ai_mismatch | +30 |
| confirm_candidate | +0 |
| still_true | −20 |

Пример: несостыковка в часах = 150, ИИ ошибся про детское меню = 80, «Still true?» про собак = 20.

**Лимиты** (проверяет сервер, не фронт):
- в понедельник после прогона моделей задача ставит в показ до `weekly_cap` (10) самых важных;
- «Show 10 more» = `POST /check_items/next_batch`: даёт следующие 10, пока за последние 5 дней показано меньше `burst_cap` (40);
- сверх лимита: `422 {"error":{"code":"cap_reached","next_batch_at":"2026-12-08T08:00:00Z"}}`;
- пропущенные (skip) возвращаются в очередь не раньше чем через 14 дней, с приоритетом −10.

**Одно и то же не спрашиваем дважды:** `dedupe_key`. Если владелец изменил факт, пока вопрос висел, вопрос получает `superseded`.

---

## 4. Ответ владельца: что происходит

| Ответ | С фактом | Версия | Дальше |
|---|---|---|---|
| **yes** | `truth_status = confirmed`, `confirmed_at = now`, `recheck_due_at = now + recheck_days` | +1 | если `visibility = public`, ставим публикацию в очередь |
| **no** | `rejected` (кандидат) или `retracted` (было подтверждено) | +1 | с сайта фактов факт уходит в следующем снимке |
| **fix** | новое `value` из `fix_value`, сразу `confirmed` | +1 | публикация; старое значение остаётся в `air_fact_versions` |
| **skip** | без изменений | — | вернётся не раньше чем через 14 дней |

**Защита от гонки:** в ответе передаётся `fact_version`, который видел владелец. Если версия уже другая (коллега успел ответить), сервер отвечает `409 {"error":{"code":"fact_changed","current_version":5}}`. Фронт показывает свежие данные.

**Повтор запроса:** `idempotency_key` (UUID от фронта). Тот же ключ → тот же ответ, без второй записи.

---

## 5. Приложения и их разбор: «ИИ говорит, что детского меню нет»

Пример от начала до конца:

1. Понедельник: Gemini на вопрос «Is there a kids menu at The Coffee Room?» отвечает «No kids menu». В паспорте нет факта `kids_menu`. Создаём кандидат `kids_menu = null` с источником `ai_answer` и вопрос `confirm_candidate` с причиной `{"ai":"Gemini","said":"no kids menu"}`.
2. Владелец: «fix → есть», и прикладывает фото меню.
3. `POST /evidences` → `status = received` → фоновая задача `classifying`.
4. LLM получает фото (без EXIF) и вопрос по шаблону, возвращает строго JSON:
   ```json
   {"type": "supporting", "field": "kids_menu", "proposed_value": {"value": true, "note": "Kids menu, items under £7"},
    "confidence": 0.86, "on_owner_domain": null, "people_in_image": false, "model": "<id>"}
   ```
   `type`: `new_fact` / `correction` / `supporting` / `irrelevant` / `unsafe`.
5. `status = needs_review`. Сотрудник видит предложение и решает (`decision`):
   - `update_passport` — значение уже подтвердил владелец, приложение просто хранится как доказательство;
   - `advise_site_fix` — на сайте владельца детского меню нет, поэтому ИИ и не знает. Ставим ссылку на находку site-check (Kids Menu) и даём владельцу совет: «Add your kids menu as text on your website»;
   - `no_action` / `rejected`.
6. Всё пишется в журнал.

**Кто решает. MVP:** LLM только предлагает, решает всегда человек. Позже, когда наберём ~200 решений и увидим, где LLM совпадает с человеком, сделаем авто-решение для простого случая: ссылка на собственный домен владельца, текст однозначно совпадает, confidence ≥ 0,9. Фото с людьми (`people_in_image = true`) всегда идут человеку, наружу не уходят никогда.

Важно: «Confirmed by the owner» появляется на сайте **от ответа владельца**, а не от нашего разбора приложения. Приложение помогает нам и владельцу, но статуса «проверено нами» не создаёт. Поэтому решение `publish` не может опубликовать факт без `answer = yes/fix` от владельца.

---

## 6. Публикация на сайт фактов

**Предлагаю: снимок + чтение сайтом (pull) + сигнал (ping).**

1. Любое событие, которое меняет публичные факты (yes / fix / no / смена visibility / смена статуса паспорта), ставит задачу `PublishPassportJob` с задержкой 2 минуты (debounce: десять ответов подряд дают один снимок).
2. Задача собирает `payload` только из `truth_status = confirmed AND visibility = public`, считает `sha256`. Если хэш совпал с последним снимком, ничего не делаем (повтор без вреда). Иначе новая строка `air_publications` с `version + 1`.
3. Сайт фактов читает `GET /public/v1/passports/:slug` (без JWT, отдельный хост) с `ETag = payload_sha256`. Отдаёт 200 или 304.
4. Снятие (`unpublish` / `public_status = removed`): снимок `kind = unpublish`. Сайт фактов отвечает `410 Gone` с короткой страницей «This page was removed by the owner». Убираем из sitemap.

Почему не push: сайт фактов может лежать, а ретраи push сложнее. При pull сайт сам берёт последнюю версию, а повтор безвреден по определению.

**Самое простое для MVP:** сайт фактов — это тот же Rails, но на отдельном домене (routing constraint по хосту). Страница рендерится на сервере из **последнего снимка**, а не из таблиц: обычный HTML без JS, JSON-LD schema.org, кэш на CDN. Потом его можно вынести в отдельный сервис, контракт `/public/v1/` от этого не изменится.

Пример `payload`:

```json
{
  "slug": "the-coffee-room-e8",
  "version": 7,
  "name": "The Coffee Room",
  "owner_site": "https://example.co.uk",
  "owner_site_linked": true,
  "facts": [
    {"field": "hours", "value": {"week": {"mon": [["08:00","17:00"]], "sun": []}},
     "confirmed_by": "owner", "confirmed_on": "2026-12-05", "channel": "admin"},
    {"field": "kids_menu", "value": {"value": true, "note": "Kids menu until 17:00"},
     "confirmed_by": "owner", "confirmed_on": "2026-12-05", "channel": "in_person"}
  ],
  "published_at": "2026-12-05T14:02:11Z"
}
```

В снимке нет `user_id`, имён и e-mail, вообще никаких данных о людях. Только «owner» и дата.

Название и адрес заведения на сайт фактов берём **только из подтверждённых владельцем фактов**, а не из Google.

---

## 7. Код владения и вставка на сайт владельца

- `POST /passports/:id/ownership_code` → новый код `zo-` + 22 случайных символа. Показываем один раз, в базе храним хэш.
- `GET /passports/:id/embed` → готовый кусок HTML для сайта владельца:

```html
<!-- zeroeight facts: do not edit the code below -->
<meta name="zeroeight-verify" content="zo-8fK2…">
<p class="zeroeight-facts">
  <a href="https://facts.example/the-coffee-room-e8">Facts confirmed by the owner</a>
</p>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"CafeOrCoffeeShop","name":"The Coffee Room",
 "url":"https://example.co.uk","sameAs":["https://facts.example/the-coffee-room-e8"]}
</script>
```

(Тег `<meta>` должен стоять в `<head>`. Если конструктор сайта этого не позволяет, принимаем `data-zeroeight-verify` на ссылке. JSON-LD не является JS-виджетом: браузер его не исполняет.)

- `POST /passports/:id/ownership_checks` → один GET на `website_url` (только сайт самого владельца, по его просьбе), ищем код, ответ `{"found": true, "checked_at": …}`. Повтор раз в 30 дней. Если код пропал, `owner_site_linked = false` в следующем снимке, страница остаётся.
- Обратная ссылка: на странице фактов ссылка на `owner_site`, только если код найден.
- Запасные пути: DNS TXT (`zeroeight-verify=zo-…`) для тех, кто не может править HTML; `in_person` (сотрудник на встрече, отмечается в журнале).

Честная оговорка для продукта: код доказывает **контроль над сайтом**, а не то, что человек владеет бизнесом. Для «Confirmed by the owner» этого достаточно, если в условиях сказано: «вы подтверждаете, что представляете это заведение».

---

## 8. «Still true?» и устаревание

Ежедневная задача `RecheckJob` в 06:00 UTC:
- `recheck_due_at <= now` и вопроса ещё нет → `still_true` в очередь;
- просрочено на 30 дней без ответа → `truth_status = stale`. На сайте фактов: «Last confirmed by the owner on 5 Sep 2026»;
- `hours`, `booking` и `phone` в состоянии `stale` дольше 60 дней → с сайта фактов убираем: устаревшие часы хуже, чем никаких.

Окна в 3 месяца по умолчанию даёт справочник (`recheck_days`), для адреса больше.

---

## 9. Маршруты

Все под `/api/air/v1/`, тело в обёртке ресурса, как в контракте. Чужой id → `404 {"error":{"code":"not_found"}}` (K-4 из списка от 02.12).

**Что переиспользуем как есть:**

| Маршрут | Изменение |
|---|---|
| `GET /facts?air_place_id=` | + поля `field, value, truth_status, visibility, version, confirmed_at, recheck_due_at`. Старые клиенты их просто не видят |
| `POST /facts`, `PATCH /facts/:id` | + те же поля по желанию. Владелец сам добавил факт = `owner_input`, `truth_status = confirmed` |
| `DELETE /facts/:id` | для паспортных фактов — мягкое удаление (`retracted` + версия), а не стирание строки: иначе ломается история |
| `GET /fact_checkings`, `PATCH /fact_checkings/:id` | без изменений |
| `GET /web_offerings` | без изменений, бэкенд внутри делает из них кандидатов |

**Новое:**

| Маршрут | Что делает |
|---|---|
| `GET /passports?air_place_id=` | паспорт + счётчики `{to_check, confirmed, stale, published_version, owner_site_linked}` |
| `POST /passports` `{passport:{air_place_id}}` | создать. Повтор возвращает существующий |
| `PATCH /passports/:id` `{passport:{public_status}}` | live / paused / removed |
| `GET /facts/:id/versions` | история факта |
| `GET /check_items?air_place_id=&state=shown` | текущая порция («This week: N things to check») |
| `POST /check_items/next_batch` `{air_place_id}` | «Show 10 more», с лимитом |
| `POST /check_items/:id/answer` `{answer:{answer, fix_value, comment, fact_version, idempotency_key}}` | ответ владельца |
| `POST /evidences` (multipart) `{evidence:{air_place_id, air_fact_id, air_fact_answer_id, kind, url, text, file}}` | приложение |
| `GET /evidences?air_place_id=` | приложения со статусом и решением (без внутренних заметок сотрудника) |
| `PATCH /evidences/:id` `{evidence:{decision, site_fix_ref}}` | **только сотрудник zeroeight** |
| `POST /passports/:id/ownership_code` | новый код |
| `POST /passports/:id/ownership_checks` | проверить сейчас |
| `GET /passports/:id/embed` | HTML для вставки |
| `GET /passports/:id/publications` | список снимков (версия, дата, что изменилось) |
| `POST /passports/:id/publish`, `POST /passports/:id/unpublish` | вручную. Повторный вызов безвреден |
| `GET /audit_events?air_place_id=` | журнал для владельца (только его заведение) |

**Публичные** (отдельный хост, без JWT, только чтение): `GET /p/:slug` (HTML), `GET /public/v1/passports/:slug` (JSON + ETag), `/sitemap.xml`, `/robots.txt` (всё разрешено), `/llms.txt`.

Пример ответа владельца:

```http
POST /api/air/v1/check_items/912/answer
{"answer": {"answer": "fix",
            "fix_value": {"value": true, "note": "Kids menu until 17:00"},
            "comment": "We have it since October",
            "fact_version": 3,
            "idempotency_key": "6b0e…"}}

201
{"id": 4401, "air_fact_id": 123, "answer": "fix", "fact_version_new": 4,
 "truth_status": "confirmed", "publication": "queued", "created_at": "2026-12-05T13:58:40Z"}
```

---

## 10. Стоимость на заведение в неделю

**Это оценка.** Цены моделей меняются, перед решением пересчитать по текущим прайсам провайдеров. Считаю токены, деньги — в диапазоне.

| Что | Объём в неделю | Токены | Порядок цены |
|---|---|---|---|
| Нейтральные вопросы по паспорту («Is X open on Sunday?») | 15 вопросов × 4 модели = 60 вызовов | ~90k вход + ~36k выход | $0,6–1,5 |
| Поиск в вебе внутри вызова (где включён) | ~60 поисков | — | $0,3–0,6 |
| Сверка ответа с паспортом (дешёвая модель, строго JSON) | 60 вызовов | ~120k вход + ~10k выход | $0,05–0,2 |
| Разбор приложений (2–3 в неделю, фото = vision) | 3 вызова | ~10k | $0,02–0,1 |
| Кандидаты с сайта владельца | только если сайт изменился (сравниваем хэш) | ~20k | $0–0,1 |
| Очередь, приоритеты, публикация, «Still true?» | — | 0 (код) | $0 |
| **Итого LLM** | | | **≈ $1–2,5, с запасом $3** |

Чего не видно в таблице:
- **Время человека:** ~3 минуты на одно приложение. При 3 приложениях в неделю на 100 заведений это ~15 часов в неделю. Это дороже всех LLM вместе, поэтому авто-решение простых случаев (п.5) — первое, что делать после MVP.
- **Экономия:** вопросы про часы и адрес можно задавать раз в 2 недели, а не каждую неделю. Это снимает ~40% первой строки.
- Часть вопросов уже задаёт AI check, их надо использовать повторно, а не дублировать.

---

## 11. Этапы

### MVP за 2 недели (10 рабочих дней, один бэкенд-разработчик)

| Дни | Что |
|---|---|
| 1 | Справочник полей, миграции: `air_passports`, столбцы `air_facts`, `air_fact_versions`, `air_audit_events` |
| 2 | Расширение `/facts` (новые поля, мягкое удаление, версии), `/passports` |
| 3–4 | `air_check_items`: правила приоритета, лимиты 10 / 40, `next_batch`, dedupe, `answer` с 409 и idempotency |
| 5 | `air_fact_sources`: кандидаты из `web_offerings` и ввода сотрудником; несостыковки; срок хранения для Google |
| 6–7 | `air_evidences`: загрузка, удаление EXIF, LLM-предложение в JSON, экран решения для сотрудника (можно в существующей админке) |
| 8 | Снимки `air_publications`, `PublishPassportJob`, `/public/v1/passports/:slug`, HTML-страница на отдельном хосте с JSON-LD |
| 9 | Код владения: генерация, embed, одна проверка по запросу. `RecheckJob` (ежедневная) |
| 10 | Изоляция компаний на всех новых маршрутах (CI-матрица), запас на исправления |

**Не входит в MVP:** `ai_mismatch` из еженедельных ответов (кандидаты из ответов ИИ сначала ставит сотрудник руками), авто-решение по приложениям, DNS TXT, ping сайту фактов (хватит кэша на 5 минут), история версий на публичной странице, несколько языков.

### Потом (3–6 недель)
- автоматический `ai_mismatch`: нейтральные вопросы по полям паспорта + сверка дешёвой моделью;
- авто-решение простых приложений (после ~200 решений человека);
- связь с site-check: находка Kids Menu / часы → `advise_site_fix` с готовым текстом;
- DNS TXT, ежемесячная проверка кода, ping вместо кэша;
- режим встречи (in_person): быстрые ответы с телефона сотрудника, отметка в журнале;
- вынести сайт фактов в отдельный сервис, если понадобится.

---

## 12. Риски и что решить до старта

1. **Два разных «status» про факты.** Обязательно называть разными словами в API и в интерфейсе: `fact_checkings.status` = оценка ответа ИИ, `truth_status` = правда ли факт. Иначе фронт, бэкенд и владелец запутаются.
2. **Кто такой «owner».** Нужна роль у пользователя компании (`owner` / `manager`). Ответ супер-админа zeroeight не может дать «Confirmed by the owner», только `in_person` с отметкой. Иначе это ложное заявление (DMCC Act / CMA).
3. **Google.** Без юриста ничего из Places API, кроме `place_id`, на сайт фактов не выводим и дольше срока не храним.
4. **Фото.** Хранятся приватно, на сайт фактов не идут. Фото с людьми помечаем и не используем ни для чего, кроме решения.
5. **Нагрузка на людей.** Разбор приложений вручную не масштабируется: при росте числа заведений это первое узкое место.
6. **Устаревшие часы на публичной странице** вредят больше, чем пустое место. Правило «stale > 60 дней → убрать» обязательно с первого дня.
7. **Сайт фактов как публичный адрес.** На нём нет никаких данных о людях, только факты заведения и даты. `robots.txt` открыт, но страницы в статусе `draft` / `paused` не существуют для внешнего мира (404).

## Решения, которые ждут владельца

- Q-1. Сайт фактов на отдельном домене, но в том же Rails (быстро), или сразу отдельный сервис?
- Q-2. Лимит по умолчанию 10 в неделю и 40 за 5 дней — оставить?
- Q-3. Убирать ли с сайта фактов устаревшие часы через 60 дней, или только показывать дату?
- Q-4. Кто в zeroeight разбирает приложения в первый месяц и сколько часов в неделю на это есть?
- Q-5. Нужен ли публичный «было → стало» (история версий) на странице фактов, или только дата последнего подтверждения?
