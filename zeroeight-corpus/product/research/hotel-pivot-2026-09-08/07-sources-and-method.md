# Источники, границы исследования и применение skills-hub

Дата проверки: 8 сентября 2026. Ссылки на динамические страницы отражают доступное при исследовании содержание. Маркетинговые заявления поставщика о возможностях не доказывают эффект продукта у клиента.

## 1. Материалы проекта

| Источник | Использование | Ограничение |
|---|---|---|
| [README](../../README.md), [координационный лог](../../docs/coordination-log.md) | Карта проекта и принятые ранее решения | Исторический фокус отличается от текущего запроса |
| [Требования стейкхолдера](../../docs/stakeholder-requirements-2026-07-23.md), [Venue Pack](../../docs/mvp-v0-venue-pack.md) | Роли анализа/опроса, встреча как способ продажи, автоматизация подготовки | Это требования и решения, не доказательства спроса |
| [Продуктовая деконструкция](../../docs/zeroeight-product-deconstruction.md), [разбор лендинга](../../docs/landing-index5-analysis.md), [HTML](<../../index (5).html>) | Сравнение обещаний, demo и обработчика заявок | Production-состояние не проверено; новых лидов тестом не создавали |
| [AI sales knowledge base](../../docs/ai-sales-knowledge-base.md) | Сигнал → изменение критериев → следующая итерация | Отдельные общие benchmarks не перенесены в прогноз |
| [Конкурентные механики](../competitor-mechanics.md), [предыдущее исследование ниши](../niche-and-conversion-deep-research-report.md) | История гипотез и структура экспериментов | Не считать прежние оценки доказательством hotel-рынка |
| [Hotel PDF/MD](../../test-cases/hotels/) | Все 8 страниц прочитаны; тексты и предложения сравнены | Не исходная база отзывов и не интервью |
| Сообщения пользователя | Новый фокус на отелях, нет продаж, ранняя ориентация/помощь, Mews Marketplace | Нет исторической воронки, room/guest-limit ещё не уточнён |

Звонок `zoom call.md` в репозитории отражён через существующий свод sales knowledge base; полный стенографический текст не использован как свидетельство поведения отельеров. Широкие старые research-файлы рассмотрены через карту проекта и относящиеся к текущему решению материалы; новый отчёт не заявляет повторный аудит всех их первоисточников.

## 2. Веб-источники по отелям

