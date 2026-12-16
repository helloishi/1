# ТЗ: админка air-admin, первое MVP

Oct 12, 2026 · @Ki

Первая версия фронта в /ai-connect по контракту zeroeight-api-air-v1-contract-1.0.0: человек вводит название отеля, отмечает параметры галочками, система задаёт вопросы LLM и показывает первые результаты.

## Цель и рамки MVP

**Цель.** Дать владельцу независимого лондонского отеля первый ответ на вопрос: называют ли его отель AI-ассистенты, когда гости задают им обычные вопросы. Путь от ссылки с токеном до первых результатов занимает не больше 10 минут и не требует обучения.

**Пользовательская история, которую закрывает MVP.**

1. Человек открывает ссылку вида `/ai-connect/authorized?token=<JWT>` и попадает во фронт air-admin.
2. Видит поле "Hotel name". Вводит название. Если такого отеля нет, он создаётся.
3. Отмечает чекбоксы по категориям: что есть в отеле.
4. Нажимает одну кнопку. Бэкенд подбирает вопросы, опрашивает LLM, сохраняет ответы, извлекает упоминания.
5. Человек видит простой список: по каждому вопросу назван ли отель в ответе каждой модели.

### Что входит

- Пять экранов внутри `/ai-connect/`: старт со списком отелей, ввод названия, чекбоксы, прогресс, результаты, плюс экран "Sign in required".
- Хранение JWT в cookie и подстановка его во все запросы к `/api/air/v1/`.
- Выход через нативную форму на `/users/sign_out`.
- Фоновый конвейер на бэкенде: подбор вопросов, опрос LLM, извлечение упоминаний, статус запуска.
- Шесть дополнений к API контракта, описаны в разделе «Данные и API».
- Четыре небольшие миграции: таблица `air_runs`, колонки `air_run_id`, `title_normalized`, `category`.

### Что не входит

- Регистрация и формы логина во фронте. Аккаунт создаётся в zeroeight.
- Графики, проценты, дашборды, сравнение с соседями, фикс-лист с рекомендациями.
- Выбор моделей, района, сегментов, количества вопросов. Всё решает бэкенд.
- Редактирование и удаление отеля, экспорт, печать, переводы, тёмная тема.
- Хранение чего-либо на фронте кроме JWT в cookie.

### Принципы интерфейса

- Один экран решает одну задачу. На экране одна главная кнопка высотой не меньше 48 px, прижатая к низу.
- Одна колонка, максимум 640 px по центру на десктопе, без горизонтального скролла.
- Тексты на английском, короткие, без слов prompt, LLM, place. Для человека есть "hotel", "question", "answer", "AI assistant".
- Любая ошибка показывается текстом на экране с кнопкой повтора. Модальных окон и тостов нет.
- Текущий шаг всегда восстанавливается из данных бэкенда по URL после перезагрузки страницы.

## Вход и ограничения контракта

**Где живёт фронт.** Весь фронт air-admin лежит в папке /ai-connect/. Ему разрешены только запросы, начинающиеся с /api/air/v1/ и /ai-connect/. Перехватывать, менять или читать любые другие запросы запрещено.

**Вход.** Пользователь приходит по ссылке /ai-connect/authorized?token=\<JWT>. Фронт берёт токен из адреса, кладёт в cookie и сразу убирает его из адресной строки заменой истории на /ai-connect/. Форм логина и регистрации во фронте нет.

**Как используется токен.** Каждый запрос к /api/air/v1/ идёт с заголовком Authorization: Bearer \<JWT>. Если токена нет или сервер ответил 401, фронт показывает одну строку со ссылкой /users/sign\_in и больше ничего. Срок токена задаёт сервер, фронт его не продлевает.

**Выход.** Кнопка Sign out это обычная форма POST на /users/sign\_out со скрытым полем \_method=delete. После ответа фронт удаляет cookie с токеном.

**Хранение.** Фронт не хранит ничего, кроме JWT в cookie: ни в localStorage, ни в sessionStorage, ни в других cookie. Всё состояние экранов живёт в памяти страницы и перезапрашивается с сервера при обновлении. Рекомендуемые атрибуты cookie: Secure, SameSite=Lax, Path=/, срок равен сроку токена. Без HttpOnly, потому что токен читает скрипт фронта для заголовка.

**Коды ответов.** 2xx успех, 3xx перенаправление, 4xx ошибка клиента, 5xx ошибка сервера. Фронт различает три случая: 401 ссылка на вход, 422 текст ошибки рядом с полем, остальное общее сообщение с кнопкой Retry.

### Детали для разработчика

**Как выдаётся ссылка с токеном.** Пользователь входит в zeroeight через Devise. После входа, или по кнопке "AI check" в основной админке, бэкенд формирует JWT и делает редирект на `/ai-connect/authorized?token=<JWT>`. JWT подписан HS256 ключом `air_jwt_secret` из credentials. Claims: `sub` это id пользователя, `company_id`, `iat`, `exp`. Срок жизни 24 часа, в payload больше ничего. Бэкенд фильтрует `token` и `authorization` в `filter_parameters`, чтобы JWT не попадал в логи.

**Вход по ссылке, шаг за шагом.**

