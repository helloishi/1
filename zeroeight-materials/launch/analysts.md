# Аналитики: измерение, честные числа, критерии пилота

## Находки

**1. Оплата не видна в данных, у пилота нет дня 1**
- **Где**: оплата / операционка.
- **Чего не хватает**: при «No card to start» нет шага, где отель даёт платёжные данные, и дня 1 для отсчёта 25-го и 31-го.
- **Что сделать**: день 1 — карточки в номерах, опрос работает. Письмо в день 1: `Your 30 free days run from [date] to [date]. If you carry on, the first invoice is on [date]: £149 a month + VAT.` Статусы: d25 sent → stop / payment details / silent → d31 invoice → paid within 14 days (допущение) / overdue. Конверсия — оплаченный счёт, а не «не написал stop».
- **Вес**: блокер до запуска. **Усилие**: руками, 1 час.

**2. «Named in 7 of 48» нельзя дважды посчитать одинаково**
- **Где**: данные / PDF, FAQ 3, Notes.
- **Что противоречит**: правило — «ответ засчитывается, если называет бизнес», но 4 из 12 вопросов уже содержат название («Does [your hotel] have a lift?»). Так у владельца сразу ~16 из 48.
- **Что сделать**: на страницу метода: `An answer names you if it lists or recommends your business. Answers to the four questions that contain your name are checked for wrong facts, not counted. Each business counts once per answer. A site counts as quoted if the answer links to or cites it, once per answer.` Знаменатель тогда — 32: `Named in [x] of 32 answers`. **Меняет решённое**: «of 48» в PDF, FAQ 3 и скрипте визита (48 ответов остаются).
- **Вес**: блокер до запуска. **Усилие**: 1 час.

**3. Режим прогонов не выбран, настройки не хранятся**
- **Где**: данные / документы.
- **Чего не хватает**: режим остался «[app or API]». Без веб-поиска ссылок почти нет — QUOTES пустеет. В API OpenAI без `user_location` поиск идёт как из США [1].
- **Что сделать**: один режим на весь ряд бизнеса; наш выбор — API с поиском. На каждый ответ хранить время, вопрос (id, версия, текст), ассистента, модель из ответа сервиса, параметры запроса, прогон, был ли поиск, location, полный текст, URL цитат, разметку и версию правила. Внизу PDF: `How we asked: [models], web search on, location London, a new chat each time, [dates]. Your own answers may differ.` При смене: `This month [what changed]; don't compare it with earlier months.`
- **Вес**: блокер до запуска. **Усилие**: лист руками — 1 час; API — 1–2 дня кода.

**4. Формы не знают, откуда пришёл человек**
- **Где**: блоки 2, 6, 7 / короткие адреса / макет 1B.
- **Чего не хватает**: в задании разработчику нет полей источника; по умолчанию таб Hotels — кафе запишется отелем. Макет 1B («first screen») показывает блок 3: если QR ведёт туда, формы и фото не видно.
- **Что сделать**: /hotels — верх главной с выбранным табом, как в 1C. Метки: QR на карточке — `/hotels?ref=card-kx` (`card-pad`), набранный `/hotels` — без метки, вечернее письмо — `?ref=email`, PDF — `?ref=pdf`. Plausible понимает `ref` [3]. В трёх формах — скрытые `ref`, `for`, `form`; переходы по /hotels считать на сервере; тип бизнеса ставит основатель. Для галочки «Email me once…» хранить время и версию текста — так ICO советует записывать согласие [4].
- **Вес**: блокер до запуска. **Усилие**: полдня кода.

**5. «Аналитика — с баннером согласия» — лишнее сопротивление**
- **Где**: блок 8, Cookies / документы («Что передать разработчику», п. 7).
- **Что сделать**: Plausible по DPA ничего не пишет на устройство и не читает с него [5]. ICO относит к reg 6 PECR скрипты и пиксели [6], поэтому опора — исключение statistical purposes из DUAA: только статистика для улучшения сайта, сервис — processor, объяснение и простой бесплатный способ возразить [7]. Тогда баннер не нужен. Cookies: `No advertising or tracking cookies here. We count visits with Plausible Analytics: no cookies, nothing that identifies you, used only to improve this site. [Turn off analytics on this browser]` Кнопка — штатный флаг Plausible [8]. Около $9 в месяц (проверить). Подтвердить у юриста.
- **Вес**: блокер до запуска. **Усилие**: 2 часа.

