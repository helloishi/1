# ZERO EIGHT — ОДНА СТРАТЕГИЯ (25.09.2026)

(Файл: /tmp/claude-0/-home-user-1/cb88d68e-01bb-586f-bc5d-bee747e18741/scratchpad/techspec/strategy-draft.md, ~1 830 слов.)

## 1. ТЕЗИС

Zero Eight — не «инструмент опросов» (Tally бесплатен), не «сайт за QR» (Wix/Square Online бесплатны) и пока не панель (нет плотности). На 18 месяцев это **сеть операционного сигнала независимых заведений одного лондонского патча**: заведение получает фразу понедельника, а продаётся плотность — агрегированный голос гостей — тем, кто держит много заведений сразу (оператор фуд-холла, BID, лендлорд), и брендам/органам — вопросами. Рекомендация: вилка C с жёсткой последовательностью — A как клин, B как бизнес.

Почему не чистая A. £1M ARR = 2 900 точек; при оттоке 3,2%/мес на этом уровне нужно ~93 новых точки в месяц, чтобы стоять на месте. Потолок founder-setup 30 точек = £10k ARR; даже 150 точек к месяцу 12 — £52k ARR. Ниша £30–60 реальна, но это lifestyle-бизнес: покупатель у него есть (§4), цены нет.