1. Фронт загружается по `/ai-connect/authorized?token=...` и читает параметр `token`.
2. Параметра нет или строка не похожа на JWT, то есть не три непустые части через точку: показать "Sign in required". Cookie не писать.
3. Разобрать payload base64 без проверки подписи, взять `exp`. Если `exp` в прошлом: "Sign in required".
4. Записать cookie `air_jwt` со значением токена как есть. Атрибуты: `Path=/ai-connect; Secure; SameSite=Lax; Max-Age` равен `exp` минус текущее время, если `exp` не читается, 24 часа. Новый токен в адресе всегда перезаписывает старую cookie.
5. Сразу заменить адрес на `/ai-connect/` через `history.replaceState`, чтобы токен не остался в истории, закладках и Referer.
6. Сделать проверочный запрос `GET /api/air/v1/places`. Ответ 200: токен рабочий, список отелей уже на руках, показать старт. Ответ 401: стереть cookie, показать "Sign in required". Другой код: "Something went wrong" с кнопкой "Try again".

**Повторный заход.** Фронт читает cookie `air_jwt` перед каждым запросом. Нет cookie: "Sign in required". На любой ответ 401 или 403: стереть cookie, показать "Your session has expired" со ссылкой `/users/sign_in`. Повторов и refresh токена нет. Бэкенд на `/api/air/v1` проверяет подпись, `exp` и существование пользователя, контроллеры наследуют `ActionController::API`, сессию Devise не читают, поэтому CSRF на API невозможен.

**Выход.** Ссылка "Sign out" в правом верхнем углу каждого экрана кроме "Sign in required". Это нативная форма: `action="/users/sign_out"`, `method="post"`, скрытые поля `_method=delete` и `authenticity_token` из meta тега `csrf-token`, который layout `/ai-connect` отдаёт в HTML. Порядок: сначала фронт стирает cookie через `Max-Age=0` с тем же `Path`, потом форма отправляется нативно. В `Users::SessionsController` добавить `skip_forgery_protection only: :destroy`, чтобы человек без живой сессии Devise не увидел страницу 422.

| Состояние сессии | Признак | Что показываем |
| --- | --- | --- |
| no\_token | нет cookie и нет параметра token | "Sign in required" |
| token\_in\_url | есть параметр token | пишем cookie, чистим адрес, проверяем GET /places |
| active | есть cookie, последний ответ не 401 | мастер |
| expired | ответ 401 | cookie стёрта, "Your session has expired" |
| signed\_out | нажат "Sign out" | cookie стёрта, браузер ушёл на /users/sign\_out |

## Сценарий пользователя по экранам

### Карта маршрутов

| Маршрут | Экран |
| --- | --- |
| `/ai-connect/authorized?token=...` | переход, своего экрана нет |
| `/ai-connect/` | старт: список отелей или сразу ввод названия |
| `/ai-connect/hotels/new` | "Which hotel are we checking?" |
| `/ai-connect/hotels/:place_id/offers` | "What does your hotel offer?" |
| `/ai-connect/hotels/:place_id/run` | прогресс проверки |
| `/ai-connect/hotels/:place_id/results` | "Your results" |

**Восстановление шага.** При открытии любого `/ai-connect/hotels/:place_id/...` фронт делает `GET /api/air/v1/places/:id` и читает поле `latest_run`. 404: экран "Hotel not found" со ссылкой на старт. `latest_run` null и offerings пусто: открыть offers. `latest_run.status` queued или running: открыть run. done: открыть results. failed: открыть run с текстом ошибки и кнопкой "Run again". Это единственная логика маршрутизации.

**Общая шапка.** Слева текст "AI check", справа форма "Sign out". На экранах глубже старта перед "Sign out" ссылка "Back to start". Шапки нет только на "Sign in required".

### Экран "Sign in required"

- Заголовок "You are not signed in". Текст "Your access link is missing or has expired. Please sign in to get a new one". Ссылка-кнопка "Sign in" на `/users/sign_in`.
- Одно состояние. Причина попадания в тексте не различается. Cookie на этом экране гарантированно стёрта.

### Экран "Start", маршрут `/ai-connect/`

- Данные: `GET /api/air/v1/places`. Ответ содержит `latest_run` для каждого place, отдельных запросов статуса нет.
- Пустой список: сразу редирект на `/ai-connect/hotels/new`.
- Непустой: заголовок "Your hotels". Строка на отель: `title` и статус словами. `latest_run` null: "Not checked yet". queued или running: "Checking now". done: "Results ready". failed: "Check failed". Тап по строке ведёт по логике восстановления шага.
- Кнопка внизу "Add another hotel" ведёт на `/ai-connect/hotels/new`.

### Экран "Which hotel are we checking?", маршрут `/ai-connect/hotels/new`

