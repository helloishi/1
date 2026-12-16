# Оплата и забытое: панель внедренцев

## 1. Оплата

### 1.1 Условия пилота противоречат сами себе
- **Где:** оплата; блок 6, FAQ 8.
- **Что противоречит:** «No card to start» + «Otherwise billing starts on day 31»: списывать нечем, «billing» — это счёт, который оплатят руками, и молчание даёт неоплаченный счёт. Условия никто не принимает (форма — «This commits you to nothing»), так что основание для счёта слабое (вопрос юристу). Не сказано, что на 91-й день; «£178.80 in total» читается как цена пилота; «end of the month you cancel» — какого?
- **Что сделать:** после звонка — письмо «Your pilot: what we agreed» (условия, DPA, даты); в ответ — «yes», юрлицо и почта для счетов. День 1 — карточки в номерах.
- **Вес:** блокер до первого пилота. **Усилие:** 2–3 часа + юрист.

**Открытое решение «пилот без автосписания».** Автосписания нет и сейчас — списывать не с чего; выбор — что делает молчание на 31-й день: счёт (opt-out) или паузу (opt-in). Явное «да» нужно в обоих случаях: к условиям в день 0 или к продолжению в день 25. За счёт: довольные, но занятые не отпадут по инерции. Против: забывших ответить придётся взыскивать — с первых референсов на вашей улице. За паузу: одно действие даёт и согласие, и мандат. Против: отпадут молчаливые плательщики. В Stripe это одна настройка: create_invoice, pause или cancel ([docs](https://docs.stripe.com/billing/subscriptions/trials/free-trials)).

### 1.2 Путь оплаты

| Когда | Что происходит |
|---|---|
| День 0 | «what we agreed» + DPA → «yes», реквизиты, кто платит поставщикам |
| День 25 | письмо из 1.3 |
| День 31 | VAT invoice; Direct Debit в дату счёта или перевод за 14 дней |
| Молчание | счёт или пауза, см. выше |
| «stop» | письмо в тот же день: счетов нет, дата закрытия опроса, ответы гостей удалим за 30 дней (DPA); QR → «This survey has closed» |
| Неоплата | +7 дней письмо, +14 звонок, +30 пауза; без процентов |

«stop» с любого адреса отеля — отмена; Reply-To автоматических писем — ваш ящик.

**Счёт:** [Legal name] Ltd trading as zeroeight, registered office, company no., England and Wales, VAT no. (без регистрации VAT не брать); номер, дата, период; юрлицо и адрес отеля, не вывеска; `zeroeight hotel pilot – monthly service, 3 Dec 2026 – 2 Jan 2027`; £149.00 + VAT 20% £29.80 = £178.80; как платить ([gov.uk](https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021)). Исправлять только credit note ([Notice 700/45](https://www.gov.uk/guidance/how-to-correct-vat-errors-and-make-adjustments-or-claims-vat-notice-70045)). Вопрос бухгалтеру: отели на 15–80 номеров почти наверняка выше порога VAT £90,000 ([gov.uk](https://www.gov.uk/register-for-vat)) и возмещают его; при обычном учёте VAT платится и с неоплаченных счетов — нужен ли cash accounting?

### 1.3 Тексты

Строка условий, блок 6:

`No card to start. Your 30 free days begin the day your room cards go in. On day 25 I'll email you the date and amount of your first invoice. To stop, reply “stop” to any email from me – no form, no call. Otherwise invoices start on day 31: £149 a month + VAT (£178.80 a month), paid in advance by Direct Debit or bank transfer. No minimum term: once you stop, no more invoices. After day 90 it carries on month to month until you stop.`

Письмо 25-го дня, тема `[Hotel name]: your free month ends on [date]`:

```
Hi [first name],
Your 30 free days end on [date]. So far: [n] guest answers, [n] weekly jobs done.
To carry on, set up the Direct Debit – two minutes: [link]. £178.80 (£149 + VAT) is collected on [date], then monthly. Prefer bank transfer? Reply “invoice”.
To stop, reply “stop”. You pay nothing, and I'll collect the room cards.
If I don't hear from you, your first invoice arrives on [date].
[Name] · [mobile]
[company line from 2.3]
```

FAQ 8 (нет способа оплаты и дня 91):

`On day 25 I'll email you the date and amount of your first invoice. Reply “stop” and you pay nothing. Otherwise it's £149 a month + VAT from day 31, by Direct Debit or bank transfer, month to month until you stop – during the pilot and after it.`

Для паузы: в строке и FAQ 8 `Otherwise` → `If you say yes,`, в конце `No reply, no invoice.`; в письме — `If I don't hear from you, everything pauses on [date].`

### 1.4 Чем принимать деньги
- **Счёт и перевод:** £0; владелец платит руками каждый месяц, вы напоминаете.
- **GoCardless, Direct Debit:** 1% + 20p, потолок £4 — £1.99 с £178.80 ([pricing](https://gocardless.com/pricing)). Владелец один раз вводит sort code и номер счёта; FreeAgent сам выставляет счёт и списывает ([FreeAgent](https://www.freeagent.com/integrations/gocardless/)). Две подписи на счёте отеля — бумажный мандат ([GoCardless](https://support.gocardless.com/hc/en-gb/articles/115002885645-Mandates-that-require-multiple-signatures)).
- **Stripe:** Bacs 1%, потолок £4 — £1.79 ([pricing](https://stripe.com/gb/pricing/local-payment-methods)); карта 1.5% + 20p — £2.88, бизнес-карта 1.9% + 20p — £3.60 (возможно, уже 2.8% — проверить); плюс Billing 0.7% — £1.25 (проверить).

Совет: FreeAgent + GoCardless; в счёте — и реквизиты для перевода.

## 2. Что ещё забыли

**2.1 Документов, на которые ссылается страница, нет.**
- **Где:** документы.
- **Чего не хватает:** Privacy, Cookies, Terms — только ссылки; ICO fee (£52 в год, £47 по Direct Debit, [ICO](https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee/)) не упомянут. «[Privacy notice]» в опросе — чей? Контролёр — отель, текста у него нет.
- **Что сделать:** privacy (включая записи у стойки), cookies, ICO fee; пакет пилота на одно «yes»: условия, DPA с субпроцессорами, уведомление для гостей от имени отеля — пишете вы.
- **Вес:** блокер до запуска; пакет — до первой карточки в номере. **Усилие:** день + юрист.

**2.2 Баннер cookies съест первый экран.**
- **Где:** блок 2, макет 1C.
- **Что противоречит:** «Аналитика — с баннером согласия», а на 375×667 баннер закроет кнопку и «nothing to cancel».
- **Что сделать:** только своя статистика без рекламных пикселей, с описанием и отказом на странице Cookies — исключение PECR без согласия ([ICO](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/)); баннер не нужен.
- **Вес:** блокер до запуска. **Усилие:** 1–2 часа.

**2.3 Письма без реквизитов.**
- **Где:** письма, счета, карточка A6.
- **Чего не хватает:** подпись — «[Name] · [mobile]»; деловые письма компании несут название, номер, место регистрации и registered office ([gov.uk](https://www.gov.uk/running-a-limited-company/signs-stationery-and-promotional-material); про e-mail — [CMS](https://cms.law/en/gbr/legal-updates/trading-disclosures-under-the-companies-act-2006-an-overview)).
- **Что сделать:** в подпись и на оборот A6: `zeroeight is a trading name of [Legal name] Ltd, registered in England and Wales, company no. [00000000]. Registered office: [full address].` Слать с [name]@zeroeight.co.uk с SPF, DKIM и DMARC, иначе PDF уйдёт в спам (проверить).
- **Вес:** блокер до первого визита. **Усилие:** час.

**2.4 Вечернее письмо и PECR.**
- **Где:** операционка.
- **Чего не хватает:** письмо продаёт пилот — это маркетинг: Ltd и LLP можно без согласия, с отказом в каждом письме; sole traders и большинству partnerships — только с согласия ([ICO](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/)), а семейные B&B часто такие.
- **Что сделать:** проверить отель в Companies House; «yes» на «Can I email it to you tonight?» записать с датой; не Ltd и владельца не было — не писать.
- **Вес:** блокер до первого визита. **Усилие:** 5 минут на отель.

**2.5 После формы — тишина.**
- **Где:** письма; hero и пилот.
- **Чего не хватает:** письма-подтверждения; PDF придёт через два дня с незнакомого адреса.
- **Что сделать:** Hero: `Thanks – I'll read your AI check myself and email the PDF from this address by [day]. – [Name], [mobile]` Пилот: `Thanks, [name]. I'll call or email by [day]. Pilot terms: [link]. – [Name], [mobile]`
- **Вес:** блокер до запуска. **Усилие:** час.

**2.6 Страховка, учёт, мелочи.**
- **Где:** операционка, шапка.
- **Чего не хватает:** public liability (визиты) и professional indemnity (владелец публикует ваш текст); employers' liability не нужна, пока вы единственный сотрудник с долей от 50 % ([HSE](https://www.hse.gov.uk/pubns/hse40.pdf)). Бухгалтерия: Mettle + FreeAgent — бесплатно ([FreeAgent](https://freeagent.com/mettle)). `Log in` в шапке при «No dashboard». Визиты: 10:30–12:00 в брифе, 11:15–12:45 в рабочем документе (до 11 — check-out).
- **Что сделать:** PL + PI (котировки, проверить), FreeAgent до первого счёта, `Log in` убрать, ходить в 11:15–12:45.
- **Вес:** важно в пилоте. **Усилие:** полдня.

## 3. Первые 90 дней: предупреждения
1. **«Да» говорит менеджер, а платит владелец** — и оспаривает счёт. → Спросить на звонке «Who pays your suppliers' invoices?» и ставить этого человека в копию письма 25-го дня.
2. **Нет доступа к кабинетам:** Google-профиль у бывшего агентства, extranet — у внешнего revenue manager. → На звонке вместе открыть Google, Booking.com и сайт; нет доступа — вернуть его первым делом.
3. **Письма похожи на фишинг:** отели атакуют письмами «от Booking.com» про плохие отзывы ([Microsoft](https://www.microsoft.com/en-us/security/blog/2025/03/13/phishing-campaign-impersonates-booking-com-delivers-a-suite-of-credential-stealing-malware/)). → Писать только после личного «да», с визитом в теме: `From [Name], who called in this morning`.
4. **Низкий сезон:** 25-й день ноябрьских пилотов — в декабре–январе; загрузка ниже (STR: январь 2018 — 66,6 %, [The Caterer](https://www.thecaterer.com/news/hotel/london-hotel-occupancy-in-january-falls-to-lowest-levels-since-2013)), владелец в отпуске. → 25-й день — визит, назначенный на звонке.
5. **QR сканируют мало, карточки пропадают.** → Раз в неделю считать сканы по отелю; на второй неделе пусто — QR к стойке и на завтрак.
