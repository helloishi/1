# API между бэкендом и сайтом фактов

Хакатон «Паспорт заведения», 05.12.2026. Версия схемы `facts-1.0`. Это черновик для пилота: тексты публичной страницы до запуска должен прочитать британский юрист.

Все примеры выдуманы: «Example Café», адрес, телефон и домены ненастоящие.

Как это устроено:
- **Бэкенд (AI check)** хранит факты, ответы владельца и снимки публикаций.
- **Сайт фактов** — отдельный хост, например `facts.<домен>`. Он только читает данные и рисует обычный HTML без JS, входа, cookies и рекламы.
- **Связь работает по схеме «pull + ping».** Бэкенд сообщает, что снимок изменился, а сайт сам забирает последнюю версию. Если ping потерялся, сайт всё равно раз в 10 минут сверяет ленту изменений. Повторный запрос ничего не ломает.

Эта схема одинакова, живёт ли сайт фактов в том же Rails или отдельным сервисом.

---

## 1. Адреса

| Кто вызывает | Метод и путь | Зачем |
|---|---|---|
| сайт фактов | `GET /api/air/v1/public/passports/:slug` | последний снимок одного заведения |
| сайт фактов | `GET /api/air/v1/public/passports/changes?since=<cursor>` | лента изменений, для sitemap и сверки |
| сайт фактов | `POST /api/air/v1/public/reports` | форма «Report a problem with this page» |
| бэкенд | `POST https://facts.<домен>/hooks/passport_changed` | ping «снимок изменился» |

Правила для всех адресов:
- Публичные `GET` работают без JWT, но с ключом сайта в заголовке `X-Facts-Key`. Чужой ключ получает `401`.
- Ping подписан HMAC-SHA256 в заголовке `X-Signature`, с отметкой времени. Подпись старше 5 минут отклоняется.
- В ответах нет `Set-Cookie`.

## 2. Снимок заведения

Снимок собирается **только** из фактов с `truth_status = confirmed` (или `stale`, пока не прошли сроки из раздела 6) и `visibility = public`. Ещё два условия: владение доказано и согласие дано.

```json
GET /api/air/v1/public/passports/example-cafe-e0
ETag: "sha256-3f9a…"
Last-Modified: Thu, 03 Dec 2026 10:14:00 GMT

{
  "schema_version": "facts-1.0",
  "slug": "example-cafe-e0",
  "version": 8,
  "public_status": "live",
  "venue_status": "open",
  "index": true,
  "index_blocked_by": [],
  "name": "Example Café",
  "venue_type": "CafeOrCoffeeShop",
  "owner_site": "https://examplecafe.example/",
  "ownership": {"method": "meta_tag", "checked_on": "2026-11-12", "last_seen_on": "2026-12-01", "owner_site_linked": true},
  "date_published": "2026-11-12",
  "date_modified": "2026-12-03",
  "last_reviewed": "2026-12-03",
  "facts": [
    {"field": "hours",
     "value": {"week": {"mon": [["07:30","17:00"]], "tue": [["07:30","17:00"]], "wed": [["07:30","17:00"]],
                        "thu": [["07:30","17:00"]], "fri": [["07:30","17:00"]], "sat": [["09:00","16:00"]], "sun": [["09:00","16:00"]]}},
     "text": "Example Café is open Monday to Friday from 07:30 to 17:00, and Saturday and Sunday from 09:00 to 16:00.",
     "confirmed_by": "owner", "confirmed_on": "2026-12-03", "first_published_on": "2026-11-12",
     "text_version": 3, "freshness": "current", "in_json_ld": true},
    {"field": "address",
     "value": {"street": "12 Example Street", "locality": "London", "postcode": "E0 0XX", "country": "GB"},
     "text": "The address of Example Café is 12 Example Street, London E0 0XX.",
     "confirmed_by": "owner", "confirmed_on": "2026-11-12", "first_published_on": "2026-11-12",
     "text_version": 1, "freshness": "current", "in_json_ld": true},
    {"field": "kids_menu",
     "value": {"value": true, "url": "https://examplecafe.example/menu#kids"},
     "text": "Example Café has a kids menu.",
     "confirmed_by": "owner", "confirmed_on": "2026-12-03", "first_published_on": "2026-12-03",
     "text_version": 1, "freshness": "current", "in_json_ld": true},
    {"field": "dogs",
     "value": {"value": true},
     "text": "Dogs are welcome at Example Café.",
     "confirmed_by": "owner", "confirmed_on": "2026-06-20", "first_published_on": "2026-06-20",
     "text_version": 1, "freshness": "may_be_out_of_date", "in_json_ld": true}
  ],
  "published_at": "2026-12-03T10:14:00Z"
}
```