- Поле ввода с placeholder "Hotel name, e.g. The Hoxton Shoreditch". Автофокус. Под полем серый текст "We'll check what AI assistants say about this hotel".
- Кнопка "Continue". Неактивна при пустом поле. Пробелы по краям обрезаются. Другой валидации на фронте нет, она живёт на бэкенде.
- По нажатию: `POST /api/air/v1/places` с телом `{"place": {"title": "<текст>", "category": "hotel", "notes": ""}}`. Кнопка показывает "Creating..." и блокируется вместе с полем.
- Ответ 201 или 200: переход на `/ai-connect/hotels/:id/offers`. Бэкенд сам нашёл или создал запись в `air_hotels` и связал через `air_matches`, фронт об этом не знает.
- Ответ 422: текст из `errors.title` под полем, поле разблокировать.
- Поисковых подсказок нет. Защита от дублей на бэкенде: повтор с тем же названием у той же компании возвращает существующий place.

### Экран "What does your hotel offer?", маршрут `/ai-connect/hotels/:place_id/offers`

- Данные, три запроса параллельно: `GET /api/air/v1/places/:id` для заголовка и `latest_run`, `GET /api/air/v1/features`, `GET /api/air/v1/offerings?air_place_id=:id`.
- Заголовок: название отеля. Подзаголовок "Tick everything that applies. This is what guests ask AI about".
- Чекбоксы сгруппированы по полю `category` из features. Пустая категория попадает в группу "Other". Внутри группы порядок как пришёл от бэкенда. Каждая строка кликабельна целиком, высота 48 px, подпись слева, галочка справа.
- Чекбокс отмечен, если есть offering с `title`, точно равным `title` feature.
- Счётчик над кнопкой: "12 selected". Кнопка "Save and run the check". При нуле галочек кнопка неактивна, под ней текст "Pick at least one".
- Если `latest_run.status` queued или running: кнопка заменена ссылкой "Check in progress. View status" на экран run. Это защита от двойного запуска.
- Сохранение по кнопке: фронт считает разницу. На каждую новую галочку `POST /api/air/v1/offerings` с `{"offering": {"title": "<feature.title>", "air_place_id": <id>}}`. На каждую снятую `DELETE /api/air/v1/offerings/:id`. Запросы идут строго по одному. Кнопка показывает "Saving 3 of 12".
- После сохранения `POST /api/air/v1/places/:id/runs`. Ответ 202 или 409: переход на run. Ответ 422: показать `errors.base` под кнопкой. Ответ 429: текст "Daily limit reached. Try again after <время>" из поля `next_run_available_at`.
- Ошибка на одном из POST или DELETE: остановиться, показать "Couldn't save. Try again", перечитать offerings и показать честное состояние галочек. При повторе продолжить с упавшего шага.
- Пустой список features: текст "Nothing to pick yet. Please contact us", кнопки нет.

### Экран прогресса, маршрут `/ai-connect/hotels/:place_id/run`

- Заголовок "Checking what AI says about \<hotel title>".
- Текст прогресса одной строкой: "Asked 14 of 36 questions" из `responses_done` и `responses_total`. Пока `responses_total` равен 0: "Preparing questions...". Серая подпись: "Usually takes 2 to 5 minutes. You can close this page and come back".
- Кнопки нет. Внизу текстовая ссылка "Back to start".
- Опрос `GET /api/air/v1/places/:id/runs/latest` каждые 5 секунд, пока статус queued или running. Пауза при скрытой вкладке, возобновление при возврате.
- Статус done: подпись "Done. Opening your results..." и переход на results через 1 секунду.
- Статус failed: заголовок "Something went wrong", текст из `error_text`, если он есть, иначе "We couldn't finish the check. Please try again or contact us". Кнопка "Run again" делает POST runs заново.
- 404 на runs/latest: запуска не было, редирект на offers.
- 5 сетевых ошибок подряд: остановить опрос, текст "Lost connection", кнопка "Retry".

### Экран результатов, маршрут `/ai-connect/hotels/:place_id/results`

- Данные: `GET /api/air/v1/places/:id/results`. 404: редирект по логике восстановления шага.
- Заголовок: `hotel_title`. Подзаголовок "Checked on 12 Oct 2026" из `checked_at`.
- Три строки крупным текстом, не плитки: "We asked AI 36 questions", "Your hotel was named in 9 answers", "Recommended as a top pick in 3 answers". Если `answers_failed` больше 0, четвёртая серая строка: "2 answers could not be collected".
- Серая подпись под числами: "Answers are what AI assistants said at the time of this check".
- Список карточек, одна карточка на вопрос. Сортировка: сначала вопросы, где отель не назван ни в одном ответе, потом остальные. Над первой группой строка "Not named in 27 answers. These are the questions to work on".
- Заголовок карточки: `title` вопроса. Внутри строка на каждую LLM: "ChatGPT: not mentioned", "Claude: mentioned, position 3", "Gemini: recommended", "ChatGPT: no answer". Перед названием одна иконка: галочка или прочерк.
- Тап по строке со статусом mentioned или recommended раскрывает `context` как обычный текст. Строки с другими статусами не кликаются.
- Внизу две второстепенные ссылки: "Update what you offer" ведёт на offers, "Run the check again" делает POST runs и ведёт на run. Главной кнопки на экране нет.
- Ноль упоминаний: числа показываются с нулями, все карточки видны, под числами подсказка "Add more options to what you offer and run again".

## Бизнес-логика и процессы на бэке

### Создание place и привязка к реестру отелей

**При `POST /api/air/v1/places`** бэкенд делает по шагам:

