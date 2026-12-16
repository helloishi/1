1. **Где**: «Блоки страницы», строки 9–10; «Что передать разработчику», п. 1.
**Сейчас**: «Ideas and tasks this month | Убрать с главной | Часть отчёта, не лендинга». В этом макете (скриншоты 20–21): «Guests who mention quiet leave 5-star reviews twice as often. Ask them for a review on day 2» и «ask quiet-room guests for a review».
**Стало**: обе строки удалить с лендинга, из образца PDF и шаблона отчёта; отчёт никогда не советует просить отзыв у части гостей. Разработчику: последний экран одинаков во всех ветках, включая alert: `Thanks for your answers. If you'd like to review us, here's our Google page.` [Leave a review] (магазины: `on Google or Trustpilot`); «Same link for every guest» гостю не показывать; ссылку нельзя выключить отдельно от опроса; в alert команде: `Sort it out with the guest. Don't mention reviews.` FAQ отелей: `Do you filter, write or pay for reviews?` — `No. After the survey every guest sees the same Google link, whatever they answered, and writes in their own words. An unhappy answer also goes to reception as an alert.`
**Почему**: CMA относит к запрещённой подаче отзывов приглашение только довольных и решение проблемы в обмен на отказ от плохого отзыва; Google и Trustpilot запрещают выборочные просьбы, Tripadvisor требует одинаковых путей после опроса [1–5].
**Вес**: блокер.

2. **Где**: «Отели → Опрос, 5 вопросов» и такие же блоки в трёх других разделах.
**Сейчас**: «Опрос, 5 вопросов (QR в номере, утро после первой ночи)» — первого экрана нет, сразу `How did you sleep?`
**Стало**: первый экран:
`Five quick questions from [Business name]. About a minute, and every question is optional. Your answers[, with your room number,] go to the [Business name] team so they can put things right. zeroeight runs this survey for them. Please don't include health details. How your answers are used: [Privacy notice]`
Во втором слое: контролёр (бизнес) и его контакт, zeroeight — обработчик, цель, основание, срок хранения, субобработчики, права, как пожаловаться бизнесу и в ICO. Слово anonymous не писать: номер комнаты и дата указывают на гостя. На странице опроса — без необязательных cookies.
Проверить с юристом: (а) договор обработки по ст. 28 с каждым бизнесом; (б) если агрегаты опросов идут в Notes — для этого zeroeight контролёр, нужно основание и строка в уведомлении; (в) если ответы уходят в API OpenAI/Anthropic для тем — это субобработчики и передача в США.
**Почему**: ст. 13 UK GDPR — информация в момент сбора, ICO допускает слои; с 19 июня 2026 обязательна процедура жалоб [6–8].
**Вес**: блокер.

3. **Где**: «Отели → Пилот / CTA»; та же формула в CTA кафе, «Правила текста» (замена 12), Notes (запись 1).
**Сейчас**: `10 independent London hotels, 15–80 rooms, 90 days. First 30 days free, then £149 a month + VAT. Cancel by email.`
**Стало**: `Pilot: 10 independent London hotels, 15–80 rooms, 90 days. First 30 days free. From day 31: £149 a month + VAT at 20%, £178.80 in total. Billing starts automatically unless you cancel by email before day 31. No minimum term: email us to cancel and billing stops at the end of that month.`
Проверить с юристом и бухгалтером: (а) есть ли регистрация по VAT — в подвале плейсхолдер «[VAT status]»; если нет: `£149 a month. We're not VAT-registered, so no VAT is added.`; (б) что после 90 дней и после января: цена держится или `We'll give 30 days' notice of any price change.`
**Почему**: CAP 3.18 требует рядом с ценой без VAT ставку или сумму VAT; ASA по free trials — сказать про автопереход на оплату, сумму и как отменить; без регистрации VAT начислять нельзя [9–11].
**Вес**: блокер.

4. **Где**: «Салоны и клиники» — «Опрос», «From finding to action», «What lands in your inbox».
**Сейчас**: «Клиники: `Did the appointment cover what you came for?`»; «The result / The person / The place / The price»; «Facials for sensitive skin. 11 of 40 clients mention it.»; «Gentle with sensitive skin 13 / 1»; «Texts ready to paste — for Google, Treatwell, your site and review replies.»
**Стало**:
- клиники: вопрос 1 → `How was booking and waiting?`; в вопросе 3 без «The result»; свободный текст убрать; только QR у стойки, без WhatsApp; на первый экран: `This survey isn't checked for urgent problems. If you feel unwell after treatment, call [Clinic phone] or NHS 111.`
- `Free fringe trims between cuts. 11 of 40 clients mention it.`; `Free fringe trims 13 / 1`; в Hidden strengths `gentle hands` → `free fringe trims`.
- `Texts ready to paste — for Google, Treatwell and your site. Clinic review replies never mention treatment or confirm someone was a patient.`
Проверить с юристом: какое условие ст. 9 для опросов клиник (9(2)(h) с DPA 2018 Sch 1 п. 2 или явное согласие) и нужна ли DPIA до первой клиники.
**Почему**: серия визитов к физио — данные о здоровье (ICO), а сообщение от клиники связывает человека с лечением; «для чувствительной кожи» требует доказательств на людях, отзывы ими не считаются (CAP 12.1); GDC 4.2.3 — никаких сведений о пациентах в соцсетях [12–14].
**Вес**: блокер для пилота клиник; для текста таба — важно.

