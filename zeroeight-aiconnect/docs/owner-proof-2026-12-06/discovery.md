# Как краулеры и ИИ найдут страницу фактов и свяжут её с заведением

Ночь 5→6.12.2026, тема Б «поиск и доверие». Тема А «доказать, что это владелец» разобрана в соседних файлах, здесь только там, где места пересекаются.
Все источники открыты 05.12.2026. Пометка **[не проверено]** — утверждение без первичного источника.
Перепроверено 05.12.2026 вторым проходом: первичные страницы и robots.txt открыты заново, правки отмечены «(исправлено при проверке)».

## Коротко

1. **Ссылка помогает ИИ не «силой», а тем, что связывает две страницы.** Лучшее место для неё — **сайт самого заведения**: обычный HTML, все боты его читают. Атрибут `nofollow` здесь не мешает: текст на странице ИИ видит и так, а нашу страницу он найдёт через наш sitemap.
2. **Instagram и Facebook для ИИ-ботов закрыты.** В их robots.txt GPTBot, ClaudeBot и PerplexityBot запрещены прямо. OAI-SearchBot, Claude-SearchBot и ChatGPT-User не названы, поэтому на них действует общее правило `User-agent: * / Disallow: /`. Пускают обычных поисковых ботов: Googlebot, Bingbot, Applebot, DuckDuckBot и ещё ряд (исправлено при проверке: не только Google и Bing). Ссылка в био Instagram полезна людям, а ИИ-ботам почти нет.
3. **В Google-профиль нашу ссылку вставлять нельзя.** Свободного поля «другая ссылка» нет. Социальные профили — только 7 площадок. Поле «сайт» должно вести на сайт самой точки, переадресации запрещены. Поле «меню» — ссылка на меню. Наша страница сюда не подходит по правилам Google.
4. **Linktree поисковых ИИ-ботов пускает, и ссылки в HTML есть.** На обычных профилях ссылки лежат в исходном HTML обычными тегами `<a href>` (проверили 05.12.2026: `linktr.ee/spotify` — 144 тега, `linktr.ee/selenagomez` — 195). Пустым оказался только служебный профиль `linktr.ee/linktree` (исправлено при проверке: раньше было написано, что ссылки только через JS). Оговорка: сигнал Linktree разрешает «search», а на «ai-input» (ответы ИИ) разрешения не даёт и не запрещает.
5. **Своими руками мы делаем три вещи:** robots.txt, открытый для поисковых ботов; `sitemap.xml` с честным `lastmod`; IndexNow при каждом изменении. **llms.txt** можно положить, но Google прямо пишет, что игнорирует его, а OpenAI, Anthropic и Perplexity в документах о ботах его не упоминают.
6. **Главная ловушка — Cloudflare.** С 01.07.2025 новые домены при подключении спрашивают про ИИ-ботов. С 15.09.2026 по умолчанию блокируются Training и Agent (на страницах с рекламой), а Search остаётся открытым. Выбор «блокировать Training» блокирует и Googlebot с Bingbot. Домен AImpax надо проверить сразу после подключения.

## 1. Где ссылка на нашу страницу реально помогает

| Место | Кто из ботов прочитает | Помогает? | Что делать |
|---|---|---|---|
| **Сайт заведения** (подвал или «About») | все, если сайт не закрыт | **да, лучше всего** | ссылка + строка JSON-LD, пример ниже |
| **Наша страница → сайт заведения** | все | да | обычная ссылка без nofollow + `sameAs` |
| Google-профиль | — | нет, правила запрещают | не просить |
| Instagram, био | поисковые боты (Googlebot, Bingbot, Applebot и др.), ИИ-боты нет | слабо | для людей можно, на ИИ не рассчитывать |
| Facebook-страница | поисковые боты (Googlebot, Bingbot, Applebot и др.), ИИ-боты нет | слабо | так же |
| Linktree | поисковые ИИ-боты пускаются, ссылки в HTML есть | средне | можно, второе место после сайта |
| TripAdvisor | поисковые ИИ-боты в основном пускаются, обучающие нет | неясно | см. раздел 5 |
| Wikidata | все | для маленького кафе почти всегда нет | не заводить |

