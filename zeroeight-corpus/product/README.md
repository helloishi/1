# Zero Eight (08)

AI-партнёр и операционный советник для независимого британского hospitality-бизнеса (бутик-отели, рестораны, experience-venues).

**Текущий активный фокус (Сентябрь 2026):** валидация и запуск **платного пилота на независимых и бутик-отелях Лондона** (до ~60 номеров) — решение проблемы позднего обнаружения исправимых проблем гостя во время проживания (in-stay pulse & recovery).

> **Главный источник актуального статуса и решений:** [`docs/coordination-log.md`](docs/coordination-log.md). Этот README служит структурной картой репозитория, путеводителем по материалам отельного пилота и описанием окружения.

---

## Содержание

- [Текущий фокус: Отельный пилот (Сентябрь 2026)](#текущий-фокус-отельный-пилот-сентябрь-2026)
- [Карта репозитория](#карта-репозитория)
- [Пакет отельного пилота и материалы продаж](#пакет-отельного-пилота-и-материалы-продаж)
- [Спецификации продукта и требования (Venue Pack)](#спецификации-продукта-и-требования)
- [Аналитика лендинга и база знаний по продажам](#аналитика-лендинга-и-база-знаний-по-продажам)
- [BMad Method и BMad Builder](#bmad-method-и-bmad-builder)
- [Стратегические исследования (Round 1 & 2)](#стратегические-исследования)
- [Тест-кейсы и исторические данные](#тест-кейсы-и-исторические-данные)
- [Быстрый старт для разработчиков](#быстрый-старт)

---

## Текущий фокус: Отельный пилот (Сентябрь 2026)

### Проблема и гипотеза ценности

Управляющие небольших независимых отелей в Лондоне узнают о бытовых и сервисных проблемах (шум с улицы, сбои кондиционера/отопления, напор воды, Wi-Fi, завтрак) **слишком поздно** — когда гость уже съехал и поставил оценку 1–3 звезды на Google Maps, Booking.com или TripAdvisor.

Большинство гостей не идут ругаться на ресепшен, но охотно сигнализируют через смартфон, если есть простой и ненавязчивый способ.

### Что мы проверяем на пилоте

Запуск одного чётко очерченного контура обслуживания:

1. **Полезная гостевая страница / QR в номере** (Wi-Fi, завтрак, базовые подсказки + кнопка быстрого обращения).
2. **Обращение во время проживания (In-stay request):** сигнал попадает дежурному менеджеру / ответственной смене в течение минут.
3. **Устранение до выезда:** отель решает проблему или сглаживает впечатление комплиментом *до* чекаута.
4. **Системная поправка:** еженедельный AI-разбор инцидентов даёт управляющему 1 конкретное организационное исправление.

### Цели 14-дневного спринта валидации

- 10 квалифицированных встреч с General Managers / владельцами лондонских отелей.
- Минимум 5 конкретных коммерческих предложений.
- **2 подтверждённых платных пилота** (£149 за первый 30-дневный цикл с гарантией возврата / £99/мес продление) либо документированное опровержение исходной ставки.

---

## Карта репозитория

```text
Zeroeight/
├── README.md                                  # Эта структурная карта проекта
├── index (5).html                             # Интерактивный лендинг (калькулятор потерь + демо)
├── zoom call.md                               # Транскрипт сессии по AI в продажах и управлению воронкой
│
├── docs/                                      # Продуктовая и техническая документация
│   ├── coordination-log.md                   # Главный журнал решений, статуса и очереди шагов
│   ├── stakeholder-requirements-2026-07-23.md # Требования стейкхолдера (R1–R20, закрытие на встречах)
│   ├── mvp-v0-venue-pack.md                  # Спецификация Venue Pack MVP v0 (двухконтурные опросники)
│   ├── zeroeight-product-deconstruction.md   # Деконструкция логики Zero Eight (формулы потерь, архитектура)
│   ├── landing-index5-analysis.md            # Анализ лендинга, пути клиента и калькулятора потерь
│   ├── ai-sales-knowledge-base.md            # База знаний по AI в продажах и устранению разрывов воронки
│   └── bmad-builder-guide.md                 # Руководство по модулю BMad Builder (bmb)
│
├── research/                                  # Исследования, стратегии и материалы пивота
│   ├── hotel-pivot-2026-09-08/               # ⭐️ ПОЛНЫЙ ПАКЕТ ОТЕЛЬНОГО ПИВОТА
│   │   ├── README.md                         # Индекс и руководство по отельному исследованию
│   │   ├── 01-strategy-and-roadmap.md        # Стратегия, сегменты, экономика, 14-дневный план
│   │   ├── 02-hotel-evidence-audit.md        # Доказательный аудит 4 отелей и проверка фактов
│   │   ├── 03-jtbd-map.md                    # Карта Jobs-to-be-Done (Замесин AJTBD/NMT)
│   │   ├── 04-interviews-and-pilot.md        # Сценарии интервью (EN), протокол пилота, метрики
│   │   ├── 05-systems-and-integrations.md    # Отельные PMS (Mews, Cloudbeds, Guestline), интеграции
│   │   ├── 06-offer-and-sales.md             # Скрипты встреч, отработка возражений, оффер
│   │   ├── 07-sources-and-method.md          # Методология и источники данных
│   │   ├── 08-artifact-checks.md             # Проверки целостности и пересборка артефактов
│   │   ├── offers/                           # Готовые коммерческие предложения (PDF + HTML)
│   │   │   ├── zeroeight-hotel-pilot-en.pdf  # Базовый 2-страничный оффер для небольшого отеля
│   │   │   ├── seraphine-pilot-en.pdf        # Персональный оффер: Seraphine Hammersmith
│   │   │   ├── st-pauls-pilot-en.pdf          # Персональный оффер: St Paul's Hotel Hammersmith
│   │   │   ├── temple-lodge-pilot-en.pdf     # Персональный оффер: Temple Lodge Club
│   │   │   └── second-nature-pilot-en.pdf    # Разведочный оффер: Second Nature Chiswick
│   │   └── templates/                        # CSV-журналы ведения кампании
│   │       ├── leads.csv                     # Таблица лидов и стадий
│   │       ├── interviews.csv                # Журнал кастдев-интервью
│   │       └── pilot-events.csv              # Журнал инцидентов и событий пилота
│   │
│   ├── AI SaaS For Offline SMBs.md           # Round 1: Стратегический отчёт (защитник маржи)
│   ├── AI-Native SaaS for SMB Offline...md   # Round 1: Venture research report (operational intelligence)
│   ├── compass_artifact_...md                # Round 1: Revenue recovery agent
│   ├── competitor-mechanics.md               # База продуктовых механик конкурентов
│   ├── niche-and-conversion-deep-research... # Round 2: Исследование ниши и 5 конверсионных гипотез
│   └── prompts/                              # Промпты для воспроизведения deep research
│
├── test-cases/                                # Практические кейсы и сырые данные
│   ├── hotels/                               # ⭐️ Кейсы 4 отелей Лондона (Markdown + PDF)
│   │   ├── 08-seraphine-hammersmith-w6-v5.md # Разбор Seraphine Hammersmith
│   │   ├── 08-st-pauls-hotel-hammersmith...md# Разбор St Paul's Hotel
│   │   ├── 08-temple-lodge-club-w6-v5.md     # Разбор Temple Lodge Club
│   │   ├── 08-second-nature-chiswick-w4...md # Разбор Second Nature Chiswick
│   │   └── extraction-manifest.json          # Манифест извлечения данных из PDF
│   ├── review-analyses/                      # Разборы отзывов (Tempo Golf Club, Stella's Butchery)
│   ├── guest-surveys/                        # Опросники для зала и доставки
│   ├── correspondence/                       # Шаблоны и отправленные письма владельцам
│   └── raw-data/                             # Сырые выгрузки отзывов (Google Maps CSV)
│
├── _bmad/                                     # Ядро BMad Method v6.10.0 + BMad Builder v2.1.0
├── _bmad-output/                              # Артефакты работы BMad (Forge-сессии, брейнштормы)
└── .claude/                                   # Настройки Claude Code и скиллы агентских ролей
```

---

## Пакет отельного пилота и материалы продаж

Вся отельная инициатива собрана в [`research/hotel-pivot-2026-09-08/`](research/hotel-pivot-2026-09-08/):

1. **Стратегия и Roadmap:** [`01-strategy-and-roadmap.md`](research/hotel-pivot-2026-09-08/01-strategy-and-roadmap.md) — целевые сегменты (Boutique B&B, Urban Indie Hotel, Historic/Club), ценообразование, экономика пилота и критерии перехода/отказа.
2. **Аудит 4 лондонских отелей:** [`02-hotel-evidence-audit.md`](research/hotel-pivot-2026-09-08/02-hotel-evidence-audit.md) — факт-чекинг отзывов, слабые места и индивидуальные заходы для:
   - *Seraphine Hammersmith (W6)* — шум улицы, духота, завтрак в соседней кофейне.
   - *St Paul's Hotel Hammersmith (W14)* — крутые лестницы, слышимость, температурный режим.
   - *Temple Lodge Club (W6)* — вегетарианский B&B, тишина, позднее заселение.
   - *Second Nature Chiswick (W4)* — ребрендинг из Best Western, 86 номеров.
3. **Jobs-to-be-Done (Замесин AJTBD/NMT):** [`03-jtbd-map.md`](research/hotel-pivot-2026-09-08/03-jtbd-map.md) — разбор триггеров и задач управляющего, дежурной смены и гостя.
4. **Интервью и сценарии пилота:** [`04-interviews-and-pilot.md`](research/hotel-pivot-2026-09-08/04-interviews-and-pilot.md) — англоязычные скрипты квалификации и правила фиксации событий.
5. **PMS и экосистема систем:** [`05-systems-and-integrations.md`](research/hotel-pivot-2026-09-08/05-systems-and-integrations.md) — Cloudbeds, Guestline, Mews Marketplace; стратегия интеграций (ручной контур на пилоте → API-коннекторы после платных подтверждений).
6. **Оффер и продажи:** [`06-offer-and-sales.md`](research/hotel-pivot-2026-09-08/06-offer-and-sales.md) — сценарий встречи, скрипты первого контакта, обработка возражений («у нас уже есть WhatsApp/ресепшен»).
7. **Готовые PDF-предложения:** [`research/hotel-pivot-2026-09-08/offers/`](research/hotel-pivot-2026-09-08/offers/) — двухстраничные представительские материалы для отелей.

---

## Спецификации продукта и требования

- **[`docs/stakeholder-requirements-2026-07-23.md`](docs/stakeholder-requirements-2026-07-23.md)** — Свод требований стейкхолдера:
  - Формула ядра: *«Умные опросы на основе отзывов»*.
  - Разделение контуров: зал vs доставка.
  - Продажа через встречу (отказ от цены и слова «бесплатно» в холодном письме).
  - Требование к библиотеке доказательных кейсов (Case Cards) и автоматизации конвейера.
- **[`docs/mvp-v0-venue-pack.md`](docs/mvp-v0-venue-pack.md)** — Спецификация конвейера MVP v0 «Venue Pack»: вход из URL заведения → лид-скоринг → пакет артефактов (Signal Brief, Survey Pack, персонализированные письма, черновики ответов).
- **[`docs/zeroeight-product-deconstruction.md`](docs/zeroeight-product-deconstruction.md)** — Деконструкция механики: модель влияния рейтинга на выручку, калькулятор потерь, еженедельная рекомендация владельцу.

---

## Аналитика лендинга и база знаний по продажам

- **[`docs/landing-index5-analysis.md`](docs/landing-index5-analysis.md)** — Полный технический и конверсионный разбор лендинга [`index (5).html`](index%20(5).html): калькулятор потерь, интерактивное демо опросника и дашборда, логика отправки лидов.
- **[`docs/ai-sales-knowledge-base.md`](docs/ai-sales-knowledge-base.md)** — Практическая база знаний по AI в продажах (по материалам [`zoom call.md`](zoom%20call.md)): выявление разрывов воронки между этапами квалификации и звонка, роль AI SDR и проектирование «AI Head of Sales».

---

## BMad Method и BMad Builder

Проект использует фреймворк **BMad Method v6.10.0** и модуль сборки скиллов **BMad Builder (`bmb`) v2.1.0**.

- Все агенты и скиллы версионируются в репозитории (`_bmad/`, `.claude/skills/`).
- Полное руководство по сборке скиллов и архитектуре модулей — в **[`docs/bmad-builder-guide.md`](docs/bmad-builder-guide.md)**.
- Основной рабочий язык для всех генерируемых документов проекта — **русский** (зафиксирован в `_bmad/custom/config.toml`).

---

## Стратегические исследования

Архив глубоких исследований рынка hospitality SaaS:

1. **[`research/AI SaaS For Offline SMBs.md`](research/AI%20SaaS%20For%20Offline%20SMBs.md)** — концепция AI-защитника маржи.
2. **[`research/AI-Native SaaS for SMB Offline Businesses  2026 Venture Research Report.md`](research/AI-Native%20SaaS%20for%20SMB%20Offline%20Businesses%20%202026%20Venture%20Research%20Report.md)** — венчурный меморандум по операционному AI в SMB.
3. **[`research/compass_artifact_wf-05b0f37b-74b7-4176-aee1-c794caa47c8d_text_markdown.md`](research/compass_artifact_wf-05b0f37b-74b7-4176-aee1-c794caa47c8d_text_markdown.md)** — возврат недополученной выручки (Revenue Recovery).
4. **[`research/competitor-mechanics.md`](research/competitor-mechanics.md)** — библиотека механик Ovation, ROLLER, Tattle, Boostly, Duve, GuestRevu.
5. **[`research/niche-and-conversion-deep-research-report.md`](research/niche-and-conversion-deep-research-report.md)** — исследование конверсионных воронок и ниш.

---

## Тест-кейсы и исторические данные

- **Отели (активные кейсы):** [`test-cases/hotels/`](test-cases/hotels/) — детальные 2-страничные отчеты и выжимки по 4 отелям Лондона.
- **Experience-venues & Food:**
  - **Tempo Golf Club:** [Анализ отзывов](test-cases/review-analyses/01-tempo-golf-club.md) | [Гостевой опрос](test-cases/guest-surveys/01-tempo-golf-club.md) | [Письмо владельцу](test-cases/correspondence/tempo-golf-club_follow-up-email.md).
  - **Stella's Butchery:** [Анализ отзывов](test-cases/review-analyses/02-stellas-butchery.md) | [Гостевой опрос](test-cases/guest-surveys/02-stellas-butchery.md) | [Сырой CSV отзывов](test-cases/raw-data/stellas-butchery_google-maps-reviews_2026-07-06.csv).

---

## Быстрый старт

### Клонирование и запуск

```bash
git clone https://github.com/AlexFortune30/zeroeight.git
cd zeroeight
```

### Работа с материалами

- Чтобы начать работу с отельным пилотом, откройте **[`research/hotel-pivot-2026-09-08/README.md`](research/hotel-pivot-2026-09-08/README.md)**.
- Чтобы посмотреть текущую очередь задач и статусы, откройте **[`docs/coordination-log.md`](docs/coordination-log.md)**.
- Все PDF-офферы для встреч с отелями доступны в папке **[`research/hotel-pivot-2026-09-08/offers/`](research/hotel-pivot-2026-09-08/offers/)**.