1. Берёт `company_id` из JWT. Значение из тела запроса игнорируется.
2. Считает `title_normalized`: downcase, убрать слова the, hotel, london, убрать знаки препинания, схлопнуть пробелы.
3. Ищет `air_places` по `company_id` и `title_normalized`. Нашёл: возвращает 200 с существующей записью, ничего не создаёт.
4. Создаёт `air_places` с `title`, `category` hotel, `notes`, `company_id`.
5. Ищет `air_hotels` по `title_normalized` точным совпадением. Нашёл: берёт id. Не нашёл: создаёт `air_hotels` с `title` из place и `active` true.
6. Создаёт `air_matches` с `air_place_id` и `air_hotel_id`. Один place имеет ровно один match в v1.
7. Возвращает 201 с вложенным `hotel` и `latest_run` null.

**Зачем так.** Владелец работает с Place, а упоминания ищутся по Hotel. Если отель уже есть в реестре, потому что его называли в ответах раньше, место сразу получает историю. Ручной выбор совпадения в v1 не делаем, первые отели проверяет основатель в админке.

### Сохранение чекбоксов

- Offering это выбранная галочка. `title` offering равен `title` feature. По этому же `title` бэкенд находит `air_features.id` и подбирает вопросы из `air_questions`, где `air_feature_id` совпадает.
- Переименование feature в админке ломает совпадение, поэтому в v1 feature не переименовываются. Если нужно, создаётся новая.
- `PATCH places` и изменение offerings, пока идёт run, бэкенд отклоняет кодом 409 с текстом "You can change hotel details after the current check finishes".

### Таблица запусков air\_runs

Статус запуска хранится в отдельной таблице, а не вычисляется по `air_responses`, иначе нельзя отличить старые результаты от нового незавершённого сбора.

| Статус | Кто ставит | Переход |
| --- | --- | --- |
| queued | контроллер POST runs | в running из PrepareJob |
| running | PrepareJob после создания responses | в done или failed, когда все responses завершены |
| done | Advance после последнего ответа | терминальный |
| failed | PrepareJob, Advance, ReaperJob | терминальный |

Частично собранный run считается done. Число ошибок показывается в результатах как `answers_failed`.

### Запуск: `POST /api/air/v1/places/:id/runs`

1. Проверить, что place принадлежит компании из JWT. Иначе 404.
2. Есть run в статусе queued или running: вернуть 409 с его телом.
3. За последние 24 часа у place уже 3 runs: вернуть 429 с `next_run_available_at`.
4. У place нет offerings: вернуть 422 с `errors.base` "Select at least one option".
5. Создать `air_runs` со статусом queued, поставить `AirRuns::PrepareJob` в очередь `air_runs`, вернуть 202.

### Шаг A. PrepareJob, аргумент run\_id

1. Берёт place с offerings. Находит `air_features` по совпадению `title`.
2. Отбирает `air_questions`, где `active` true и `air_feature_id` входит в найденные feature. Сортировка по id, не больше 30 вопросов, лишние отбрасываются. Поля `air_location_id`, `air_reason_id`, `air_segment_id` в отборе v1 не участвуют.
3. Берёт `air_llms` с `active` true. Ни одной: run в failed с `error_text` "no\_active\_llms".
4. Берёт `air_prompts` с `context` равным `default_v1`. Это шаблон, например: "You are a travel assistant helping a visitor to London. Answer with a short list of specific hotels, best option first. Question: {{question}}".
5. В одной транзакции через `insert_all` создаёт `air_responses` на каждую пару вопрос и LLM: `air_run_id`, `air_question_id`, `air_llm_id`, `air_prompt_id`, `request_text` с подставленным вопросом, `extracted` false. Уникальный индекс защищает от дублей при повторе job.
6. Пишет в run `questions_total`, `responses_total`, `started_at`, статус running. Ставит `AirRuns::AskJob` на каждую response в очередь `air_llm`.

### Шаг B. AskJob, аргумент response\_id

- Если у response уже есть `response_text` или `error_text`: выйти. Это идемпотентность.
- Адаптер по `air_llms.key`: openai, anthropic, google. Таймаут 60 секунд, temperature 0. Веб-поиск включён там, где адаптер его поддерживает, с локацией пользователя Лондон, чтобы ответы совпадали с тем, что видит гость в чате. `request_json` и `response_json` сохраняются как есть, `response_text` обрезается до 20 000 символов.
- Ошибки сети, 429 и 5xx провайдера: до трёх повторов с паузами 10, 30 и 90 секунд, то есть всего 4 попытки. В Rails это `retry_on` с `attempts: 4` и `wait: ->(n) { [10, 30, 90][n - 1] }`. После исчерпания: `error_text` заполнен, `responses_failed` плюс 1 через `update_counter`, вызов Advance.
- Успех: `responses_done` плюс 1, ставит `AirRuns::ExtractJob` в очередь `air_extract`.

### Шаг C. ExtractJob, аргумент response\_id

