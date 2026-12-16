# 08 · поля коротких форматов

Общие для всех: `format`, `slug` (имя файла PDF), `name` (как в тексте: «Junkies», «The Seed»),
`word` (слово для WhatsApp QR, капсом без пробелов: `JUNKIES`).
В полях можно HTML: `<b>`, `<i>`, `<u>` (подчёркивание = акцент), `&middot;`.
Список из двух-трёх значений пишется как JSON-массив `["...", "..."]`.
Образцы всех полей: `examples/`. Текст на британском английском.

## intro — 2 листа: польза + вопросы владельцу
| поле | что |
|---|---|
| `owner` | имя владельца для шапки «For Morgan at Turie» |
| `area`, `near` | «Marylebone W1», «Marylebone» |
| `kind_word` | café / restaurant / bar / salon (в «independent cafés») |
| `h1_top` | необязательно; по умолчанию «People now ask AI where to eat.» (для салона: «People now ask AI where to get their hair done.») |
| `card_place` | необязательно; «on the table» |
| `chain` | 3 строки пути гостя: [вопрос к ИИ без кавычек, «We work so that X is one of them, for …», «что человек делает дальше»] |
| `offers` | 6–7 сильных предложений для галочек (из отзывов и меню) |
| `guests` | 6–7 типов гостей для галочек |
| `times` | 6 вариантов времени (без поля «Other») |
| `easy_miss` | примеры «хорошего, что легко не заметить», не повторять `offers` |

## why — 2 листа: 4 причины искать место + опрос и возврат гостя
| поле | что |
|---|---|
| `for` | «For the team at East West Shoreditch» |
| `area` | район |
| `h1` | заголовок, 2 строки, вторая в `<i>`, акцент в `<u>` |
| `lede` | 2–3 предложения, последнее в `<b>` |
| `intents` | 4 × [название причины, вопрос к ИИ, [1–2 дословные цитаты гостей]] |
| `key` | фраза под таблицей с `<u>` |
| `details` | детали, которые любят гости, через запятую |
| `lead_with` | «the pizza, the company, the atmosphere» |
| `came_for` | 4 варианта «зачем пришли» для вопроса опроса |
| `came_q` | необязательно; «What did you come for today?» |
| `card_place` | необязательно; «on the table or with the bill» |
| `close_for` | «for pizza, for friends and for a good night out» |

## langs — 1 лист: 12 ответов + пример в цифрах
| поле | что |
|---|---|
| `for`, `area` | шапка, район |
| `assistants` | ["ChatGPT", "Gemini", "Claude"] |
| `rows` | 4 × [язык, вопрос на этом языке, "" или "hi" для деванагари] |
| `lang_why` | одно предложение, почему эти языки |
| `sources` | «Google, Tripadvisor, guides, Instagram, your website» |
| `fits` | что ищут люди, подходящие месту: «pizza, a night out with friends, somewhere with a good vibe» |
| `searches` | число вопросов в месяц для примера (3000) |
| `table` | средний чек стола в £ (2 × цена на человека из отзывов) |
| `steps` | 3 × [подпись, процент]: [["Start",1],["A few months in",3],["Growing",5]] |

