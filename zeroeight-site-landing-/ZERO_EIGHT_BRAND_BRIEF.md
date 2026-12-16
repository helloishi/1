# Zero Eight — Brand & Design Brief
> Справочный документ для дизайна новых страниц (блог, новости, обновления)

---

## 1. Что такое Zero Eight

**Одна строка:**
Zero Eight — AI-партнёр для независимых кафе, ресторанов и баров, который собирает отзывы гостей и каждый понедельник говорит владельцу ровно одну вещь, которую нужно исправить.

**Расширенно:**
Гость сканирует QR-код, проходит 5-вопросный опрос (90 секунд). Zero Eight анализирует ответы вместе с Google-отзывами, выявляет паттерны и раз в неделю присылает один приоритетный сигнал с конкретным действием. Не отчёт — одно действие. Не дашборд — один инсайт.

**Ключевое отличие:**
Не «умная аналитика» и не «BI-платформа». Это инструмент действия, а не инструмент данных.

---

## 2. Аудитория

- Владельцы независимых заведений в UK (Лондон, Ричмонд, Кlapham и т.д.)
- Кофейни, пекарни, рестораны, бары, beauty-заведения
- 1–5 точек, нет отдела маркетинга или аналитики
- Читают информацию на ходу, нет времени на отчёты
- Болевая точка: знают что что-то не так, но не знают что именно

**Тон общения с аудиторией:**
Как умный коллега, который разбирается в теме и говорит прямо. Без корпоративного языка, без buzzwords. Конкретно и с уважением к занятости читателя.

---

## 3. Цвета

| Переменная      | Значение                        | Применение                          |
|-----------------|----------------------------------|-------------------------------------|
| `--bg`          | `#F7F4EF`                        | Основной фон (тёплый белый/кремовый)|
| `--ink`         | `#0F0E0C`                        | Основной текст и элементы           |
| `--ink-mid`     | `rgba(15,14,12,.52)`             | Подзаголовки, мета-текст            |
| `--ink-faint`   | `rgba(15,14,12,.16)`             | Разделители, плейсхолдеры           |
| `--accent`      | `#E85440`                        | Акцент (используется редко)         |
| Тёмный фон      | `#0F0E0C`                        | Final CTA секция                    |

**Принцип:** почти всё в двух цветах — кремовый фон и почти-чёрный текст. Акцент только в ключевых местах.

---

## 4. Типографика

| Роль             | Шрифт                              | Параметры                             |
|------------------|------------------------------------|---------------------------------------|
| Заголовки (serif)| `Domine` / Georgia (fallback)      | weight: 700, letter-spacing: −1px     |
| Текст (sans)     | `Inter` / -apple-system (fallback) | weight: 400/500/600                   |

**Google Fonts подключение:**
```
https://fonts.googleapis.com/css2?family=Domine:wght@700&family=Inter:ital,wght@0,400;0,500;0,600;1,400&display=swap
```

**Размеры заголовков:**
- H1 hero: `clamp(36px, 8vw, 64px)`, letter-spacing: −2px, line-height: 1.04
- H2 секции: `clamp(28px, 5vw, 40px)`, letter-spacing: −1px, line-height: 1.1
- Eyebrow (надпись над заголовком): `11px`, uppercase, letter-spacing: `1.5px`, цвет `--ink-faint`
- Body: `16px`, line-height: 1.5–1.6

---

## 5. Компоненты дизайн-системы

### 5.1 Eyebrow + Title (стандартный заголовок секции)
```
FOR INDEPENDENT CAFÉS          ← eyebrow: 11px, uppercase, --ink-faint
Right now, some of your        ← H1/H2: Domine, bold, --ink
guests are deciding not
to come back.
```

**CSS-паттерн:**
```css
.sec__eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-bottom: 10px;
}
.sec__title {
  font-family: var(--serif);
  font-size: clamp(28px, 5vw, 40px);
  font-weight: 700;
  letter-spacing: -1px;
  line-height: 1.1;
}
```

---

### 5.2 Кнопки

**Primary (тёмная таблетка):**
```css
background: #0F0E0C;
color: #F7F4EF;
border-radius: 100px;
padding: 12px 24px;
font-size: 15px; font-weight: 600;
```
Пример текста: `Start free month`, `Find out what it's costing you →`

**Ghost (прозрачная с border):**
```css
background: transparent;
border: 1px solid #0F0E0C;
border-radius: 100px;
```
Пример текста: `First month free →`, `Try it →`

**Micro (маленькая для действий):**
```css
font-size: 11px; font-weight: 600;
padding: 5px 10px;
border: 1px solid rgba(15,14,12,.16);
border-radius: 6px;
```

