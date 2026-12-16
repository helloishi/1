# Паспорт заведения глазами ИИ-краулера (5 декабря 2026)

Роль: инженер, который знает, как GPTBot, ClaudeBot, PerplexityBot, Google и агенты с браузером на самом деле читают сайты.
Вопрос: прочитают ли машины отдельный сайт фактов и поверят ли ему.

Все примеры ниже выдуманы: кафе «Kettle & Crumb», адрес, телефон и домены ненастоящие. Домен сайта фактов ещё не выбран, в примерах стоит `facts.example.org`.

## 1. Вердикт одной строкой

Делать стоит, но с одной поправкой: **главное место правды для машин — сайт самого владельца, а не наш сайт фактов.** Наш сайт фактов — вторая, согласованная с первой, копия. Сам по себе, без вставки на сайте владельца, он почти ничего не изменит.

Почему так:

1. Новый домен ничего не весит. ИИ-поиск (ChatGPT search, Perplexity, ИИ-ответы Google) сначала находит страницы обычным поиском, а уже потом читает. Страницу с неизвестного домена редко достают по запросу «Kettle & Crumb opening hours»: сверху будут Google-профиль, сайт заведения, агрегаторы.
2. Сайт владельца машины уже считают официальным. Если факты лежат там простым текстом и разметкой, их прочитают с большей вероятностью.
3. Сила идеи в совпадении: сайт владельца, Google-профиль и страница фактов говорят одно и то же. Модели доверяют тому, что повторяется в независимых местах без противоречий.

Отсюда вывод для продукта: вставка на сайте владельца — не «значок со ссылкой», а полезный блок с самими фактами. И проверка несостыковок (сайт — Google — бронь) важнее публикации.

## 2. Как краулеры читают сеть сейчас

Проверено по первичным страницам 5 декабря 2026.

| Кто | Боты | Что важно для нас | Источник |
|---|---|---|---|
| OpenAI | `GPTBot` (обучение), `OAI-SearchBot` (поиск в ChatGPT), `ChatGPT-User` (заход по просьбе пользователя) | Для показа в поиске ChatGPT нужен `OAI-SearchBot`. Про `ChatGPT-User` написано: правила robots.txt «могут не применяться», потому что заход начал человек. Изменения robots.txt доходят примерно за 24 часа. Адреса ботов опубликованы в JSON. | https://developers.openai.com/api/docs/bots |
| Anthropic | `ClaudeBot` (обучение), `Claude-SearchBot` (поиск), `Claude-User` (заход по просьбе пользователя) | Заявлено, что боты соблюдают robots.txt и `Crawl-delay`. Список адресов: claude.com/crawling/bots.json. Страница датирована 4 ноября 2026. | https://support.claude.com/en/articles/8896518 |
| Perplexity | `PerplexityBot` (поиск), `Perplexity-User` (заход по просьбе пользователя) | `PerplexityBot` соблюдает robots.txt и не используется для обучения. `Perplexity-User` robots.txt «как правило игнорирует». Изменения доходят до 24 часов. | https://docs.perplexity.ai/guides/bots |
| Google | `Googlebot` (поиск и ИИ-ответы), `Google-Extended` (только переключатель в robots.txt, своего бота нет) | Чтобы попасть в AI Overviews и AI Mode, страница должна быть в обычном индексе Google и иметь право на сниппет. Отдельной разметки для ИИ нет. | https://developers.google.com/search/docs/appearance/ai-features , https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers |

Три вещи, которые из этого следуют.