`show_money`: необязательно; `true` — в примере суммы в фунтах («about £1,500»), по умолчанию только столы (решение 05.12.2026).
## next — 2 листа: первая правка по шагам + сайт
| поле | что |
|---|---|
| `for` | шапка |
| `good` | хорошая новость из проверки + «Here is the one thing that makes those answers even stronger.» |
| `shown` | [число, источник, «shown inside ChatGPT's answer today»] — то, что ИИ показывает сейчас |
| `real` | [число, источник, «what we want the answer to show»] |
| `steps` | 4–6 × [шаг, кто делает: «We write it, you approve»] |
| `first_fix` | «the Tripadvisor fix» (в призыве «Shall we start with … this week?») |
| `oldname` | абзац «One name everywhere» (или про другую вторую правку) |
| `site` | 6 × [что помогает на сайте, пояснение] — без утверждений, что у них этого нет |
| `next` | 3 × [когда, что] |

## start — 1 лист: первый месяц
| поле | что |
|---|---|
| `for` | «For Kevin at JAJO Chiswick» |
| `lede` | 2 предложения, начать с того, что гости уже любят / что уже работает |
| `weeks` | 4 × [«Week 1», название, что делаю я (≤2 строки), что нужно от владельца] |
| `after` | 4 пункта «After the first month» |
| `cost` | необязательно, по умолчанию нет: цена на старте не пишется (решение 05.12.2026) |
| `need` | 3 пункта «To start, I need» |

## kickoff — 2 листа: с чего начнём + анкета владельцу
| поле | что |
|---|---|
| `for` | шапка «For Ali at Crispy Town &middot; Portobello Road W11» |
| `quick_win` | [«Week 1, the first thing you will see», заголовок быстрой пользы, 1–2 предложения: что делаю я, что подтверждает владелец] |
| `weeks` | 4 × [«Week 1», 2–3 слова, одна строка] — второй язык с причиной в полстроки |
| `monthly` | 4 пункта «Every month you get» |
| `see` | как увидит результат (одна короткая страница в месяц, что сравниваем) |
| `time` | «A little of your time in week 1, then one short report to read each month.» |
| `accounts` | необязательно; «Your Google profile, website and accounts stay yours.» |
| `cost` | необязательно, по умолчанию нет: цена на старте не пишется (решение 05.12.2026) |
| `q_come` | вопрос 1: «What do people come back for?» (для салона «What do clients book most?») |
| `come_for` | 8 вариантов (из отзывов и меню) |
| `ai_say` | 5 фраз, которые владелец хотел бы слышать от ИИ (коротко, влезают в треть строки) |
| `guests` | 8 типов гостей |
| `slots` | строки сетки «When would you like to be busier?»: ["Morning","Lunch","Evening"] (+ "Late") |
| `facts` | необязательно; 8 фактов для галочек (по умолчанию halal, vegetarian, vegan, gluten-free, alcohol, outdoor, step-free, bookings) |
| `delivery` | необязательно; ["Just Eat","Deliveroo","Uber Eats","Own delivery"] |

Переключатель для intro и four: `"promise_line": false` — без строки «so more guests find their way to you» / «can come up more often…»; вместо неё «We don't control what AI says. We check it every month and tell you what changed.» По умолчанию строка есть (решение 05.12.2026).

## four — 4 листа: презентация без технических данных
| поле | что |
|---|---|
| `for`, `h1`, `lede` | шапка, заголовок обложки, подводка |
| `tracking` | рамка на обложке: что уже делаем для них / зачем этот шаг |
| `gets` | 4 × [польза, пояснение] |
| `themes` | 5 × [тема, дословная цитата, пояснение из других отзывов] |
| `asks` | 4 × [кто спрашивает, вопрос к ИИ] (один на втором языке) |
| `survey_q` | 4 × [вопрос опроса, варианты или ""] |
| `card_place` | «on the counter and in the box» |
| `langs_text` | «in English and in French» |
| `passport` | 4 × [факт, «from your reviews» или «from your replies, to confirm»] |
| `close_place` | куда придут люди: «Hanbury Street» |
| `weeks`, `cost`, `need` | как в `start` |

## offer — 1 лист: ответ на «пришлите подробности»
Порядок (решение 05.12.2026): находка → как исправить → первый месяц → как выйти → следующий шаг.
Цены нет. Если владелец сам спросил цену: `"show_price": true`, тогда одна строка с £99 в `next` или `stop`. Образец: `examples/taq-w11.offer.json`.
| поле | что |
|---|---|
| `for` | шапка «For the team at TAQ &middot; Westbourne Grove W11» |
| `lede` | одна строка: «Thank you for asking. The one thing I found, how we fix it, and the first month.» |
| `finding.text` | находка из Icebreaker одной-двумя фразами, с цифрами из источника |
| `finding.guest_sees` | необязательно; что видит гость из-за этого |
| `finding.proof` | ассистент или площадка · месяц · вопрос дословно |
| `fix` | 2–3 шага исправления: кто что делает («I write it, you approve») |
| `fix_note` | необязательно; по умолчанию «This fix is yours, whatever you decide next.» (подарок отдельно от платного) |
| `weeks` | 4 × [«Week 1», 2–4 слова с точкой, одна строка]; неделя 1 — полная проверка (исправление находки — подарок, оно выше) |
| `stop` | переключатель: `true` — строка «How to stop. Month by month. To stop, one message on WhatsApp is enough. …», свой текст — своя строка, нет или `false` — строки нет |
| `price_ask` | переключатель: `true` — «Ask me about the price any time.» (не цена) |
| `next` | следующий шаг вопросом: «Shall I start the full check this week?» |

## short — 2–4 листа 3:4 после визита: PDF + панель с переводом и сообщениями
Сценарий и что присылает Кирилл: `SHORT.md`. Образец (место выдуманное): `examples/demo-kitchen-e8.short.json`.
Листов: `"pages"` или `--pages 2|3|4`. Тексты места в блоках `en` и `ru`, общие поля сверху.
| поле | что |
|---|---|
| `area` | район для шапки: «Hackney E8» |
| `checked`, `checked_ru` | дата проверки ИИ: «3 December 2026» / «3 декабря 2026» |
| `found_ai` | ассистент находки: ChatGPT / Gemini / Claude / Google |
| `found_kind` | `info`: настоящего ответа ИИ нет, первая страница «What AI reads»: `found.question` = где (your Google profile / your website), `says` = что там сейчас, `truth` = как должно быть. По умолчанию — ответ ИИ |
| `shot` | необязательно: путь к настоящему скриншоту ответа (рядом с JSON или абсолютный). Идёт своим листом за находкой и занимает одно из мест (4 = находка, скриншот, 2 листа); на 2 листах не печатается |
| `answers_live` | `true` только если все ответы живые, с поиском, не старше 14 дней |
| `answers` | строки × [ChatGPT, Gemini, Claude]: `yes` / `no` / `wrong` / `na` (не проверяли: «·», в итог «X из N» не входит) |
| `show_price` | `"month"` — «From £99 a month to start. Other plans if you want more.»; `"once"` — «£99 one-off: …»; `false` — без цены |
| `promise_line` | `true` (по умолчанию) — утверждённая фраза про «more guests» |
| `owner_first`, `owner_whatsapp`, `owner_email` | необязательно: для «Hi …» и ссылок в панели; номер можно «07…» или «+44 7…», сборка приведёт к 447…, кривой номер или почта — отказ |
| `en/ru.met` | одна строка о визите: «Following our chat on Tuesday: …» (не «As promised») |
| `en/ru.found` | `question` (вопрос гостя), `says` (что ответил ИИ), `truth` (как на самом деле), `guest_sees` (необязательно), `proof` (необязательно, иначе «ChatGPT with web search · дата») |
| `en/ru.questions` | вопросы для таблицы, по одному на строку `answers` |
| `en/ru.strong`, `gap` | сильная сторона и пробел одной строкой |
| `en/ru.need` | одна вещь от владельца: «Tell me who looks after your Google profile.» |
| `en/ru.gift` | готовое исправление находки (подарок) |
| `en/ru.ideas` | список из 3 вопросов для сообщений «идеи» и «проверим вместе» |

Деньги в тексте только в строке цены шаблона: любая другая сумма в полях — отказ, даже при `show_price`. Сообщения проверяются теми же запретами и на чужие данные.
| `en/ru.after_yes` | необязательно: что Кирилл пришлёт после «да» |

## page (итерация 04): страница места

Не PDF и не через make_doc: `python3 gen_page_v1.py <json> --out <папка>`. Режимы `public` и `owner`, блоки, поля и контракт данных с бэкендом — `PAGE.md`. Образцы: `examples/demo-kitchen-e8.page-public.json`, `examples/demo-kitchen-e8.page-owner.json`.
