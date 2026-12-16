# zeroeight.app/start — версия 7.8.1, дизайн сайта (05.12.2026)

- `site/` — исходники страниц (index, news, notes, surveys, staff-surveys, css, js, fonts)
- `tools/` — сборщик, тесты, патчи и тексты
- `zeroeight_история-версий.txt` — что менялось в каждой версии

Старая папка `start/` в корне репозитория не менялась.

## Собрать однофайловые страницы

```sh
python3 tools/bundle.py site tools/build/start
```

## Посмотреть и проверить (нужен Google Chrome)

```sh
cd tools && npm install
node host.mjs build 8840     # http://127.0.0.1:8840/start/
node smoke.mjs               # в другом окне терминала
```

Патчи в `tools/patches/` уже применены к `site/`. Это история правок, повторно запускать их не нужно. Часть из них написана под локальную папку `~/dev/zeroeight-qa`.

Образцы новостей для проверки страницы новостей: `tools/fixtures/` (это не настоящие новости). Локальный сервер отдаёт их по адресу `http://127.0.0.1:8840/start/news?api=1`.