**JavaScript.** Ни OpenAI, ни Anthropic, ни Perplexity в своих документах не обещают выполнять JavaScript. Большое исследование логов (Vercel и MERJ, декабрь 2024, https://vercel.com/blog/the-rise-of-the-ai-crawler) показало: GPTBot и ClaudeBot скачивают js-файлы, но не выполняют их. Исследование старое, свежего первичного подтверждения я не нашёл. Google JavaScript выполняет. Решение владельца «обычный HTML, не JS-виджет» верное: всё должно быть в первом ответе сервера.

**JSON-LD читают не все.** Google и Bing разбирают schema.org. А когда ChatGPT, Claude или Perplexity заходят на страницу по просьбе человека, страницу обычно превращают в простой текст, и содержимое `<script>` при этом часто выбрасывается. Как именно это делает каждый сервис, нигде не описано, поэтому считаем худший случай. Правило: **каждый факт обязан быть написан видимым текстом, полным предложением. JSON-LD — второй слой, не единственный.**

**llms.txt.** Google пишет прямо: такие файлы поиск игнорирует, они не помогают и не вредят (страница ai-features выше). OpenAI, Anthropic и Perplexity в документах о ботах llms.txt не упоминают. Сделать можно, это 20 строк, но ждать от него нечего. Обычный `sitemap.xml` с честной датой `lastmod` полезнее.

## 3. Что обязано быть на сайте фактов

1. **Статический HTML.** Страница целиком в первом ответе сервера, без входа, без cookie-окна поверх текста, без проверки «вы человек».
2. **Не закрывать ботов защитой.** Cloudflare с 2025 года на новых доменах по умолчанию блокирует ИИ-краулеров (пишу по памяти, проверить при настройке). Если включить такую защиту, сайт фактов теряет смысл. После запуска проверить заходом каждого бота.
3. **robots.txt разрешает всех**, включая ботов обучения: мы хотим, чтобы факты попали и в поиск, и в будущие модели.
4. **Один адрес на заведение, навсегда.** Например `/london/kettle-and-crumb-e2`. Адрес не меняется при смене названия в базе. `rel="canonical"` указывает на саму страницу. На сайт владельца canonical не ставим: это разные страницы.
5. **Факты полными предложениями с названием заведения.** Не «Kids menu: yes», а «Kettle & Crumb has a kids menu.» Поиск режет страницу на куски, и кусок без названия бесполезен.
6. **Дата у каждого факта, видимая и машинная:** `<time datetime="2026-12-03">3 December 2026</time>`.
7. **Заголовки ответа `Last-Modified` и `ETag`**, `sitemap.xml` с `lastmod`. Дата меняется только тогда, когда изменился текст. Подкручивать дату без изменений нельзя: это обман и поисковики это замечают.
8. **Копия для агентов:** та же страница как JSON (`/london/kettle-and-crumb-e2.json`) и ссылка на неё `<link rel="alternate" type="application/json">`. Дёшево, агентам удобно.
9. **Удалённое заведение отдаёт 410**, а не пустую страницу. Закрывшееся — страницу «Permanently closed, confirmed by the owner on …».
10. **Быстрое оповещение поиска.** Bing принимает IndexNow: один запрос, и страница перечитана за часы. Говорят, что поиск ChatGPT частично опирается на Bing; первичного подтверждения у меня нет, но IndexNow стоит один запрос.

## 4. Как сделать «Confirmed by the owner on <date>» понятным машине

В schema.org нет поля «этот отдельный факт подтвердил владелец такого-то числа». Придумывать своё поле бессмысленно: его никто не прочитает. Честная схема из трёх слоёв:

| Слой | Что пишем | Кто читает |
|---|---|---|
| Видимый текст | «Confirmed by the owner on 3 December 2026» рядом с каждым фактом, дата в `<time datetime>` | Все модели и люди. Это главный слой. |
| schema.org на уровне страницы | `WebPage.lastReviewed` (дата последнего подтверждения) и `WebPage.reviewedBy` (само заведение), `dateModified` (когда менялся текст), `publisher` (мы) | Google, Bing |
| JSON-копия | у каждого факта `confirmed_at`, `confirmed_by: "owner"`, `text_version`, `first_published_at` | Агенты, наши проверки, будущие партнёры |

Важное различие: `dateModified` — когда изменился текст; `lastReviewed` — когда владелец последний раз сказал «да, всё ещё так». Ответ «Still true? — Yes» двигает только `lastReviewed`.

`reviewedBy` указывает на заведение, а не на zeroeight. Это и есть «подтверждено владельцем», а не «проверено нами», только на языке разметки.

## 5. Точный пример страницы фактов

```html
<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kettle &amp; Crumb, London E2: facts confirmed by the owner</title>
<meta name="description" content="Opening hours, address, booking and menu facts for Kettle &amp; Crumb, a cafe in London E2. Confirmed by the owner on 3 December 2026.">
<link rel="canonical" href="https://facts.example.org/london/kettle-and-crumb-e2">
<link rel="alternate" type="application/json" href="https://facts.example.org/london/kettle-and-crumb-e2.json">

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://facts.example.org/london/kettle-and-crumb-e2",
      "url": "https://facts.example.org/london/kettle-and-crumb-e2",
      "name": "Kettle & Crumb, London E2: facts confirmed by the owner",
      "inLanguage": "en-GB",
      "datePublished": "2026-11-12",
      "dateModified": "2026-12-03",
      "lastReviewed": "2026-12-03",
      "reviewedBy": { "@id": "https://facts.example.org/london/kettle-and-crumb-e2#venue" },
      "mainEntity": { "@id": "https://facts.example.org/london/kettle-and-crumb-e2#venue" },
      "publisher": {
        "@type": "Organization",
        "name": "zeroeight",
        "url": "https://facts.example.org/about"
      }
    },
    {
      "@type": "CafeOrCoffeeShop",
      "@id": "https://facts.example.org/london/kettle-and-crumb-e2#venue",
      "name": "Kettle & Crumb",
      "url": "https://www.kettleandcrumb.example/",
      "sameAs": [
        "https://www.instagram.com/kettleandcrumb.example/"
      ],
      "telephone": "+442079460123",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "12 Example Street",
        "addressLocality": "London",
        "postalCode": "E2 0AA",
        "addressCountry": "GB"
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          "opens": "07:30",
          "closes": "17:00"
        },
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Saturday", "Sunday"],
          "opens": "09:00",
          "closes": "16:00"
        }
      ],
      "specialOpeningHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "validFrom": "2026-12-25",
          "validThrough": "2026-12-26",
          "opens": "00:00",
          "closes": "00:00"
        }
      ],
      "servesCuisine": ["Coffee", "Brunch"],
      "acceptsReservations": "https://www.kettleandcrumb.example/book",
      "hasMenu": [
        {
          "@type": "Menu",
          "name": "Main menu",
          "url": "https://www.kettleandcrumb.example/menu"
        },
        {
          "@type": "Menu",
          "name": "Kids menu",
          "url": "https://www.kettleandcrumb.example/menu#kids"
        }
      ],
      "amenityFeature": [
        { "@type": "LocationFeatureSpecification", "name": "Kids menu", "value": true },
        { "@type": "LocationFeatureSpecification", "name": "High chairs", "value": true },
        { "@type": "LocationFeatureSpecification", "name": "Step-free entrance", "value": false }
      ]
    }
  ]
}
</script>
</head>
<body>
<main>
  <h1>Kettle &amp; Crumb, London E2: facts confirmed by the owner</h1>

  <p>Kettle &amp; Crumb is a cafe at 12 Example Street, London E2 0AA.
  The facts on this page were confirmed by the owner of Kettle &amp; Crumb.
  Last confirmed on <time datetime="2026-12-03">3 December 2026</time>.
  Official website: <a href="https://www.kettleandcrumb.example/">kettleandcrumb.example</a>.</p>

  <h2>Opening hours</h2>
  <p>Kettle &amp; Crumb is open Monday to Friday from 07:30 to 17:00,
  and Saturday and Sunday from 09:00 to 16:00.
  Kettle &amp; Crumb is closed on 25 and 26 December 2026.
  <small>Confirmed by the owner on <time datetime="2026-12-03">3 December 2026</time>.</small></p>

  <h2>Address and contact</h2>
  <p>The address of Kettle &amp; Crumb is 12 Example Street, London E2 0AA.
  The phone number is <a href="tel:+442079460123">020 7946 0123</a>.
  <small>Confirmed by the owner on <time datetime="2026-11-12">12 November 2026</time>.</small></p>

  <h2>Booking</h2>
  <p>Kettle &amp; Crumb takes table bookings online at
  <a href="https://www.kettleandcrumb.example/book">kettleandcrumb.example/book</a>.
  Walk-ins are welcome.
  <small>Confirmed by the owner on <time datetime="2026-11-12">12 November 2026</time>.</small></p>

  <h2>Menu and children</h2>
  <p>Kettle &amp; Crumb has a kids menu:
  <a href="https://www.kettleandcrumb.example/menu#kids">see the kids menu</a>.
  High chairs are available.
  <small>Confirmed by the owner on <time datetime="2026-12-03">3 December 2026</time>.</small></p>

  <h2>Access</h2>
  <p>The entrance of Kettle &amp; Crumb has one step. There is no step-free entrance.
  <small>Confirmed by the owner on <time datetime="2026-11-20">20 November 2026</time>.</small></p>

  <h2>About this page</h2>
  <p>This page is published by zeroeight. Each fact was confirmed by the owner of the business.
  zeroeight did not check the facts independently.
  Website ownership was checked on <time datetime="2026-11-12">12 November 2026</time>:
  a verification code was found on kettleandcrumb.example.
  To report a mistake: <a href="https://facts.example.org/report?venue=kettle-and-crumb-e2">report a mistake</a>.</p>
</main>
</body>
</html>
```

Пояснения к примеру:

- Текст и JSON-LD говорят одно и то же слово в слово по смыслу. Разметка, которой нет в видимом тексте, нарушает общие правила Google о структурированных данных.
- Нет `aggregateRating` и `review`. Google разрешает их только сайтам, которые сами собирают отзывы о чужих заведениях; у нас отзывов нет и быть не должно.
- В `sameAs` только ссылки на профили самого заведения. Ссылка — это не сбор данных с площадки, условия площадок это не нарушает.
- Ссылка с нашей страницы на сайт владельца обычная, без `nofollow`: это естественная ссылка на официальный сайт.
- Блок «About this page» честно говорит, кто публикует, кто подтвердил и что мы сами не проверяли. Это и для людей, и для моделей, и для юриста.
- Правила Google для часов: формат `hh:mm`, закрытый день — `opens` и `closes` по `00:00`, сезонные — через `validFrom` / `validThrough` (https://developers.google.com/search/docs/appearance/structured-data/local-business, 5 декабря 2026).

## 6. Точный пример вставки на сайт владельца

Вставка из двух частей. Первая обязательная, вторая желательная.

**Часть 1. Видимый блок и код владения.** Ставится в подвал или на страницу контактов.

```html
<!-- zeroeight facts: start -->
<div id="zeroeight-facts" data-zeroeight-verify="ze-7F3K9Q2M">
  <p>Kettle &amp; Crumb, 12 Example Street, London E2 0AA.
  Opening hours, booking and menu facts, confirmed by us:
  <a href="https://facts.example.org/london/kettle-and-crumb-e2" rel="nofollow">Kettle &amp; Crumb facts page</a>.</p>
</div>
<!-- zeroeight facts: end -->
```

**Часть 2. Разметка для поисковиков.** Ставится в `<head>` главной страницы, если конструктор сайта это позволяет.

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  "@id": "https://www.kettleandcrumb.example/#venue",
  "name": "Kettle & Crumb",
  "url": "https://www.kettleandcrumb.example/",
  "telephone": "+442079460123",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "12 Example Street",
    "addressLocality": "London",
    "postalCode": "E2 0AA",
    "addressCountry": "GB"
  },
  "hasMenu": "https://www.kettleandcrumb.example/menu",
  "acceptsReservations": "https://www.kettleandcrumb.example/book",
  "subjectOf": {
    "@type": "WebPage",
    "url": "https://facts.example.org/london/kettle-and-crumb-e2"
  }
}
</script>
```

Почему именно так:

- **Код владения лежит в атрибуте `data-zeroeight-verify`, а не в ссылке.** Мы раз в неделю читаем страницу владельца и ищем код. Нашли — на странице фактов пишем «Website ownership was checked on …». Пропал — убираем эту строку и пишем владельцу. Код случайный, ничего личного в нём нет.
- **Ссылка на нас с `rel="nofollow"`.** Нам нужна не «ссылочная сила», а связь двух страниц. Об этом раздел 7.
- **Текст ссылки — название заведения,** без слов вроде «best cafe Shoreditch».
- **Часов в разметке вставки нет.** Статическая вставка сама не обновляется. Если владелец поменял часы в паспорте, а вставку не переставил, на его же сайте появится устаревшая разметка. Стабильные вещи (название, адрес, телефон, ссылки на меню и бронь) меняются редко, их и кладём.
- **Не iframe.** Содержимое iframe краулер относит к нашему сайту, а не к сайту владельца.

Предупреждение о конструкторах. У Wix блок «Embed HTML» вставляется как iframe, значит, для машин он не часть страницы; разметку там надо класть через настройки SEO страницы. У Squarespace блок кода вставляется прямо в страницу. Пишу по памяти, **не проверено**: перед запуском надо проверить на живых сайтах Wix, Squarespace, WordPress и GoDaddy. Проверку «вставка стоит и видна без JavaScript» логично поручить site-check: он уже умеет читать страницу без JS.

## 7. Риск «ссылочной схемы» и дублей

Правила Google о спаме (https://developers.google.com/search/docs/essentials/spam-policies, 5 декабря 2026) прямо называют ссылочным спамом:

- «ссылки в виджетах, которые раздаются по разным сайтам»;
- «широко распространённые ссылки в подвалах и шаблонах разных сайтов»;
- «чрезмерный обмен ссылками: ты мне, я тебе».

Наша схема «сотни кафе ставят одинаковый блок со ссылкой на нас, а мы ссылаемся на них» внешне совпадает со всеми тремя пунктами. Что делает её чистой:

1. Ссылка с сайта владельца на нас всегда с `rel="nofollow"`.
2. Одна ссылка, текст — название заведения, без ключевых слов.
3. Ничего скрытого: блок виден человеку.
4. Владение проверяем кодом, а не самой ссылкой. Ссылку владелец может убрать, и ничего не сломается.
5. Никогда не говорим владельцу «это поднимет вас в Google». Обещаем только то, что есть: машинам проще прочитать ваши факты.

**Дубли.** Одинаковые факты на сайте владельца и у нас — не нарушение. Адрес и часы и должны совпадать везде. Наказывают за другое, и вот эти два риска настоящие:

- **Массовые пустые страницы.** Тысячи шаблонных страниц «кафе + три строки» подходят под «scaled content abuse» и «doorway». Правило: страница открыта для индекса, только когда владелец подтвердил не меньше 5 фактов и владение проверено. До этого страницы нет вовсе.
- **Страницы-списки.** Никаких «Best cafes in Shoreditch» на сайте фактов. Только страницы заведений и простой список по районам для навигации.

## 8. Свежесть

Устаревшие часы на странице, которая называет себя источником правды, хуже, чем отсутствие страницы.

1. У каждого факта видна дата последнего подтверждения. Дату не прячем никогда.
2. «Still true?» раз в 3 месяца годится для адреса, телефона, детского меню. **Для часов мало.** Перед банковскими праздниками и Рождеством нужен отдельный короткий вопрос «Holiday hours?». Ответ идёт в `specialOpeningHoursSpecification`.
3. Факт без подтверждения дольше 6 месяцев убираем из JSON-LD и в тексте помечаем «Last confirmed on …, not re-confirmed since». Часы без подтверждения дольше 6 месяцев убираем со страницы совсем.
4. После каждого изменения: новый `lastmod` в sitemap и запрос IndexNow.
5. Ждать быстрого эффекта не надо. Поисковые боты приходят через дни и недели. Боты обучения попадут в модель через месяцы. Быстрый путь один: человек спросил, и `ChatGPT-User`, `Claude-User` или `Perplexity-User` зашёл на страницу прямо сейчас.

## 9. Доверие: чему модель поверит

1. **Google-профиль сильнее нас.** Для часов и адреса Google верит своему профилю заведения. Если страница фактов расходится с профилем, мы добавили третью версию и стало хуже. Поэтому порядок такой: сначала владелец правит Google-профиль и свой сайт, потом публикуем. В экране проверок несостыковки идут первыми, и это правильно.
2. **Без проверки владения не публиковать.** Иначе любой может «подтвердить» ложные часы конкурента. Два допустимых способа: код на сайте заведения или личная встреча (тогда пишем «confirmed in person on …»). Заведениям без сайта подходит только второй.
3. **Только проверяемые факты.** В сегодняшнем API факт — это свободный текст; в примере из контракта стоит «Лучшие десерты в округе». Такое на публичную страницу нельзя: это реклама, а не факт, и это риск по закону о вводящих в заблуждение утверждениях. Нужен признак типа факта: `hours`, `address`, `phone`, `booking`, `menu`, `feature`. Свободные заявления остаются в админке для проверки «как ИИ пересказал», но наружу не идут.
4. **Страница «About»** на сайте фактов: кто мы, как проверяем владение, что значит «Confirmed by the owner», как сообщить об ошибке. Модели и люди смотрят на это, когда решают, верить ли незнакомому домену.

## 10. Как узнать, что это работает

Это можно измерить, и это готовая функция для владельца.

1. **Логи сайта фактов.** Считаем заходы по ботам: `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot`, `bingbot`. Имя бота легко подделать, поэтому сверяем адрес со списками, которые публикуют OpenAI, Anthropic и Perplexity. Владельцу показываем: «ChatGPT read your facts page 3 times this week».
2. **Еженедельный перезапуск моделей** у нас уже есть. Смотрим, изменился ли ответ после публикации и появилась ли наша страница или сайт владельца среди источников.
3. **Честный опыт перед большой стройкой:** 10 заведений, 6 недель. До публикации записываем ответы моделей на 5 вопросов (часы, адрес, бронь, детское меню, доступность). Публикуем страницу и вставку. Через 2, 4 и 6 недель повторяем. Если ничего не сдвинулось — продукт остаётся полезным как паспорт и проверка несостыковок, но сайт фактов не продаём как «ИИ начнёт говорить правду».

## 11. Агенты с браузером

Агенты (режим агента в ChatGPT, Claude в браузере и подобные) открывают настоящий браузер, выполняют JavaScript и нажимают кнопки. Им нужно другое:

- ссылка на бронь — обычная `<a href>`, видимая, с понятным текстом;
- телефон — `tel:`-ссылка;
- никаких всплывающих окон поверх текста;
- JSON-копия страницы: агент возьмёт её, если найдёт ссылку.

## 12. Что нужно от бэкенда для сайта фактов (коротко)

1. Публичная выдача по заведению: только подтверждённые факты, у каждого `type`, `value`, `text`, `confirmed_at`, `confirmed_by`, `text_version`, `first_published_at`.
2. Состояние проверки владения: `verified_at`, `method` (`site_code` или `in_person`), `last_seen_at`.
3. Постоянный `slug`, который не меняется.
4. Сигнал «изменилось» (чтобы пересобрать страницу, обновить sitemap и отправить IndexNow).
5. Статус заведения: `open`, `closed_permanently`, `removed`.

## 13. Что обязательно поменять в исходной идее

1. Вставка несёт сами факты и разметку, а не только ссылку и код.
2. Ссылка с сайта владельца — `nofollow`; владение проверяется кодом, а не ссылкой.
3. Каждый факт — видимым текстом, полным предложением, с датой. JSON-LD — второй слой.
4. Публикуем только типизированные проверяемые факты; свободные заявления наружу не идут.
5. Страница появляется только после проверки владения и 5 подтверждённых фактов.
6. Для часов — отдельный вопрос перед праздниками и срок годности 6 месяцев.
7. Сначала опыт на 10 заведениях с замером до и после.

## 14. Чего я не знаю

- Как именно ChatGPT, Claude и Perplexity превращают страницу в текст и остаётся ли там JSON-LD. Не описано нигде; проверить можно только опытом.
- Выполняют ли ИИ-краулеры JavaScript сегодня. Данные 2024 года говорят «нет», свежего первичного источника нет.
- Как ведут себя вставки в Wix, Squarespace, GoDaddy. Нужна проверка на живых сайтах.
- Опирается ли поиск ChatGPT на Bing и насколько. Первичного подтверждения у меня нет.
- Блокирует ли Cloudflare ИИ-ботов по умолчанию на новом домене сейчас. Проверить при настройке.
- Дату последнего изменения страниц Google и OpenAI: на самих страницах её не видно.