---

### 5.3 Cards (информационные карточки)

**Side card (annotation card):**
```css
border: 1px solid rgba(15,14,12,.16);
border-radius: 10px;
padding: 14px;
```
Структура: `h4` (13px, 600) + `p` (12px, --ink-mid, line-height 1.5)

Анимация появления:
```css
opacity: 0; transform: translateX(10px); /* скрытое состояние */
transition: all .4s ease;
/* при добавлении .show: */
opacity: 1; transform: translateX(0);
```

**Action card (горизонтальная):**
Номер `01` (serif) + заголовок + текст + пример в кавычках (курсивный стиль)

---

### 5.4 Borders & Dividers

```css
/* Тонкий разделитель секций */
border-top: 1px solid rgba(15,14,12,.16);

/* Основной тёмный border */
border: 1px solid #0F0E0C;

/* Border-radius */
--r:    16px;  /* карточки */
--r-sm: 10px;  /* маленькие элементы */
```

---

### 5.5 Proof Strip (полоса с результатами)

Горизонтальная лента из 3 результатов с разделителями:
```
4.1 → 4.5          −23% walk-aways     71% → 89%
10am queue was      Weekend sell-outs   Lunch service...
losing regulars.    were invisible...   
Coffee shop ·       Bakery ·            Restaurant ·
Clapham             East London         South London
```

**CSS**: stat крупным Domine, описание мелким Inter, venue ещё мельче --ink-faint

---

### 5.6 Timeline (история / кейс)

Вертикальная линия + маркеры:
```
✓  Week 1  — [что произошло]
✓  Week 2  — [что сделал Zero Eight]
              → [результат действия]
✓  Month 2 — [итог]
```

---

### 5.7 Chips / Tags (мелкие ярлычки)

```css
display: inline-flex;
padding: 7px 16px;
border-radius: 100px;
border: 1px solid rgba(15,14,12,.16);
font-size: 12px; font-weight: 500;
```
Примеры: `Show to your manager`, `Brief your team`, `Download QR code`

---

## 6. Структура лендинга (для референса)

```
NAV
  Logo (Domine) + CTA button

HERO
  Eyebrow: "For independent cafés, restaurants & bars"
  H1: "Right now, some of your guests are deciding not to come back."
  Sub: "You don't know who. You don't know why. Zero Eight does..."
  Buttons: [Find out what it's costing you →] [First month free →]

PROOF STRIP
  3 результата из реальных заведений

CALCULATOR
  "The cost of not knowing" — интерактивный калькулятор потерь

DEMO
  "Experience both sides of the loop" — интерактивный опрос + owner view

DASHBOARD PREVIEW
  "Everything in one place." — мокап admin панели

MID CTA
  "Ready to try it with your venue?"
  First month free. No card. No setup fee.

PROOF / CASE STUDY
  "Wolk Coffee, London. Two months in."
  Статистика + timeline

HOW IT WORKS
  3 шага: Connect → Scan → One thing to fix

ACTION LOOP
  4 формата вывода: Monday action / Team brief / Pattern alert / Monthly report

FINAL CTA
  "Do you know why your last guest won't come back?"
```

---

## 7. Tone of Voice — примеры

### Заголовки (принцип: факт, не обещание)
| ❌ Слабо                          | ✅ Как Zero Eight                              |
|----------------------------------|-----------------------------------------------|
| Improve your reviews today       | Right now, some of your guests are deciding not to come back |
| Get actionable insights          | One thing to fix. Every Monday. Before you open. |
| Data-driven hospitality platform | The data doesn't sit in a report.             |
| Increase customer retention      | Do you know why your last guest won't come back? |

### Подзаголовки (принцип: конкретика, не абстракция)
- "Not a dashboard. Not a report. One clear action."
- "Three signals. Ranked by impact. Monday 8am, before you open."
- "5 questions. Under 90 seconds. Adapts to each answer in real time."
- "Google Maps guests are different. 57% of your surveys come via Google Maps."

### CTA-кнопки (принцип: ценность, не команда)
- `Find out what it's costing you →`
- `Start free — no card needed`
- `First month free →`
- `Try it — takes 90 seconds ↓`

### Мета-текст (числа и детали)
- "8 guests · Mon–Wed 8–10am · est. £340/month in lost spend"
- "4 guests, 2 weeks"
- "43% of guests mention it"
- "w/c 12 May · 14 surveys · 3 signals · Mon 08:04"

---

## 8. Сигналы в Feed (формат)

Три типа сигналов с визуальным различием:

**01 · Fix this week** (приоритет, тёмная рамка)
```
Till queue losing morning regulars before they order     ↑ recurring
→ Move card reader to counter edge. Brief team before Thu open.
8 guests · Mon–Wed 8–10am · est. £340/month in lost spend
```