Что важно в снимке:
- **`text`.** Это готовое предложение с названием заведения. Сайт показывает его как есть и сам ничего не сочиняет.
- **`confirmed_by`.** Всегда `"owner"`. Других значений нет.
- **Людей нет.** Ни имён, ни e-mail, ни `user_id`, ни отзывов, ни рейтингов.
- **`name`, `address`, `phone`.** Берутся только из фактов, подтверждённых владельцем, не из Google.
- **`freshness`.** Значения `current` или `may_be_out_of_date`, сроки в разделе 6.
- **Свободные факты (`custom`) и вложения** в снимок не попадают никогда.

## 3. Статусы и HTTP-ответы

| Состояние | API для сайта | Публичная страница |
|---|---|---|
| нет такого slug, черновик или контрольная группа пилота | `404` | `404` |
| `live`, но `index: false` | `200` | `200` + `<meta name="robots" content="noindex">`, страницы нет в sitemap |
| `live`, `index: true` | `200` / `304` по `If-None-Match` | `200`, страница в sitemap |
| `paused` (владелец временно скрыл) | `200`, `facts: []` | `200`, текст «Temporarily unavailable» + `noindex` |
| `removed` (Unpublish) | `410` | `410`, «This page was removed by the owner.» Страница уходит из sitemap |
| `venue_status: closed_permanently` | `200` | `200`, «Example Café is permanently closed, confirmed by the owner on [date].» Без часов и брони |

`index: true` выставляется, когда опубликовано не меньше 5 фактов. Иначе бэкенд пишет в `index_blocked_by` причину `min_facts`. Без доказательства владения и согласия страницы нет вообще (`404`), поэтому в этом списке их нет.

## 4. Версии

- **`version` снимка.** Растёт на 1 при каждом изменении, ни один номер не используется дважды. `ETag` — это sha256 тела снимка. Если хэш не изменился, новой версии нет.
- **`text_version` факта.** Растёт, только когда меняется показанный текст.
- **Три даты.** `date_modified` — когда менялся текст. `last_reviewed` — когда владелец последний раз сказал «да». Ответ «Still true? — Yes» двигает только `last_reviewed`. Подкручивать даты без изменений нельзя.
- **`schema_version`.** Новые поля добавляем, не меняя версию. Переименование или удаление поля даёт `facts-2.0`, а старую версию держим 90 дней.
- **`slug`.** Не меняется никогда, даже если заведение сменило название.

## 5. Ping и лента изменений

```json
POST https://facts.<домен>/hooks/passport_changed
X-Signature: t=1796292840,v1=9c2e…
{"slug": "example-cafe-e0", "version": 8, "public_status": "live"}
→ 204
```

После ping сайт забирает снимок, пересобирает страницу и обновляет `lastmod` в sitemap. Если адрес попал в индекс или ушёл из него, сайт отправляет IndexNow.

```json
GET /api/air/v1/public/passports/changes?since=c_000120
{"changes": [{"slug": "example-cafe-e0", "version": 8, "public_status": "live", "changed_at": "2026-12-03T10:14:00Z"},
             {"slug": "example-bakery-n0", "version": 5, "public_status": "removed", "changed_at": "2026-12-03T11:00:00Z"}],
 "next": "c_000122"}
```

## 6. Устаревание (считает бэкенд, сайт только показывает)

| Дней после последнего «да» | Что происходит |
|---|---|
| 90 | владельцу приходит вопрос «Still true?», на странице ничего не меняется |
| 120 без ответа | `hours`, `booking` и `phone` пропадают из снимка. У остальных фактов `freshness: may_be_out_of_date`, на странице «Last confirmed on [date]. May be out of date.» |
| 180 без ответа | остальные факты остаются видимым текстом с пометкой, но `in_json_ld: false` |

## 7. Unpublish и жалобы

