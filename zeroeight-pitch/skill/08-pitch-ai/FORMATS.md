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
| `cost` | строка цены |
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
| `cost` | строка цены |
| `q_come` | вопрос 1: «What do people come back for?» (для салона «What do clients book most?») |
| `come_for` | 8 вариантов (из отзывов и меню) |
| `ai_say` | 5 фраз, которые владелец хотел бы слышать от ИИ (коротко, влезают в треть строки) |
| `guests` | 8 типов гостей |
| `slots` | строки сетки «When would you like to be busier?»: ["Morning","Lunch","Evening"] (+ "Late") |
| `facts` | необязательно; 8 фактов для галочек (по умолчанию halal, vegetarian, vegan, gluten-free, alcohol, outdoor, step-free, bookings) |
| `delivery` | необязательно; ["Just Eat","Deliveroo","Uber Eats","Own delivery"] |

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
