1. **Где**: «Блоки страницы», строки 9–10: макет отчёта и «Ideas and tasks» уходят в образец PDF.
**Сейчас**: «Часть отчёта, не лендинга»; в макете: «Ask them for a review on day 2», «ask quiet-room guests for a review».
**Стало**: обе фразы удалить везде, включая шаблон отчёта. Разработчику: финальный экран один для всех веток, включая alert: `Thanks for your answers. If you'd like to review us, here's our Google page.` [Leave a review]; без «Same link for every guest»; ссылку не выключать отдельно от опроса; в alert: `Sort it out with the guest. Don't mention reviews.` FAQ отелей: `Do you filter, write or pay for reviews?` — `No. Every guest sees the same Google link and writes in their own words.`
**Почему**: CMA считает вводящими в заблуждение приглашение только довольных и «решим, если не напишете плохо»; Google, Trustpilot и Tripadvisor запрещают выборочные просьбы и разные пути после опроса [1–5].
**Вес**: блокер.

2. **Где**: «Отели → Опрос, 5 вопросов» и такие же блоки других табов.
**Сейчас**: «(QR в номере, утро после первой ночи)» — и сразу `How did you sleep?`
**Стало**: первый экран: `Five quick questions from [Business name]. About a minute; every question is optional. Your answers[, with your room number,] go to the [Business name] team so they can put things right. zeroeight runs this survey for them. Please don't include health details. How we use your answers: [Privacy notice]` Не писать anonymous: комната и дата указывают на гостя.
Проверить с юристом: договор обработки (ст. 28) с каждым бизнесом; основание, если агрегаты опросов идут в Notes (тут zeroeight — контролёр); субобработчики и передача в США, если ответы разбирает API OpenAI/Anthropic.
**Почему**: ст. 13 UK GDPR — информация в момент сбора, слоями можно; с 19.06.2026 нужна процедура жалоб — описать в уведомлении [6–8].
**Вес**: блокер.

3. **Где**: «Отели → Пилот / CTA»; та же формула в CTA кафе, замене 12 и записи 1 Notes.
**Сейчас**: `First 30 days free, then £149 a month + VAT. Cancel by email.`
**Стало**: `First 30 days free. From day 31: £149 a month + VAT at 20%, £178.80 in total. Billing starts unless you cancel by email before day 31. No minimum term: email us and billing stops at the end of that month.`
Проверить с бухгалтером: есть ли регистрация по VAT (в подвале «[VAT status]»)? Если нет — `£149 a month, no VAT added.` С юристом: что с ценой после 90 дней и января; если может вырасти — `We'll give 30 days' notice of any price change.`
**Почему**: CAP 3.18 — рядом с ценой без VAT ставка или сумма; ASA — у free trial назвать автопереход, сумму и отмену; без регистрации VAT не начисляют [9–11].
**Вес**: блокер.

4. **Где**: «Салоны и клиники»: «Опрос», «From finding to action», «What lands in your inbox».
**Сейчас**: «Клиники: `Did the appointment cover what you came for?`»; «The result»; «Facials for sensitive skin»; «Gentle with sensitive skin 13 / 1»; «your site and review replies».
**Стало**:
- клиники: вопрос 1 → `How was booking and waiting?`; без «The result» и свободного текста; только QR у стойки; на первый экран: `This survey isn't checked for urgent problems. If you feel unwell after treatment, call [Clinic phone] or NHS 111.`
- `Free fringe trims between cuts. 11 of 40 clients mention it.`; `Free fringe trims 13 / 1`; `gentle hands` → `free fringe trims`.
- `Texts ready to paste — for Google, Treatwell and your site. Clinic review replies never mention treatment or confirm someone was a patient.`
Проверить с юристом: условие ст. 9 для опросов клиник (9(2)(h) или явное согласие) и DPIA до первой клиники.
**Почему**: серия визитов к физио — данные о здоровье (ICO); «sensitive skin» требует доказательств на людях (CAP 12.1); GDC 4.2.3 — ничего о пациентах в соцсетях [12–14].
**Вес**: блокер для пилота клиник; для текста таба — важно.

5. **Где**: FAQ салонов и клиник; hero и карточка AI check; колонка Why it matters.
**Сейчас → Стало**:
- «Not much, in what we've seen…» → `We don't know yet. Your free AI check lists every site ChatGPT and Claude quoted about you.`
- «Yes. The questions change…» → `Clinics come after the hotel pilot; the free AI check works for you now. Our clinic survey will ask about booking and waiting, never treatment.`
- «questions people ask» → `questions people might ask`.
- «…stop ruling you out», «The sites AI reads stop saying…» → `Your own pages then say the right thing.`
- «…can only name…», «AI can't repeat…», «AI can only repeat…», «…search for exactly this», «…late flight search for.» → `Nothing online says it yet.`
**Почему**: CAP 3.7 — нужен документ; проверок салонов и клиник, данных о запросах к ИИ и пилотов нет; «can only» неверно — ИИ берёт факты и из отзывов [15].
**Вес**: важно.

6. **Где**: «Четыре карточки шагов», примеры 1 и 3; «Проверка перед выкладкой».
**Сейчас**: «BOOKING.COM · Hanna K. · 8.0», «GOOGLE · Priya S. · 5 stars», «TRUSTPILOT · Maya R.»; «ASKED IN: ChatGPT, Claude, Gemini (soon)»; «Lift to all floors — CONFIRMED».
**Стало**: `ILLUSTRATIVE EXAMPLE · Guest review, Booking.com` — без имени, оценки, звёзд, логотипа и цветов площадки; метка внутри каждого макета, не чипом над блоком: скриншоты живут отдельно. `ASKED IN: ChatGPT, Claude`; Gemini — только в FAQ. `CONFIRMED BY YOU`.
**Почему**: отзыв с именем и оценкой читается как настоящий: CAP 3.45 допускает только явно вымышленные; знаки Trustpilot — только официальные; в Gemini мы не спрашивали; решение — owner-confirmed [16–17].
**Вес**: важно.

7. **Где**: «Салоны и клиники»: WhatsApp после визита; FAQ.
**Сейчас**: `QR at the desk, or a WhatsApp link afterwards. Every answer is read.`
**Стало**: `QR at the desk, or a WhatsApp link afterwards for clients who've agreed to messages from you.` Сообщение: `Hi, it's [Salon name]. Five quick questions about today's visit: [link]. Reply STOP to opt out.` Просьба об отзыве — только на финальном экране.
Проверить с юристом: не делает ли ссылка на отзыв такое сообщение маркетингом по PECR reg. 22? Можно ли писать на номера из Treatwell или Fresha (их условия — не проверено)?
**Почему**: для ICO мессенджеры — electronic mail; WhatsApp требует opt-in; Treatwell сама требует согласие на маркетинг для приглашений к отзыву [18–20].
**Вес**: важно.