- **Unpublish.** Владелец нажимает «Unpublish my facts page», бэкенд выставляет `removed`, и сайт сразу отдаёт `410`. Снять один факт можно двумя способами: выключить у него Publish или ответить «no». Факт пропадёт в следующем снимке.
- **Форма жалобы.** Ссылка «Report a problem with this page» стоит на каждой странице и работает без входа:

```json
POST /api/air/v1/public/reports
{"report": {"slug": "example-cafe-e0", "kind": "wrong_fact",
            "field": "hours", "message": "Closed on Mondays since November", "reply_email": "optional"}}
→ 202 {"received": true, "reference": "R-2026-0042"}
```

- **Виды жалоб `kind`:** `wrong_fact`, `personal_data`, `not_the_owner`, `other`.
- **Спорная страница.** Жалобы `personal_data` и `not_the_owner` сразу ставят страницу на паузу (`paused`) до решения человека.
- **Сроки.** Наш срок ответа — до одного месяца (для запросов человека о его данных это срок из UK GDPR, ст. 12(3); точные сроки для остальных жалоб сверить с юристом). `reply_email` удаляем через 90 дней после закрытия жалобы.
- **Защита.** Лимит частоты запросов по адресу считаем в памяти, IP в базе не храним.

## 8. Публичная страница: HTML + JSON-LD

Правила страницы:
- Строка «This page is run by zeroeight on behalf of …» стоит в шапке, а не в подвале.
- Каждый факт — видимое предложение с `<time>`. JSON-LD — второй слой и говорит то же самое, что видимый текст.
- Нет `aggregateRating`, `review`, слов «verified», «official», «best» и значков.
- Если опубликован факт `vegetarian` или `vegan`, сразу под ним стоит строка «This is not allergen information. Please ask the venue about allergens.» Аллергены как факты не публикуем никогда.
- Только бот-защита, которая не мешает поиску: Search- и Agent-ботов пропускаем, robots.txt разрешает всех. При запуске проверить настройки Cloudflare.
- Адрес страницы: `https://facts.<домен>/london/<slug>`. JSON-копия: `…/<slug>.json`, это тот же снимок без служебных полей.

```html
<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Example Café, London E0: facts confirmed by the owner</title>
<meta name="description" content="Opening hours, address and menu facts for Example Café, a cafe in London E0. Confirmed by the owner on 3 December 2026.">
<link rel="canonical" href="https://facts.example/london/example-cafe-e0">
<link rel="alternate" type="application/json" href="https://facts.example/london/example-cafe-e0.json">
<!-- while index=false: <meta name="robots" content="noindex"> -->
<script type="application/ld+json">
{"@context": "https://schema.org",
 "@graph": [
  {"@type": "WebPage", "@id": "https://facts.example/london/example-cafe-e0",
   "url": "https://facts.example/london/example-cafe-e0", "inLanguage": "en-GB",
   "datePublished": "2026-11-12", "dateModified": "2026-12-03", "lastReviewed": "2026-12-03",
   "reviewedBy": {"@id": "https://facts.example/london/example-cafe-e0#venue"},
   "mainEntity": {"@id": "https://facts.example/london/example-cafe-e0#venue"},
   "publisher": {"@type": "Organization", "name": "zeroeight", "url": "https://facts.example/about"}},
  {"@type": "CafeOrCoffeeShop", "@id": "https://facts.example/london/example-cafe-e0#venue",
   "name": "Example Café", "url": "https://examplecafe.example/",
   "address": {"@type": "PostalAddress", "streetAddress": "12 Example Street",
               "addressLocality": "London", "postalCode": "E0 0XX", "addressCountry": "GB"},
   "openingHoursSpecification": [
     {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday"], "opens": "07:30", "closes": "17:00"},
     {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Saturday","Sunday"], "opens": "09:00", "closes": "16:00"}],
   "hasMenu": {"@type": "Menu", "name": "Kids menu", "url": "https://examplecafe.example/menu#kids"},
   "amenityFeature": [
     {"@type": "LocationFeatureSpecification", "name": "Kids menu", "value": true},
     {"@type": "LocationFeatureSpecification", "name": "Dogs welcome", "value": true}]}
 ]}
</script>
</head>
<body>
<header><p>This page is run by zeroeight on behalf of Example Café.</p></header>
<main>
  <h1>Example Café, London E0: facts confirmed by the owner</h1>
  <p>Website: <a href="https://examplecafe.example/">examplecafe.example</a>.</p>

  <h2>Opening hours</h2>
  <p>Example Café is open Monday to Friday from 07:30 to 17:00, and Saturday and Sunday from 09:00 to 16:00.
  <small>Confirmed by the owner on <time datetime="2026-12-03">3 December 2026</time>.</small></p>

  <h2>Address</h2>
  <p>The address of Example Café is 12 Example Street, London E0 0XX.
  <small>Confirmed by the owner on <time datetime="2026-11-12">12 November 2026</time>.</small></p>

  <h2>Menu and children</h2>
  <p>Example Café has a kids menu: <a href="https://examplecafe.example/menu#kids">see the kids menu</a>.
  <small>Confirmed by the owner on <time datetime="2026-12-03">3 December 2026</time>.</small></p>

  <h2>Dogs</h2>
  <p>Dogs are welcome at Example Café.
  <small>Last confirmed on <time datetime="2026-06-20">20 June 2026</time>. May be out of date.</small></p>

  <h2>About this page</h2>
  <p>Each fact on this page was confirmed by the owner of Example Café. zeroeight did not check the facts independently.
  This page is not a review or a recommendation.
  Website ownership was checked on <time datetime="2026-11-12">12 November 2026</time>.
  <a href="https://facts.example/report?venue=example-cafe-e0">Report a problem with this page</a> ·
  <a href="https://facts.example/privacy">Privacy notice</a> · <a href="https://facts.example/terms">Terms</a></p>
</main>
</body>
</html>
```

