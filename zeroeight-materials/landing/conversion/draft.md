# Путь до заявки — черновик для проверки

Цель: владелец кофейни, отеля, ресторана или бренда заполняет поле и получает бесплатную проверку — или связывается с основателем напрямую. Всё — по пути наименьшего сопротивления: те же компоненты, меняется текст.

## Смысл: что заставляет заполнить поле

1. Свой вопрос: видит, что ИИ спрашивают про таких, как он, — его типом, его районом.
2. Своя находка: понимает, что получит про себя — кто назван вместо него, что про него неверно.
3. Нет подвоха: бесплатно, без карты, нечего отменять, одно письмо, без «дожима».
4. Кто это: лицо, имя, телефон, Лондон.
5. Что-то сразу: после отправки — понятные даты и вопрос, который можно задать ChatGPT самому прямо сейчас.
Кто не любит формы — звонит, пишет в WhatsApp или отвечает на письмо.

## Экран 1 · Hero с формой (меняется по типу: `?for=` и короткие адреса)

H1 и подзаголовок — без изменений (`Does AI mention your brand?` / `We ask ChatGPT and Claude 48 times, not once. See who they name instead of you, what they get wrong, and what to fix first.`). Если основатель примет решение про H1 — по типу: `Does AI mention your hotel?` / `…your café?` / `…your restaurant?` / `…your brand?`.

| Элемент | Без типа | Hotels | Cafés | Restaurants | Brands |
|---|---|---|---|---|---|
| Eyebrow | `For London hotels, cafés, salons and shops` | `For independent London hotels` | `For London cafés` | `For London restaurants` | `For London shops and brands` |
| Над пузырём | `Some people now ask AI:` | = | = | = | = |
| Пузырь (как в карточке 01) | `“Quiet hotel near Paddington with breakfast included?”` | = | `“Brunch near Clapham Junction with outdoor seating?”` | `“Where can six of us book a Sunday roast near Clapham Junction?”` | `“Vegan trainers under £100 I can try on in Shoreditch?”` |
| Поле 1 | `Business name and area` | `Hotel name and street` | `Café name and street` | `Restaurant name and street` | `Brand name and website` |
| Поле 2 | `Email for the PDF` | = | = | = | = |
| Кнопка | `Get my free AI check` | = | = | = | = |
| Под кнопкой, с фото | `Free, no card, nothing to cancel. One PDF, read by me before it's sent – [Name], founder.` | = | = | = | = |
| Ссылка | `See a sample check (a made-up hotel, PDF)` | = | = | = | = |

На телефоне пузырь стоит под строкой с фото, чтобы кнопка и лицо остались выше 550 px; на десктопе — под подзаголовком.

## Экран 1б · С карточки из конверта (QR → `/hotels?b=[Hotel name]&ref=card`)

- Вместо eyebrow: `From the card I left at [Hotel name]`
- Вместо подзаголовка: `I've already asked ChatGPT and Claude about your hotel. Add your email and I'll send you all 48 answers today.`
- Поле 1 уже заполнено: `[Hotel name], [street]` (можно поправить). Осталось одно поле — почта.
- Всё остальное как на экране 1.

## Экран 2 · «Отправлено» (на месте формы, без перехода)

- `Done. Your AI check for [Business] is on its way.`
- `Today: I start asking ChatGPT and Claude the 12 questions, twice each.`
- `By [Thursday 30 October]: one PDF to [email], read by me first.`
- `After that, it's yours. No card, nothing to cancel.`
- Плашка `Try one now`: `Ask ChatGPT: “[вопрос типа из пузыря]” Are you named? Ask again tomorrow – the list can change. That's why your check asks 48 times.`
- `Rather talk first? Call or WhatsApp me on [phone]. – [Name]`
- Только отели: `Running a hotel? Ask about a pilot place ↓`

## Экран 3 · Письмо сразу после заявки (с личного адреса основателя, не noreply, без картинок)

Тема: `Got it: your AI check for [Business]`

```
Hi,

Thanks – I've got your request for [Business]. I'll ask ChatGPT and Claude 12 questions a [guest] might ask, twice each, read all 48 answers myself and send you the PDF by [Thursday 30 October].

One thing would help: what do [guests] most often ask you before they [book]? Reply with it and I'll make it one of your 12 questions.

[Name]
zeroeight · [mobile]
```
Подстановки: отели — guest / book; кофейни — customer / come in; рестораны — guest / book; бренды — customer / buy. Брендам добавить строку: `If you'd like all 48 answers as a spreadsheet as well, just say.`

## Экран 4 · Письмо с PDF (текст уже есть в рабочем документе) — концовки по типу

- Отели: как есть, с одной строкой про пилот.
- Остальные: `Your kind of business isn't in the pilot yet. If you'd like, I'll run the same 48 questions again in three months, free, so you can see what changed. Just reply “again”.`

## Экран 5 · Связаться без формы

- Телефон и WhatsApp — на экране «Отправлено», в карточке пилота, в подвале: `Call or WhatsApp: [phone]`.
- Ответ на письмо — в письмах 3 и 4.
- Отелям — лично, строка в карточке пилота: `I'm in Paddington on Tuesdays and around King's Cross on Thursdays – happy to come by.`

## Экран 6 · Липкая кнопка на телефоне (по желанию)

Полоса `Get my free AI check` появляется, когда hero ушёл с экрана, и прячется, когда на экране любая форма.

## Что движет владельцем — по типам

| | Что движет | Что показываем | Чего избегать |
|---|---|---|---|
| Отель | Соседей называют вместо него; комиссия Booking.com; неверные факты до брони | Строка QUOTES, «кто назван вместо», лицо и визит, пилот | «brand», «GEO», «visibility» |
| Кофейня | Неверные часы и выходные; «лучший кофе рядом» — не он; нет времени | Пример с понедельником, ответ про Instagram, WhatsApp | «dashboard», длинные формы, «marketing» |
| Ресторан | Брони на компанию, факты о меню (gluten-free, vegan), воскресный ростбиф; площадки бронирования | Вопрос «six of us… Sunday roast», что ИИ говорит о меню | Обещать брони и гостей |
| Бренд | Конкуренты в ответах ИИ о покупках; свойства товара; маркетплейс вместо своего сайта; любит данные | «Brand name and website», таблица ответов, цифра каждый месяц | Расплывчатое «видимость», только PDF |