- Отдельный вызов дешёвой модели с фиксированным промптом: из текста ответа вернуть JSON-массив объектов `name`, `position`, `recommended`, `context`. `position` это порядковый номер отеля в ответе с 1. `recommended` true, если ассистент назвал отель лучшим или единственным. `context` это предложение с упоминанием до 300 символов.
- Для каждого `name`: нормализация как в разделе про place, поиск в `air_hotels` по `title_normalized`. Нашёл: берём id. Не нашёл: создаём `air_hotels` с `active` false.
- В транзакции: удалить `air_hotel_mentions` по `air_response_id`, вставить новые, поставить `extracted` true.
- Невалидный JSON: одна повторная попытка, потом `extracted` остаётся false, в `error_text` добавляется "extract\_failed". Для run это не ошибка.
- В конце вызов Advance.

### Advance и сторожевой таймер

- `AirRuns::Advance` работает под advisory lock на `run_id`. Считает responses с `response_text` или `error_text`. Если их число равно `responses_total`: статус done и `finished_at`. Если при этом `responses_done` равен 0: статус failed с `error_text` "no\_answers".
- `AirRuns::ReaperJob` по cron каждые 5 минут: run в queued или running старше 30 минут переводится в failed с `error_text` "timeout". Экран прогресса не ждёт вечно.

### Сборка результатов: `GET /api/air/v1/places/:id/results`

1. Берёт последний run place со статусом done. Нет: 404.
2. Берёт `air_hotel_id` из `air_matches` этого place.
3. Для каждой response run: статус `no_answer`, если есть `error_text`. Иначе ищет `air_hotel_mentions` по `air_response_id` и нашему `air_hotel_id`. Нет: `not_mentioned`. Есть и `recommended` true: `recommended`. Есть: `mentioned` с `position` и `context`. Несколько упоминаний одного отеля: берётся первое по `position`.
4. Группирует по вопросу, считает `answers_total`, `mentioned_in` как число ответов со статусом mentioned или recommended, `recommended_in`, `answers_failed`.
5. Отдаёт JSON. Фронт ничего не считает кроме порядка карточек.

### Ожидаемые объёмы

30 вопросов на 2 LLM даёт 60 обращений плюс 60 экстракций. При параллельности 5 на очередь и среднем ответе 8 секунд сбор занимает 3 до 5 минут. Лимиты заданы константами в config: 30 вопросов на run, 3 runs на place в сутки.

## Данные и API

### Соответствие экранов таблицам

| Экран | Таблицы | Операции |
| --- | --- | --- |
| Вход по токену | нет | JWT в cookie, проверка через GET places |
| Старт | air\_places, air\_runs | чтение |
| Ввод названия | air\_places, air\_hotels, air\_matches | создание place, поиск или создание hotel, создание match на бэкенде |
| Чекбоксы | air\_features, air\_offerings | чтение features, создание и удаление offerings |
| Прогресс | air\_runs | чтение статуса; бэкенд пишет air\_responses, air\_hotel\_mentions |
| Результаты | air\_runs, air\_responses, air\_questions, air\_llms, air\_hotel\_mentions, air\_matches | чтение через один сводный endpoint |

**Не используются во фронте v1:** `air_locations`, `air_reasons`, `air_segments`, `air_prompts`. Они нужны бэкенду, фронт их не показывает. Поле `notes` у place всегда пустая строка. Поле `active` у hotels фронт не трогает. `company_id` выставляет бэкенд из JWT.

### Существующие endpoints, которые используются как есть

- `GET /api/air/v1/features`. Каталог чекбоксов.
- `GET /api/air/v1/places`, `GET /api/air/v1/places/:id`, `POST /api/air/v1/places`. Отель клиента.
- `GET /api/air/v1/offerings`, `POST /api/air/v1/offerings`, `DELETE /api/air/v1/offerings/:id`. Галочки.
- `GET questions`, `locations`, `reasons`, `segments` остаются в контракте, фронт v1 их не вызывает.

### Миграции

- `air_runs`: `air_place_id`, `status` string, `questions_total`, `responses_total`, `responses_done`, `responses_failed` integer, `error_text` text, `started_at`, `finished_at`, timestamps. Частичный уникальный индекс на `air_place_id` для статусов queued и running.
- `air_responses`: колонка `air_run_id` integer null, уникальный индекс на `air_run_id`, `air_question_id`, `air_llm_id`, где `air_run_id` не null.
- `air_hotels` и `air_places`: колонка `title_normalized` string с индексом. На `air_places` уникальный индекс `company_id` плюс `title_normalized`.
- `air_features`: колонка `category` string null.
- `air_hotel_mentions`: уникальный индекс `air_response_id`, `air_hotel_id`, `position`.
- `air_prompts`: одна запись с `context` равным `default_v1`.

### Формат ошибок

- 422: `{"errors": {"field": ["message"]}}` как стандартный Rails.
- Все остальные коды: `{"error": "message"}`. Текст на английском, пригоден для показа.
- Чужой или несуществующий place: 404, не 403.

### Недостающие endpoints и расширения

