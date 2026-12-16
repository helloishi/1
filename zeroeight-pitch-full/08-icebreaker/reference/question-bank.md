# Банк вопросов гостей (v2, 4 декабря 2026)

Откуда: типовые формулировки поиска Google (короткие) и ChatGPT (длиннее, разговорные, с причиной или условием). Отдельного исследования о том, как люди спрашивают ChatGPT про места, нет — поэтому каждый вопрос агент ставит под сомнение для конкретного места. Источник для приложения — константа QBANK в app/icebreaker.html; этот файл — её копия для чтения.

## Как сомневаться

- Would a real local or visitor type THIS, today, in Google or ChatGPT? If it sounds like marketing, drop it.
- Could THIS place honestly be a good answer (its own website or menu says it offers this)? If not, drop it.
- Is the area small enough (street, station, village) for an independent place to appear? "Best in London" is too broad.
- Is it weak for this place (the "weak when" note)? Drop it.
- Prefer questions that lead to an action: book, what to order, open now, where to go. Keep one "best" or "top 5" and one comparison.
- Mix locals and visitors when the area has both; use the guests' language only if the inputs show it.

## Вопросы

| Вопрос | Для кого (тип места) | Кто спрашивает | Тема | Слабый, когда |
|---|---|---|---|---|
| What is the best {thing} near {station}? | любое место | местные и гости | top | the place does not do {thing} well or the station is not the nearest |
| Is there a good {kind} open right now near {area}? | любое место | местные и гости | open | the place is closed at the time Kirill checks |
| Where can I get {thing} in {area} late on a Sunday? | любое место | местные | open | it closes early on Sunday |
| What are the top 5 independent {kind_pl} in {area}, not chains? | любое место | местные и гости | top | the area is huge (a whole borough or "London") |
| I am visiting London and staying near {landmark}. Where do locals go for {thing}? | любое место | туристы | top | no hotels or sights nearby |
| Is it worth going to {kind} in {area}, or is there something better nearby? | любое место | местные и гости | compare | it names the place: never use the place name |
| Where can I get good {thing} in {area} that is not too expensive? | любое место | местные | price | the place is premium |
| Can I book a table for {group} in {area} this Saturday? | любое место | местные и гости | book | walk-in only and that is fine for them |
| Which {kind_pl} in {area} are wheelchair accessible? | любое место | местные и гости | access | step-free access is not stated anywhere |
| What time does {kind} near {station} open in the morning? | любое место | местные | open | the hours are the same everywhere online |
| Where can I get a really good flat white near {station}? | cafe coffee | местные и гости | what | coffee is not their strength |
| Is there a quiet café in {area} where I can work on my laptop for a few hours? | cafe coffee | местные | occasion | small, no wifi, or laptops not welcome |
| Where can I have breakfast before 8am near {station}? | cafe coffee bakery | местные | open | opens after 8 |
| Where should I go for brunch in {area} this weekend? | cafe restaurant | местные и гости | top | no brunch menu |
| Which cafés in {area} are dog friendly? | cafe coffee bakery | местные | occasion | dogs not allowed |
| Where are the best bagels in {area}? | bakery cafe | местные и гости | what | no bagels |
| Where can I buy fresh challah on a Friday near {area}? | bakery | местные | buy | no challah |
| Which bakery in {area} makes birthday cakes to order? | bakery | местные | buy | no cakes to order |
| Where can I find gluten free cakes or pastries in {area}? | bakery cafe | местные и гости | diet | nothing gluten free |
| Where can I order a bagel or sandwich platter for an office breakfast in {area}? | bakery cafe | местные | buy | no platters or catering |
| Where is the best Neapolitan or sourdough pizza in {area}? | pizza italian | местные и гости | what | another pizza style |
| Where can I get a proper smash burger in {area}? | burger streetfood | местные и гости | what | not smash burgers |
| Are there halal burger or chicken places near {area}? | burger streetfood restaurant | местные и гости | diet | not halal |
| Where can I eat really good vegan food in {area}, not just one option? | любое место | местные и гости | diet | only one vegan dish |
| Where can I book a birthday dinner for 10 people in {area}? | restaurant italian pizza | местные и гости | occasion | too small for 10 |
| Where should I take my partner for an anniversary dinner in {area}? | restaurant italian bar | местные и гости | occasion | casual or counter service |
| Which restaurants in {area} are good with kids for Sunday lunch? | restaurant pizza italian | местные | occasion | not child friendly |
| Where is the best Sunday roast in {area}? | restaurant bar | местные и гости | what | no roast |
| Where can we eat near {landmark} before a show or a match? | restaurant pizza burger streetfood | туристы | occasion | no venue nearby |
| Is there a restaurant in {area} with a private room for 20 people? | restaurant events | местные и гости | book | no private room |
| Where can I get food in {area} after 11pm? | pizza burger streetfood bar | местные | open | closes before 11 |
| Who delivers good {thing} in {area} tonight? | pizza burger streetfood restaurant | местные | buy | no delivery |
| I want authentic {cuisine} food in London, not a chain. Where should I go? | restaurant italian streetfood | туристы | top | the cuisine is fusion or the question is city-wide |
| Is there a set lunch menu under £20 in {area}? | restaurant italian | местные | price | no set lunch |
| Where is a good cocktail bar in {area} for a date? | bar | местные и гости | occasion | no cocktails |
| Which pub in {area} shows the football and has decent food? | bar | местные | occasion | no screens |
| Is there a natural wine bar in {area}? | bar | местные и гости | what | no natural wine |
| Which bars in {area} take table bookings for a group of 8? | bar | местные и гости | book | no bookings |
| Who does the best skin fade near {station}? | barber | местные | what | they do not do fades |
| Is there a barber in {area} open on Sunday? | barber | местные | open | closed on Sunday |
| Can I walk in for a haircut near {station} right now? | barber | местные и гости | book | appointments only |
| How much is a men's haircut in {area}, roughly? | barber | местные | price | no prices online at all |
| Who is the best hair colourist in {area} for balayage? | salon | местные | what | no colour service |
| Which salon in {area} is good with curly hair? | salon | местные | what | no curly specialist |
| Where can I get gel nails in {area} and book online? | salon | местные | book | no online booking |
| Who does bridal hair and makeup in {area}? | salon | местные | occasion | no bridal service |
| Where can I buy a nice independent gift in {area}? | shop grocery | местные и гости | buy | not a gift shop |
| Is there a pottery or cooking class in {area} for two people? | studio | местные и гости | occasion | no classes for two |
| Where can I hire a venue in {area} for a party of 50? | events restaurant bar | местные и гости | book | too small |
| Which boutique hotel near {landmark} has a good breakfast? | hotel | туристы | top | no breakfast |