5. **Где**: «Салоны и клиники → FAQ»; карточка AI check и FAQ отелей; hero в «Правилах текста».
**Сейчас → Стало**:
- «Not much, in what we've seen. ChatGPT and Claude mostly quote Google, Treatwell, review sites and your own website.» → `We don't know yet for salons. Your free AI check lists every site ChatGPT and Claude quoted about you, so you'll see if Instagram is one.`
- «Yes. The questions change: …» → `Clinics come after the hotel pilot. The free AI check works for you now, with questions like “physio near Richmond for a running injury”. Our clinic survey will ask about booking and waiting, never about treatment.`
- «12 questions people ask about hotels near you», «the questions people ask about places like yours» → `12 questions a guest might ask about hotels near you`, `questions people might ask about places like yours`.
- «About ten minutes a week.» → `We size each Monday job to take about ten minutes.`
- «Every answer is read.» → удалить.
**Почему**: CAP 3.7 — нужен документ; проверок салонов и клиник, данных о реальных запросах к ИИ и пилотов ещё нет [15].
**Вес**: важно.

6. **Где**: «From finding to action», колонка Why it matters, все табы.
**Сейчас → Стало**:
- «The sites AI reads stop saying it.» → `Your own listings say the right thing.`; «The sites AI reads stop saying you're shut.» → `Your own listings say you're open Mondays.`
- «People without a referral stop ruling you out.» → `Your own pages say you take self-referrals.`
- «People who want to try first stop ruling you out.» → `Your own pages say there's a shop.`
- ««Open late» answers can only name salons that say so.», «AI can't repeat what nobody has written down.», ««Wide fit» answers can only name brands that say so.», «AI can only repeat a returns rule it has seen.», «Parents on Northcote Road search for exactly this.», «What guests with a late flight search for.» → `Nothing online says it yet.`
**Почему**: это прогноз поведения ИИ и людей, то есть обещание; «can only» неверно — ИИ берёт факты и из отзывов (CAP 3.7).
**Вес**: важно.

7. **Где**: «Четыре карточки шагов», пример 3 и пример 1 во всех табах.
**Сейчас**: «BOOKING.COM · Hanna K. · 8.0», «GOOGLE · Priya S. · 5 stars», «TREATWELL · Priya K.», «TRUSTPILOT · Maya R.»; «ASKED IN: ChatGPT, Claude, Gemini (soon)».
**Стало**: шапка `ILLUSTRATIVE EXAMPLE · Guest review, Booking.com` — без имени, оценки, звёзд, логотипа и цветов площадки; метка внутри каждого макета (отзыв, ответ ИИ, паспорт), а не одним чипом над блоком: скриншоты живут отдельно. `ASKED IN: ChatGPT, Claude`; в «Проверке перед выкладкой» — «Gemini только в FAQ: Gemini next».
**Почему**: выдуманный отзыв с именем и оценкой похож на настоящий: CAP 3.45 допускает только явно вымышленные, оговорка должна стоять рядом; логотип и звёзды Trustpilot — только официальные и с реальными данными; в Gemini мы не спрашивали [16–17].
**Вес**: важно.

8. **Где**: «Салоны и клиники»: «ссылка в WhatsApp после визита»; FAQ «or a WhatsApp link afterwards».
**Стало**: сообщение: `Hi, it's [Salon name]. Five quick questions about today's visit: [link]. Reply STOP and we won't message you again.` Только клиентам, согласившимся на сообщения салона в WhatsApp; просьба об отзыве — только на последнем экране опроса. FAQ: `Some will, some won't. Five taps, no app, no login. QR at the desk, or a WhatsApp link afterwards for clients who've agreed to messages from you.`
Проверить с юристом: (а) делает ли ссылка на отзыв на финальном экране такое сообщение direct marketing по PECR reg. 22; (б) можно ли писать клиентам, чьи номера пришли из Treatwell или Fresha (условия партнёров — не проверено).
**Почему**: ICO относит сообщения в мессенджерах к electronic mail; WhatsApp требует opt-in; Treatwell для приглашений к отзыву по прямым записям сама требует согласие на маркетинг [18–20].
**Вес**: важно.

