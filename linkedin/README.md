# LinkedIn — Zero Eight

Материалы для LinkedIn. Публикуем английские версии; `-ru` — для правок.

| Папка / файл | Что это |
|---|---|
| `plan.md` | 10 тем наперёд и заметка о том, что ценнее публиковать |
| `article/` | пост «questions from gaps» — 1000 знаков, EN + RU |
| `posts/worth-answering-*` | пост «nobody answers question seven», короткая и длинная версии |
| `chart/` | график в духе FT к этому посту; `draw.js` → `chart.svg/html`, `render.js` → `chart.png` |

## Что лежит отдельно

Эта ветка была восстановлена после пересоздания контейнера. Более ранние материалы —
карусель, слайды, PDF, схема в стиле сервисного листа (`schematic/`), длинная версия
статьи — не попали в историю GitHub и сохранились в git-bundle `linkedin-branch.bundle`,
отправленном в чат. Чтобы вернуть их в ветку:

```
git fetch /path/to/linkedin-branch.bundle claude/linkedin-survey-post-2fsx6p:restored
git checkout restored -- linkedin/
```