8. **Где**: «Что передать разработчику», п. 6; формы.
**Сейчас**: «заполнить юридические плейсхолдеры … «Not affiliated with OpenAI or Anthropic»»
**Стало**: подвал:
`zeroeight is a trading name of [Legal name] Ltd, registered in England and Wales, company no. [00000000]. Registered office: [full address]. VAT no. [GB000000000]. hello@zeroeight.co.uk`
`Privacy · Cookies · Terms`
`Not affiliated with or endorsed by OpenAI, Anthropic, Google, Tripadvisor, Booking.com, Trustpilot, Treatwell or Fresha.`
Под формами: `We use these details to send your AI check or reply about the pilot. Privacy notice: [link]`. Предложение пилота письмом — только отметившим чекбокс. Аналитика — с баннером, если не подходит исключение DUAA для статистики (дату вступления не проверил).
**Почему**: Companies Act — имя, номер, место регистрации и адрес офиса; по адресу не понять, ИП это или Ltd, — нужен opt-in (ICO); Google уже назван как площадка; чужой знак — без намёка на партнёрство [21–23].
**Вес**: важно.

9. **Где**: «Страница новостей проекта»: запись 3 и кейс «до / после».
**Сейчас**: «сколько из 20 с ошибкой факта».
**Стало**: `Method: 12 questions to ChatGPT and Claude [app or API], two runs each, 6–7 Oct 2026. “Wrong” means the answer contradicts the hotel's own website that day. No hotel is named or described.` Кейс: `One hotel, with its written permission. AI answers vary between runs; we can't say what caused the change.`
**Почему**: Notes со ссылкой на заявку — реклама в ремите ASA; «ошибке» нужен эталон (CAP 3.7); один кейс без оговорки читается как типичный [24].
**Вес**: важно.

10. **Где**: «Магазины и бренды», вводный абзац.
**Сейчас**: «ссылка после доставки или QR на карточке в пакете».
**Стало**: ссылка всем заказам через 7 дней после отправки, не по статусу «доставлено»; QR — дополнительно.
**Почему**: потерянная посылка приглашения не получит; Trustpilot запрещает приглашать только на этапе, до которого доходят довольные [4].
**Вес**: важно.

**Предложения, меняют решённое**
- Метку `Illustrative example` расширить до `Illustrative example: made-up business and numbers`: «illustrative» читается и как «типичный результат».
- Пилот без автосписания: на 25-й день спрашиваем `Carry on at £149 a month + VAT?`; нет ответа — нет оплаты.

**Источники.** Ни одна страница не открылась (прокси сессии отвечает 403); содержание сверено только по поисковой выдаче с этих доменов — формально всё «не проверено».
[1] https://assets.publishing.service.gov.uk/media/67eeb64fe9c76fa33048c790/CMA208_-_Fake_reviews_guidance.pdf [2] https://www.legislation.gov.uk/ukpga/2024/13/schedule/20 [3] https://support.google.com/contributionpolicy/answer/7400114 [4] https://corporate.trustpilot.com/legal/for-businesses/guidelines-for-businesses/jun-2026 [5] https://www.tripadvisor.co.uk/Trust-lvBd3L1aU38Y.html [6] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-methods-can-we-use-to-provide-privacy-information/ [7] https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/new-data-protection-complaints-law-now-in-force/ [8] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-does-it-mean-if-you-are-a-processor/ [9] https://www.asa.org.uk/advice-online/compulsory-costs-and-charges-vat.html [10] https://www.asa.org.uk/advice-online/promotional-marketing-subscription-traps.html [11] https://www.gov.uk/register-for-vat [12] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/ [13] https://www.asa.org.uk/advice-online/substantiation-for-health-beauty-and-slimming-claims.html [14] https://standards.gdc-uk.org/pages/principle4/principle4 [15] https://www.asa.org.uk/type/non_broadcast/code_section/03.html [16] https://www.asa.org.uk/advice-online/testimonials-and-endorsements.html [17] https://legal.trustpilot.com/for-businesses/legal-brand-guidelines [18] https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/key-concepts-for-direct-marketing-using-electronic-mail/ [19] https://business.whatsapp.com/policy [20] https://partnercare.treatwell.com/s/article/How-do-I-send-review-requests?language=en_GB [21] https://www.gov.uk/running-a-limited-company/signs-stationery-and-promotional-material [22] https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ [23] https://www.legislation.gov.uk/ukpga/1994/26/section/11 [24] https://www.asa.org.uk/advice-online/remit-own-websites.html