| Метод | Путь | Назначение | Запрос | Ответ |
| --- | --- | --- | --- | --- |
| POST | `/api/air/v1/places` | Расширение: бэкенд ищет или создаёт `air_hotels` по `title_normalized`, пишет `air_matches`, `company_id` из JWT, повтор с тем же названием возвращает существующий place | `{"place": {"title": "The Hoxton Shoreditch", "category": "hotel", "notes": ""}}` | 201 `{"id": 12, "title": "...", "category": "hotel", "notes": "", "hotel": {"id": 440, "title": "..."}, "latest_run": null}`; 200 с тем же телом, если place уже был; 422 `{"errors": {"title": ["can't be blank"]}}` |
| GET | `/api/air/v1/places` и `/places/:id` | Расширение: только places компании из JWT, в каждом поле `hotel` и `latest_run` | `Authorization: Bearer <JWT>` | 200 `[{"id": 12, "title": "...", "category": "hotel", "notes": "", "hotel": {"id": 440, "title": "..."}, "latest_run": {"id": 15, "status": "done", "finished_at": "2026-10-12T14:41:00Z"}}]`; 401 `{"error": "Please sign in again"}` |
| GET | `/api/air/v1/features` | Расширение: поле `category` для группировки чекбоксов | без параметров | 200 `[{"id": 1, "title": "Breakfast included", "category": "Food and drink"}, {"id": 7, "title": "Rooftop bar", "category": null}]` |
| GET | `/api/air/v1/offerings?air_place_id=:id` | Фильтр существующего index по place | query `air_place_id` | 200 `[{"id": 55, "title": "Breakfast included", "air_place_id": 12}]` |
| POST | `/api/air/v1/places/:id/runs` | Запуск сбора в фоне. Один активный run на place, не больше 3 в сутки | тело пустое | 202 `{"id": 16, "status": "queued", "questions_total": 0, "responses_total": 0, "responses_done": 0, "responses_failed": 0, "error_text": null, "started_at": null, "finished_at": null}`; 409 с телом текущего run; 422 `{"errors": {"base": ["Select at least one option"]}}`; 429 `{"error": "Daily limit reached", "next_run_available_at": "2026-10-13T09:00:00Z"}`; 404 |
| GET | `/api/air/v1/places/:id/runs/latest` | Статус последнего run для прогресса и восстановления шага | без параметров | 200 `{"id": 16, "status": "running", "questions_total": 18, "responses_total": 36, "responses_done": 14, "responses_failed": 1, "error_text": null, "started_at": "...", "finished_at": null}`; 404, если запусков не было |
| GET | `/api/air/v1/places/:id/results` | Сводка последнего run со статусом done, собранная бэкендом | без параметров | 200 `{"run_id": 16, "hotel_title": "...", "checked_at": "...", "questions_total": 18, "answers_total": 36, "mentioned_in": 9, "recommended_in": 3, "answers_failed": 1, "questions": [{"id": 101, "title": "Quiet hotel in Shoreditch", "answers": [{"llm_title": "ChatGPT", "status": "not_mentioned", "position": null, "context": null}, {"llm_title": "Claude", "status": "mentioned", "position": 3, "context": "..."}]}]}`; 404, если завершённых run нет |

`status` в answers принимает значения `mentioned`, `recommended`, `not_mentioned`, `no_answer`. `status` run принимает `queued`, `running`, `done`, `failed`.

## Состояния, ошибки, пустые экраны, тексты

### Общие правила

- **Загрузка.** Серый скелет на месте контента. Спиннер только на экране прогресса как часть смысла экрана.
- **Кнопки во время запроса.** Текст меняется на форму с многоточием: "Creating...", "Saving 3 of 12", "Starting...". Кнопка блокируется, повторные клики игнорируются.
- **Сетевая ошибка и 5xx** на любом запросе кроме опроса статуса: встроенный блок "Couldn't load this. Try again" с кнопкой, которая повторяет тот же запрос. Cookie не трогаем.
- **401 и 403.** Стереть cookie, показать "Your session has expired" со ссылкой "Sign in" на `/users/sign_in`.
- **404 по place.** Экран "Hotel not found" со ссылкой "Back to start".
- **422.** Текст из `errors` рядом с полем или под кнопкой. Если формат другой: "Please check the field".
- **Безопасность текста.** Фронт никогда не вставляет HTML из ответов API. `context`, названия отелей и вопросов рендерятся как текст. Layout `/ai-connect` отдаёт CSP без inline и сторонних скриптов, потому что cookie читается из JavaScript.
- Модальных окон, тостов, подтверждений удаления нет. Удаления нет.

### Таблица состояний по экранам

| Экран | Состояние | Что показываем |
| --- | --- | --- |
| Sign in required | единственное | "You are not signed in", "Your access link is missing or has expired. Please sign in to get a new one", ссылка "Sign in" |
| Start | loading | скелет из трёх строк |
| Start | empty | редирект на ввод названия |
| Start | done | список отелей со статусами "Not checked yet", "Checking now", "Results ready", "Check failed" |
| Hotel name | empty field | кнопка "Continue" неактивна |
| Hotel name | 422 | текст ошибки под полем |
| Offers | loading | скелет из 8 строк, кнопка неактивна |
| Offers | empty features | "Nothing to pick yet. Please contact us" |
| Offers | zero selected | кнопка неактивна, "Pick at least one" |
| Offers | run active | ссылка "Check in progress. View status" |
| Offers | save error | "Couldn't save. Try again", галочки перечитаны |
| Offers | 429 на runs | "Daily limit reached. Try again after <время>" |
| Run | queued | "Preparing questions..." |
| Run | running | "Asked 14 of 36 questions" |
| Run | done | "Done. Opening your results..." |
| Run | failed | "Something went wrong", текст ошибки, кнопка "Run again" |
| Run | lost connection | "Lost connection", кнопка "Retry" |
| Results | loading | скелет сводки и 4 карточек |
| Results | zero mentions | числа с нулями, все карточки, "Add more options to what you offer and run again" |
| Results | failed answers | строка "2 answers could not be collected" |