### 1.1 Сайт заведения: пример

Видимая строка в подвале:

```html
<p>Facts about Example Café, confirmed by the owner:
  <a href="https://facts.example.org/london/example-cafe-e0" rel="nofollow">facts page</a></p>
```

Строка в JSON-LD сайта (если он у них есть):

```json
{
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  "name": "Example Café",
  "url": "https://examplecafe.example/",
  "sameAs": ["https://www.instagram.com/examplecafe.example/"],
  "subjectOf": {
    "@type": "WebPage",
    "name": "Owner-confirmed facts about Example Café",
    "url": "https://facts.example.org/london/example-cafe-e0"
  }
}
```

- `subjectOf` по schema.org — «CreativeWork или Event об этой вещи», обратное свойство `about` (https://schema.org/subjectOf). Смысл совпадает с нашей страницей.
- `sameAs` Google описывает как «URL страницы на другом сайте с дополнительной информацией о вашей организации», например профиль в соцсети или на сайте отзывов (https://developers.google.com/search/docs/appearance/structured-data/organization). Нашу страницу можно положить и сюда, но точнее по смыслу `subjectOf`.
- **[не проверено]** Ни один ИИ-сервис не пишет, что читает `subjectOf` или `sameAs`. Google: «структурированные данные для генеративного ИИ-поиска не требуются, особой разметки нет» (https://developers.google.com/search/docs/appearance/ai-features). Поэтому главное — **видимая строка**, а JSON-LD идёт довеском.

### 1.2 Наша страница → сайт заведения

На своей странице мы ставим обычную ссылку на сайт владельца и в JSON-LD заведения пишем `url` = сайт владельца, `sameAs` = сайт, Instagram и ссылка на место в Google Maps. Две страницы ссылаются друг на друга, и одна из них — официальная. Это самая сильная связь, какую мы можем дать.

У Google в документации LocalBusiness обязательны `name` и `address`, `url` рекомендован: «полный URL конкретной точки бизнеса, ссылка должна работать» (https://developers.google.com/search/docs/appearance/structured-data/local-business).

## 2. nofollow: важно ли для ИИ

- Google: ссылки с `nofollow`, `ugc` и `sponsored` «обычно не переходятся», но страницу можно найти «другими путями, например через sitemaps или ссылки с других сайтов» (https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links).
- OpenAI (https://developers.openai.com/api/docs/bots), Anthropic (https://support.claude.com/en/articles/8896518) и Perplexity (https://docs.perplexity.ai/guides/bots) в документах о ботах про nofollow ничего не пишут.
- **Вывод.** Для ответов ИИ важно, чтобы текст «Example Café — facts confirmed by the owner» был на странице, которую бот читает. Атрибут ссылки этого не меняет. Открывать нашу страницу будем через sitemap и IndexNow, а не через их ссылку. С сайта владельца ставим `nofollow`, чтобы никто не подумал, что мы продаём ссылки. Это совпадает с решением хакатона.

## 3. Соцсети и площадки: что разрешает robots.txt (скачали 05.12.2026)

### Instagram (https://www.instagram.com/robots.txt)
- Вверху: «сбор данных автоматическими средствами запрещён без письменного разрешения Instagram».
- `ClaudeBot`, `GPTBot`, `PerplexityBot`, `Google-Extended` — `Disallow: /`.
- OAI-SearchBot, Claude-SearchBot и ChatGPT-User не названы, значит на них действует `User-agent: *` → `Disallow: /`.
- `Googlebot` и `Bingbot` пускаются, закрыты только служебные пути (`/ajax/`, `/*/comments/` и т. п.), страница профиля открыта. Так же пускаются Applebot, DuckDuckBot, Slurp, msnbot, LinkedInBot и некоторые другие (исправлено при проверке).
- Итог: из ботов, которые нам важны, ссылку в био могут увидеть Google, Bing и Apple. ChatGPT search частично берёт результаты Bing: OpenAI пишет, что «может отправлять обезличенные запросы в поисковик Bing, чтобы получить веб-результаты» (https://help.openai.com/en/articles/10093903, это статья для Enterprise/Edu; для обычного ChatGPT **[не проверено]**). Цепочка длинная, рассчитывать на неё нельзя.
- **[не проверено]** Ссылка в био идёт через переадресацию `l.instagram.com`, а у незалогиненного посетителя страница часто упирается в окно входа.
- Для темы А: проверять ссылку в био программой нельзя, это запрещено правилами Instagram. Смотрит человек или владелец присылает скриншот.

### Facebook (https://www.facebook.com/robots.txt)
Картина та же: ИИ-боты (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) запрещены прямо, OAI-SearchBot и Claude-SearchBot через `*`. Googlebot, Bingbot, Applebot и другие поисковые боты пускаются с исключениями.

### Linktree (https://linktr.ee/robots.txt)
- Для OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot и Perplexity-User закрыты только `/admin` и страница жалоб, с пометкой `Content-Signal: ai-train=no, search=yes`. Google-Extended — `Allow: /`. Всем остальным (`*`) — `Disallow: /`.
- Что значат сигналы, написано в самом файле: `search` — поисковый индекс и ссылки с короткими цитатами, «не включает ИИ-сводки»; `ai-input` (подача в ИИ для ответов) Linktree не указал, то есть ни разрешил, ни запретил; `ai-train=no` — обучать нельзя (уточнено при проверке).
- Профили (скачаны 05.12.2026 обычным запросом): `linktr.ee/spotify` — 144 тега `<a href>`, `linktr.ee/selenagomez` — 195; ссылки идут с `rel="noopener"`/`noreferrer`, без `nofollow`. Служебный `linktr.ee/linktree` — ноль тегов, ссылки только в JSON `__NEXT_DATA__` (исправлено при проверке: вывод по одному служебному профилю был неверен). Профиль маленького кафе не проверяли, **[не проверено]**.
- У Linktree есть свой `https://linktr.ee/llms.txt`.
- Итог: страницу бот прочитает и ссылку на нас увидит. Для ИИ-ответов это второе место после сайта заведения.

### Google Business Profile
- Социальные профили: Facebook, Instagram, LinkedIn, Pinterest, TikTok, X и YouTube, по одной ссылке на площадку, строго в их формате (https://support.google.com/business/answer/13580646).
- Ссылки на действия: одна ссылка «меню или услуги» (одна на оба, исправлено при проверке), до 10 в каждой категории: запись, бронь, заказ еды, покупки (https://support.google.com/business/answer/6218037). Поля «другое» на странице нет.
- Правила (https://support.google.com/business/answer/3038177): сайт должен «представлять вашу конкретную точку». Нельзя давать URL, которые «перенаправляют или отсылают» на посадочные страницы, включая соцсети. Меню не может вести прямо на сторонние сервисы заказа. В описании ссылки запрещены совсем.
- Итог: нашу страницу в профиль не ставить ни как сайт, ни как меню, ни как бронь. Это нарушение правил, и профиль заведения может пострадать. **[не проверено]** Видят ли ИИ-боты ссылки из профиля: Google Maps рисуется JavaScript, а сам Google данные профиля берёт напрямую.

### TripAdvisor (https://www.tripadvisor.co.uk/robots.txt)
- Обучающим ботам (GPTBot, ClaudeBot, Google-Extended и др.) `Disallow: /`.
- ChatGPT-User, OAI-SearchBot и PerplexityBot стоят в одной группе с `*` и bingbot: закрыты служебные пути, страницы заведений в основном открыты.
- Claude-SearchBot в файле не назван, значит попадает в группу `*` (та же, что у OAI-SearchBot).
- **[не проверено]** Какие поля может заполнить владелец (сайт, меню) и можно ли туда поставить ссылку на чужой сайт, мы не смотрели. OpenTable: robots.txt не скачался, **[не проверено]**.

### Wikidata (https://www.wikidata.org/wiki/Wikidata:Notability)
Элемент допускается, если у него есть ссылка на статью Википедии, или он описан «серьёзными и общедоступными источниками», или нужен структурно. У обычного кафе без прессы шансов мало, а созданный элемент удалят. Не заводить.

## 4. Наш сайт фактов: что сделать у себя

1. **robots.txt.** Открыть OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot и Bingbot. Что OpenAI говорит о своём боте: сайты, закрытые от OAI-SearchBot, «не будут показаны в ответах ChatGPT search», и OpenAI советует его разрешить (https://developers.openai.com/api/docs/bots). Anthropic: закрыть Claude-SearchBot значит, что содержимое не попадёт в поисковый индекс Claude (https://support.claude.com/en/articles/8896518).
   - Боты, которые ходят по просьбе пользователя (ChatGPT-User, Claude-User, Perplexity-User), по словам OpenAI и Perplexity robots.txt могут не соблюдать.
   - **Открыто для решения владельца:** пускать ли GPTBot, ClaudeBot и Google-Extended (обучение). Если пустить, факты попадут и в будущие модели. Если закрыть, поиск это не задевает.
2. **sitemap.xml + строка `Sitemap:` в robots.txt.** Google берёт `lastmod`, только если тот «стабильно и проверяемо точен», а `priority` и `changefreq` игнорирует (https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Значит, `lastmod` ставим равным `date_modified` снимка, без подкрутки. Добавить сайт в Google Search Console и Bing Webmaster Tools.
3. **IndexNow.** Один запрос при каждом изменении, и его передадут всем участникам: Bing, Yandex, Naver, Seznam.cz, Yep и Amazon (https://www.indexnow.org/faq). Google в списке нет.
4. **llms.txt.** Это предложение Джереми Говарда от 03.09.2024 (https://llmstxt.org/). Сайт не утверждает, что какой-то ИИ-сервис файл читает. Google: «Google Search их не использует» (https://developers.google.com/search/docs/appearance/ai-features). Положить можно, это 20 строк, но эффекта ждать не стоит.
5. **Cloudflare** (если домен за ним).
   - С 01.07.2025 новые домены при подключении выбирают, пускать ли ИИ-краулеров (https://www.cloudflare.com/press/press-releases/2025/cloudflare-just-changed-how-ai-crawlers-scrape-the-internet-at-large/).
   - С 15.09.2026 для новых доменов: Training и Agent по умолчанию блокируются на страницах с рекламой, Search разрешён. Кто выбрал «блокировать Training», блокирует и Googlebot, Applebot и Bingbot (https://blog.cloudflare.com/content-independence-day-ai-options/, пост от 01.07.2026).
   - ChatGPT-User в посте назван ботом категории Agent, то есть на страницах с рекламой он по умолчанию закрыт.
   - Как Cloudflare относит OAI-SearchBot, Claude-SearchBot и PerplexityBot, в посте не сказано, **[не проверено]**.
   - Что делать: у нас рекламы нет, но после подключения проверить настройки вручную и зайти на страницу под каждым ботом.
6. **Сама страница.** Обычный HTML без JS. Каждый факт — видимое предложение с названием заведения. Ссылка на сайт владельца. Всё это — решение хакатона, повторяем его, потому что без этого ни одна ссылка не поможет.

## 5. Что осталось непроверенным

- Читают ли ИИ-сервисы `subjectOf` и `sameAs` и как они связывают внешнюю страницу с заведением. Документов нет, ответит только пилот с замером.
- Опирается ли обычный (не Enterprise) ChatGPT search на Bing и в какой доле.
- Поля владельца на TripAdvisor и OpenTable, и можно ли туда поставить внешнюю ссылку.
- Окно входа и переадресация ссылки в Instagram для незалогиненного посетителя.
- Ссылки на Linktree у профиля маленького бизнеса (на двух больших профилях ссылки в HTML есть).
- Как Cloudflare классифицирует поисковых ИИ-ботов.

## Рекомендация

Просить у владельца **одну вещь: строку со ссылкой на сайте заведения** (подвал, `nofollow`) и, если сайт позволяет, `subjectOf` в JSON-LD. С нашей стороны: ссылка обратно на сайт владельца, `sameAs`, открытый robots.txt, sitemap, IndexNow и проверка Cloudflare. Linktree — по желанию, полезен и людям, и поисковым ИИ-ботам. Instagram и Facebook — для людей. Google-профиль не трогаем. Wikidata не заводим.
