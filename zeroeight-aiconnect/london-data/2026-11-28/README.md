# Загрузка данных карты на основной сайт — 28.11.2026

Куда: https://zeroeight.app/adm (Active Admin), по просьбе владельца. Загружал Claude через отдельное окно Chrome; владелец сам вошёл в админку.

Что создано (все id — в created-log.csv):
- Air Point Categories: famous (1), public transport (2).
- Air Districts: 11 боро из таблицы точек (id 1–11).
- Air Points: 17 точек из air_points_v2.csv (id 1–17). Сверено с таблицей: 0 расхождений.
- Air Tags: Coffee, Restaurant, Pizza, Burger, Vegan, Desserts (id 1–6), тема вопроса; карта теги не показывает.
- Air Questions: 76 вопросов (id 110–185), автор ai-connect@zeroeight.app, Offering пустой, у каждого точка и тег темы.
  Тексты — air_questions_v3_final.csv: эксперты переписали черновики владельца простым британским английским.
  53 вопроса «near me», 23 с названием места; одна формулировка на тему у всех точек.
  Включены 34 (Coffee и Restaurant у всех 17 точек), остальные 42 выключены.
  Вопрос 110 создан с черновым текстом и потом исправлен (ответов на старый текст не было).
  Сверено с таблицей: 0 расхождений (текст, включён, автор, точка, тег).

Файлы:
- air_points_v2.csv, air_questions_v2.csv — как прислал владелец;
- air_questions_v2_final.csv — первая раскладка (устарела, не загружалась);
- air_questions_v3_final.csv, v4 — промежуточные версии;
- air_questions_v5_final.csv — то, что сейчас в админке;
- created-log.csv — журнал всех созданных и изменённых записей (для отката).

Проверка «near me» после первого прогона: сравнить ответы на «Where can I get a good coffee near me?» у Shoreditch High Street station (id 140) и Richmond station (id 183). Если места разные и местные, бэкенд передаёт координаты точки; если одни и те же лондонские, не передаёт.

Правки после загрузки (28.11, по решению владельца):
- «best» по темам: Pizza, Burger, Desserts → «Where's the best … near me?» / «… near {место}?» (30 вопросов, все выключены, ответов не было).
- Restaurant: «Where's good for dinner…» → «Can you recommend a good restaurant near me? Nothing too fancy.» (17 вопросов, включены; ответов на старый текст не было).
- 23 вопроса с названием места оставлены (владелец).
- Сверено с air_questions_v5_final.csv: 0 расхождений.

Первые ответы (вопрос 170, «near me» у Brixton Village): gpt-4o, DeepSeek и Grok знают, что человек в Brixton Village, — бэкенд передаёт точку, «near me» работает.
Ошибка бэкенда: Claude (llm 2) не отвечает — «anthropic API error: invalid_request_error: max_tokens: Field required». Бэкенду: передавать max_tokens в запросе к Anthropic.