### Сводный список текстов интерфейса

Все тексты лежат в одном файле фронта. Переводов нет.

- Шапка: "AI check", "Sign out", "Back to start".
- Вход: "You are not signed in", "Your access link is missing or has expired. Please sign in to get a new one", "Sign in", "Your session has expired".
- Старт: "Your hotels", "Not checked yet", "Checking now", "Results ready", "Check failed", "Add another hotel".
- Название: "Which hotel are we checking?", "Hotel name, e.g. The Hoxton Shoreditch", "We'll check what AI assistants say about this hotel", "Continue", "Creating...".
- Чекбоксы: "What does your hotel offer?", "Tick everything that applies. This is what guests ask AI about", "Other", "12 selected", "Pick at least one", "Save and run the check", "Saving 3 of 12", "Check in progress. View status", "Couldn't save. Try again", "Nothing to pick yet. Please contact us", "Daily limit reached. Try again after".
- Прогресс: "Checking what AI says about", "Preparing questions...", "Asked 14 of 36 questions", "Usually takes 2 to 5 minutes. You can close this page and come back", "Done. Opening your results...", "Something went wrong", "We couldn't finish the check. Please try again or contact us", "Run again", "Lost connection", "Retry".
- Результаты: "Your results", "Checked on", "We asked AI 36 questions", "Your hotel was named in 9 answers", "Recommended as a top pick in 3 answers", "2 answers could not be collected", "Answers are what AI assistants said at the time of this check", "Not named in 27 answers. These are the questions to work on", "not mentioned", "mentioned, position", "recommended", "no answer", "Update what you offer", "Run the check again", "Add more options to what you offer and run again".
- Общие: "Couldn't load this. Try again", "Try again", "Hotel not found", "Please check the field".

## Шаги реализации и критерии приёмки

### Порядок реализации

| Шаг | Что делаем | Оценка |
| --- | --- | --- |
| 1 | Выдача JWT: ключ `air_jwt_secret`, claims, редирект на `/ai-connect/authorized?token=` после входа в zeroeight, `filter_parameters`, `skip_forgery_protection only: :destroy` | 1 день |
| 2 | Middleware проверки Bearer на `/api/air/v1`, scope по `company_id` для places и offerings, 404 для чужих записей | 1 день |
| 3 | Миграции: `air_runs`, `air_run_id`, `title_normalized`, `category`, индексы, запись `default_v1` в `air_prompts`, backfill `title_normalized` | 1 день |
| 4 | Расширение `POST /places`: нормализация, поиск или создание hotel, match, повтор возвращает 200. Поля `hotel` и `latest_run` в index и show. Фильтр `air_place_id` в offerings. Поле `category` в features | 1 день |
| 5 | `POST /places/:id/runs`, `GET /places/:id/runs/latest`, лимиты 409, 422, 429 | 1 день |
| 6 | Фоновый конвейер: PrepareJob, AskJob с адаптерами openai и anthropic, ExtractJob, Advance под advisory lock, ReaperJob по cron | 3 дня |
| 7 | `GET /places/:id/results` и сборка сводки | 1 день |
| 8 | Фронт: layout `/ai-connect` с meta csrf-token и CSP, клиент API с cookie и обработкой 401, маршрутизация и восстановление шага | 2 дня |
| 9 | Фронт: экраны "Sign in required", старт, ввод названия, чекбоксы | 2 дня |
| 10 | Фронт: экраны прогресса и результатов | 2 дня |
| 11 | Сквозной тест на трёх реальных отелях, ручная проверка `air_hotel_mentions` в админке, правка нормализации названий | 2 дня |

Итого около 17 рабочих дней для одного разработчика. Шаги 1 до 7 и 8 до 10 можно вести параллельно, если фронт делает другой человек.

### Критерии приёмки