**02 · Watch** (нейтральный)
```
Oat milk sold out before noon on weekdays               4 guests, 2 weeks
→ Increase Tuesday order by 30%. Will recheck next week.
```

**03 · Protect this** (позитивный, светлый фон)
```
Morning team warmth is your strongest retention driver  43% of guests mention it
→ Name them in Friday brief. Don't change the rota.
```

---

## 9. Идея News / Blog страниц

### Концепция
Блог Zero Eight — это не корпоративные новости, а **операционные инсайты для владельцев заведений**. Каждый пост = одна конкретная вещь, которую можно применить сегодня.

### Типы материалов
| Тип               | Пример заголовка                                             |
|-------------------|--------------------------------------------------------------|
| Кейс заведения    | "How Wolk Coffee moved from 4.1 to 4.4 in 60 days"         |
| Инсайт по рынку   | "The 3-star review is the most expensive one you're ignoring"|
| Продуктовое обновление | "New: QR scan tracking by placement"                   |
| Операционный совет| "Exit QR placement gets 3× more completions than table cards"|
| Отчёт о паттернах | "What 1,200 London café guests complained about in May"     |

### Структура одной страницы поста

```
NAV (тот же что на лендинге)

HERO ПОСТА
  Eyebrow: категория — "CASE STUDY" / "PRODUCT UPDATE" / "INSIGHT"
  H1: заголовок (Domine, крупно)
  Meta: дата · время чтения · venue/контекст
  Лид-абзац (16px, --ink-mid)

BODY
  H2 (Domine) + параграфы (Inter 16px)
  Pull quotes в рамке (как side card, но шире)
  Данные / Timeline (если кейс)
  Практический вывод / "What to do with this"

BOTTOM
  Chips с тегами (Coffee shop · London · Rating · QR)
  Следующий материал →

FOOTER CTA (как mid-cta или final-cta)
```

---

### Welcome / Onboarding страница (концепция)

```
HERO
  Eyebrow: "Welcome to Zero Eight"
  H1: "Your first Monday signal arrives in 7 days."
  Sub: "Here's exactly what happens next."

STEPS (как How it Works, но персонализировано)
  ✓ Step 1 — Your QR code is ready. Download it below.
  ○ Step 2 — Place it near the exit. Guests will start scanning.
  ○ Step 3 — Your first signal arrives Monday at 8am.

YOUR QR CODE
  [QR image] + download buttons (PNG, PDF, SVG)
  "zeroeight.app/w/[venue-name]"

WHAT TO EXPECT
  Timeline (Days 1–7 / Week 2 / Month 1)

TIPS (3 карточки)
  "Exit placement gets 3× more completions"
  "Send the manager link before your first report"
  "Your first signal is usually about peak hours"
```

---

## 10. Ключевые CSS переменные для новых страниц

```css
:root {
  --bg:         #F7F4EF;    /* фон */
  --ink:        #0F0E0C;    /* текст */
  --ink-mid:    rgba(15,14,12,.52);   /* вторичный текст */
  --ink-faint:  rgba(15,14,12,.16);   /* разделители */
  --accent:     #E85440;    /* акцент */
  --serif:      'Domine', Georgia, serif;
  --sans:       'Inter', -apple-system, sans-serif;
  --r:          16px;
  --r-sm:       10px;
  --border:       1px solid #0F0E0C;
  --border-faint: 1px solid rgba(15,14,12,.16);
}
```

**Базовая сетка:**
```css
.wrap {
  max-width: 680px;  /* основной контент */
  margin: 0 auto;
  padding: 0 24px;
}
/* Широкий для специальных секций: max-width: 900px */
```

**Отступы секций:**
```css
.sec { padding: 56px 0; border-top: var(--border-faint); }
```

---

## 11. Файловая структура проекта

```
zeroeight-main/
├── index.html          ← основной лендинг (~3700 строк)
│
└── (будущее)
    ├── blog/
    │   ├── index.html  ← список постов
    │   └── [slug].html ← отдельный пост
    ├── welcome.html    ← онбординг новых клиентов
    └── shared/
        └── style.css   ← общие переменные и компоненты
```

---

## 12. Контакт / Бренд

- **URL:** zeroeight.app
- **Email:** hello@zeroeight.co
- **Тестовый клиент:** Wolk Coffee, Richmond, London
- **Название продукта:** всегда "Zero Eight" (два слова, не "Zero8")
- **Логотип:** текстовый, Domine bold 17px: `zero eight`

---

*Документ создан на основе index.html лендинга zeroeight-main · June 2026*
