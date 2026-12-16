# Первый экран zeroeight: панель

## 1. Вердикт: `For London hotels, specialty coffee shops, salons and brands`

Тест «15 секунд» (надзаголовок и H1):
- **GM отеля, 32 номера, Паддингтон:** „Hotels“ первым — да, но рядом со specialty coffee это флаер из Хакни, без „independent“ — и про Premier Inn, а „brand“ в H1 не про отель. Наполовину.
- **Кофейня, Хакни:** «Это я — даже слишком точно, будто сайт для знакомых основателя».
- **Ресторан на 60 мест, Ричмонд:** ресторанов нет, а „cafés“, за которое она цеплялась, сменилось на specialty coffee: исключает её сильнее текущей. Закрыла вкладку.
- **Салон, 4 кресла, Хакни:** „salons“ — да; на „brand“ в H1: «у меня четыре кресла, а не бренд».
- **Бренд кроссовок:** „brands“ — да, но последним, после кофеен.

Выпадают: рестораны, обычные кафе (не specialty), клиники, магазины без своего бренда (книжный, дели, флорист). И надзаголовок расходится с переключателем.

- **Копирайтер:** любой список кого-то теряет, а последний пункт читается как «и прочие».
- **Продажник:** у стойки списков не произносят. Работает слово владельца: «Does ChatGPT name your salon?»
- **Редактор:** *specialty* — американское написание (и кофейной индустрии), британское — *speciality*: любой вариант кому-то покажется опечаткой, слово убрать. 60 знаков — 2 строки на 375 px при любом начертании (замер: Inter, колонка 343 px); текущие 42 влезают в одну только без капса, а запаса до сгиба почти нет. Запятую перед „and“ в подзаголовке убрать, „&“ не писать, „cafés“ — с акцентом, в ссылке `cafe`.

## 2. Варианты

### Подзаголовок: ширина метода без натяжек

- **S1, телефон, 25 слов, 3 строки при 16–17 px:** `We ask ChatGPT and Claude 48 times, on two days. See who they name instead of you, what they get wrong, what to fix first.`
- **S2, «зачем 48», 32 слова, десктоп:** `One answer proves little, so we ask ChatGPT and Claude 48 times, on two different days. See who they name instead of you, what they get wrong and what to fix first.`
- **S3, весь метод, 38 слов, десктоп или «How it works»:** `Twelve questions – lists, situations and facts – worded the way customers ask. Each goes to ChatGPT and Claude twice, on two different days. See who they name instead of you, what they get wrong and what to fix first.`

(„on two different days“ в S1 — уже 4 строки.)

**Полоска метода** — текст в п. 3; на телефоне под примечанием у кнопки, на десктопе под подзаголовком. Пример основателя: 90 знаков, 2 строки, повтор подзаголовка; „customers' words“ — п. 4.

### Четыре экрана

**A. Зонтик**
`For independent London businesses` / `Does AI name your business?` / S1
Формально ловит всех; „independent“ — самоназвание отелей и ресторанов. Риск: „business“ дважды, своего слова никто не видит, тон банка.

**B. Список, как в переключателе**
`For London hotels, cafés, restaurants, salons and shops` / `Does AI name your business?` / S1
Пять типов по имени, бренд — через „shops“. Риск: 2 строки на телефоне; клиник и онлайн-брендов нет; новый тип — переписывать.

**C. По типу (`?for=`)**
`For London's independents` / по умолчанию `Does AI name your business?`, по ссылке — слово типа (п. 3) / S1
Пришедшие по письму или QR видят своё слово, остальные — нейтральный дефолт. Риск: нужен серверный рендер без мигания; органика видит только дефолт.

**D. Без существительного**
`For London's independents` / `Who does AI name instead of you?` / `We ask ChatGPT and Claude 48 times, on two days. See what they get wrong about you and what to fix first.`
Никого не исключает, цепляет любопытством. Риск: предполагает, что вас не называют; отель, который называют, прочтёт это как запугивание.

## 3. Выбор и рекомендация

- **GM отеля — C:** «Напишите „hotel“ — прочитаю дальше».
- **Кофейня — D:** «Только тут хочу ответ: кого он советует вместо меня. И я coffee shop, не café».
- **Ресторан — B:** «Хочу видеть слово „restaurants“; „independents“ звучит как листовка совета».
- **Салон — C:** «„Does AI name your salon?“ — я бы сама так спросила».
- **Бренд — C:** «„brand“ остаётся в моей ссылке — этого хватит».

**Рекомендация: C.** Многих ловит не список, а общее самоназвание (independent) плюс своё существительное в H1 по ссылке; список живёт в переключателе. Ресторану: дефолт её не исключает, а ресторанные письма, листовки и QR ведут на `?for=restaurant`. Кофейне: H1 из D — первый претендент в A/B-тесте дефолта.

- Надзаголовок: `For London's independents`
- H1: `Does AI name your business?`
- Подзаголовок: `We ask ChatGPT and Claude 48 times, on two days. See who they name instead of you, what they get wrong, what to fix first.`
- Полоска метода: `12 questions as customers ask them · new chat each time · web search on`

H1 по `?for=` (при 32 px все ровно в 2 строки, макет не прыгает):
- `?for=hotel`: `Does AI name your hotel?`
- `?for=coffee`: `Does AI name your coffee shop?`
- `?for=cafe`: `Does AI name your café?`
- `?for=restaurant`: `Does AI name your restaurant?`
- `?for=salon`: `Does AI name your salon?`
- `?for=clinic`: `Does AI name your clinic?`
- `?for=shop`: `Does AI name your shop?`
- `?for=brand`: `Does AI name your brand?`

`?for=` заодно открывает нужную вкладку; клик по вкладке H1 не меняет (он уже за сгибом); неизвестное значение — дефолт. Примеры вопросов в переключателе подписать `List`, `Situation`, `Fact` — честная замена «разным форматам».

## 4. Чего не писать

1. `Get found by AI`, `Rank higher in ChatGPT`, `More bookings` — обещания.
2. `Is AI sending your customers elsewhere?` — страшилка, которую мы не докажем.
3. `We ask every AI`, `different AIs`, `ChatGPT, Gemini and more`, `AI search` — проверяем только ChatGPT и Claude.
4. `in different formats`, `reworded each time`, `in your customers' words` — меняется только тип вопроса, повтор — тот же вопрос, формулировки наши.
5. `For small businesses`, `Does AI mention your brand?` как общий H1 — „small“ задевает отель на 32 номера и ресторан на 60 мест; „brand“ отталкивает обоих.