**6. «17 of 40 guests»: база и источник не определены**
- **Где**: блок 4, «Hidden strengths» / данные опросов.
- **Что противоречит**: если это опрос, «Quiet» видят только ответившие «Well» (вопрос 2b), и база — не все 40. Полоски 17 и 2 — на одной шкале, баз в заголовках нет.
- **Что сделать**: в макете — `GUESTS SAY IT · OF 40` и `AI SAYS IT · OF 48`, полоска — доля своей базы. У чисел — источник (опрос или отзывы, не вместе), база (ответившие на вопрос), период. Пороги (допущение): меньше 20 ответов — `Too few answers to count yet ([n]).`; 20–49 — «x of n» без процентов и сравнения месяцев (17 of 40 — это 29–58 %); от 50 — с процентами. FAQ 5 в PDF: `“Asked an AI”: [x] of [n] guests who answered this question in [month]; [x] of [n] since [date]. Too few to show a trend.`
- **Вес**: макет — блокер до запуска; правило — важно в пилоте. **Усилие**: минуты / 1 час.

**7. Тест на 15 секунд не проверяет «где подвох»**
- **Где**: документы.
- **Чего не хватает**: вопроса о цене нет; «4 из 5» пройдёт в 34 % случаев, даже если страницу понимают лишь 60 % владельцев.
- **Что сделать**: добавить `What would it cost you?`. Записывать тип бизнеса, устройство, вариант H1, ответы дословно и итог по заранее записанному правилу. Два H1 — по 5 человек, верить разнице от 3 (допущение).
- **Вес**: блокер до запуска (тест — до вёрстки). **Усилие**: 3 часа.

**8. Нет правила «сдвиг или шум»**
- **Где**: письмо (месячный PDF) / FAQ 5.
- **Чего не хватает**: «What moved» обещано без критерия. Шум большой: при повторе те же «7 of 48» дают от 3 до 12 (95 %, расчёт), списки ИИ почти не повторяются [2].
- **Что сделать**: правило руками: разница меньше 8 из 48 — шум (если было 0–4 — меньше 5); для 32 ответов — 7 и 4; так же для соседей и сайтов. Правке владельца сдвиг приписывать, только если ответ цитирует исправленный факт. Без стрелок и процентов прироста: `Named in [x] of [N] answers on [date]; [y] of [N] on [date]. A change this small is normal between runs.` / `…That's more than normal run-to-run variation; we can't say why.`
- **Вес**: важно в пилоте. **Усилие**: 1 час.

## События (10)

| Событие | Когда | Зачем |
|---|---|---|
| `pageview` + `ref`, `for` | открытие; /hotels — на сервере | каналы |
| `sample_pdf_open` | клик по образцу | доказательство до заявки |
| `phone_click` | клик по `tel:` | звонок вместо формы |
| `check_requested` | форма проверки | главная конверсия |
| `pilot_enquiry` | форма пилота | вторая конверсия |
| `check_sent` | PDF ушёл; рабочих дней | «2 working days» |
| `owner_replied` | yes / no thanks / stop | путь к пилоту вне сайта |
| `pilot_status` | started, d25, stop, payment details, d31 invoice, paid, overdue | оплата: 25 → 31 → месяц 2 |
| `job_done` | Done в письме недели | цикл «10 минут» |
| `survey_answered` | ответ; «Asked an AI» да/нет | база для «x of n» |

Первые три — Plausible, формы и Done — Rails, прочее — руками.

## Таблица основателя: строка на неделю

Week · Hotels spoken to · Envelopes · Evening emails · Visits: card / email / typed / other · Check requests · Checks on time · Replies: yes / no · Pilot enquiries · Pilots started · Jobs done / sent · Survey answers · Day-25 reminders / stops · Invoices sent / paid / overdue · MRR ex VAT · Founder hours · What changed.

## Критерии на 90-й день (пороги — допущения)

| Число | Продолжать | Менять | Стоп или пересмотр |
|---|---|---|---|
| Платят (счета 31-го и 61-го дня) | ≥ 5 из 10 | 3–4 | ≤ 2 |
| Недель с Done у медианного отеля | ≥ 8 из 12 | 5–7 | ≤ 4 |
| Ответов опроса на отель в месяц | ≥ 30 | 20–29 | < 20: числа опроса — за квартал |
| Часов основателя на отель в месяц | ≤ 4 | 5–8 | > 8 (меньше £19 в час) |
| Визитов на старт пилота | ≤ 8 | 9–20 | > 20: менять канал |

10 отелей — не статистика: «5 из 10» совместимо с 19–81 %.

## Источники
Сверено по выдаче поиска; страницы напрямую не открывались.
1. https://developers.openai.com/api/docs/guides/tools-web-search
2. https://searchengineland.com/ai-recommendation-lists-rarely-repeat-study-468076
3. https://plausible.io/docs/top-referrers
4. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/consent/how-should-we-obtain-record-and-manage-consent/
5. https://plausible.io/dpa
6. https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-storage-and-access-technologies/
7. https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/
8. https://plausible.io/docs/excluding-localstorage