| ID | Источник | Поддерживаемое утверждение |
|---|---|---|
| H1 | [Seraphine official](https://www.seraphinehammersmith.co.uk/en/) | Два здания, актуальная публичная страница, ссылка на Guestline booking |
| H2 | [Seraphine rooms](https://www.seraphinehammersmith.co.uk/en/rooms/) | Типы и размеры номеров; это не общее количество |
| H3 | [Best Western brochure 2019](https://www.bestwestern.co.uk/docs/default-source/default-document-library/best-western-groups-brochure-2019e915557e8ce469abb38eff010092c40e.pdf) | Исторические 62 номера Seraphine; не считать актуальным числом без сверки |
| H4 | [Temple Lodge official](https://templelodgeclub.com/) | B&B/guesthouse, vegetarian breakfast/vegan options, новый booking system, ссылка Cloudbeds |
| H5 | [Temple Lodge booking](https://us2.cloudbeds.com/reservation/t0KNnt) | Публичный Cloudbeds booking engine, особенности отдельных комнат |
| H6 | [Second Nature Chiswick](https://www.staysecondnature.com/locations/chiswick-london) | 86 номеров и гостевые facilities |
| H7 | [Lamington Group property](https://lamingtongroup.com/projects/second-nature-chiswick) | Второй первичный источник 86 keys и принадлежности к группе |
| H8 | [Название room2 → Second Nature](https://www.staysecondnature.com/youre-in-the-right-place) | Публичное объяснение существует; опровергает широкое «ничего не объясняет» |
| H9 | [Блог о развитии room2](https://www.staysecondnature.com/blog/room2-is-evolving) | Датированная публикация 12.06.2026, не доказательство смены собственника |
| H10 | [Visit London: St Paul’s](https://www.visitlondon.com/where-to-stay/place/43304637-st-pauls-hotel?tab=ratings) | Идентификация объекта/адрес/исторический формат |
| H11 | [Отчёт Hammersmith & Fulham 2014–2015](https://www.lbhf.gov.uk/sites/default/files/section_attachments/amr_2014-2015.compressed.pdf) | Исторический объект на 35 номеров; текущий inventory требует сверки |
| H12 | [Карточка Merit Hotels](https://merithotels.co.uk/hotels/st-pauls-hotel/) | Сведения получены из индексируемого фрагмента; полная страница вернула 502, стек не подтверждён |

**Дополнительное противоречие, не использованное как окончательный room count:** поисковый индекс Visitor Accommodation Study / BPS, December 2024, показывает Seraphine по адресу 2 Cambridge Grove с 41 номером и St Paul’s с 35. Результат ведёт на подписанный временный URL файла и не даёт стабильной ссылки для воспроизводимой проверки; полный документ здесь не проверен. Поэтому 41 оставлено как сигнал расхождения для запроса управляющему, а не «исправленный факт» вместо 62. Поисковый заголовок: `Visitor Accommodation Study – BPS Report Dec 24 Final REDACTED`. Не выводить из этого документа общий размер рынка.

## 3. Системы, функции и интеграции

| ID | Источник | Использование |
|---|---|---|
| T1 | [Mews Marketplace](https://www.mews.com/en/products/marketplace) | Каталог, заявленные 1,000+ integrations/no connection fees; не цена сторонних подписок |
| T2 | [GuestRevu surveys](https://www.guestrevu.com/guest-feedback-surveys) | Pre/in/post-stay, conditional logic, уведомления |
| T3 | [Mews × GuestRevu](https://www.mews.com/en/products/marketplace/guestrevu) | Подтверждение интеграции и автоматизации survey workflow |
| T4 | [Mews × Duve](https://www.mews.com/en/products/marketplace/duve) | Гостевое web app, контент, check-in, upsells |
| T5 | [Duve connection guide](https://helpcenter.duve.com/hc/en-us/articles/7803594057629-Mews-How-to-Connect) | Реальный путь подключения существующего продукта |
| T6 | [Bookboost × Mews](https://marketplace.bookboost.io/integrations/mews) | CRM/messaging/inbox и PMS connection |
| T7 | [Mews × Revinate](https://www.mews.com/en/products/marketplace/revinate) | Marketing/surveys/CDP |
| T8 | [TrustYou](https://www.trustyou.com/) | Текущий охват категорий CXP/CDP/AI |
| T9 | [Mews survey integrations](https://help.mews.com/s/article/what-are-the-top-reputation-management-solutions) | В том числе GuestRevu/TrustYou/ReviewPro для UK/Ireland |
| T10 | [Mews guest emails](https://help.mews.com/s/article/every-email-sent-to-guests-from-mews?language=en_US) | Редактируемость и условия отправки; не гарантированный охват |
| T11 | [Mews partner journey](https://docs.mews.com/getting-started/your-journey) | Последовательность certification/pilot/publication |
| T12 | [Mews registration](https://help.mews.com/s/article/connector-api-register-your-integration-with-mews) | Partner form, Partner ID, сертификация |
| T13 | [Mews partner guidelines](https://help.mews.com/s/article/tips-for-partners-developing-against-the-connector-api) | Документирование use case/операций, планирование пилота |
| T14 | [Mews API overview](https://docs.mews.com/) | Выбор Connector API по назначению |
| T15 | [General Webhooks](https://docs.mews.com/connector-api/events/wh-general) | `ServiceOrderUpdated`, идентификаторы и чтение сущностей |
| T16 | [Webhook FAQ](https://docs.mews.com/connector-api/events/wh-faq) | Условия обработки endpoint и повторной доставки |
| T17 | [Tasks API](https://docs.mews.com/connector-api/operations/tasks) | Add/get tasks; restricted/beta close operation |
| T18 | [Cloudbeds Integration Guide](https://developers.cloudbeds.com/docs/integration-guide) | Partner/certification/limited release и тестовые аккаунты |
| T19 | [Guestline partners](https://www.guestline.com/partners/integration-partners/) | Категории интеграций |
| T20 | [Guestline developer portal](https://developers.guestline.com/) | Rezlynx APIs и onboarding |

Не использованы как прогноз vendor-обещания роста рейтинга, выручки, «AI 24/7» или response rate. Нет замера доступности/качества приложений в работающем отеле. Выбор конкретного платного инструмента требует сравнения текущего тарифа и демо под наш сценарий.

## 4. Правила гостевой коммуникации

- [Google Maps contribution policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en-GB): не стимулировать отзывы вознаграждением, не выбирать для публичного review invite только довольных и не препятствовать отрицательным.
- [ICO: B2B marketing](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/): различие corporate/individual subscribers, требования при обработке контактов и возражениях.
- [ICO: marketing and data protection](https://ico.org.uk/for-organisations/advice-for-small-organisations/direct-marketing-and-data-protection/marketing-and-data-protection-in-detail/): контекст сервисных сообщений и маркетинга.

Практическое применение в этом проекте: одинаковая возможность честного публичного отзыва, сервисная помощь без маркетингового согласия как скрытого условия, отдельная оценка рассылок с предложениями, минимальные данные и прозрачная передача команде. Полный юридический аудит деятельности/договоров в задачу не входил.

## 5. Что изучено в skills-hub и как это использовать

Проверена указанная пользователем GitHub-репа через подключённый GitHub; она приватная. Методологические файлы прочитаны из локальной копии `/Users/kirill/dev/skills-hub`. Установленные `ln-*` и `st-*` в `/Users/kirill/.codex/skills` являются ссылками на неё. `nmt-*` найдены в самой локальной копии; в просмотренном каталоге установленных симлинков их не было. Это объясняет различие между «файл есть в skills-hub» и «скилл виден в каталоге этой сессии». Установку не меняли.

**Замесин:** `nmt-chat`, `nmt-market-research`, `nmt-diagnose`, `nmt-analyze-interviews`, `nmt-craft-value-proposition`, `nmt-craft-go-to-market`, `nmt-product-requirements`. **Не приписывать Замесину:** `ln-*` — библиотека Lenny; `st-*` — отдельные системные методики. Происхождение методологии имеет значение для интерпретации Core/Small/Micro, сегментов и ценности.

Прочитаны инструкции NMT advisor и источник `nmt-agent-rules.md`, обзор market-research и назначение этапов, канон AJTBD/Next Move Theory, сегментация, руководство интервью; использованы относящиеся к задаче положения B2B, RAT и каталога механик. Прочитаны `first-b2b-customers`, `idea-validation`, `pricing-strategy`. Итог — прикладной пакет по пользовательскому заданию, а не заявление, что проведены все формальные producer-workflow, полноценный Deep research или многoагентный Why Tree.

| Этап | Скилл / метод | Что даёт | Что нужно на вход |
|---|---|---|---|
| Сейчас | NMT advisor + AJTBD canon | Разделить задачи, решения и гипотезы; определить следующий полевой шаг | Имеющиеся PDF/проект и текущая цель |
| Сейчас | Idea validation + first B2B customers | Платная ручная проверка и конкретные обязательства | Доступ к управляющему, проверяемое предложение |
| После первых интервью | `nmt-analyze-interviews` | Извлечение задач с качеством свидетельств и группировка | Заметки/транскрипты реальных покупателей, не продающие PDF |
| После появления сравнимых сегментов | `nmt-market-research` | Расширение/размер сегментов и условия выбора | Проверенные задачи, бюджеты, доступ к источникам |
| После выбора задачи | `nmt-craft-value-proposition` | Сравнить механики выполнения и границы предложения | Критерии покупателя, текущие альтернативы |
| После принятия предложения | `nmt-craft-go-to-market` | Пересобрать коммерческий язык на фактических словах покупателей | Проверенная задача и пока честно ограниченное доказательство |
| После решения о билде | `nmt-product-requirements` + BMAD | Спецификация повторяемого процесса и реализация | Описанный путь, измерения, права и edge cases |

`why-tree` изучен на предмет пригодности, но полный workflow не запускался: сейчас нет воронки и операционных данных, достаточных для доказанного причинного диагноза. `ABCDX` не применялся к несуществующей платящей базе. BMAD brainstorming рассмотрен как возможный инструмент; сейчас полезнее интервью. Вернуться к короткому брейншторму механизмов, когда есть 3–5 записей одной задачи и нельзя выбрать способ выполнения; входом должна быть задача, а не просьба «придумать ещё фич».

Основа методологии — **Иван Замесин**, [Next Move Theory](https://nextmovetheory.com/), [канон и скиллы](https://github.com/zamesin/Next-Move-Theory-Canon-and-Skills). Исходный канон указывает CC BY-NC-SA 4.0. Здесь не перепечатан канон или его коммерческий курс; практические карточки и цены — гипотезы Zero Eight, их нельзя представлять как рекомендацию автора методологии.

## 6. Проверка ограничений результата

Не проведены интервью, рассылка, доступ к аккаунтам отелей, запуск живой формы, тест production API Zero Eight, оплата, сертификация/регистрация marketplace и измерение изменения обслуживания. Они запланированы с материалами и критериями. Отчёт даёт конкретный следующий эксперимент, не выдаёт будущие результаты за уже выполненную валидацию.