Ссылка на сайт владельца ставится только при `owner_site_linked: true`. Это обычная ссылка, без `nofollow`.

## 9. Код владения и вставка на сайт владельца

**MVP: только код владения.** Владелец ставит одну строку в `<head>` своего сайта. На Wix для этого нужен Custom Code в head: блок «Embed HTML» не подходит, потому что это изолированный iframe.

```html
<meta name="zeroeight-owner" content="zo-8fK2pQ7xLm3Vb9Rt1Ws4Yc">
```

Второй способ — письмо на адрес на домене сайта (`info@examplecafe.example`). Нажатие сотрудника zeroeight владение не доказывает.

**Этап 2: вставка.** Это один фрагмент. В нём нет JS, iframe, cookies, картинок с нашего сервера и часов, а ссылка одна, с `rel="nofollow"`. JSON-LD браузер не исполняет, поэтому это не JS-виджет. Во вставку идут только стабильные факты (название, адрес, ссылка на страницу фактов), без часов, чтобы они не устаревали на чужом сайте.

```html
<!-- zeroeight facts: start -->
<p class="zeroeight-facts">
  Example Café is a cafe at 12 Example Street, London E0 0XX.
  <a href="https://facts.example/london/example-cafe-e0" rel="nofollow">Facts confirmed by the owner</a>
</p>
<script type="application/ld+json">
{"@context": "https://schema.org", "@type": "CafeOrCoffeeShop",
 "name": "Example Café", "url": "https://examplecafe.example/",
 "address": {"@type": "PostalAddress", "streetAddress": "12 Example Street",
             "addressLocality": "London", "postalCode": "E0 0XX", "addressCountry": "GB"},
 "sameAs": ["https://facts.example/london/example-cafe-e0"]}
</script>
<!-- zeroeight facts: end -->
```

Бэкенд отдаёт этот фрагмент по `GET /api/air/v1/passports/:id/embed` (этап 2). Ссылка на страницу фактов в `sameAs` — обычная ссылка, сбором данных она не считается. Если код владения пропал с сайта, страница остаётся, но в следующем снимке `owner_site_linked: false` и обратная ссылка исчезает.

## 10. Чего в этом API нет и не будет
- Отзывов, рейтингов, имён авторов, имени владельца и сотрудников, личных телефонов.
- Аллергенов, gluten-free, халяль и кошер.
- Данных Google Places (храним только `place_id`, на страницу ничего не идёт).
- Данных Booking, TripAdvisor, Yelp, Airbnb.
- Страниц-списков вроде «Best cafes in …».
- Слова «verified».
