# Хакатон идей для AI check (14 ноября 2026)

Роли: владелец отеля, владелец кафе/паба, маркетолог агентства, продуктовый стратег, эксперт по поиску через ИИ, UX-исследователь, британские правила и доверие. Двое судей.

Друг, вот итог хакатона. Судили семь ролей, от отельера до юриста по британским правилам.

1. Мой вердикт по новым функциям

- «Почему меня нет в ответах ИИ?» — 4/5. Плохой график сразу становится списком дел. Риск: ИИ гадает о причинах. А тот, кто на 6–9 месте, этой помощи не видит.
- Сводка ответов ИИ — 4/5. Лучшее чтение на понедельник: кого называют и что делать. Риск: в образце она по-русски, её цифры могут спорить с графиком, нет трёх строк «сделать на неделе».
- Чат по ответу — 3/5. Можно задать второй вопрос клиента: «а с большой собакой?». Риск: непонятно, что спросить. Ответ принимают за доказательство. Каждое сообщение платное, лимита нет.
- Меню «Подсказки» — 3/5. Верное место для «что дальше». Риск: пункты то появляются, то исчезают. На телефоне меню сдвигает график вниз.
- Тип ответа (category) — 3/5. Клиент его не видит, но ответы переживают перезагрузку без новой оплаты. Риск: в образце ответ чата помечен как сводка (вопрос бэкенду 100).
- Поле сайта и глобус — 2/5. Пока только фундамент. Риск: вставят ссылку на Booking.com или Instagram.
- Чужие вопросы только для чтения — 2/5. Риск: криво написанный вопрос нельзя ни скопировать себе, ни поставить на паузу.
- Теги и фильтр — 2/5. Сейчас это внутренние метки (Ru, long, short). Будет 4/5, если теги станут поводами клиента: цена, район, событие.
- Предложения с сайта — 2/5. Идея лучшая в пачке. Риск: в образцах модель сайт не открывала и додумывала.

Итог: направление верное. Why и сводка дают ту самую «одну правку в неделю». Но продавать в UK мешают три вещи: русский текст от ИИ, помощь только тем, кого не назвали совсем, и внутренние метки на экране.

2. Что сделать в первую очередь

- Все тексты ИИ на британском английском. Плюс запрет советов про купленные отзывы и несуществующие услуги: закон DMCC с апреля 2025 штрафует за фейковые отзывы до 10% оборота. Нужна доработка бэкенда.
- «Почему я не выше?» для тех, кто на 4–9 месте. Там большинство малых бизнесов. Нужна доработка бэкенда.
- Готовые вопросы по-британски: район, метро, индекс. Плюс сезонные: рождественские вечеринки бронируют прямо сейчас, Mothering Sunday в марте.
- Карточка «Эта неделя»: «Назвали в 5 из 7, было 2». При малой разнице: «пока не тренд».
- Три готовых вопроса над полем чата. И строка: «Это не меняет ответов ИИ клиентам. Не пишите данные гостей». Так чат оживёт, а британский закон о персональных данных будет соблюдён.
- Блок «Как мы проверяем» на странице и в PDF. Плюс кнопка «Скопировать честную фразу» с датой и числом ответов. Регулятор рекламы ASA требует доказательств.
- «Куда ИИ отправляет гостя»: на Booking.com или на ваш сайт. Площадки берут 15–25% комиссии, это прямые деньги отеля.

3. Следующий шаг (везде нужна доработка бэкенда)

- Письмо в понедельник утром: что изменилось, кто занял место, одна правка. Кабинет владелец не откроет, а письмо откроет.
- Таблица соперников: кого называют чаще и за что («терраса», «у St Pancras»). С кнопкой «У меня это тоже есть».
- Журнал правок: кнопка «Сделал» ставит линию на графике. Потом видно: «до — 1 из 7, после — 4 из 7».
- Индекс района у бизнеса и метка «не тот район». Твой случай с Richmond.
- «ИИ ошибся про вас»: закрыто, часы, «без глютена». Отметка в один клик и список, где исправить.
- Первые ответы через 10 минут после регистрации, а не завтра.
- Проверка, пускает ли сайт роботов ИИ. Часто их режет защита сайта.

4. Большие ставки (тоже с бэкендом)

- Мерить там, куда смотрит клиент: ответы ИИ в Google (Gemini), ChatGPT с поиском, Copilot. Сейчас ассистенты отвечают по памяти. А ответы ИИ уже стоят примерно в 30% британских поисков Google (Ofcom). Это главный разрыв в честности.
- Агентства и группы: все клиенты на одном экране, месячный отчёт с логотипом агентства. Одна сделка — 15 бизнесов.
- Бесплатная проверка без входа через UKHospitality, районные объединения бизнеса (BID) и торговые палаты.
- Тарифы в фунтах с понятным лимитом на чат, why и сводки. Это снимает риск счёта без дна.
- Связка с опросами 08: QR-опрос всем гостям и честная просьба об отзыве. Свежие отзывы читает и ИИ.