9. **Где**: «Что передать разработчику», п. 6 и формы (п. 2, 5).
**Сейчас**: «заполнить юридические плейсхолдеры … «Not affiliated with OpenAI or Anthropic»»
**Стало**: подвал:
`zeroeight is a trading name of [Legal name] Ltd, registered in England and Wales, company no. [00000000]. Registered office: [full address]. VAT no. [GB000000000]. hello@zeroeight.co.uk`
`Privacy · Cookies · Terms`
`Not affiliated with or endorsed by OpenAI, Anthropic, Google, Tripadvisor, Booking.com, Trustpilot, Treatwell or Fresha.`
Под формами: `We use these details to send your AI check or reply about the pilot. Privacy notice: [link]`. Чекбокс рассылки оставить пустым; письма с предложением пилота — только отметившим. Аналитика без согласия — только если подходит новое исключение DUAA для статистики (дату вступления не проверил); иначе баннер.
**Почему**: Companies Act — имя, номер, место регистрации и адрес офиса на сайте; по адресу не понять, ИП это или Ltd, значит нужен opt-in (ICO); Google назван уже сейчас как площадка отзывов; ссылка на чужой знак допустима, пока не намекает на партнёрство (TMA s.11(2)(c)) [21–23].
**Вес**: важно.

10. **Где**: «Страница новостей проекта» — «Формат», запись 3, кейс «до / после».
**Сейчас**: «Цифры только настоящие, с методом в одной строке («20 snapshots run by hand, 6–7 Oct 2026»)»; «сколько из 20 с ошибкой факта».
**Стало**: `Method: 12 questions to ChatGPT and Claude [app or API, model], two runs each, 6–7 Oct 2026. “Wrong” means the answer contradicts the hotel's own website on that day. Answers change between runs. No hotel is named or described.` Для кейса: `One hotel, shared with its written permission. AI answers change between runs; we can't say what caused the change.`
**Почему**: Notes со ссылкой на заявку — реклама в ремите ASA, «ошибке» нужен эталон (CAP 3.7); один кейс без оговорки читается как типичный результат [24].
**Вес**: важно.

11. **Где**: «Магазины и бренды»: «Момент опроса — ссылка после доставки или QR на карточке в пакете».
**Стало**: ссылка уходит всем заказам в один день после отправки (например, на 7-й), а не по статусу «доставлено»; QR в пакете — дополнительно.
**Почему**: потерянную посылку карточка не найдёт, а Trustpilot запрещает приглашать только на этапе, до которого доходят довольные [4].
**Вес**: важно.

12. **Где**: примеры «Your business passport», все табы.
**Сейчас**: «Lift to all floors — CONFIRMED»
**Стало**: `CONFIRMED BY YOU`
**Почему**: решение — owner-confirmed; голое CONFIRMED читается как наша проверка.
**Вес**: шлифовка.

**Предложения, меняют решённое**
- Метку `Illustrative example` расширить до `Illustrative example: made-up business and numbers`: «illustrative» читается и как «типичный результат».
- Пилот без автосписания: на 25-й день спрашиваем `Carry on at £149 a month + VAT?`; нет ответа — нет оплаты, «cancel by email» нужен только после перехода на оплату.

**Источники.** Ни одна страница не открылась: сеть сессии отвечает 403 на эти домены. Содержание сверено только по поисковой выдаче с самих доменов, поэтому формально всё — «не проверено»; открыть перед публикацией.
[1] CMA208: https://assets.publishing.service.gov.uk/media/67eeb64fe9c76fa33048c790/CMA208_-_Fake_reviews_guidance.pdf · [2] DMCC Sch 20: https://www.legislation.gov.uk/ukpga/2024/13/schedule/20 · [3] Google: https://support.google.com/contributionpolicy/answer/7400114 · [4] Trustpilot: https://corporate.trustpilot.com/legal/for-businesses/guidelines-for-businesses/jun-2026 · [5] Tripadvisor: https://www.tripadvisor.co.uk/Trust-lvBd3L1aU38Y.html · [6] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-methods-can-we-use-to-provide-privacy-information/ · [7] https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/new-data-protection-complaints-law-now-in-force/ · [8] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-does-it-mean-if-you-are-a-processor/ · [9] https://www.asa.org.uk/advice-online/compulsory-costs-and-charges-vat.html · [10] https://www.asa.org.uk/advice-online/promotional-marketing-subscription-traps.html · [11] https://www.gov.uk/register-for-vat · [12] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/what-is-special-category-data/ · [13] https://www.asa.org.uk/advice-online/substantiation-for-health-beauty-and-slimming-claims.html · [14] https://standards.gdc-uk.org/pages/principle4/principle4 · [15] https://www.asa.org.uk/type/non_broadcast/code_section/03.html · [16] https://www.asa.org.uk/advice-online/testimonials-and-endorsements.html · [17] https://legal.trustpilot.com/for-businesses/legal-brand-guidelines · [18] https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/key-concepts-for-direct-marketing-using-electronic-mail/ · [19] https://business.whatsapp.com/policy · [20] https://partnercare.treatwell.com/s/article/How-do-I-send-review-requests?language=en_GB · [21] https://www.gov.uk/running-a-limited-company/signs-stationery-and-promotional-material · [22] https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ · [23] https://www.legislation.gov.uk/ukpga/1994/26/section/11 · [24] https://www.asa.org.uk/advice-online/remit-own-websites.html
