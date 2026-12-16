# BMad Builder (bmb) — гайд и трейл исследования

> Назначение файла: чтобы следующий агент за минуты вышел на то, на что этот потратил сессию. Здесь — что такое BMad Builder в этом репозитории, как им пользоваться, точные «ручки», грабли и **карта источников** (куда лезть за авторитетным ответом, а куда не стоит). Установлен 2026-07-08 на ветке `chore/add-bmad-builder`.
>
> Состояние проекта и очередь шагов — не здесь, а в [`docs/coordination-log.md`](coordination-log.md). Карта репо — в [`README.md`](../README.md).

---

## 1. Главное за 30 секунд

- **BMad Builder — это не отдельный фреймворк, а модуль `bmb` той же BMad v6**, что уже стоит (`core` + `bmm`, v6.10.0). Ставится тем же установщиком `npx bmad-method install`, живёт в том же `_bmad/`-дереве. **Framework-vs-framework конфликта нет by design.**
- Это **мета-инструмент**: им *делают и пакуют* скиллы/агентов/модули. Это не про hospitality-продукт напрямую — это про то, как упаковать нашу логику (напр. skill v1) в переиспользуемый скилл.
- Ссылка, с которой всё началось — [`github.com/bmad-code-org/bmad-builder`](https://github.com/bmad-code-org/bmad-builder) — это **исходник внешнего модуля `bmb`** (Python), а не второй продукт. Ставить его отдельно в эту папку **не надо** — установщик уже вендорит его как модуль (`source: external`).
- Установленная версия `bmb`: **v2.1.0** (свой version-line, отдельный от 6.10.0 у `core`/`bmm`).

## 2. Пять «ручек» (скиллы, видны как `/команды`)

Все пять живут в `.claude/skills/` и в `_bmad/bmb/*/SKILL.md`. Триггеры — из их `description`.

| Скилл | Что делает | Когда звать | Для нас |
|---|---|---|---|
| [`bmad-workflow-builder`](../.claude/skills/bmad-workflow-builder/SKILL.md) | строит / правит / анализирует **воркфлоу и скиллы** | «build a workflow», «analyze skill», путь к скиллу + «edit/rebuild» | 🎯 **Главный** — сборка skill v1 |
| `bmad-agent-builder` | строит / правит **агентов** (скиллы с памятью и характером) | «Create an Agent», «Edit an Agent» | Пока нет (персоны уже есть) |
| `bmad-module-builder` | планирует / собирает / **валидирует модуль** (упаковка нескольких скиллов) | «create module», «validate module» | Позже (когда скиллов ≥2) |
| `bmad-bmb-setup` | первичная настройка билдера в проекте | «setup BMad Builder» | Разово, перед первой сборкой |
| `bmad-eval-runner` | **прогон evals скилла**, грейдинг выводов, валидация триггеров | «run evals», «benchmark a skill» | 🎯 Ложится на «harness-lite» из [skill-v1 §4.7](../_bmad-output/planning-artifacts/skill-v1-signal-context.md) |

**Куда билдер пишет результат:** `bmb` сконфигурирован на `bmad_builder_output_folder = {project-root}/skills` и отчёты в `{project-root}/skills/reports` (см. `_bmad/bmb/config.yaml`). Т.е. собранные скиллы кладутся в новую top-level папку `skills/`, **не** в `.claude/skills/`. Решение «куда финально ставить skill v1» — принять при сборке.

**Что внутри `bmad-workflow-builder`** (полезно знать, что билдер приносит батарейки): `assets/SKILL-template.md`, набор `references/scan-*.md` (leanness, determinism, orchestration, enhancement — линзы качества), `references/skill-quality-principles.md`, и `scripts/*.py` (`init_skill.py`, `quick_validate.py`, `count_tokens.py`, `prepass-*.py`), которые гоняются через `uv run`. Аргументы: `--headless`/`-H` для неинтерактива; описание для новой сборки; или путь к существующему скиллу + «analyze/edit/rebuild».

## 3. Наш рабочий поток для skill v1 (решено)

1. **`bmad-spec`** на [skill-v1-signal-context.md](../_bmad-output/planning-artifacts/skill-v1-signal-context.md) — сначала закалить брейншторм в чёткий контракт (в нём ещё открыты §7: парсер сайтов, коэффициенты весов, порог N). Билдер требует чёткости — рыхлый вход даёт рыхлый скилл.
2. **`bmad-workflow-builder`** — скормить spec, собрать скилл (механический скоринг + диф-матрица сигналов).
3. **`bmad-eval-runner`** — прогнать на живом корпусе [stellas-butchery CSV](../test-cases/raw-data/stellas-butchery_google-maps-reviews_2026-07-06.csv) (ground truth: 70 строк / 46 с текстом, звёзды бимодальны, 0×4★).
4. Позже: `website-recon` как второй скилл → `bmad-module-builder` упаковать оба в модуль. **Без publish** — продукт приватный.

## 4. Воспроизводимая установка

Как ставился модуль (неинтерактивно, версии `core`/`bmm` запинены на 6.10.0, `bmb` со stable-канала, язык принудительно Russian):

```bash
git checkout -b chore/add-bmad-builder
npx --yes bmad-method@6.10.0 install \
  --directory "$(pwd)" \
  --action update \
  --modules bmm,bmb \
  --channel stable \
  --user-name Kirill \
  --set core.communication_language=Russian \
  --set core.document_output_language=Russian \
  --yes
```

Почему так безопасно: **6.10.0 = текущий `latest`** (`npm view bmad-method dist-tags` → новее только `6.10.1-next.*` на канале `next`). На stable поднять `core`/`bmm` выше 6.10.0 нечем → version drift исключён. `bmb` — внешний модуль, тянется с его репо (в манифесте: `source: external`, `channel: stable`, запиненный `sha`).

Проверка после установки: `_bmad/_config/manifest.yaml` — `core`/`bmm` должны остаться `6.10.0` со статусом `no change`, `bmb` — добавиться. `git status` — только регенерации манифест-CSV + 3 конфига + новые `_bmad/bmb/` и 5 скиллов `.claude/skills/bmad-*`. Ни один существующий скилл не должен быть изменён/удалён.

## 5. Грабли (то, на чём легко обжечься)

1. **`--modules` — не дельта, а полный набор.** Перечисляй ВСЁ, что хочешь оставить: `--modules bmm,bmb`. `--modules bmb` **снесёт `bmm`** (всю методологию). `core` добавляется автоматически.
2. **`--yes` тихо сбрасывает язык на English.** Регенерация читает `_bmad/config.user.toml` (там English) и выкидывает русский из сгенерированного `core/config.yaml`. Уже случилось при первой установке — исправлено. **Язык теперь прибит в [`_bmad/custom/config.toml`](../_bmad/custom/config.toml)** (`[core] communication_language/document_output_language = "Russian"`) — этот файл установщик не трогает, и он переживает будущие install. При ручном re-install всё равно передавай `--set core.*_language=Russian`.
3. **Интерактивный установщик виснет в non-TTY** (Claude Code / CI). Только неинтерактивные флаги (`--yes` + всё явно).
4. **`bmb` гоняет Python через `uv run`.** Нужен `uv` (стоит, 0.10.12). Системный `python` 3.9 не помеха — `uv` тянет свой ≥3.10.
5. **Не ставь standalone python-репо отдельно в эту папку** — это исходник модуля `bmb`, он уже вендорится установщиком. Второй экземпляр рядом = ровно тот конфликт, которого избегаем.
6. **Билдер пишет в `{project-root}/skills/`**, а не в `.claude/skills/`. Не искать результат сборки не там.

## 6. Карта источников (куда лезть за фактами — и куда не стоит)

Отсортировано по авторитетности. Экономит следующему агенту раунды веб-поиска.

| Вопрос | Авторитетный источник | Замечание |
|---|---|---|
| Точные флаги установщика | `npx bmad-method@6.10.0 install --help` | **Самый надёжный.** Доки отстают/обобщают |
| Текущая vs latest версия, каналы | `npm view bmad-method dist-tags` / `... versions` | latest=6.10.0, next=6.10.1-next.* |
| Какие конфиг-ключи у модуля | `npx bmad-method install --list-options [module]` | Показывает `core`/`bmm`; внешние (`bmb`) — читать их `module.yaml` |
| **Точные имена воркфлоу/скиллов bmb** | [`_bmad/_config/skill-manifest.csv`](../_bmad/_config/skill-manifest.csv) + сами `SKILL.md` | **Ground truth локально.** Доки по bmb тонкие |
| Что установлено и версии | [`_bmad/_config/manifest.yaml`](../_bmad/_config/manifest.yaml) | source/channel/sha по каждому модулю |
| Builder = модуль или фреймворк | [docs.bmad-method.org/reference/modules](https://docs.bmad-method.org/reference/modules/) + DeepWiki `bmad-builder-module-(bmb)` | Подтверждает: `bmb` — часть v6 |
| Поведение re-install / добавление модуля | [docs.bmad-method.org/how-to/install-bmad](https://docs.bmad-method.org/how-to/install-bmad/) | Недеструктивно; «Modify Install» |
| Доки самого билдера | [bmad-builder-docs.bmad-method.org](https://bmad-builder-docs.bmad-method.org/) | Общая картина (BA/BW/CM), деталей мало |

**Мета-грабли исследования:** `WebFetch` резюмирует страницу маленькой моделью и **теряет конкретику** — имена команд, флаги, пути. Для точных фактов сразу иди в raw-файлы, `--help` и локальную интроспекцию (`_bmad/`, `.claude/skills/`), а не в пересказ доков. `llms-full.txt` полезен по флагам установщика, но по `bmb` почти пуст.
