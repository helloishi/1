# Пилот: 5 заведений

**Состав** (строки с `priority=pilot` в `data/real/venues-pipeline.csv`): Kaffeine, Flat White, Prufrock Coffee, Origin Coffee Roasters (Charlotte Road), Climpson & Sons (Broadway Market).
Перед визитом проверить глазами по каждому: открыто, независимое, тот ли адрес (источники в списке без дат).

## Цель пилота
Ответить на три вопроса: (1) согласится ли владелец смотреть черновик и подтверждать; (2) сколько минут это занимает; (3) сколько фактов он исправит. Это единственные показатели, которые нам нужны сейчас.

## Порядок на одно заведение
1. **Домашняя подготовка (15 мин):** открыть `collector/index.html`, внести адрес, часы с сайта, слой «other source», источник «сайт, дата».
2. **Визит (20–30 мин):** взять `collector/visit-sheet.html` (печатается, 2 страницы). Записывать только то, что видно. Аллергены и политики не угадывать. Представиться, объяснить цель, не фотографировать людей.
3. **Занести визит в форму** со слоем «our visit».
4. **Письмо владельцу с черновиком** (шаблон ниже). Прислать JSON не нужно: пересказать плоским списком «что мы знаем».
5. **Исправления** внести, поставить даты.
6. **Подпись пальцем:** `python3 -I signing/cli.py issue <slug>` выдаёт одноразовую ссылку, вы отправляете её владельцу письмом (см. `docs/SIGNING.md`). До подписи факты остаются «other source: venue told us by email, date, not yet signed». **Текст согласия сначала должен прочитать юрист.**
7. Обновить статус в CSV и записать время в минутах.

## Что решено и что осталось до первого письма
- **Решено:** пишем от имени **Zero Eight** (домен zeroeight.app, адрес отправителя `hello@zeroeight.app`: так он указан в материалах Zero Eight, подтвердите, что он ваш рабочий).
- **Осталось:** кто юридически оператор данных в политике конфиденциальности (юрлицо Zero Eight или другое).
- **Предложено, ждёт вашего согласия:** пока нет реальной подписи, публично не показываем «подтверждено владельцем»; имя подписавшего публично не показываем.
- **Не смешивать с платным предложением.** Zero Eight сейчас продаёт отельный пилот. Письмо про бесплатный гид iMPACS не должно ничего продавать, иначе владелец решит, что это воронка.

## Шаблон письма (English, заполнить скобки)
**Subject:** A free, honest page for [Venue] that AI assistants can read

Hi [Name],

I'm [Your name] from Zero Eight (zeroeight.app), where we work with independent London hospitality venues. Separately, we are building iMPACS, a free guide to independent London coffee shops, and I'd like [Venue] to be in it.

More and more people ask ChatGPT, Google or Perplexity "where can I work with a laptop near X?" and the answers about places like yours are often wrong or out of date.

Each venue gets a page with facts that **you** confirm: opening hours, seats, sockets, dietary options, access, house rules. Every fact shows who said it and when. No stars, no reviews, no paid ranking, no fee, and nothing in this email is a sales pitch.

I've prepared a draft for [Venue] from public sources and a short visit. Could I send it to you to correct? It takes about 5 minutes, and nothing is shown as "confirmed by the venue" unless you sign it off.

[Your name], Zero Eight, hello@zeroeight.app

## Что отвечать на частые вопросы
- **Сколько стоит?** Ничего. Платного ранжирования не будет.
- **Что публикуется?** Только факты, которые вы подтвердили, с датой. Остальное отмечено как неподтверждённое.
- **Можно исправить или убрать?** Да, в любой момент.
- **Что с аллергенами?** Публикуем только вашими словами и только с вашего подтверждения. Сами не угадываем.
- **Вы покажете отзывы или звёзды?** Нет.

## Что меряем
Минут на заведение; доля фактов, исправленных владельцем; согласился ли он подписать; что его смутило.