Почему не чистая B — чеки покупателей маленькие, продажи корпоративные:
- BID/советы платят Huq за футфол £17,1k/3 года и £28k/2 года (https://www.contractsfinder.service.gov.uk/Notice/dfe2a132-256d-49bf-981b-ce4f0ab8d513; https://www.folkestone-hythe.gov.uk/downloads/file/6303/contract-register-06-02-2026), разовый отчёт £375+VAT за локацию (https://huq.io/store/). Сентимент улицы GLA заказала у Walnut Unlimited на n=281 (https://www.london.gov.uk/sites/default/files/2025-10/This%20Is%20Oxford%20Street%20event%20report%20-%20October%202025.pdf) — n≈300 принимается.
- Бренды: омнибус Opinium £250/вопрос при n=2 000 (https://www.opinium.com/omnibus-services/consumer-omnibus/), Launchpad £60/вопрос при n=500 (https://www.launchpadresearch.com/blog/join-an-omnibus-survey/); Attest — $0,40–0,60 за ответ на вопрос (данные 2021) плюс платформа от $2 000 (https://techcrunch.com/2021/10/27/attest-raises-60m-to-expand-its-no-code-approach-to-research-surveys-as-a-service-which-taps-110m-consumers-in-49-countries; https://www.vendr.com/marketplace/attest-technologies), по факту $20–30k/год (https://www.g2.com/products/attest/pricing). Vypr — кредиты, цен нет (https://vyprclients.com/pricing/); YouGov исторически £270–300/вопрос (2002–03), сейчас цены закрыты (https://www.ncrm.ac.uk/documents/UK-web-panels-and-omnibus-surveys-Carlos-Lagorio.pdf).
- Seafish — не покупатель: «больше не проводит прямых потребительских исследований», покупает Technomic/Circana (https://www.seafish.org/insight-and-research/consumer-research/); после отказа правительства поднять levy (июль 2025) реструктурируется, до 13 ставок под сокращение, фокус — навыки/торговля (https://www.undercurrentnews.com/2025/12/02/uks-seafish-to-restructure-focus-on-key-areas-after-levy-changes-denied/). Маршрут ESS→Seafish — тупик. ESS финансируют ASSG, SSMG, Associated Seafoods и Crown Estate Scotland (https://fishfocus.co.uk/eat-scottish-mussels/) — они могут оплатить пилот, не Seafish.
- Модель «платит орган, заведение бесплатно» работает: Players 1st бесплатен клубам England Golf (экономия £596/год, 400+ клубов; https://www.englandgolf.org/players-1st); LoyalFree — £40/мес напрямую, бесплатно в BID-зонах (https://www.loyalfree.co.uk/faqs/); Care Opinion живёт на подписках организаций (https://www.careopinion.org.uk/info/about).

Решающая арифметика за C: панели не нужны 2 900 точек. 25 ответов/заведение/нед × 40 заведений патча = 1 000 ответов/нед; один ротируемый спонсорский слот из пяти даёт n≈300–500 за две недели — продаваемый вопрос. Панель существует при 40–60 заведениях, SaaS — при тысячах. Единственное, чего нет у онлайн-панелей — гость в заведении, в моменте, без идентичности. Это и продавать.

Экономика C к месяцу 12: 60–80 живых заведений в двух патчах (30–40 платных по £29 = £12–14k ARR; 30–40 хостовых — платит хост); 2–3 хоста по £6–12k/год = £18–30k; 4–8 спонсорских исследований по £3–5k (5 вопросов, n≥300, отчёт) или £300–500/вопрос = £15–30k. Run-rate £45–75k; ACV органа £6–12k, бренда £10–15k. Немного, но оценивается как данные, а не как £29-подписки.

Как это совмещается в продукте: у заведения пять вопросов; в хостовом патче один слот — общий (хоста или спонсора), никогда про само заведение; заведение видит, что спросили, и получает свой срез; агрегат наружу — только при n≥100 на срез, заведение в отчёте хоста не именуется. Это условие консента, без него панель ломает доверие, на котором держится фраза понедельника.

Главное допущение, проверить первым: **карточка на столе без платёжного триггера и без призов даёт ≥15–25 ответов/заведение/нед восемь недель подряд**. От него зависят фраза понедельника, срез по юниту (≥3) и n панели. Второе (к дню 90): хост платит.

## 2. ПОСЛЕДОВАТЕЛЬНОСТЬ

0–90 дней. Клин: независимые кафе/рестораны (не залы и не веты — там нужен партнёр и нет плотности). Патч — Angel/Upper Street: Caffè Culture там 29–30.09 (https://www.caffecultureshow.com/), Angel BID — 550 бизнесов, пятый срок 2026–31 после ballot ноября 2025 (https://www.angelislington.london/bid/news/2025-04-03-angel-islington-bid-announces-alteration-ballot-for-november-2025). Оффер — «разбор из двух половин» в руки + установка + Direct Debit при установке, 30 дней, не 90. Доказательство: 12 платных, медиана ≥20 ответов/нед, активация ≥60%. Строится только Фаза A.

Месяцы 3–6. Первый хост: KERB Seven Dials (20 трейдеров, 30k гостей/нед, £17,5m выручки еды; https://www.restaurantonline.co.uk/Article/2026/05/06/kerb-drives-389m-in-revenue-for-independent-hospitality-operators/) или Angel BID. Цена £500–1 000/мес за здание/патч — ровно то, что дали бы 20–35 точек по £29: экономика B по ценам A, в одном здании. Строится: фраза понедельника для хоста, ротация спонсорского слота, агрегат с порогом n. Доказательство: подписанный хост.

Месяцы 6–12. Спонсорские вопросы брендам/органам при ≥40 заведениях и ≥1 000 ответов/нед; бенчмарк «это нормально?» появляется из плотности сам; второй патч — Covent Garden/Seven Dials (Shaftesbury) или Peckham (Market Halls). Отели/short-let — только разговоры на IHS; не строить, пока PM с ≥10 юнитами не заплатил.

«Страница за QR» — ни продукт, ни клин. Это контейнер точки касания (Фаза A): «что-то не так?», Wi-Fi, код-награда, опрос. «Сайт для Google» — другой продукт с бесплатными конкурентами и поддержкой веб-дизайна; вернуться, только если 3+ заведения попросят сами. «Фраза понедельника» — продукт и редакционный формат всех трёх слоёв (заведение/хост/спонсор), но не клин: клин — человек в двери с разбором.

## 3. ВЫХОДЫ НА РЫНОК

1. KERB × Shaftesbury Capital, Seven Dials Market — проверено: KERB оператор, Shaftesbury владелец Thomas Neal's Warehouse (https://www.averpr.com/news-1/2018/11/15/kerb-and-shaftesbury-collaborate-to-create-seven-dials-market). Зачем им: KERB продаёт трейдерам «visibility, feedback» и публикует Impact Report; Shaftesbury уже покупает Acorn/CACI-данные — индекс достатка 120, 61m визитов (https://www.shaftesburycapital.com/en/our-portfolio/covent-garden.html). Оффер: 20 трейдеров бесплатно, KERB платит £750/мес, недельный отчёт по залу. Шаг: LinkedIn руководителю операций KERB с макетом «Seven Dials Monday» на их публичных цифрах. Покупают ли Landsec/British Land tenant-level данные — не проверено; заходить через доказательство Seven Dials.

2. Angel Islington BID. BID платят Huq £5,7–14k/год (выше) и субсидируют LoyalFree бизнесам. Оффер: «живой голос гостей 30 заведений BID» £6–9k/год как levy-payer benefit. Шаг: встреча в неделю Caffè Culture; одностраничник 13.10 вместо заявки в DBT.

3. Tyl by NatWest Partner Marketplace — единственный эквайер без фидбека с прецедентом листинга сторонних hospitality-приложений: KuulSeats (бронь), Akru (POS) (https://www.tylbynatwest.com/partners; https://ibsintelligence.com/ibsi-news/tyl-by-natwest-partners-kuulseats-for-hospitality-bookings/). У Tyl есть QR-карточки. Оффер: листинг + «QR на чеке Tyl → 08», не OEM. Шаг: заявка через страницу партнёров. Dojo (146k точек; https://businessofpayments.com/2023/12/10/paymentsense-debt-mountain-grows-despite-phenomenal-sales-performance-by-dojo/) — партнёрка только про перепродажу платежей (https://dojo.tech/partner-programme/); сторонние SMB-инструменты не бандлят, а покупают (WalkUp, 2023) — профиль покупателя, не канал.

4. Independent Hotel Show, 5–6.10, Olympia; отельерам бесплатно, поставщикам £199+VAT (https://www.independenthotelshow.co.uk/contact-us/faqs). Только listening tour: 10 разговоров с независимыми 10–40 номеров про QR в номере. Отельную линию не строить до платного пилота.

5. NatWest Accelerator — бесплатно, без equity, клиентом быть не нужно (https://www.natwest.com/business/business-services/entrepreneur-accelerator.html). Ценность — интро к BID/лендлордам и к Tyl (та же группа). Шаг: заявка до 3.10. Barclays Eagle Labs — бесплатно и без счёта, но профильные акселераторы 2026 (Female/Black Founder) не для него (https://labs.uk.barclays/what-we-offer/our-programmes); Google for Startups UK — Seed–Series A, AI (https://startup.google.com/programs/accelerator/united-kingdom/) — мимо.

6. Финансирующие ESS органы (ASSG/SSMG/Crown Estate Scotland; что покупают исследования — не проверено). Оффер: спонсорское исследование «блюдо из шотландских моллюсков» в 10 заведениях, £3k, n≥300 — первый спонсорский кейс, не канал. AHDB держит команду consumer insight (https://ahdb.org.uk/retail-and-consumer-insight), бюджет не проверен; BBPA/Dairy UK — не проверено.

7. Обжарщики как покупатели данных — не проверено. Гипотеза: «индекс здоровья wholesale-аккаунтов» £150/мес обжарщику с 200+ точками. Шаг: спросить пятерых на Roasters Forum.

8. Веты через CMA. Приказ CMA выходит в сентябре 2026, требования (включая письменную процедуру жалоб) вступают в течение 3–12 месяцев, одиночным практикам дольше (https://www.gov.uk/government/news/cma-concludes-market-investigation-with-major-reforms-to-veterinary-sector; https://agiliosoftware.com/articles/cma-final-decision/). Канал — PIMS-вендоры, продающие комплаенс (Vetstoria, Agilio); аппетит не проверен. Парковать до Q2 2027: одно письмо в партнёрства Agilio — и всё.

Не входы. Starling Marketplace — 26 сервисов, вход через Open Banking API и due diligence (https://help.starlingbank.com/business/topics/account-support/what-is-marketplace/; https://developer.starlingbank.com/partner) — интеграционная экосистема, не витрина. Tide — партнёрская команда ведёт только реферальные партнёрства, продуктовые «не в её ведении» (https://www.tide.co/partners/). DBT Hospitality Support Fund: 1.09–13.10, минимум £100k, 50–60% и оплата в арриарс, цели — новые заведения, пустые помещения, обучение (https://www.gov.uk/government/news/10-million-hospitality-grant-scheme-launches-in-boost-for-independent-pubs-restaurants-and-cafes; https://startups.co.uk/news/how-to-apply-for-the-hospitality-grant-scheme/) — консорциум за три недели нереален и не по теме; схема трёхлетняя — позиционироваться с BID на следующий раунд (будет ли — не проверено).

## 4. РОВ

Накапливается: (1) банк вопросов + исходы — уникальна не тысяча вопросов, а связка «вопрос → действие владельца → результат следующей недели»; чат-админка с «сделано» и есть этот журнал; (2) бенчмарк по формату/часу/патчу — при ≥40 заведениях формата; (3) плотность патча — гость в моменте без идентичности, чего структурно не могут QR-pay/Wi-Fi/бронирования, монетизирующие идентичность; (4) «мы не спрашиваем, кто вы» как документированный метод с порогами n. Не накапливается: любая фича — ветвление, фото, языки, алерты; Tally/Jotform копируют за квартал.

Покупатели. Вилку A покупают платёжники/POS и консолидаторы: Epos Now–Yoello ~$10m, дек. 2024 (https://app.dealroom.co/news/feed/epos-now-acquires-yoello-for-10m); SumUp–Fivestars $317m, 2021 (https://techcrunch.com/2021/10/13/european-point-of-sale-provider-sumup-acquires-customer-loyalty-startup-fivestars-for-317m/); Dojo–WalkUp, янв. 2023, сумма не раскрыта (https://pitchbook.com/profiles/company/431208-55); Volaris–Zonal, февр. 2026 (https://www.restaurantonline.co.uk/Article/2026/02/04/hospitality-technology-provider-zonal-acquired-by-volaris-group/); Access Group — QikServe, Talent Funnel, SHR (https://theaccessgroup.com/company/news). Они покупают базу и удержание. Вилку B покупают данные: Black Box Intelligence–Yumpingo, апр. 2025, сумма не раскрыта, Yumpingo привлекал $11,4m (https://blackboxintelligence.com/news/black-box-intelligence-acquires-yumpingo/; https://pitchbook.com/profiles/company/228518-65); NIQ–CGA, 2022 (https://nielseniq.com/global/en/news-center/2022/nielseniq-acquires-cga-to-build-market-leading-on-premise-measurement-capabilities/); MRI–Springboard (https://ww.fashionnetwork.com/news/Footfall-tracker-springboard-acquired-by-mri-software,1445795.html); LoyalFree слился с Solomon в Vicinity — BID-tech консолидируется, это ещё один покупатель B (https://www.linkedin.com/company/loyalfree); Huq, по PitchBook, получил M&A-оффер в апр. 2025 при ~$3M выручки (https://pitchbook.com/profiles/company/175320-01; https://getlatka.com/companies/huq.io) — data-экзиты в UK скромные. DoorDash купил и SevenRooms ($1,15bn, закрыто 13.06.2025; https://www.restaurantbusinessonline.com/technology/doordash-completes-acquisition-reservations-platform-sevenrooms), и Deliveroo (£2,8bn, 2.10.2025; https://www.sec.gov/Archives/edgar/data/1792789/000179278926000013/dash-20251231.htm) — покупатель обеих вилок, но в масштабе. Поправка к брифу: Feed It Back купил в марте 2021 частный инвестор James Palmer, не Access (https://pitchbook.com/profiles/company/467103-70). Строить под B: метод-документ панели, лонгитюдные ряды по патчу, строка спонсорской выручки; под A — чистую модель org→site→touchpoint, встающую за QR на чеке любого эквайера.

## 5. ЧТО ПРЕКРАТИТЬ (12 месяцев)

- «Сайт для Google» и страница за QR как продукт.
- Все ниши, кроме кафе/ресторанов: залы, веты, care homes, стоматологии, гаражи, скалодромы, short-let, «родитель ждёт». Отели — только разговоры.
- Outreach Studio на 15–20 предложений/нед в LinkedIn (владельцев там нет): 3–5/нед только хостам и брендам.
- Рост банка вопросов (1 319 → заморозить, курировать 150) и 12 механик лид-магнитов (оставить DROP08, SKIP08).
- Demo Studio сверх 6 шаблонов, генерация из описания, экспорт JSON.
- Витрины Square/Epos Now, банковские маркетплейсы, DBT fund, Deliveroo perks.
- Фаза B целиком (роли, экспорты, Stripe self-serve, языки сверх EN+1) до 40 заведений; GoCardless вручную.
- 90 дней бесплатно → 30 дней + DD при установке. Годовой тариф и Multi-site £79 — после первых 20 платных.

Kill-критерии:
1. 30.11.2026: <10 платных заведений в одном патче или медиана <15 ответов/заведение/нед → SaaS-гипотеза закрыта; либо чисто хостовая модель, либо стоп.
2. 31.03.2027: ни одного хоста/спонсора с контрактом ≥£5k → панельная гипотеза мертва; остаётся продать банк вопросов и движок POS-игроку.
3. 30.09.2027: run-rate <£60k, retention 90 дней <75% или ≥50% установок всё ещё требуют Кира лично → сворачивать или acqui-hire.

## 6. ПЕРВЫЕ 30 ДНЕЙ

- Пт 25.09: сайт Caffè Culture пишет «регистрация закрыта» — добыть бейдж через экзибитора/на входе сегодня; напечатать 60 разборов под Upper Street/Camden Passage/Chapel Market; форма GoCardless; патч утверждён.
- 26–28.09: 30 дверей в патче, разборы в руки, 20 целей; письмо Angel BID о встрече; LinkedIn KERB.
- 29–30.09 Caffè Culture: 30 разговоров/20 номеров; Roasters Forum — вопрос про £150/мес пятерым; 3 лида сетей 2–10 точек; люди BID.
- 1–3.10: 10 установок в календаре; заявки NatWest Accelerator и Tyl Partner Marketplace; билет IHS только при ≥5 отельных лидах.
- 5–6.10 IHS (опционально, 10 разговоров).
- 6–10.10: первые установки; Фаза A минимум (touchpoint, алерты, print-kit); замер день-7.
- Пн 12.10: первые фразы понедельника; звонок каждому владельцу; журнал «сделано».
- Вт 13.10: дедлайн DBT — не подавать; отправить Angel BID одностраничник «levy-payer benefit».
- 14–17.10: вторая волна установок до 12; ответы/заведение/нед в таблицу.
- 20–24.10: встреча KERB/Seven Dials; спека ротации спонсорского слота (не код); письмо финансирующим ESS органам про £3k пилот.
- Сб 25.10: чекпойнт — ≥10 установок, ≥5 на DD, медиана ответов, активация; решение по условиям хост-пилота.

---
Ключевые поправки к брифу по итогам проверки: (1) Feed It Back куплен частным инвестором, не Access Group; (2) Seafish не заказывает потребительских исследований и сокращается — маршрут ESS→Seafish не работает, идти к финансирующим ESS органам; (3) Tyl by NatWest — единственный эквайер с прецедентом листинга сторонних hospitality-приложений; (4) регистрация на Caffè Culture по сайту закрыта — решить вопрос с бейджем сегодня; (5) DBT HSF (мин. £100k, 50–60%, в арриарс, цели не про данные) — не подавать.