5. Чего не делать

- Не выпускать предложения с сайта, пока у каждой строки нет цитаты и адреса страницы. Иначе владелец добавит то, чего у него нет.
- Не делать значок «№1 по версии ИИ» и не обещать место в ChatGPT. При семи ответах это шум.
- Не советовать отзывы любой ценой: купить, обменять, просить только довольных. Это запрещено.
- Не смешивать чат, why и сводки с замером. В график и PDF идут только ночные ответы.

## Рейтинг идей (top 40)

- I51 · 20.25 · Memory vs live web: label it, then add web-grounded runs (geo, M, backend: да)
- I65 · 20.25 · UK starter question packs, with a place-name check (ux, S, backend: нет)
- I31 · 19.75 · British English guard on every AI text (agency, S, backend: да)
- I61 · 19.75 · English-only owner texts, in UK spelling (ux, S, backend: да)
- I53 · 19.5 · UK question starter pack with area anchor and seasonal calendar (geo, S, backend: нет)
- I9 · 19.25 · Add the assistants UK guests see first: Gemini / Google AI and Microsoft Copilot (hotel, M, backend: да)
- I71 · 19.25 · Add the assistants UK customers actually meet: Gemini and Copilot (ux, L, backend: да)
- I22 · 19 · Real-phone parity: the assistants customers actually use (hospitality, M, backend: да)
- I2 · 18.75 · UK guest-intent question packs (hotel, S, backend: нет)
- I39 · 18.75 · UK question packs, everyday and seasonal (strategy, S, backend: нет)
- I13 · 18.5 · UK occasion question packs (hospitality, S, backend: нет)
- I28 · 18.5 · Christmas and UK calendar question pack (agency, S, backend: нет)
- I73 · 18.5 · Copy a claim you can stand behind (uk-rules, S, backend: нет)
- I1 · 18.25 · Monday AI visibility email with drop alerts (hotel, M, backend: да)
- I15 · 18.25 · Monday 'one fix' card and email (hospitality, M, backend: да)
- I25 · 18.25 · Monday one-fix email (agency, M, backend: да)
- I38 · 18.25 · Monday morning AI report by email (strategy, M, backend: да)
- I49 · 18.25 · 'This week' card (geo, S, backend: нет)
- I64 · 18.25 · Monday email: "Your one fix this week" (ux, M, backend: да)
- I63 · 18 · Week-on-week line: "Named in 5 of 7 answers this week, was 2" (ux, S, backend: нет)
- I77 · 18 · Advice guardrails in the 'why' and summary prompts (uk-rules, S, backend: да)
- I5 · 17.75 · Who beats me: competitor league per offering (hotel, M, backend: да)
- I14 · 17.75 · Location lock: postcode and area on every venue (hospitality, M, backend: да)
- I29 · 17.75 · UK starter question packs in customers' words (agency, M, backend: да)
- I42 · 17.75 · Who's beating you this week (strategy, M, backend: да)
- I6 · 17.5 · Grounded 'why', plus 'Why am I not higher?' (hotel, S, backend: да)
- I10 · 17.5 · UK-law-safe advice guardrail (hotel, S, backend: да)
- I24 · 17.5 · UK-safe advice rules (hospitality, S, backend: да)
- I41 · 17.5 · One fix a week, with before and after on the chart (strategy, M, backend: да)
- I47 · 17.5 · 'How we measure' page and honest labels (strategy, S, backend: нет)
- I54 · 17.5 · Rivals leaderboard with 'their reason' (geo, M, backend: да)
- I57 · 17.5 · 'Where to fix it' cards with copy-ready snippets (geo, S, backend: нет)
- I58 · 17.5 · Honest review request kit (DMCC-safe) (geo, S, backend: нет)
- I60 · 17.5 · Wrong-area flag (geo, S, backend: нет)
- I67 · 17.5 · Accessibility question pack (ux, S, backend: нет)
- I74 · 17.5 · 'How we measured' card on the page and the PDF cover (uk-rules, S, backend: нет)
- I76 · 17.5 · 'Something wrong about you?' correction pack (uk-rules, M, backend: да)
- I79 · 17.5 · Accessibility questions pack (uk-rules, S, backend: нет)
- I81 · 17.5 · Postcode or area on the business (uk-rules, M, backend: да)
- I19 · 17.25 · Where AI sends your customers (hospitality, S, backend: нет)