- [ ] Открытие `/ai-connect/authorized?token=<валидный JWT>` пишет cookie `air_jwt` с `Path=/ai-connect; Secure; SameSite=Lax`, убирает token из адреса и показывает старт.
- [ ] Открытие без token, с битым token или с истекшим `exp` показывает "Sign in required" и не пишет cookie.
- [ ] Каждый запрос к `/api/air/v1/` несёт `Authorization: Bearer`. В DevTools нет записей в localStorage и sessionStorage.
- [ ] Ответ 401 на любом экране стирает cookie и показывает "Your session has expired".
- [ ] "Sign out" стирает cookie, отправляет нативную форму POST `/users/sign_out` с `_method=delete`, после возврата на `/ai-connect/` виден экран "Sign in required".
- [ ] Фронт не делает запросов за пределы `/api/air/v1/` и `/ai-connect/`, кроме формы выхода.
- [ ] `GET /places` отдаёт только places компании из JWT. Place другой компании по id даёт 404.
- [ ] Создание place с названием, которое уже есть в `air_hotels`, привязывает существующую запись. С новым названием создаёт `air_hotels` с `active` true и `air_matches`.
- [ ] Повторный `POST /places` с тем же названием у той же компании возвращает 200 и тот же id.
- [ ] Чекбоксы сгруппированы по `category`, пустая категория в "Other". После сохранения и перезагрузки галочки совпадают с `air_offerings`.
- [ ] Кнопка запуска неактивна при нуле галочек. `POST runs` при активном run возвращает 409, фронт переходит на прогресс. Четвёртый запуск за сутки даёт 429 с текстом на экране.
- [ ] После запуска в `air_responses` ровно одна запись на каждую пару активный вопрос и активная LLM, не больше 30 вопросов, каждая с `air_run_id`.
- [ ] Прогресс обновляется каждые 5 секунд, останавливается при скрытой вкладке, переход на результаты происходит автоматически.
- [ ] Отключённый провайдер LLM даёт run со статусом done и `answers_failed` больше 0, экран результатов показывает строки "no answer".
- [ ] Run, зависший больше 30 минут, переводится в failed с текстом "timeout", экран показывает "Something went wrong" и кнопку "Run again".
- [ ] На экране результатов три числа совпадают с подсчётом по `air_hotel_mentions` в админке для того же run. Карточки без упоминаний идут первыми. Тап по строке "mentioned" раскрывает `context` как текст.
- [ ] Все экраны читаются на ширине 375 px без горизонтального скролла, кнопки не ниже 48 px.
- [ ] JWT не встречается в логах Rails.

## Что не делаем в MVP и что дальше

### Что сознательно не делаем в MVP

- **Регистрация и логин во фронте.** Только ссылка с токеном и ссылка на `/users/sign_in`.
- **Поиск по реестру отелей и ручная привязка.** Бэкенд связывает place и hotel по нормализованному названию. Если связка ошиблась, основатель правит `air_matches` в админке.
- **Район, сегмент, причина.** Вопросы отбираются только по feature.
- **Сравнение с соседями.** Владелец видит только `position` внутри раскрытой строки. Списка других отелей нет.
- **Фикс-лист и рекомендации.** Единственная подсказка: строка над вопросами, где отель не назван.
- **Полный текст ответа модели.** Только цитата `context`.
- **Массовое сохранение галочек.** Серия POST и DELETE через существующий CRUD.
- **Refresh токена, денилист jti, Idempotency-Key, пагинация, Rack::Attack.** Два правила лимитов: один активный run на place и три runs на place в сутки.
- **История запусков по датам, экспорт, печать, шаринг, переводы, тёмная тема, модальные окна, тосты.**

### Известные риски v1

- Cookie с JWT читается из JavaScript. XSS на `/ai-connect` отдаёт токен на 24 часа. Снижение: CSP, рендер только текста, короткий срок жизни.
- Токен в адресе попадает в логи прокси до того, как фронт его уберёт. Снижение: `filter_parameters`, срок 24 часа. Полностью не устранимо.
- После "Sign out" JWT формально жив до `exp`. Если это неприемлемо для теста, добавить колонку `users.air_jwt_revoked_at` и сверять `iat`.
- Сопоставление упоминаний по нормализованному названию ошибается на вариантах "The Hoxton", "Hoxton Shoreditch", "Hoxton Hotel". Первые 3 до 5 отелей проверяются руками в админке.
- Совпадение offering и feature по точному `title` хрупкое. Feature в v1 не переименовываются.
- Зависший провайдер даёт run со статусом done и много строк "no answer". Это видно на экране, но не объясняет причину.
- **Конфликт с движком visibility-engine.** Его миграция `20261005000006_migrate_air_tables.rb` переименовывает `air_questions`, `air_hotels` и `air_hotel_mentions` в таблицы с суффиксом `_legacy`. Админка читает и пишет именно эти таблицы. Пока админка работает, эту миграцию в zeroeight не переносить и не запускать.

### Что дальше после теста с реальными отелями

1. Колонка `air_feature_id` в `air_offerings` и массовый `PUT /places/:id/offerings`, чтобы уйти от сравнения по title.
2. Колонка `aliases` в `air_hotels` и ручная привязка place к отелю через `PUT /places/:id/match`.
3. Район отеля: `air_location_id` у place, выбор на экране чекбоксов, отбор вопросов по location.
4. Блок "Who else gets named": до 10 других отелей из `air_hotel_mentions` того же run с числом упоминаний.
5. История запусков и сравнение двух дат одной строкой: "Named in 9 answers, was 6 last week".
6. Полный текст ответа по кнопке "View answer" через `GET /responses/:id`.
7. Простой фикс-лист: по вопросам без упоминаний показывать, какие feature участвовали, и советовать, что добавить в описание отеля.
8. Повторы и формулировки из основного движка: три формулировки на вопрос и два повтора, чтобы цифра «назван в X из Y» стала устойчивой.
9. Refresh токена или HttpOnly cookie, которую выставляет бэкенд, если фронт перестанет сам читать токен.
