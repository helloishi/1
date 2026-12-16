/* zeroeight — home page behaviour.
   Content that changes with the business type lives in the data blocks below;
   everything else is in index.html. No dependencies. */
(() => {
'use strict';

/* ==========================================================================
   Config
   ========================================================================== */

// zeroeight API v1 (contract 1.0.2): leads, button events, tariffs, news. The API sends no CORS headers,
// so it is called only from zeroeight.app itself; elsewhere (local previews) the forms run in demo mode:
// nothing is sent, "Sending…" for 800 ms, then the sent state. ?api=1 forces the API on (tests).
const URLQ = new URLSearchParams(location.search);
const API = /(^|\.)zeroeight\.app$/.test(location.hostname) || URLQ.get('api') === '1' ? '/api/v1' : '';
const API_SOURCE = 'start';
// Prices and news come from the admin once it holds the real ones; until then the page keeps its own.
// ?preview=1 shows what the admin has without switching anything on for visitors.
const TARIFFS_FROM_API = false;
const NEWS_FROM_API = true;
const PREVIEW = URLQ.get('preview') === '1';

const PHONE_MQ = matchMedia('(max-width: 759.98px)');
const NAV_MQ = matchMedia('(max-width: 1023.98px)'); // the header menu is behind the menu button
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   Content
   ========================================================================== */

const TYPES = {
  hotels: {
    noun: 'hotel', bizLine: 'Your hotel · 32 rooms · Sussex Gardens, Paddington',
    q: 'Quiet hotel near Paddington with breakfast included?',
    picks: [['1.', 'Hotel A', 'quiet mews, breakfast included'], ['2.', 'Your hotel', "five minutes' walk from the Heathrow Express"], ['3.', 'Hotel C', 'bigger rooms, no lift']], c2: "Five short questions by QR in the room or at the desk, while the guest is still here. A problem reaches your team while there's still time to put it right.",
    revSrc: 'Guest review · Tripadvisor', rev: 'Room at the back was really quiet, I slept well. Breakfast was included and the coffee was decent.', themes: ['Quiet', 'Sleep', 'Breakfast'],
    passCount: '3 of 19 facts',
    rows: [
      ['Gets right', '“Five minutes from the Heathrow Express.”', 'Keep it. Use it in replies.'],
      ['Gets wrong', "“Breakfast costs extra.” It's included.", 'Correct it on Booking.com and Google.'],
      ['Looks at', 'Booking.com: 11 of 48 answers. Your site: 2.', 'Add rates and breakfast to your site.']
    ],
    hsTitle: 'AI already knows one of your strengths. Guests praise two more that AI barely mentions.', sayLabel: 'Guests say it', base: 40,
    hs: [['Near the Heathrow Express', 11, 7], ['Quiet rooms at the back', 17, 2], ['Breakfast included', 13, 0]],
    named: { n: 7, q: '“Hotel near Paddington for an early Heathrow flight?”', qn: '4 of 4' },
    caption: 'Made-up hotel and numbers. Your free AI check uses real answers about your hotel, quoted word for word with dates.'
  },
  cafes: {
    noun: 'coffee shop', bizLine: 'Your coffee shop · 40 seats · Northcote Road, Clapham Junction',
    q: 'Brunch near Clapham Junction with outdoor seating?',
    picks: [['1.', 'Coffee shop A', 'big tables, good for groups'], ['2.', 'Your coffee shop', 'garden at the back'], ['3.', 'Coffee shop C', 'step-free, room for pushchairs']], c2: "Five quick questions by QR on the table or with the bill, while the customer is still there. A problem reaches your team while there's still time to put it right.",
    revSrc: 'Customer review · Google', rev: 'Best flat white on Northcote Road, and they remembered my order on the second visit. Rammed on Saturdays, so go early.', themes: ['Coffee', 'Staff', 'Busy'],
    passCount: '3 of 22 facts',
    rows: [
      ['Gets right', '“Garden at the back, tables for eight.”', 'Keep it. Use it in replies.'],
      ['Gets wrong', "“Open on Mondays.” You're closed.", 'Correct it on Google and Tripadvisor.'],
      ["Doesn't find", 'Sunday roast: 1 of 48 answers. Customers: 19 of 44.', 'Add it to Google and your site.']
    ],
    hsTitle: 'AI already knows one of your strengths. Customers praise two more that AI barely mentions.', sayLabel: 'Customers say it', base: 44,
    hs: [['Garden at the back', 15, 9], ['Flat white', 24, 3], ['Sunday roast', 19, 1]],
    named: { n: 9, q: '“Coffee shops with a garden in Battersea?”', qn: '4 of 4' },
    caption: 'Made-up coffee shop and numbers. Your free AI check uses real answers about your coffee shop, quoted word for word with dates.'
  },
  salons: {
    noun: 'salon', bizLine: 'Your salon · 4 chairs · Mare Street, Hackney Central',
    q: 'Balayage near Hackney Central under £150?',
    picks: [['1.', 'Salon A', 'open late on Thursdays'], ['2.', 'Your salon', 'on Mare Street, near Hackney Central'], ['3.', 'Salon C', 'takes walk-ins']], c2: "Five quick questions by QR at the desk, or by message to clients who've agreed. A problem reaches your team while there's still time to put it right.",
    revSrc: 'Client review · Google', rev: 'Asked for a soft balayage and got exactly that. Easy to book, and they ran on time.', themes: ['Result', 'Booking', 'On time'],
    passCount: '3 of 18 facts',
    rows: [
      ['Gets right', '“Known for soft, natural balayage.”', 'Keep it. Use it in replies.'],
      ['Gets wrong', '“Appointments only.” You take walk-ins.', 'Correct it on Google and Treatwell.'],
      ['Looks at', 'Treatwell: 9 of 48 answers. Your booking link: 1.', 'Add your booking link to Google.']
    ],
    hsTitle: 'AI already knows one of your strengths. Clients praise two more that AI barely mentions.', sayLabel: 'Clients say it', base: 40,
    hs: [['Soft, natural balayage', 14, 5], ['Open late on Thursdays', 16, 2], ['Runs on time', 12, 0]],
    named: { n: 6, q: '“Balayage near Hackney Central under £150?”', qn: '3 of 4' },
    caption: 'Made-up salon and numbers. Your free AI check uses real answers about your salon, quoted word for word with dates.'
  },
  shops: {
    noun: 'brand', bizLine: 'Your brand · Vegan trainers · Redchurch Street and online',
    q: 'Vegan trainers under £100 I can try on in Shoreditch?',
    picks: [['1.', 'Brand A', 'shop near Old Street'], ['2.', 'Your brand', 'recycled sole, online only'], ['3.', 'Brand C', 'wide fit']], c2: "Five quick questions by link a week after dispatch, or by QR on the card in the box. A fit problem reaches your team while there's still time to swap the size.",
    revSrc: 'Customer review · Google', rev: 'Tried them on in the Shoreditch shop, then ordered a second pair online. Arrived next day, and returns are free.', themes: ['The shop', 'Delivery', 'Returns'],
    passCount: '3 of 21 facts',
    rows: [
      ['Gets right', '“Recycled sole, under £100.”', 'Keep it on your product pages.'],
      ['Gets wrong', '“Online only.” You have a shop.', 'Add the shop to Google and your site.'],
      ['Looks at', 'A marketplace: 8 of 48 answers. Your pages: 3.', 'Add wide fit to your product pages.']
    ],
    hsTitle: 'AI already knows one of your strengths. Customers praise two more that AI barely mentions.', sayLabel: 'Customers say it', base: 60,
    hs: [['Recycled sole', 21, 5], ['Wide fit', 19, 1], ['Trying them on in the shop', 12, 0]],
    named: { n: 5, q: '“Best vegan trainers under £100?”', qn: '3 of 4' },
    caption: 'Made-up brand and numbers. Your free AI check uses real answers about your brand, quoted word for word with dates.'
  }
};

// "What it looks like for your business": cards 01–05, mini examples and the strip under them, per type
/*@HOW*/const HOW = {
  heading: "For a business like yours",
  cta: {"button": "Get your free AI check", "caption": "Hi, I’m Kirill. I read every check myself."},
  restaurantsSurvey: {"n": 0, "q": "How was your visit?", "o": ["Loved it", "Fine", "Something was off"], "ch": "QR with the bill"},
  types: {
    hotels: {"cards": [{"title": "Who AI suggests", "text": "‘Quiet hotel near Paddington?’ Does AI name you, or another hotel?"}, {"title": "What guests say", "text": "Guests answer five questions by QR code in the room. You see problems before check-out."}, {"title": "What people love", "text": "We sort Google and Tripadvisor reviews by topic. With your OK, the best go on your fact page."}, {"title": "The right facts", "text": "Breakfast, lift, quiet rooms, Heathrow Express. A weekly 10-⁠minute fix puts them where AI often looks."}, {"title": "Re-check", "text": "Every month: new numbers, next steps."}], "c05": {"capAI": "In ChatGPT and Claude", "capCust": "From your guests", "colA": "Month 1", "colB": "Month 3", "ai": [{"label": "Answers that name your hotel", "sub": "Same 12 questions – small changes like this are normal", "a": "7 of 48", "b": "8 of 48"}, {"label": "Gets wrong: “Breakfast costs extra”", "sub": "It's included – you fixed it on Google in week 2", "a": "3 of 48", "b": "1 of 48"}, {"label": "Answers that mention your quiet rooms", "sub": "What guests praise most, added to Google in month 2", "a": "2 of 48", "b": "4 of 48"}], "cust": [{"label": "Problems reported and fixed", "sub": "Your team gets an alert during the stay", "a": "6 of 7", "b": "7 of 8"}, {"label": "Reviews asking if breakfast is included", "sub": "A short reply to each, and breakfast fixed on Google", "a": "2 of 14", "b": "1 of 16"}, {"label": "Found you by asking an AI", "sub": "Their answer to “How did you first find us?”", "a": "1 of 40", "b": "1 of 42"}]}, "survey": {"q": "How did you sleep last night?", "o": ["Well", "So-so", "Badly"], "ch": "QR in the room"}, "facts": [{"t": "Breakfast from 7am", "st": "n", "note": "(Your Google profile says 7.30am)"}, {"t": "Breakfast included in every rate", "st": "c", "note": ""}, {"t": "Lift to all floors", "st": "s", "note": ""}], "pilotLine": ""},
    cafes: {"cards": [{"title": "Who AI suggests", "text": "‘Brunch near Clapham Junction?’ Does AI name you, or another café?"}, {"title": "What customers say", "text": "Customers answer five questions by QR code. You see problems before they leave."}, {"title": "What people love", "text": "We sort your reviews by topic. With your OK, the best go on your fact page."}, {"title": "The right facts", "text": "Opening hours, oat milk, dogs, garden. A weekly 10-⁠minute fix puts them where AI often looks."}, {"title": "Re-check", "text": "Every month: new numbers, next steps."}], "c05": {"capAI": "In ChatGPT and Claude", "capCust": "From your customers", "colA": "Month 1", "colB": "Month 3", "ai": [{"label": "Answers that name your coffee shop", "sub": "Same 12 questions – small changes like this are normal", "a": "9 of 48", "b": "11 of 48"}, {"label": "Gets wrong: “Open on Mondays”", "sub": "You fixed Monday closing on Google in week 2", "a": "4 of 48", "b": "1 of 48"}, {"label": "Answers that mention your Sunday roast", "sub": "Times and price added to Google in month 2", "a": "1 of 48", "b": "3 of 48"}], "cust": [{"label": "Problems reported and fixed", "sub": "Your team gets an alert as soon as customers answer", "a": "4 of 5", "b": "6 of 7"}, {"label": "Reviews from people who found you shut", "sub": "On Mondays, when some AI answers say you're open", "a": "2 of 15", "b": "1 of 17"}, {"label": "Found you by asking an AI", "sub": "Their answer to “How did you first find us?”", "a": "2 of 44", "b": "2 of 47"}]}, "survey": {"n": 0, "q": "How was your visit?", "o": ["Loved it", "Fine", "Something was off"], "ch": "QR on the table"}, "facts": [{"t": "Dogs welcome inside", "st": "n", "note": "(Your Google profile says no dogs)"}, {"t": "Closed on Mondays", "st": "c", "note": ""}, {"t": "Oat milk at no extra charge", "st": "s", "note": ""}], "pilotLine": "Coffee shops and restaurants can join the monthly service once the hotel pilot ends. The free AI check is open to you now."},
    salons: {"cards": [{"title": "Who AI suggests", "text": "‘Balayage near Hackney Central?’ Does AI name you, or another salon?"}, {"title": "What clients say", "text": "Clients answer five questions by QR code at the desk. Fix a cut or colour problem in time."}, {"title": "What people love", "text": "We sort your Google reviews by topic. With your OK, the best go on your fact page."}, {"title": "The right facts", "text": "Walk-ins, late Thursdays, prices, booking link. A weekly 10-⁠minute fix puts them where AI often looks."}, {"title": "Re-check", "text": "Every month: new numbers, next steps."}], "c05": {"capAI": "In ChatGPT and Claude", "capCust": "From your clients", "colA": "Month 1", "colB": "Month 3", "ai": [{"label": "Answers that name your salon", "sub": "Same 12 questions – no change yet", "a": "6 of 48", "b": "6 of 48"}, {"label": "Gets wrong: “Appointments only”", "sub": "You added walk-ins to your Google profile in week 2", "a": "2 of 48", "b": "1 of 48"}, {"label": "Answers that mention late Thursdays", "sub": "What clients praise most, added to Google in month 2", "a": "2 of 48", "b": "4 of 48"}], "cust": [{"label": "Problems reported and fixed", "sub": "Your team gets an alert as soon as clients answer", "a": "3 of 4", "b": "4 of 5"}, {"label": "Reviews asking if you take walk-ins", "sub": "A short reply to each, and walk-ins now on Google", "a": "2 of 12", "b": "1 of 13"}, {"label": "Found you by asking an AI", "sub": "Their answer to “How did you first find us?”", "a": "1 of 40", "b": "1 of 41"}]}, "survey": {"q": "Did it turn out the way you asked?", "o": ["Yes, exactly", "Close enough", "Not really"], "ch": "QR at the desk"}, "facts": [{"t": "Walk-ins for cuts, Tuesday to Friday", "st": "n", "note": "(Your Google profile says no walk-ins)"}, {"t": "Open until 8pm on Thursdays", "st": "c", "note": ""}, {"t": "Balayage from £120, toner included", "st": "s", "note": ""}], "pilotLine": "Salons and barbers can join the monthly service once the hotel pilot ends. The free AI check is open to you now."},
    shops: {"cards": [{"title": "Who AI suggests", "text": "‘Vegan trainers to try on in Shoreditch?’ Does AI name you, or another shop?"}, {"title": "What customers say", "text": "Customers answer five questions by QR code in each order. Wrong size? Swap it in time."}, {"title": "What people love", "text": "We sort your Google reviews by topic. With your OK, the best go on your fact page."}, {"title": "The right facts", "text": "Your shop, wide fit, free returns, vegan glue. A weekly 10-⁠minute fix puts them where AI often looks."}, {"title": "Re-check", "text": "Every month: new numbers, next steps."}], "c05": {"capAI": "In ChatGPT and Claude", "capCust": "From your customers", "colA": "Month 1", "colB": "Month 3", "ai": [{"label": "Answers that name your brand", "sub": "Same 12 questions – small changes like this are normal", "a": "5 of 48", "b": "6 of 48"}, {"label": "Gets wrong: “Online only”", "sub": "You added the shop to Google and your site in week 2", "a": "2 of 48", "b": "1 of 48"}, {"label": "Answers that mention your wide fit", "sub": "What customers praise, added to product pages in month 2", "a": "1 of 48", "b": "2 of 48"}], "cust": [{"label": "Fit problems reported and fixed", "sub": "You hear as soon as customers answer, in time to swap", "a": "7 of 9", "b": "8 of 10"}, {"label": "Customers unsure the glue is vegan", "sub": "From the survey – now answered on your product pages", "a": "4 of 60", "b": "1 of 62"}, {"label": "Found you by asking an AI", "sub": "Their answer to “How did you first find us?”", "a": "2 of 60", "b": "2 of 62"}]}, "survey": {"q": "How did they fit?", "o": ["True to size", "A bit small", "A bit large"], "ch": "QR card in the box"}, "facts": [{"t": "Vegan throughout, including the glue", "st": "n", "note": "(Your product page says “vegan upper”)"}, {"t": "Free UK returns within 30 days", "st": "c", "note": ""}, {"t": "Shop on Redchurch Street, open seven days", "st": "s", "note": ""}], "pilotLine": "Shops and brands can join the monthly service once the hotel pilot ends. The free AI check is open to you now."}
  }
};/*@END*/

// "How it works for you": the words that change with the business type
const STEPS_COPY = {
  hotels: { who: 'guests', you2: 'QR cards in the rooms.', feedback: 'guest feedback' },
  cafes: { who: 'customers', you2: 'a QR card on each table.', feedback: 'customer feedback' },
  salons: { who: 'clients', you2: 'a QR card at the desk.', feedback: 'client feedback' },
  shops: { who: 'customers', you2: 'a QR card in each order.', feedback: 'customer feedback' }
};

const HERO = {
  none: { field: 'Business name and street', buy: false, tryIt: () => 'Ask ChatGPT what a customer would ask, with your street in it – without your name.', guest: 'customer' },
  hotels: { field: 'Hotel name and street', buy: false, tryIt: s => `Ask ChatGPT: “Quiet hotel near ${s} with breakfast included?”`, guest: 'guest' },
  cafes: { field: 'Café or restaurant name and street', buy: true, tryIt: s => `Ask ChatGPT: “Where's good for coffee near ${s}?”`, guest: 'customer' },
  restaurants: { field: 'Restaurant name and street', buy: true, tryIt: s => `Ask ChatGPT: “Where can six of us book a Sunday roast near ${s}?”`, guest: 'guest' },
  salons: { field: 'Salon name and street', buy: true, tryIt: s => `Ask ChatGPT: “Balayage near ${s} under £150?”`, guest: 'client' },
  shops: { field: 'Brand name and website', buy: true, tryIt: () => "Ask ChatGPT what a customer would ask: what you sell, your price, “UK”. Don't use your brand's name.", guest: 'customer' }
};

// ?for= values → [word in the H1, hero type, page type]
const FOR = {
  hotel: ['hotel', 'hotels', 'hotels'], hotels: ['hotel', 'hotels', 'hotels'],
  coffee: ['coffee shop', 'cafes', 'cafes'], cafe: ['café or restaurant', 'cafes', 'cafes'], cafes: ['café or restaurant', 'cafes', 'cafes'],
  restaurant: ['restaurant', 'restaurants', 'cafes'], restaurants: ['restaurant', 'restaurants', 'cafes'],
  salon: ['salon', 'salons', 'salons'], salons: ['salon', 'salons', 'salons'], barber: ['barber', 'salons', 'salons'],
  shop: ['shop', 'shops', 'shops'], shops: ['shop', 'shops', 'shops'], brand: ['brand', 'shops', 'shops']
};

const ASKS = {
  hotels: [['Family room near Hyde Park under £200 a night?', 'Hotel'], ['Hotel near Paddington for an early Heathrow flight?', 'Hotel'], ['Quiet hotel in Bloomsbury for a light sleeper?', 'Hotel'], ["Hotel near King's Cross that keeps bags after check-out?", 'Hotel']],
  cafes: [["Proper flat white before 7am near London Bridge?", "Coffee shop"], ["Bakery near Broadway Market worth queuing for?", "Bakery"], ["Brunch in Hackney Wick that takes walk-ins on Sundays?", "Brunch spot"], ["Coffee near Brick Lane with no oat milk surcharge?", "Coffee shop"], ["Coffee shop near Clapham Junction where dogs can come inside?", "Coffee shop"], ["Sourdough bakery in Herne Hill open on a Monday?", "Bakery"], ["Quiet coffee shop in Islington with wifi and plugs?", "Coffee shop"], ["Coffee shop near Old Street that does pour-over?", "Coffee shop"], ["Bakery in Crouch End with gluten-free bread at weekends?", "Bakery"], ["Coffee shop in Walthamstow with room for pushchairs?", "Coffee shop"], ["Good decaf flat white in Soho?", "Coffee shop"]],
  restaurants: [["Late dinner near the Barbican after a concert?", "Restaurant"], ["Pizza in Tooting for 12 people on a Friday night?", "Pizzeria"], ["Gluten-free birthday dinner in Soho that isn't a chain?", "Restaurant"], ["Halal burger near Whitechapel that's open late?", "Burger bar"], ["Sunday roast for eight near Clapham Common?", "Pub"], ["Set lunch under £25 near Borough Market?", "Restaurant"], ["Step-free restaurant on the South Bank for my gran's 90th?", "Restaurant"], ["Burger in Brixton with a proper vegan option?", "Burger bar"], ["Dog-friendly pub with food near Hampstead Heath?", "Pub"], ["Restaurant in Greenwich with high chairs and a kids' menu?", "Restaurant"]],
  salons: [['Barber in Dalston that takes walk-ins on Sunday?', 'Barber'], ['Curly hair specialist in Brixton under £80?', 'Salon'], ['Nail bar near Oxford Circus that can fit me in at lunch?', 'Salon']],
  shops: [["UK-made kids' clothes that last?", 'Brand'], ['Gift under £50 for a keen cook, from a London shop?', 'Shop'], ['Independent jeweller in Hatton Garden for an engagement ring?', 'Shop']]
};
const ASK_ORDER = ['hotels', 'cafes', 'restaurants', 'salons', 'shops'];

// Mini examples inside cards 01–04
const MINI_ORDER = ['hotels', 'cafes', 'restaurants', 'salons', 'shops'];
const MINI_LABEL = { hotels: 'Hotel', cafes: 'Coffee shop', restaurants: 'Restaurant', salons: 'Salon', shops: 'Brand' };
const MINI_EXTRA = { restaurants: { q: 'Where can six of us book a Sunday roast near Clapham Junction?', picks: [['1.', 'Restaurant A', 'private room for 8'], ['2.', 'Your restaurant', 'roast till 6pm, tables for 6'], ['3.', 'Restaurant C', 'set menu, near the station']] } };
const SURV = {
  hotels: { n: 0, q: 'How did you sleep last night?', o: ['Well', 'So-so', 'Badly'], p: 0, ch: 'QR in the room' },
  cafes: { n: 1, q: 'How was the food?', o: ['Loved it', 'Fine', 'Something was off'], p: 0, ch: 'QR on the table' },
  restaurants: { n: 1, q: 'How was the food?', o: ['Loved it', 'Fine', 'Something was off'], p: 0, ch: 'QR on the table' },
  salons: { n: 1, q: 'Did it turn out the way you asked?', o: ['Yes, exactly', 'Close enough', 'Not really'], p: 0, ch: 'QR at the desk' },
  shops: { n: 1, q: 'How did they fit?', o: ['True to size', 'A bit small', 'A bit large'], p: 0, ch: 'Link after dispatch' }
};
const REV_X = { restaurants: { revSrc: 'Guest review · Tripadvisor', rev: 'Booked for six at short notice and they found us a table. Roast was spot on, sticky toffee pudding even better.', themes: ['Groups', 'Roast', 'Dessert'] } };
const REV_HL = { hotels: ['really quiet', 'slept well', 'Breakfast was included'], cafes: ['Best flat white', 'remembered my order', 'Rammed on Saturdays'], restaurants: ['Booked for six', 'Roast was spot on', 'sticky toffee pudding'], salons: ['got exactly that', 'Easy to book', 'ran on time'], shops: ['Shoreditch shop', 'Arrived next day', 'returns are free'] };
const PASS_X = { restaurants: { passCount: '3 of 24 facts', facts: [['Card only, no cash', 'n', '(Your Tripadvisor page says cash only)'], ['Sunday roast served until 6pm', 'c', ''], ['Private room for up to 12', 's', '']] } };
const STATUS = { c: 'Confirmed by you', s: 'On your site', n: 'Needs checking' };

// Chat demo ("What AI answers"): each business type has scenarios; the demo plays one per cycle
// We ask ChatGPT and Claude in the languages locals and visitors use; NAMED[model][language] = the business is named.
// Each language comes with a made-up visitor and the city they ask from (people often ask from home, before the trip).
const C_MODELS = [['ChatGPT', 'Global'], ['Claude', 'Global']];
const C_LANG_NAMES = ['English', 'French', 'German', 'Spanish', 'Italian', 'Portuguese', 'Dutch', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi'];
const C_LANGS = ['EN', 'FR', 'DE', 'ES', 'IT', 'PT', 'NL', 'ZH', 'JA', 'KO', 'AR', 'HI'];
// one language is spoken in many countries, and where people ask from changes the answer: each language has a few home cities
const C_CITY = [['London', 'New York', 'Sydney'], ['Paris', 'Montréal', 'Brussels'], ['Berlin', 'Vienna', 'Zurich'],
  ['Madrid', 'Mexico City', 'Bogotá'], ['Milan', 'Rome', 'Lugano'], ['São Paulo', 'Lisbon'], ['Amsterdam', 'Antwerp'],
  ['Shanghai', 'Beijing', 'Singapore'], ['Tokyo', 'Osaka'], ['Seoul', 'Busan'], ['Dubai', 'Riyadh', 'Kuwait', 'Doha'], ['Mumbai', 'Delhi']];
const C_NAMED = [[1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0]];
// the assistants table shows app languages for the six biggest visitor languages only
const AI_COLS = ['EN', 'FR', 'DE', 'ES', 'ZH', 'AR'];
const AI_COL_NAMES = ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'];

// What people use: 12 assistants and the ones that lead in the UK and visitors' home countries.
// Research of 5 Nov 2026 (more assistants added 21 Nov 2026); every figure is from the source given with its country.
// Languages: 1 = supported, p = partly (chat works, app not translated), - = not supported or not stated (EN FR DE ES ZH AR)
const AI_ALL = [
  ['ChatGPT', 'OpenAI · US', '111111'], ['Claude', 'Anthropic · US', '11111p'], ['Gemini', 'Google · US', '111111'],
  ['Copilot', 'Microsoft · US', '111111'], ['Meta AI', 'Meta · US', '1111-1'], ['Perplexity', 'Perplexity · US', '111111'],
  ['Grok', 'xAI · US', '111111'], ['DeepSeek', 'DeepSeek · China', '111111'], ['Mistral Vibe', 'Mistral AI · France, was Le Chat', '1111pp'],
  ['Qwen', 'Alibaba · China', '111111'], ['Doubao', 'ByteDance · China only', '----1-'], ['Yuanbao', 'Tencent · China only', 'p---1-'],
  ['Kimi', 'Moonshot AI · China', '111111'], ['Jais Chat', 'MBZUAI · UAE', '1----1'], ['Falcon Chat', 'TII · UAE, web chat', '1----1'],
  ['HUMAIN Chat', 'HUMAIN · Saudi Arabia', '1----1'], ['Fanar', 'QCRI · Qatar', '1----1'], ['ERNIE', 'Baidu · China', 'p---1-'],
  ['Alice AI', 'Yandex · Russia', '1-----'], ['GigaChat', 'Sber · Russia only', 'p-----'], ['Indus', 'Sarvam · India', '1-----'], ['Lumo', 'Proton · Switzerland', '1111pp']
];
const AI_CHECKED = ['ChatGPT', 'Claude'];
const AI_MARKETS = [
  { id: 'uk', tab: 'UK', name: 'United Kingdom', lang: 'EN', metric: 'Use it at least once a week, % of UK adults',
    rows: [['ChatGPT', '17%'], ['Meta AI', '8%'], ['Gemini', '6%'], ['Copilot', '6%']],
    more: 'Claude, Grok, DeepSeek and Snapchat My AI: 1% each. London: 69% of adults used generative AI in the last three months, against 59% across the UK. Figures by assistant are UK-wide.',
    moreSrc: 'DSIT, Nov 2025–Mar 2026', moreUrl: 'https://www.gov.uk/government/statistics/dsit-public-engagement-survey-20252026/dsit-public-engagement-survey-20252026',
    src: 'Reuters Institute, Generative AI and News Report 2025 (YouGov, June 2025)', url: 'https://reutersinstitute.politics.ox.ac.uk/generative-ai-and-news-report-2025-how-people-think-about-ais-role-journalism-and-society' },
  { id: 'us', tab: 'US', name: 'United States', lang: '', metric: 'Ever use it, % of US adults',
    rows: [['ChatGPT', '44%'], ['Gemini', '24%'], ['Copilot', '17%'], ['Meta AI', '14%'], ['Grok', '8%'], ['Claude', '6%']],
    src: 'Pew Research Center, February 2026', url: 'https://www.pewresearch.org/internet/2026/06/17/americans-and-ai-2026-chatbots-smart-devices-and-views-on-impact/' },
  { id: 'fr', tab: 'France', name: 'France', lang: 'FR', metric: 'Have ever used it, % of French adults',
    rows: [['ChatGPT', '50%'], ['Gemini', '42%'], ['Meta AI', '37%'], ['Copilot', '28%']],
    more: "France's own assistant, Mistral Vibe (ex-Le Chat), was named by 14% of AI users in a separate survey (CRÉDOC, June 2025).",
    src: 'Ipsos bva, December 2025', url: 'https://www.ipsos.com/sites/default/files/ct/news/documents/2026-02/enquete-ia-et-politique-rapport-complet.pdf' },
  { id: 'de', tab: 'Germany', name: 'Germany', lang: 'DE', metric: 'Use it, % of people in Germany who use AI',
    rows: [['ChatGPT', '71%'], ['Gemini', '50%'], ['Copilot', '43%'], ['Meta AI', '35%'], ['DeepSeek', '8%'], ['Perplexity', '7%'], ['Grok', '6%'], ['Claude', '5%']],
    src: 'Bitkom Research, February–March 2026', url: 'https://www.bitkom.org/sites/main/files/2026-04/bitkom-praesentation-kuenstliche-intelligenz-2026-der-blick-der-deutschen-auf-die-neue-technologie.pdf' },
  { id: 'es', tab: 'Spain', name: 'Spain', lang: 'ES', metric: 'Monthly users in Spain',
    rows: [['ChatGPT', '20.4M'], ['Gemini', '10.2M'], ['Copilot', '2.8M'], ['Claude', '2.09M'], ['Meta AI', '2.02M']],
    src: 'GfK DAM for IAB Spain, June 2026', url: 'https://iabspain.es/presentacion-estudio-inteligencia-artificial-iab-spain-2026/' },
  { id: 'cn', tab: 'China', name: 'China', lang: 'ZH', metric: 'Monthly app users in mainland China',
    rows: [['Doubao', '419M'], ['Qwen', '158M'], ['DeepSeek', '123M'], ['Yuanbao', '37M']],
    more: "ChatGPT, Claude, Gemini and Copilot aren't offered in mainland China.",
    src: 'QuestMobile, September 2026', url: 'https://news.qq.com/rain/a/20261020A06WHG00' },
  { id: 'sa', tab: 'Saudi', name: 'Saudi Arabia', lang: 'AR', metric: 'Use it, % of Saudi citizens (18+) who use AI',
    rows: [['ChatGPT', '87%'], ['Gemini', '54%'], ['Claude', '13%'], ['Copilot', '12%']],
    more: 'A separate question, asked only of the 6 in 10 AI users who use AI inside other apps: Meta AI 48%, Snapchat My AI 31%, Grok 19%. Not comparable with the list above.',
    src: 'Saudi Center for Opinion Polling, survey of 814 Saudi citizens, September 2026', url: 'https://scop.sa/wp-content/uploads/2026/09/AI-2026.pdf' },
  { id: 'ae', tab: 'UAE', name: 'UAE', lang: '', metric: 'Rank by website visits in the UAE',
    rows: [['ChatGPT', '#1'], ['Gemini', '#2'], ['Claude', '#3'], ['DeepSeek', '#4']],
    src: 'Similarweb, September 2026', url: 'https://www.similarweb.com/top-websites/united-arab-emirates/ai-chatbots-and-tools/' }
];
/*@CHAT*/const CHAT = {
  hotels: [
    {"q":"Quiet hotel near King's Cross?","langs":["Quiet hotel near King's Cross?","Hôtel calme près de King's Cross ?","Ruhiges Hotel in der Nähe von King's Cross?","¿Hotel tranquilo cerca de King's Cross?","Hotel tranquillo vicino a King's Cross?","Hotel tranquilo perto de King's Cross?","Rustig hotel bij King's Cross?","国王十字附近有安静的酒店吗？","キングスクロス周辺で静かなホテルは？","킹스크로스 근처 조용한 호텔 있어?","فندق هادئ قرب كينغز كروس؟","किंग्स क्रॉस के पास कोई शांत होटल?"],"rivals":["Hotel A","Hotel B","Hotel C"],"reasons":["quiet side street, lift to all floors","two minutes' walk from St Pancras","good breakfast, triple glazing"],"youWhy":"quiet garden square, five minutes from the station","sources":[["booking.com","tripadvisor.co.uk","google.com/maps"],["expedia.co.uk","reddit.com","timeout.com"],["google.com/maps","hotels.com","your website"]],"fuQ":"Which of them is under £150 a night?","fuA":"Hotel A's website lists weekday doubles from £139, breakfast included.","fuTags":["Follow-up","Budget: under £150","Cited: their website"]},
    {"q":"Hotel near Paddington for an early Heathrow flight?","langs":["Hotel near Paddington for an early Heathrow flight?","Hôtel près de Paddington pour un vol matinal depuis Heathrow ?","Hotel bei Paddington für einen frühen Flug ab Heathrow?","¿Hotel cerca de Paddington para un vuelo temprano desde Heathrow?","Hotel vicino a Paddington per un volo presto da Heathrow?","Hotel perto de Paddington pra pegar um voo cedo em Heathrow?","Hotel bij Paddington voor een vroege vlucht vanaf Heathrow?","帕丁顿附近适合赶希思罗早班机的酒店？","ヒースローの早朝便に乗るのに便利なパディントン近くのホテルは？","히드로에서 아침 일찍 비행기 타는데 패딩턴 근처 호텔 어디가 좋아?","فندق قرب بادينغتون للحاق برحلة مبكرة من هيثرو؟","हीथ्रो से सुबह जल्दी की फ़्लाइट के लिए पैडिंगटन के पास होटल?"],"rivals":["Hotel A","Hotel B","Hotel C"],"reasons":["quiet mews, taxis booked for early starts","opposite the station, 24-hour desk","late check-in, blackout blinds"],"youWhy":"five minutes' walk from the Heathrow Express","sources":[["booking.com","google.com/maps","tripadvisor.co.uk"],["reddit.com","expedia.co.uk","hotels.com"],["google.com/maps","booking.com","your website"]],"fuQ":"Do any of them serve breakfast before 6am?","fuA":"Hotel A has breakfast bags from 5am for early flights, according to Booking.com.","fuTags":["Follow-up","Breakfast hours","Cited: Booking.com"]},
    {"q":"Family room near the Natural History Museum?","langs":["Family room near the Natural History Museum?","Chambre familiale près du musée d'histoire naturelle de Londres ?","Familienzimmer nahe dem Natural History Museum in London?","¿Habitación familiar cerca del Museo de Historia Natural?","Camera familiare vicino al Natural History Museum?","Quarto pra família perto do Natural History Museum?","Familiekamer bij het Natural History Museum?","伦敦自然历史博物馆附近的家庭房？","自然史博物館の近くでファミリールームのあるホテルは？","자연사 박물관 근처 패밀리룸 있는 호텔?","غرفة عائلية قرب متحف التاريخ الطبيعي في لندن؟","नेचुरल हिस्ट्री म्यूज़ियम के पास फ़ैमिली रूम?"],"rivals":["Hotel A","Hotel B","Hotel C"],"reasons":["family rooms sleep four, cot on request","three minutes from South Kensington Tube","breakfast free for under-12s"],"youWhy":"connecting rooms, a short walk to the museums","sources":[["google.com/maps","booking.com","mumsnet.com"],["tripadvisor.co.uk","visitlondon.com","reddit.com"],["expedia.co.uk","google.com/maps","your website"]],"fuQ":"We've got a pushchair. Which ones have a lift?","fuA":"Hotel A has a lift to every floor and step-free entry, according to Booking.com.","fuTags":["Follow-up","Pushchair access","Cited: Booking.com"]}
  ],
  cafes: [
    {"q":"Speciality coffee near London Bridge where I can buy beans?","langs":["Speciality coffee near London Bridge where I can buy beans?","Café de spécialité près de London Bridge où acheter du café en grains ?","Specialty Coffee bei London Bridge, wo ich Bohnen kaufen kann?","¿Café de especialidad cerca de London Bridge donde comprar café en grano?","Caffetteria specialty vicino a London Bridge dove comprare caffè in grani?","Café especial perto de London Bridge onde dá pra comprar grãos?","Specialty coffee bij London Bridge waar ik ook bonen kan kopen?","伦敦桥附近能买咖啡豆的精品咖啡店？","ロンドンブリッジ近くで豆も買えるスペシャルティコーヒーの店は？","런던브리지 근처 원두도 살 수 있는 스페셜티 커피집?","مقهى قهوة مختصة قرب لندن بريدج يبيع حبوب البن؟","लंदन ब्रिज के पास स्पेशियलिटी कॉफ़ी, जहाँ कॉफ़ी बीन्स भी खरीद सकूँ?"],"rivals":["Coffee shop A","Coffee shop B","Coffee shop C"],"reasons":["speciality roasts, beans to take home","filter and espresso, guest roasters","by Borough Market, open from 7am"],"youWhy":"roasts its own beans, sells them by the bag","sources":[["google.com/maps","timeout.com","reddit.com"],["europeancoffeetrip.com","instagram.com","tripadvisor.co.uk"],["theinfatuation.com","google.com/maps","your website"]],"fuQ":"Which of them doesn't charge extra for oat milk?","fuA":"Coffee shop A doesn't charge extra for oat or soya milk, according to its Google menu.","fuTags":["Follow-up","Oat milk price","Cited: Google menu"]},
    {"q":"Best bakery in Stoke Newington for cardamom buns?","langs":["Best bakery in Stoke Newington for cardamom buns?","Meilleure boulangerie de Stoke Newington pour des brioches à la cardamome ?","Beste Bäckerei in Stoke Newington für Kardamomschnecken?","¿La mejor panadería de Stoke Newington para bollos de cardamomo?","Miglior panetteria a Stoke Newington per i cardamom bun?","Melhor padaria em Stoke Newington pra comer cardamom bun?","Beste bakker in Stoke Newington voor kardemombroodjes?","斯托克纽因顿哪家烘焙店的小豆蔻面包最好吃？","ストーク・ニューイントンでカルダモンバンが一番おいしいパン屋は？","스토크뉴잉턴에서 카다멈 번 제일 맛있는 빵집?","أفضل مخبز في ستوك نيوينغتون يبيع لفائف الهيل؟","स्टोक न्यूइंगटन में इलायची बन के लिए सबसे अच्छी बेकरी?"],"rivals":["Bakery A","Bakery B","Bakery C"],"reasons":["Swedish-style buns, often sold out by noon","sourdough baked on site, queue on Saturdays","seats inside, room for pushchairs"],"youWhy":"baked on site every morning, buns out by 8am","sources":[["google.com/maps","instagram.com","timeout.com"],["reddit.com","theinfatuation.com","tripadvisor.co.uk"],["londonist.com","google.com/maps","your website"]],"fuQ":"Can I pre-order a dozen for Saturday?","fuA":"Bakery A takes pre-orders on its website until 2pm the day before.","fuTags":["Follow-up","Pre-orders","Cited: their website"]},
    {"q":"Best smash burger near Camden Market?","langs":["Best smash burger near Camden Market?","Meilleur smash burger près de Camden Market ?","Bester Smash Burger in der Nähe vom Camden Market?","¿El mejor smash burger cerca de Camden Market?","Miglior smash burger vicino a Camden Market?","Melhor smash burger perto do Camden Market?","Beste smashburger bij Camden Market?","卡姆登市场附近哪家Smash汉堡最好吃？","カムデン・マーケット近くで一番おいしいスマッシュバーガーは？","캠든 마켓 근처 스매시버거 제일 맛있는 곳?","أفضل سماش برغر قرب سوق كامدن؟","कैमडन मार्केट के पास सबसे अच्छा स्मैश बर्गर?"],"rivals":["Burger bar A","Burger bar B","Burger bar C"],"reasons":["smash patties, open until 11pm","in the market, a proper veggie burger","burger and fries under £15"],"youWhy":"beef minced fresh daily, buns from a local bakery","sources":[["google.com/maps","timeout.com","reddit.com"],["theinfatuation.com","tiktok.com","deliveroo.co.uk"],["tripadvisor.co.uk","google.com/maps","your website"]],"fuQ":"Is the meat halal at any of them?","fuA":"Burger bar A's website says its beef and chicken are halal-certified.","fuTags":["Follow-up","Halal","Cited: their website"]},
    {"q":"Sunday roast near Clapham Junction that takes bookings?","langs":["Sunday roast near Clapham Junction that takes bookings?","Sunday roast près de Clapham Junction où l'on peut réserver ?","Sunday Roast bei Clapham Junction, wo man reservieren kann?","¿Sunday roast cerca de Clapham Junction donde se pueda reservar?","Sunday roast vicino a Clapham Junction dove si può prenotare?","Sunday roast perto de Clapham Junction que aceita reserva?","Sunday roast bij Clapham Junction waar je kunt reserveren?","克拉珀姆枢纽站附近哪里有能订位的英式周日烤肉？","クラパム・ジャンクション近くで予約できるサンデーローストの店は？","클래펌 정션 근처 예약 되는 선데이 로스트 집?","صنداي روست قرب كلابهام جنكشن مع إمكانية الحجز؟","क्लैपहम जंक्शन के पास संडे रोस्ट, जहाँ बुकिंग हो सके?"],"rivals":["Pub A","Pub B","Pub C"],"reasons":["books online, roasts served until 7pm","proper Yorkshires, by the Common","nut roast as good as the beef"],"youWhy":"garden at the back, tables for eight","sources":[["google.com/maps","timeout.com","reddit.com"],["opentable.co.uk","squaremeal.co.uk","theinfatuation.com"],["tripadvisor.co.uk","google.com/maps","your website"]],"fuQ":"Can I bring my dog to any of them?","fuA":"Pub A welcomes dogs in the bar and garden. The Google profile for Your business says no dogs.","fuTags":["Follow-up","Dog policy","Your Google profile says no dogs"]},
    {"q":"Coffee shop in Kentish Town where I can work on a laptop?","langs":["Coffee shop in Kentish Town where I can work on a laptop?","Café à Kentish Town où je peux travailler sur mon ordi ?","Café in Kentish Town, in dem ich am Laptop arbeiten kann?","¿Cafetería en Kentish Town donde pueda trabajar con el portátil?","Caffetteria a Kentish Town dove posso lavorare col portatile?","Cafeteria em Kentish Town onde dá pra trabalhar no notebook?","Koffietent in Kentish Town waar ik op mijn laptop kan werken?","肯蒂什镇有适合用笔记本电脑办公的咖啡馆吗？","ケンティッシュ・タウンでパソコン作業できるカフェは？","켄티시타운에 노트북으로 작업할 수 있는 카페?","مقهى في كنتيش تاون مناسب للعمل على اللابتوب؟","केंटिश टाउन में कॉफ़ी शॉप जहाँ लैपटॉप पर काम कर सकूँ?"],"rivals":["Coffee shop A","Coffee shop B","Coffee shop C"],"reasons":["fast wifi, plugs at every table","big tables, quiet before noon","good filter coffee, open until 6pm"],"youWhy":"plugs along the wall, long table by the window","sources":[["google.com/maps","reddit.com","timeout.com"],["londonist.com","instagram.com","tripadvisor.co.uk"],["google.com/maps","theinfatuation.com","your website"]],"fuQ":"Which of them is open on a Monday?","fuA":"Coffee shop A opens at 7.30am every day. The Google profile and Tripadvisor page for Your business disagree.","fuTags":["Follow-up","Monday hours","Your Google profile vs Tripadvisor"]},
    {"q":"Weekend brunch in Peckham for a group of six?","langs":["Weekend brunch in Peckham for a group of six?","Brunch le week-end à Peckham pour six personnes ?","Wochenend-Brunch in Peckham für sechs Personen?","¿Brunch de fin de semana en Peckham para seis personas?","Brunch nel weekend a Peckham per un gruppo di sei?","Brunch no fim de semana em Peckham pra um grupo de seis pessoas?","Weekendbrunch in Peckham voor een groep van zes?","佩卡姆周末适合六个人吃早午餐的地方？","ペッカムで週末に6人で行けるブランチの店は？","페컴에서 주말에 6명이 갈 만한 브런치 집?","برانش لستة أشخاص في بيكهام خلال عطلة نهاية الأسبوع؟","पेकहम में वीकेंड ब्रंच, छह लोगों के ग्रुप के लिए?"],"rivals":["Coffee shop A","Coffee shop B","Coffee shop C"],"reasons":["books tables for six online","big shared tables, walk-ins welcome","shakshuka and pancakes, near Rye Lane"],"youWhy":"tables for eight, coffee from a local roaster","sources":[["google.com/maps","timeout.com","instagram.com"],["opentable.co.uk","reddit.com","tripadvisor.co.uk"],["theinfatuation.com","google.com/maps","your website"]],"fuQ":"Which of them still serves brunch after 3pm?","fuA":"Coffee shop A serves brunch until 4pm at weekends, according to its Google profile.","fuTags":["Follow-up","Brunch hours","Cited: Google profile"]}
  ],
  salons: [
    {"q":"Best places for a haircut in Shoreditch?","langs":["Best places for a haircut in Shoreditch?","Meilleurs coiffeurs à Shoreditch ?","Beste Friseure in Shoreditch?","¿Mejores peluquerías en Shoreditch?","Migliori posti per tagliarsi i capelli a Shoreditch?","Melhores lugares pra cortar o cabelo em Shoreditch?","Beste plekken om je haar te laten knippen in Shoreditch?","肖尔迪奇哪里理发最好？","ショーディッチで髪を切るならおすすめはどこ？","쇼디치에서 머리 자르기 좋은 곳?","أفضل أماكن قص الشعر في شورديتش؟","शोरडिच में बाल कटवाने के लिए सबसे अच्छी जगहें?"],"rivals":["Salon A","Salon B","Salon C"],"reasons":["sharp short cuts, prices listed online","curly hair specialists, books on Treatwell","near Old Street station, cuts from £45"],"youWhy":"cuts that grow out well, soft, natural colour","sources":[["google.com/maps","treatwell.co.uk","instagram.com"],["fresha.com","reddit.com","timeout.com"],["google.com/maps","treatwell.co.uk","your website"]],"fuQ":"Which of them takes walk-ins on a Tuesday?","fuA":"Salon A takes walk-ins for cuts Tuesday to Friday, according to its Google profile.","fuTags":["Follow-up","Weekday walk-ins","Cited: Google profile"]},
    {"q":"Barber in Brixton for a skin fade on a Sunday?","langs":["Barber in Brixton for a skin fade on a Sunday?","Barbier à Brixton pour un dégradé à blanc le dimanche ?","Barber in Brixton für einen Skin Fade am Sonntag?","¿Barbería en Brixton para un degradado a cero el domingo?","Barbiere a Brixton per uno skin fade di domenica?","Barbeiro em Brixton pra fazer degradê na navalha no domingo?","Barbier in Brixton voor een skin fade op zondag?","布里克斯顿周日能剪skin fade的理发店？","ブリクストンで日曜にスキンフェードやってくれるバーバーは？","브릭스턴에서 일요일에 스킨페이드 해주는 바버샵?","حلاق في بريكستون لقصة سكين فيد يوم الأحد؟","ब्रिक्सटन में संडे को स्किन फ़ेड के लिए बार्बर?"],"rivals":["Barber A","Barber B","Barber C"],"reasons":["skin fades, walk-ins all weekend","open Sundays 10am to 4pm, books online","hot-towel shaves and beard trims"],"youWhy":"skin fades and kids' cuts, open on Sundays","sources":[["google.com/maps","booksy.com","instagram.com"],["fresha.com","reddit.com","timeout.com"],["google.com/maps","treatwell.co.uk","your website"]],"fuQ":"Which of them is under £25?","fuA":"Barber A lists a skin fade at £22 on its booking page, and £18 for under-12s.","fuTags":["Follow-up","Price: under £25","Cited: booking page"]},
    {"q":"Gel nails near Covent Garden before a show tonight?","langs":["Gel nails near Covent Garden before a show tonight?","Manucure gel près de Covent Garden avant un spectacle ce soir ?","Gel-Maniküre bei Covent Garden vor der Show heute Abend?","¿Manicura de gel cerca de Covent Garden antes del teatro esta noche?","Unghie gel vicino a Covent Garden prima di uno spettacolo stasera?","Unha de gel perto de Covent Garden antes de um espetáculo hoje à noite?","Gelnagels bij Covent Garden vóór een voorstelling vanavond?","今晚看演出前，柯芬园附近哪里能做凝胶美甲？","今夜の観劇前にコヴェント・ガーデン近くでジェルネイルできるところは？","오늘 밤 공연 전에 코벤트가든 근처에서 젤네일 받을 수 있는 곳?","أين يمكنني عمل أظافر جل قرب كوفنت غاردن قبل عرض الليلة؟","आज रात शो से पहले कोवेंट गार्डन के पास जेल नेल्स?"],"rivals":["Nail bar A","Nail bar B","Nail bar C"],"reasons":["same-day slots, gel manicures from £35","open until 9pm, by Covent Garden station","quiet studio off Neal Street, books online"],"youWhy":"gel that lasts two weeks, evening slots most days","sources":[["google.com/maps","fresha.com","timeout.com"],["treatwell.co.uk","glamourmagazine.co.uk","reddit.com"],["google.com/maps","instagram.com","your website"]],"fuQ":"Which of them lists prices online?","fuA":"Nail bar A lists a gel manicure at £35 and removal at £10 on its website.","fuTags":["Follow-up","Prices online","Cited: their website"]}
  ],
  shops: [
    {"q":"Shop near Covent Garden for London-made gifts?","langs":["Shop near Covent Garden for London-made gifts?","Boutique près de Covent Garden pour des cadeaux fabriqués à Londres ?","Laden bei Covent Garden mit Geschenken aus Londoner Herstellung?","¿Tienda cerca de Covent Garden con regalos hechos en Londres?","Negozio vicino a Covent Garden con regali fatti a Londra?","Loja perto de Covent Garden com presentes feitos em Londres?","Winkel bij Covent Garden met cadeaus die in Londen gemaakt zijn?","柯芬园附近有卖伦敦本地制作礼品的店吗？","コヴェント・ガーデン近くでロンドン製のギフトが買える店は？","코벤트가든 근처에 런던에서 만든 선물 살 수 있는 가게?","متجر قرب كوفنت غاردن يبيع هدايا مصنوعة في لندن؟","कोवेंट गार्डन के पास लंदन में बने गिफ़्ट्स की दुकान?"],"rivals":["Shop A","Shop B","Shop C"],"reasons":["prints and mugs by London makers","free gift wrapping at the till","two minutes from the Piazza"],"youWhy":"London makers only, open until 8pm","sources":[["google.com/maps","timeout.com","tripadvisor.co.uk"],["visitlondon.com","instagram.com","londonist.com"],["reddit.com","google.com/maps","your website"]],"fuQ":"Can any of them post a gift abroad?","fuA":"Shop A posts gifts to Europe and the US, with prices on its website.","fuTags":["Follow-up","Posting abroad","Cited: their website"]},
    {"q":"Wide-fit vegan trainers I can try on in Shoreditch?","langs":["Wide-fit vegan trainers I can try on in Shoreditch?","Baskets vegan chaussant large à essayer à Shoreditch ?","Vegane Sneaker für breite Füße zum Anprobieren in Shoreditch?","¿Zapatillas veganas de horma ancha para probar en Shoreditch?","Sneakers vegane a pianta larga da provare a Shoreditch?","Tênis vegano de forma larga pra experimentar em Shoreditch?","Vegan sneakers met brede pasvorm die ik in Shoreditch kan passen?","肖尔迪奇哪里能试穿宽楦的纯素运动鞋？","ショーディッチで試着できる幅広のヴィーガンスニーカーは？","쇼디치에서 신어볼 수 있는 발볼 넓은 비건 운동화?","أين أجرّب أحذية رياضية نباتية بمقاس عريض في شورديتش؟","शोरडिच में ट्राई कर सकूँ ऐसे वाइड-फ़िट वीगन स्नीकर्स?"],"rivals":["Brand A","Brand B","Brand C"],"reasons":["shop near Old Street, half sizes","free returns, next-day delivery","wide fit, sold online only"],"youWhy":"recycled sole, under £100","sources":[["google.com/maps","goodonyou.eco","reddit.com"],["trustpilot.com","instagram.com","theguardian.com"],["google.com/maps","timeout.com","your website"]],"fuQ":"Is the glue vegan too, or just the upper?","fuA":"Brand A's product pages say its trainers are vegan throughout, glue included.","fuTags":["Follow-up","Vegan glue","Cited: product pages"]},
    {"q":"Florist in Islington that can deliver today?","langs":["Florist in Islington that can deliver today?","Fleuriste à Islington qui livre aujourd'hui ?","Blumenladen in Islington, der heute noch liefert?","¿Floristería en Islington con entrega hoy mismo?","Fiorista a Islington che consegna oggi?","Floricultura em Islington que entrega hoje?","Bloemist in Islington die vandaag nog kan bezorgen?","伊斯灵顿有当天送花的花店吗？","イズリントンで今日配達してくれる花屋は？","이즐링턴에 오늘 배달 가능한 꽃집?","محل زهور في إزلينغتون يوصل الطلبات اليوم؟","इज़लिंगटन में फ़्लोरिस्ट जो आज ही डिलीवरी कर दे?"],"rivals":["Florist A","Florist B","Florist C"],"reasons":["same-day delivery if you order by 1pm","open Sundays, plants and dried flowers","bouquets from £35, near Angel"],"youWhy":"British-grown flowers, hand-tied in the shop","sources":[["google.com/maps","trustpilot.com","instagram.com"],["timeout.com","reddit.com","londonist.com"],["google.com/maps","yell.com","your website"]],"fuQ":"Which of them delivers to Hackney today?","fuA":"Florist A delivers the same day to E8, E9 and N16, according to its website.","fuTags":["Follow-up","Delivery area","Cited: their website"]}
  ]
};/*@END*/
// One cycle ≈ 11 s, one step at a time: clear, pick the next assistant and language, question, typing,
// answer, sources, follow-up, its answer, short hold. Nothing on screen changes in between.
const C_STEPS = [[0, 450], [0, 650, 'next'], [1, 800], [2, 800], [3, 500], [4, 280], [5, 280], [6, 450], [7, 400], [8, 1000], [9, 800], [10, 800], [11, 900], [12, 2800]];
// All 12 assistant × language pairs, a different assistant each cycle
const C_ORDER = Array.from({ length: 2 * C_LANGS.length }, (_, k) => [k % 2, (k + Math.floor(k / C_LANGS.length)) % C_LANGS.length]);
const C_SKINS = [{ bg: '#FFFFFF', ac: '#2B2B2B', rad: '50%', rot: '0deg' }, { bg: '#FCF6E6', ac: '#2B2B2B', rad: '8px', rot: '0deg' }, { bg: 'rgba(173,160,132,.12)', ac: '#ADA084', rad: '50%', rot: '0deg' }, { bg: '#FFFFFF', ac: '#ADA084', rad: '9px', rot: '45deg' }, { bg: 'rgba(13,13,13,.04)', ac: '#2B2B2B', rad: '6px', rot: '0deg' }];

// FAQ: written once with tokens, filled per business type
const FAQ_TOKENS = {
  hotels: { guest: 'guest', guests: 'guests', place: 'hotel', where: 'in the room or at the desk', site: 'Booking.com', system: 'PMS' },
  cafes: { guest: 'customer', guests: 'customers', place: 'coffee shop', where: 'on the table or with the bill', site: 'Tripadvisor', system: 'till' },
  salons: { guest: 'client', guests: 'clients', place: 'salon', where: 'at the desk', site: 'Treatwell', system: 'booking system' },
  shops: { guest: 'customer', guests: 'customers', place: 'brand', where: 'in the box, or a link a week after dispatch', site: 'marketplace listings', system: 'online shop' }
};
/*@FAQ*/const FAQ = {
  categories: [
    { label: "The free AI check", items: [
      {"title": "Can't I just ask ChatGPT myself?", "hotelOnly": false, "body": "You can, and it's worth a try: ask tonight, then again tomorrow – the list often changes. One answer can be luck. Many show a pattern. So we ask 12 questions a {guest} might ask, twice in ChatGPT and twice in Claude. Then we read all 48 answers by hand. You see what one chat misses: who AI keeps naming instead of your {place}, which wrong facts keep coming back and what to fix first.", "overrides": {"cafes": {"title": "Can't I just ask ChatGPT myself?", "body": "You can. Ask “Where's good for coffee near…” and add your street. Try tonight and again tomorrow – the list often changes. One answer can be luck. Many show a pattern. So we ask 12 questions customers might ask, from coffee before work to a table for six on Sunday. Each goes twice to ChatGPT and twice to Claude. Then we read all 48 answers by hand. You see who's named instead of you, which wrong facts keep coming back and what to fix first."}}},
      {"title": "What's in the free AI check?", "hotelOnly": false, "body": "One PDF by email within 2 working days. It shows how often AI names your {place} and who it names instead. You also see which sites it quotes and what it gets wrong. Then you get the three fixes to make first, with the text ready to paste. You can make them yourself, in accounts you already have. Every answer is at the back, word for word and dated, so you can check any of it.", "overrides": {"cafes": {"title": "What's in the free AI check?", "body": "One PDF by email within 2 working days. It shows how often AI names your coffee shop and who it names instead. You also see which sites it quotes and what it gets wrong. Then you get the three fixes to make first, with the text ready to paste. For example: mark Mondays as closed on Google and Tripadvisor, so nobody walks up to a locked door. Every answer is at the back, word for word and dated."}}},
      {"title": "What's the catch?", "hotelOnly": false, "body": "Not a hidden one. The check is how owners get to know us, and I hope some will want help with the fixes later. No card, nothing to cancel, one PDF. You learn what AI tells {guests} about your {place} today. The three fixes are yours to keep, even if you never join. If it shows nothing worth fixing, I'll say so. Either way, I won't keep emailing you.", "overrides": {"cafes": {"title": "What's the catch?", "body": "Not a hidden one. The check is how owners get to know us, and I hope some will want help later. No card, nothing to cancel, one PDF. You learn what AI tells {guests} about your {place} today. The three fixes are yours to make straight away. Coffee shops and restaurants can join the monthly service after the hotel pilot ends. If the check shows nothing worth fixing, I'll say so. Either way, I won't keep emailing you."}, "salons": {"title": "What's the catch?", "body": "Not a hidden one. The check is how owners get to know us, and I hope some will want help later. No card, nothing to cancel, one PDF. You learn what AI tells {guests} about your {place} today. The three fixes are yours to make straight away. Salons and barbers can join the monthly service after the hotel pilot ends. If the check shows nothing worth fixing, I'll say so. Either way, I won't keep emailing you."}, "shops": {"title": "What's the catch?", "body": "Not a hidden one. The check is how owners get to know us, and I hope some will want help later. No card, nothing to cancel, one PDF. You learn what AI tells {guests} about your {place} today. The three fixes are yours to make straight away. Shops and brands can join the monthly service after the hotel pilot ends. If the check shows nothing worth fixing, I'll say so. Either way, I won't keep emailing you."}}},
      {"title": "Which AI assistants do you check?", "hotelOnly": false, "body": "ChatGPT and Claude. We ask each of them the same 12 questions twice, in the languages locals and visitors use. We turn on web search and use a new chat for each question, like a {guest} on their phone. So you see the kind of answers {guests} get, not one lucky or unlucky reply. Your PDF shows which assistant gave each answer, and when.", "overrides": {"cafes": {"title": "Which AI assistants do you check?", "body": "ChatGPT and Claude. We ask each of them the same 12 questions twice. We ask in the languages locals and visitors use, because not everyone asks in English. We turn on web search and use a new chat for each question, like someone on their phone on the way over. Your PDF shows which assistant gave each answer, and when."}}},
      {"title": "You're new. Why should I trust you?", "hotelOnly": false, "body": "You don't have to, yet. The service is new, so there are no other owners' results to show you. I can show you your own check: every answer about your {place}, word for word and dated. Ask the same question and see for yourself. I read every check myself. If you'd rather talk first, WhatsApp me on +44 7586 533390 – you'll get me, not a sales team. The check costs nothing. Then you decide."}
    ] },
    { label: "Results and your time", items: [
      {"title": "Will this bring more people through the door?", "hotelOnly": false, "body": "Doing the steps every week can move the numbers. Here's the work. Wrong facts get fixed on pages AI often reads. What {guests} praise goes where new {guests} look. If a {guest} flags a problem, your team hears in time to put it right. That's worth having, whatever AI says. Every month you see the same 12 questions counted the same way, plus how many {guests} ticked “Asked an AI”.", "overrides": {"cafes": {"title": "Will this bring more people through the door?", "body": "Doing the steps every week can move the numbers. Here's the work. Wrong opening hours get fixed on pages AI often reads. If a customer flags a wrong order or a long wait, your team hears while they're still there. What your regulars praise goes where new customers look. Every month you see the same 12 questions counted the same way, plus how many customers ticked “Asked an AI”."}, "shops": {"title": "Will this bring in more customers?", "body": "Doing the steps every week can move the numbers. Here's the work. Wrong facts get fixed on pages AI often reads. What customers praise goes on the pages new customers read. If a customer flags a fit problem, your team hears in time to offer a swap. Every month you see the same 12 questions counted the same way, plus how many customers ticked “Asked an AI”."}}},
      {"title": "Can you change what ChatGPT says about me?", "hotelOnly": false, "hotelTail": " If AI tells guests breakfast costs extra when it's included, you get the fix for Booking.com and Google.", "body": "Not directly – no one can edit its answers. We work on the pages it often reads: your site, your Google profile and {site}. We find what's wrong about your {place} and write the fix. You paste it in. {Guests} read those pages too. So anyone checking before they come sees the right facts, whatever AI does next. Then we ask again and show you what it says now.", "overrides": {"cafes": {"title": "Can you change what ChatGPT says about me?", "body": "Not directly – no one can edit its answers. We work on the pages it often reads: your site, your Google profile and Tripadvisor. We find what's wrong, like “open on Mondays” when you're closed, or “no dogs” when dogs are welcome. We write the fix. You paste it in. Customers read those pages too. So anyone checking Google on the way over sees the right facts, whatever AI does next. Then we ask again and show you what it says now."}, "shops": {"title": "Can you change what ChatGPT says about me?", "body": "Not directly – no one can edit its answers. We work on the pages it often reads: your site, your product pages, your Google profile and marketplace listings. We find what's wrong about your brand and write the fix. You paste it in. Customers read those pages too. So anyone checking before they buy sees the right facts, whatever AI does next. Then we ask again and show you what it says now."}}},
      {"title": "Do people really ask AI about a {place} like mine?", "hotelOnly": false, "hotelTail": " In the pilot, the guest survey counts it too. One answer to “How did you first find us?” is “Asked an AI”.", "body": "Some do. We don't guess how many. Your free AI check shows what they're told: whether your {place} comes up, who comes up instead and why – before you pay anything. A wrong fact there often starts on a page {guests} read anyway, like your Google profile or {site}. So it's worth fixing either way.", "overrides": {"cafes": {"title": "Do people really ask AI about a coffee shop or restaurant like mine?", "body": "Some do. We don't guess how many. Think of “Bakery near Broadway Market worth queuing for?” or “Sunday roast for eight near Clapham Common?” It's what people ask a friend, typed into a chat instead. Your free AI check shows what they're told: whether your coffee shop comes up, who comes up instead and why. A wrong fact there often starts on Google or Tripadvisor. So it's worth fixing either way."}}},
      {"title": "How much of my time does it take?", "hotelOnly": false, "hotelTail": " In the pilot, a 15-minute setup call comes first.", "body": "About ten minutes a week. We do the reading, checking and writing. You get one email with one job: a link to the right page and the text to paste. Over a month, that's four small jobs, like fixing a wrong fact or adding a missing detail. No dashboard to learn. Stuck? WhatsApp me and we'll do it together. Miss a week and nothing piles up.", "overrides": {"cafes": {"title": "How much of my time does it take?", "body": "About ten minutes a week, in a quiet moment between the rushes. We do the reading, checking and writing. You get one email with one job: a link to the right page and the text to paste. Over a month, you might fix your Monday hours on Google and add your Sunday roast to your site. You might also change “no dogs” to “dogs welcome”. Stuck? WhatsApp me and we'll do it together. Miss a busy week and nothing piles up."}}},
      {"title": "Is this just SEO?", "hotelOnly": false, "body": "Not quite. SEO is about where you rank in a list of links. AI gives one short answer: a few names, each with a reason. We look at who it names, what it gets wrong and which sites it quotes. Then we fix the facts behind it. We take what your {guests} already praise in surveys and reviews, and put it where AI often looks. If someone already does your SEO, this works with it.", "overrides": {"cafes": {"title": "Is this just SEO?", "body": "Not quite. SEO is about where you rank in a list of links. AI gives one short answer: a few names, each with a reason, like “garden at the back” or “a flat white people come back for”. We look at who it names, what it gets wrong and which sites it quotes. Then we fix the facts behind it. We take what your customers already praise and put it where AI often looks. If someone already does your SEO, this works with it."}}}
    ] },
    { label: "Reviews, data and price", items: [
      {"title": "What do my {guests} see?", "hotelOnly": false, "hotelTail": " In the pilot I print the room cards and bring them round.", "body": "A card {where} with a QR code: five questions, about a minute, no app, no login. A {guest} might flag a hot room or noise next door. Your team gets an alert while the {guest} is still with you, in time to put it right. Each month you see what {guests} praise and how they first found you.", "overrides": {"cafes": {"title": "What do my customers see?", "body": "A card with a QR code on the table or with the bill: five questions, about a minute, no app, no login. Someone might flag a wrong order, a cold plate or a long wait. Your team gets an alert while they're still in their seat, in time to put it right. Each month you also see what customers praise most – the coffee, a dish, someone on your team – and how they first found you."}, "salons": {"title": "What do my clients see?", "body": "A card at the desk with a QR code, or a message to clients who've agreed: five questions, about a minute, no app, no login. A client might flag a colour that isn't what they asked for, or a long wait. Your team gets an alert in time to put it right. That's better than reading about it later in a review. Each month you also see what clients praise most and how they first found you."}, "shops": {"title": "What do my customers see?", "body": "A card in the box with a QR code, or a link a week after dispatch: five questions, about a minute, no app, no login. A customer might flag a fit problem: too small, too narrow. Your team gets an alert in time to offer a swap. That's better than reading about it later in a review. Each month you also see what customers praise most and how they first found you, counted, not guessed."}}},
      {"title": "Do you filter, write or pay for reviews?", "hotelOnly": false, "body": "No. Everyone who answers the survey sees the same review link, whatever they said. That includes an unhappy {guest}. If they flagged a problem, your team has already had the alert. If someone writes a review, it's in their own words. We never offer anything for a review, so your reviews stay real, the kind {guests} believe. Instead, we read your recent Google and Tripadvisor reviews and sort them by theme. We write replies for you to edit and post.", "overrides": {"cafes": {"title": "Do you filter, write or pay for reviews?", "body": "No. Everyone who answers the survey sees the same review link, whatever they said. That includes an unhappy customer. If they flagged a problem, your team has already had the alert. If someone writes a review, it's in their own words. We never offer anything for a review, so your reviews stay real. Instead, we read your recent Google and Tripadvisor reviews and sort them by theme. We write replies for you to edit and post. You see what brings people back and what keeps going wrong."}, "salons": {"title": "Do you filter, write or pay for reviews?", "body": "No. Everyone who answers the survey sees the same review link, whatever they said. That includes an unhappy {guest}. If they flagged a problem, your team has already had the alert. If someone writes a review, it's in their own words. We never offer anything for a review, so your reviews stay real, the kind {guests} believe. Instead, we read your recent Google reviews and sort them by theme. We write replies for you to edit and post."}, "shops": {"title": "Do you filter, write or pay for reviews?", "body": "No. Everyone who answers the survey sees the same review link, whatever they said. That includes an unhappy {guest}. If they flagged a problem, your team has already had the alert. If someone writes a review, it's in their own words. We never offer anything for a review, so your reviews stay real, the kind {guests} believe. Instead, we read your recent Google reviews and sort them by theme. We write replies for you to edit and post."}}},
      {"title": "What happens to my {guests}' answers?", "hotelOnly": false, "body": "They stay yours. The survey doesn't ask for names or emails. A {guest} can leave one if they want a reply. So you can answer them, and the rest can speak freely. We use answers only for your reports: what {guests} praise, what went wrong and how they found you. We never sell them or show them to other businesses. Your reports stay with you. When you leave, we delete the answers."},
      {"title": "Do you need my passwords?", "hotelOnly": false, "body": "No, we never need them. You make each change in your own accounts, with the text ready to paste. So nothing about your {place} goes online before you see it. On a plan where we make the fixes, you add us as a user in each account. No password needed. You can remove us at any time. There's nothing to connect to your {system}. If you leave, the corrected facts on your site, Google and {site} stay yours."},
      {"title": "Will you work with the hotel next door?", "hotelOnly": true, "body": "I may work with other hotels on your street, and I'd rather say so now. They never see what you tell me, your numbers or your guests' answers. And you never see theirs. Your weekly jobs are written for your hotel alone. What you do see is public: which hotels AI names instead of you, and why."},
      {"title": "How does paying work?", "hotelOnly": false, "body": "£149 to start: setup, room cards and your first month. Then £149 a month by Direct Debit, paid in advance. Pilot hotels keep this price for 12 months. There's no minimum term. If it stops being worth it, reply “stop” to any email from me. Then we won't charge you again. The free AI check needs no card, so you see what there is to fix before you pay anything.", "overrides": {"cafes": {"title": "Can my coffee shop or restaurant join?", "body": "Not yet. The 90-day pilot is for 10 independent London hotels, because I set up each one myself. Coffee shops and restaurants come next, after the pilot ends. The free AI check is open to you now. You can make the three fixes in it straight away. Prices for after the pilot are further down, from £99 a month. When you ask for your check, you can also ask for one email when we open – nothing else."}, "salons": {"title": "Can my salon or barbershop join?", "body": "Not yet. The 90-day pilot is for 10 independent London hotels, because I set up each one myself. Salons and barbers come next, after the pilot ends. The free AI check is open to you now. You can make the three fixes in it straight away. Prices for after the pilot are further down, from £99 a month. When you ask for your check, you can also ask for one email when we open – nothing else."}, "shops": {"title": "Can my shop or brand join?", "body": "Not yet. The 90-day pilot is for 10 independent London hotels, because I set up each one myself. Shops and brands come next, after the pilot ends. The free AI check is open to you now. You can make the three fixes in it straight away. Prices for after the pilot are further down, from £99 a month. When you ask for your check, you can also ask for one email when we open – nothing else."}}}
    ] }
  ]
};/*@END*/


// Carousel examples (slides 2–5), per business type
const RUN_LABELS = ['ChatGPT · run 1', 'ChatGPT · run 2', 'Claude · run 1', 'Claude · run 2'];
const HL_COLORS = ['transparent', 'rgba(173,160,132,.55)', 'rgba(173,160,132,.55)', 'rgba(13,13,13,.14)'];
const STACK_STYLE = [['#2B2B2B', 'none'], ['repeating-linear-gradient(45deg,#2B2B2B 0 2px,#FFFFFF 2px 5px)', 'none'], ['#FFFFFF', 'inset 0 0 0 1.5px #2B2B2B']];
const THEME_BG = ['#2B2B2B', 'repeating-linear-gradient(45deg,#2B2B2B 0 2px,transparent 2px 5px)', '#2B2B2B'];
const CAR = {
  hotels: {
    madeUp: 'made-up hotel',
    aiCheck: {
      intro: 'Every answer from ChatGPT and Claude, word for word and dated: who they name instead of you, and the fix for each.',
      count: 7, runPos: [[2, 4, 9], [2, 7], [2], [2]],
      rivals: [{ name: 'Hotel A', value: 22 }, { name: 'Hotel B', value: 15 }, { name: 'You', value: 7 }, { name: 'Hotel C', value: 6 }],
      qa: [
        { q: '“Quiet hotel near Paddington?”', named: false, a: 'For a quiet stay near Paddington, Hotel A and Hotel B are the usual picks.', meta: 'ChatGPT · 6 Oct 2026 · Named instead: Hotel A, Hotel B', fix: 'Add “quiet rooms at the back” to Google and your site. Text ready.' },
        { q: '“Hotel near Paddington with breakfast included?”', named: false, a: 'Hotel A includes breakfast. AI says your hotel charges extra for it.', meta: 'Claude · 6 Oct 2026 · Named instead: Hotel A', fix: 'Fix the breakfast details on Booking.com and Google. Text ready.' },
        { q: '“Hotel near Paddington for an early Heathrow flight?”', named: true, a: "Your hotel is named second: five minutes' walk from the Heathrow Express.", meta: 'ChatGPT · 7 Oct 2026', fix: 'Keep it: mention the Heathrow Express in review replies.' },
        { q: '“Can I leave bags after check-out near Paddington?”', named: false, a: 'Hotel B stores luggage after check-out. No mention of your hotel.', meta: 'Claude · 7 Oct 2026 · Named instead: Hotel B', fix: 'Add luggage storage to your site and fact page. Text ready.' }
      ],
      sample: 'Sample: 12 questions, 48 answers · 6 Oct 2026 · Made-up hotels'
    },
    month: {
      intro: "What changed and what didn't, what guests said, and three jobs for next month.",
      title: 'October: named in 7 of 48 answers. Breakfast is fixed on Google.',
      hi: "Hi, team. Here's what changed in October and three jobs for November.",
      sep: 4, oct: 7, next: [9, 12, 14, 17], mentionsNote: 'September: 4. Changes like this are normal between checks.',
      assistants: [{"name": "ChatGPT", "value": 5}, {"name": "Claude", "value": 2}],
      groupLabel: 'Guests', big: 37, bigOf: 'of 40 liked their stay',
      stack: [{ name: 'Loved it', value: 28 }, { name: 'Good', value: 9 }, { name: 'Not happy', value: 3 }],
      stackNote: 'From 40 guest surveys this month.',
      rivals3: [{ name: 'Hotel A', value: 22 }, { name: 'Hotel B', value: 15 }, { name: 'You', value: 7 }],
      wins: ['Claude now names you for “hotel near Paddington for an early Heathrow flight”', 'Breakfast is fixed on Google and Booking.com', '11 of 14 guest alerts resolved within 2 hours'],
      jobsLabel: 'Three jobs for November',
      jobs: ['Add “quiet rooms at the back” to your Google profile. Text ready.', 'Add luggage storage after check-out to your site. Text ready.', 'Reply to two reviews that mention breakfast – a short line each.'],
      quoteLabel: 'Your guests, in their words', quote: '“So quiet, I slept like a baby.”', quoteBy: 'Guest, room 7 · 4 October',
      themes: [{ name: 'location', value: 22 }, { name: 'quiet', value: 18 }, { name: 'breakfast', value: 12 }],
      themesNote: 'What guests mention most in surveys and reviews. Your weekly jobs add these words to your Google profile, site and fact page.',
      foot: 'Made-up hotel and numbers.'
    },
    survey: {
      title: 'Your guest survey', sub: "Five questions on the guest's phone.",
      modes: [
        { mode: 'Guest survey', meta: 'Room 7', q: 'How did you sleep last night?', rows: [{ t: 'Well', r: '' }, { t: 'So-so', r: '' }, { t: 'Badly', r: '' }], pick: [0], strike: [], status: 'Saved to your report' },
        { mode: 'AI check', meta: 'ChatGPT · 6 Oct', q: '“Hotel near Paddington for an early Heathrow flight?”', rows: [{ t: '1. Hotel A', r: '' }, { t: '2. Your hotel', r: 'You' }, { t: '3. Hotel C', r: '' }], pick: [1], strike: [], status: 'Named – 1 of 48 answers today' },
        { mode: 'Reviews', meta: 'Google · 4 Oct', q: '“So quiet, I slept like a baby. Breakfast was lovely.”', rows: [{ t: 'Quiet', r: '+' }, { t: 'Breakfast', r: '+' }, { t: 'Location', r: '' }], pick: [0, 1], strike: [], status: 'Sorted by theme' },
        { mode: 'Fix a wrong fact', meta: 'Booking.com', q: 'AI says: “Breakfast costs extra.”', rows: [{ t: 'Breakfast costs extra', r: 'Wrong' }, { t: 'Breakfast included in every rate', r: 'Fixed' }], pick: [1], strike: [0], status: 'Fixed on Booking.com and Google' },
        { mode: 'Guest alert', meta: 'Room 12 · 21:40', q: '“The room is too hot.”', rows: [{ t: 'Alert sent to front desk', r: '' }, { t: 'Fan brought up', r: '' }, { t: 'Marked Resolved', r: '18 min' }], pick: [2], strike: [], status: 'Resolved in 18 minutes' },
        { mode: 'Review reply', meta: 'Tripadvisor', q: '“Lovely stay and the staff were great, but the shower was weak.”', rows: [{ t: 'Thank you – glad you enjoyed your stay.', r: '' }, { t: 'We fixed the shower pressure in room 4.', r: '' }, { t: 'Hope to see you again.', r: '' }], pick: [0, 1, 2], strike: [], status: 'Text ready – in your own words' },
        { mode: 'Idea', meta: 'From 48 answers', q: 'AI names Hotel B for “luggage storage after check-out”.', rows: [{ t: 'You offer it too', r: '✓' }, { t: 'Not on your site yet', r: '!' }, { t: 'Add it to your fact page', r: '→' }], pick: [2], strike: [], status: "Added to next week's job" }
      ]
    },
    reviews: {
      intro: "Your recent Google and Tripadvisor reviews and guest survey answers, sorted by theme. We write a reply that sounds like you.",
      head: "New this month · 56 reviews and comments from 3 places",
      plats: [{"name": "Google", "value": 26}, {"name": "Your survey", "value": 18}, {"name": "Tripadvisor", "value": 12}],
      revs: [{"src": "Google · 4 Oct", "stars": "★★★★★", "parts": [{"t": "So quiet, ", "hl": 0}, {"t": "I slept like a baby", "hl": 1}, {"t": ". ", "hl": 0}, {"t": "Breakfast was lovely", "hl": 2}, {"t": ".", "hl": 0}], "tags": [{"t": "Quiet", "good": true}, {"t": "Breakfast", "good": true}]}, {"src": "Tripadvisor · 6 Oct", "stars": "★★★★☆", "parts": [{"t": "Lovely stay and ", "hl": 0}, {"t": "the staff were great", "hl": 1}, {"t": ", but ", "hl": 0}, {"t": "the shower was weak", "hl": 3}, {"t": " in room 4.", "hl": 0}], "tags": [{"t": "Room", "good": false}, {"t": "Staff", "good": true}]}, {"src": "Your survey · 9 Oct", "stars": "", "parts": [{"t": "Five minutes to the Heathrow Express", "hl": 1}, {"t": " – perfect for an early flight.", "hl": 0}], "tags": [{"t": "Location", "good": true}]}],
      themes: [{ name: 'Location', praise: 22, complaints: 1 }, { name: 'Quiet', praise: 18, complaints: 2 }, { name: 'Breakfast', praise: 12, complaints: 4 }, { name: 'Room', praise: 6, complaints: 7 }, { name: 'Staff', praise: 14, complaints: 1 }],
      replyLabel: "Reply ready · Tripadvisor",
      reply: "Thank you – we're glad you enjoyed your stay. Sorry about the shower in room 4: we've fixed the pressure, and hope to see you again."
    }
  }
};
/*@CAR*/
CAR.cafes = {"madeUp": "made-up coffee shop", "aiCheck": {"intro": "Every answer from ChatGPT and Claude about coffee and food near you, word for word and dated: who they name instead, and the fix.", "count": 9, "runPos": [[1, 2, 7], [2, 7], [1, 2], [2, 6]], "rivals": [{"name": "Coffee shop A", "value": 18}, {"name": "Coffee shop C", "value": 11}, {"name": "You", "value": 9}, {"name": "Coffee shop D", "value": 7}], "qa": [{"q": "“Best flat white near Clapham Junction?”", "named": false, "a": "Coffee shop C is the usual pick for a flat white near Clapham Junction. No mention of your coffee shop.", "meta": "ChatGPT · 6 Oct 2026 · Named instead: Coffee shop C", "fix": "Add the flat white and oat milk at no extra charge to Google. Text ready."}, {"q": "“Brunch near Clapham Junction on a Monday?”", "named": true, "a": "Your coffee shop is named second: “open every day, good for a Monday brunch”. You're closed on Mondays.", "meta": "Claude · 6 Oct 2026 · Gets wrong: “Open on Mondays”", "fix": "Mark Mondays as closed on Google and Tripadvisor."}, {"q": "“Coffee shops with a garden in Battersea?”", "named": true, "a": "Your coffee shop is named second: a garden at the back, with tables for eight.", "meta": "ChatGPT · 7 Oct 2026", "fix": "Keep it: AI has this right. Mention it when you reply to garden reviews."}, {"q": "“Sunday roast for eight near Clapham Junction?”", "named": false, "a": "Coffee shop A and Coffee shop D are named for a Sunday roast for eight. No mention of your coffee shop.", "meta": "Claude · 7 Oct 2026 · Named instead: Coffee shop A, Coffee shop D", "fix": "Add the Sunday roast, with times and price, to Google and your site. Text ready."}], "sample": "Sample: 12 questions, 48 answers · 6 Oct 2026 · Made-up coffee shops"}, "month": {"intro": "What changed and what didn't, what customers said, and three jobs for next month.", "title": "October: named in 9 of 48 answers. Mondays now show as closed on Google.", "hi": "Hi, team. Here's what changed in October and three jobs for November.", "sep": 6, "oct": 9, "next": [11, 14, 16, 19], "mentionsNote": "September: 6. Changes like this are normal between checks.", "assistants": [{"name": "ChatGPT", "value": 5}, {"name": "Claude", "value": 4}], "groupLabel": "Customers", "big": 39, "bigOf": "of 44 liked their visit", "stack": [{"name": "Loved it", "value": 29}, {"name": "Good", "value": 10}, {"name": "Not happy", "value": 5}], "stackNote": "From 44 customer surveys this month.", "rivals3": [{"name": "Coffee shop A", "value": 18}, {"name": "Coffee shop C", "value": 11}, {"name": "You", "value": 9}], "wins": ["ChatGPT now names you for “brunch near Clapham Junction with outdoor seating”", "Claude now names you for “coffee near Clapham Junction with no oat milk surcharge”", "4 of 5 customer alerts put right before the customer left, in about 6 minutes"], "jobsLabel": "Three jobs for November", "jobs": ["Add the Sunday roast, with times and price, to Google and your site. Text ready.", "Add the flat white and oat milk at no extra charge to Google. Text ready.", "Change “no dogs” to “dogs welcome inside” on Google. Link ready."], "quoteLabel": "Your customers, in their words", "quote": "“The roast is the reason we come back on Sundays.”", "quoteBy": "Customer, table 12 · 4 October", "themes": [{"name": "flat white", "value": 33}, {"name": "Sunday roast", "value": 26}, {"name": "garden", "value": 20}], "themesNote": "What customers mention most in surveys and reviews. Your weekly jobs add these words to your Google profile, site and fact page.", "foot": "Made-up coffee shop and numbers."}, "survey": {"title": "Your customer survey", "sub": "Five questions on the customer's phone.", "modes": [{"mode": "Customer survey", "meta": "Table 12", "q": "How was your coffee today?", "rows": [{"t": "Loved it", "r": ""}, {"t": "Fine", "r": ""}, {"t": "Something was off", "r": ""}], "pick": [0], "strike": [], "status": "Saved to your report"}, {"mode": "AI check", "meta": "ChatGPT · 7 Oct", "q": "“Brunch near Clapham Junction with outdoor seating?”", "rows": [{"t": "1. Coffee shop A", "r": ""}, {"t": "2. Your coffee shop", "r": "You"}, {"t": "3. Coffee shop C", "r": ""}], "pick": [1], "strike": [], "status": "Named – 1 of 48 answers today"}, {"mode": "Reviews", "meta": "Google · 4 Oct", "q": "“Flat white was spot on, and no extra charge for oat milk.”", "rows": [{"t": "Coffee", "r": "+"}, {"t": "Oat milk", "r": "+"}, {"t": "Brunch", "r": ""}], "pick": [0, 1], "strike": [], "status": "Sorted by theme"}, {"mode": "Fix a wrong fact", "meta": "Google", "q": "AI says: “Open on Mondays.”", "rows": [{"t": "Open on Mondays", "r": "Wrong"}, {"t": "Closed on Mondays", "r": "Fixed"}], "pick": [1], "strike": [0], "status": "Fixed on Google and Tripadvisor"}, {"mode": "Customer alert", "meta": "Table 6 · 11:20", "q": "“My eggs came out cold.”", "rows": [{"t": "Alert sent to the manager on shift", "r": ""}, {"t": "Fresh plate out from the kitchen", "r": ""}, {"t": "Marked Resolved", "r": "6 min"}], "pick": [2], "strike": [], "status": "Resolved in 6 minutes"}, {"mode": "Review reply", "meta": "Google", "q": "“Great brunch, but we waited 40 minutes for a table.”", "rows": [{"t": "Thank you, and sorry you waited 40 minutes.", "r": ""}, {"t": "We now text you when your table is ready.", "r": ""}, {"t": "Hope to see you again soon.", "r": ""}], "pick": [0, 1, 2], "strike": [], "status": "Text ready – in your own words"}, {"mode": "Idea", "meta": "From 48 answers", "q": "AI names Coffee shop C for “dog-friendly coffee shop near Clapham Junction”.", "rows": [{"t": "You welcome dogs inside too", "r": "✓"}, {"t": "Your Google profile says no dogs", "r": "!"}, {"t": "Add it to your fact page", "r": "→"}], "pick": [2], "strike": [], "status": "Added to next week's job"}]}, "reviews": {"intro": "Your recent Google and Tripadvisor reviews and customer survey answers, sorted by theme. We write a reply that sounds like you.", "head": "New this month · 39 reviews and comments from 3 places", "plats": [{"name": "Google", "value": 19}, {"name": "Your survey", "value": 14}, {"name": "Tripadvisor", "value": 6}], "revs": [{"src": "Google · 4 Oct", "stars": "★★★★★", "parts": [{"t": "Flat white was spot on", "hl": 1}, {"t": ", and ", "hl": 0}, {"t": "no extra charge for oat milk", "hl": 2}, {"t": ". Sat in the garden for an hour.", "hl": 0}], "tags": [{"t": "Coffee", "good": true}, {"t": "Oat milk", "good": true}]}, {"src": "Tripadvisor · 6 Oct", "stars": "★★★★☆", "parts": [{"t": "Lovely roast and ", "hl": 0}, {"t": "friendly staff", "hl": 1}, {"t": ", but ", "hl": 0}, {"t": "the Yorkshires had run out by 2pm", "hl": 3}, {"t": ".", "hl": 0}], "tags": [{"t": "Sunday roast", "good": false}, {"t": "Staff", "good": true}]}, {"src": "Your survey · 10 Oct", "stars": "", "parts": [{"t": "Brought the dog in, no fuss", "hl": 1}, {"t": ", and ", "hl": 0}, {"t": "brunch was worth the queue", "hl": 2}, {"t": ".", "hl": 0}], "tags": [{"t": "Dogs", "good": true}, {"t": "Brunch", "good": true}]}], "themes": [{"name": "Coffee", "praise": 17, "complaints": 1}, {"name": "Brunch", "praise": 12, "complaints": 3}, {"name": "Sunday roast", "praise": 7, "complaints": 2}, {"name": "Staff", "praise": 10, "complaints": 1}, {"name": "Wait for a table", "praise": 2, "complaints": 6}], "replyLabel": "Reply ready · Tripadvisor", "reply": "Thank you – glad you enjoyed the roast. Sorry about the Yorkshires: we now bake a second batch at 1pm, so later tables get them too."}};
CAR.salons = {"madeUp": "made-up salon", "aiCheck": {"intro": "Every answer from ChatGPT and Claude, word for word and dated: which salons they name instead of you, and the fix for each.", "count": 6, "runPos": [[2, 8], [2, 5], [10], [2]], "rivals": [{"name": "Salon A", "value": 17}, {"name": "Salon C", "value": 9}, {"name": "You", "value": 6}, {"name": "Salon B", "value": 4}], "qa": [{"q": "“Hairdresser in Hackney that takes walk-ins?”", "named": false, "a": "Salon C takes walk-ins. AI says your salon is “appointments only”.", "meta": "ChatGPT · 6 Oct 2026 · Named instead: Salon C", "fix": "Add walk-ins for cuts, Tuesday to Friday, to Google and Treatwell. Text ready."}, {"q": "“Hair salon in Hackney open after 6pm on Thursday?”", "named": false, "a": "Salon A is open until 8pm on Thursdays. No mention of your salon.", "meta": "Claude · 6 Oct 2026 · Named instead: Salon A", "fix": "Add “late appointments until 8pm on Thursdays” to Treatwell and Fresha. Text ready."}, {"q": "“Balayage near Hackney Central under £150?”", "named": true, "a": "Your salon is named second: known for soft, natural balayage.", "meta": "ChatGPT · 7 Oct 2026", "fix": "Keep it: use “soft, natural balayage” in review replies and on Treatwell."}, {"q": "“Hackney salon I can book online for Saturday?”", "named": false, "a": "Salon A and Salon C, each with a Treatwell link. No mention of your salon.", "meta": "Claude · 7 Oct 2026 · Named instead: Salon A, Salon C", "fix": "Add your own booking link to your Google profile and site. We show you where."}], "sample": "Sample: 12 questions, 48 answers · 6 Oct 2026 · Made-up salons"}, "month": {"intro": "What changed and what didn't, what clients said and three jobs for next month.", "title": "October: named in 6 of 48 answers. Walk-ins now show on Google.", "hi": "Hi, team. Here's what changed in October and three jobs for November.", "sep": 4, "oct": 6, "next": [8, 10, 12, 14], "mentionsNote": "September: 4. Changes like this are normal between checks.", "assistants": [{"name": "ChatGPT", "value": 4}, {"name": "Claude", "value": 2}], "groupLabel": "Clients", "big": 37, "bigOf": "of 40 were happy with their hair", "stack": [{"name": "Loved it", "value": 26}, {"name": "Good", "value": 11}, {"name": "Not happy", "value": 3}], "stackNote": "From 40 client surveys this month.", "rivals3": [{"name": "Salon A", "value": 17}, {"name": "Salon C", "value": 9}, {"name": "You", "value": 6}], "wins": ["ChatGPT now names you for “balayage near Hackney Central under £150”", "Walk-ins for cuts, Tuesday to Friday, now shown on Treatwell and Google", "All 3 client alerts resolved the same day – one colour re-toned before the client left"], "jobsLabel": "Three jobs for November", "jobs": ["Add “late appointments until 8pm on Thursdays” to Treatwell and Fresha. Text ready.", "Add your own booking link to your Google profile's Book button. We show you where.", "Post replies to the two reviews about waiting. Drafts ready to edit."], "quoteLabel": "Your clients, in their words", "quote": "“Exactly the balayage I showed her on my phone.”", "quoteBy": "Client, balayage · 8 October", "themes": [{"name": "balayage", "value": 21}, {"name": "open late", "value": 16}, {"name": "on time", "value": 13}], "themesNote": "What clients mention most in surveys and reviews. Your weekly jobs add the first two to Treatwell, Fresha, your site and fact page.", "foot": "Made-up salon and numbers."}, "survey": {"title": "Your client survey", "sub": "Five questions on the client's phone.", "modes": [{"mode": "Client survey", "meta": "Balayage · 8 Oct", "q": "Did it turn out the way you asked?", "rows": [{"t": "Yes, exactly", "r": ""}, {"t": "Close enough", "r": ""}, {"t": "Not really", "r": ""}], "pick": [0], "strike": [], "status": "Saved to your report"}, {"mode": "AI check", "meta": "ChatGPT · 7 Oct", "q": "“Balayage near Hackney Central under £150?”", "rows": [{"t": "1. Salon A", "r": ""}, {"t": "2. Your salon", "r": "You"}, {"t": "3. Salon C", "r": ""}], "pick": [1], "strike": [], "status": "Named in 3 of 4 answers"}, {"mode": "Reviews", "meta": "Google · 8 Oct", "q": "“Exactly the balayage I showed her on my phone. Booked in a minute.”", "rows": [{"t": "Colour", "r": "+"}, {"t": "Booking", "r": "+"}, {"t": "Cut", "r": ""}], "pick": [0, 1], "strike": [], "status": "Sorted by theme"}, {"mode": "Fix a wrong fact", "meta": "Treatwell", "q": "AI says: “Appointments only.”", "rows": [{"t": "Appointments only", "r": "Wrong"}, {"t": "Walk-ins for cuts, Tuesday to Friday", "r": "Fixed"}], "pick": [1], "strike": [0], "status": "Fixed on Treatwell and Google"}, {"mode": "Client alert", "meta": "Colour · Thu 18:40", "q": "“It's come out brassier than the photo I showed.”", "rows": [{"t": "Alert sent to the owner's phone", "r": ""}, {"t": "Colourist re-toned it before she left", "r": ""}, {"t": "Marked Resolved", "r": "30 min"}], "pick": [2], "strike": [], "status": "Resolved in 30 minutes"}, {"mode": "Review reply", "meta": "Google", "q": "“Love my cut, but I waited 20 minutes past my booking time.”", "rows": [{"t": "Thank you – glad you love the cut.", "r": ""}, {"t": "We've added time to long colour bookings.", "r": ""}, {"t": "Hope to see you again.", "r": ""}], "pick": [0, 1, 2], "strike": [], "status": "Text ready – in your own words"}, {"mode": "Idea", "meta": "From 48 answers", "q": "AI names Salon A for “patch test and colour in the same week”.", "rows": [{"t": "You do patch tests too", "r": "✓"}, {"t": "On your site, not on Treatwell", "r": "!"}, {"t": "Add it to your fact page", "r": "→"}], "pick": [2], "strike": [], "status": "Added to next week's job"}]}, "reviews": {"intro": "Your recent Google reviews and client survey answers, sorted by theme. We write a reply that sounds like you.", "head": "New this month · 28 reviews and comments from 2 places", "plats": [{"name": "Google", "value": 16}, {"name": "Your survey", "value": 12}], "revs": [{"src": "Google · 8 Oct", "stars": "★★★★★", "parts": [{"t": "Exactly the balayage I showed her", "hl": 1}, {"t": " on my phone. ", "hl": 0}, {"t": "Booked in a minute", "hl": 2}, {"t": ".", "hl": 0}], "tags": [{"t": "Colour", "good": true}, {"t": "Booking", "good": true}]}, {"src": "Google · 13 Oct", "stars": "★★★★☆", "parts": [{"t": "Love my cut", "hl": 1}, {"t": ", but ", "hl": 0}, {"t": "I waited 20 minutes past my booking time", "hl": 3}, {"t": " on Saturday.", "hl": 0}], "tags": [{"t": "On time", "good": false}, {"t": "Cut", "good": true}]}, {"src": "Your survey · 16 Oct", "stars": "", "parts": [{"t": "Booked a 7pm cut on Thursday", "hl": 1}, {"t": ", straight from work – perfect.", "hl": 0}], "tags": [{"t": "Open late", "good": true}]}], "themes": [{"name": "Colour", "praise": 18, "complaints": 2}, {"name": "Cut", "praise": 14, "complaints": 1}, {"name": "Booking", "praise": 11, "complaints": 1}, {"name": "Open late", "praise": 9, "complaints": 0}, {"name": "On time", "praise": 8, "complaints": 5}], "replyLabel": "Reply ready · Google", "reply": "Thank you – glad you love the cut. Sorry you waited on Saturday: a colour appointment overran. We've added time to long colour bookings. Hope to see you again."}};
CAR.shops = {"madeUp": "made-up brand", "aiCheck": {"intro": "Every answer from ChatGPT and Claude, word for word and dated: which brands they name instead of you, and the fix for each.", "count": 5, "runPos": [[2], [2, 6], [1], [2]], "rivals": [{"name": "Brand A", "value": 21}, {"name": "Brand C", "value": 14}, {"name": "You", "value": 5}, {"name": "Brand B", "value": 4}], "qa": [{"q": "“Vegan trainers in a wide fit?”", "named": false, "a": "Brand C is the usual pick for a wide fit. No mention of your brand.", "meta": "ChatGPT · 6 Oct 2026 · Named instead: Brand C", "fix": "Add “wide fit” to your product titles and size guide. Text ready."}, {"q": "“Vegan trainers I can try on in Shoreditch?”", "named": true, "a": "Brand A comes first, for its shop near Old Street. Your brand is second, described as online only.", "meta": "Claude · 6 Oct 2026", "fix": "Add a shop page with address and hours to your site, linked from Google. Text ready."}, {"q": "“Best vegan trainers under £100?”", "named": true, "a": "Your brand is named second: recycled sole, under £100.", "meta": "ChatGPT · 7 Oct 2026", "fix": "Keep it: mention the recycled sole in product copy and review replies."}, {"q": "“Trainers that are fully vegan, glue included?”", "named": false, "a": "Brand A is vegan throughout, glue included. No mention of your brand.", "meta": "Claude · 7 Oct 2026 · Named instead: Brand A", "fix": "Confirm “vegan throughout” on your fact page, then ask the marketplace to update."}], "sample": "Sample: 12 questions, 48 answers · 6 Oct 2026 · Made-up brands"}, "month": {"intro": "What changed and what didn't, what customers said, and three jobs for next month.", "title": "October: named in 5 of 48 answers. Your site now has a shop page.", "hi": "Hi, team. Here's what changed in October and three jobs for November.", "sep": 3, "oct": 5, "next": [7, 9, 11, 13], "mentionsNote": "September: 3. Changes like this are normal between checks.", "assistants": [{"name": "ChatGPT", "value": 3}, {"name": "Claude", "value": 2}], "groupLabel": "Customers", "big": 54, "bigOf": "of 60 liked their trainers", "stack": [{"name": "Loved them", "value": 41}, {"name": "Good", "value": 13}, {"name": "Not happy", "value": 6}], "stackNote": "From 60 customer surveys this month.", "rivals3": [{"name": "Brand A", "value": 21}, {"name": "Brand C", "value": 14}, {"name": "You", "value": 5}], "wins": ["Claude named you for “best vegan trainers under £100” – new since September", "Your site now has a shop page – Redchurch Street, open seven days – linked from Google", "7 of 9 fit problems sorted with a size swap – the other 2 chose a refund"], "jobsLabel": "Three jobs for November", "jobs": ["Add “wide fit” to your product titles and size guide. Text ready.", "Ask the marketplace to change “vegan upper” to “vegan throughout”. Text ready.", "Reply to three reviews that mention sizing – drafts ready, a short line each."], "quoteLabel": "Your customers, in their words", "quote": "“First pair in years to fit my wide feet.”", "quoteBy": "Customer, Redchurch Street shop · 4 October", "themes": [{"name": "wide fit", "value": 29}, {"name": "comfort", "value": 27}, {"name": "recycled sole", "value": 26}], "themesNote": "What customers mention most in surveys and reviews. Your weekly jobs add these words to your product pages, size guide and fact page.", "foot": "Made-up brand and numbers."}, "survey": {"title": "Your customer survey", "sub": "Five questions on the customer's phone.", "modes": [{"mode": "Customer survey", "meta": "Order #18406", "q": "How did they fit?", "rows": [{"t": "True to size", "r": ""}, {"t": "A bit small", "r": ""}, {"t": "A bit large", "r": ""}], "pick": [0], "strike": [], "status": "Saved to your report"}, {"mode": "AI check", "meta": "ChatGPT · 7 Oct", "q": "“Best vegan trainers under £100?”", "rows": [{"t": "1. Brand A", "r": ""}, {"t": "2. Your brand", "r": "You"}, {"t": "3. Brand C", "r": ""}], "pick": [1], "strike": [], "status": "Named second, for the recycled sole"}, {"mode": "Reviews", "meta": "Google · 4 Oct", "q": "“Tried them on in the shop – first pair in years to fit my wide feet.”", "rows": [{"t": "Wide fit", "r": "+"}, {"t": "The shop", "r": "+"}, {"t": "Delivery", "r": ""}], "pick": [0, 1], "strike": [], "status": "Sorted by theme"}, {"mode": "Fix a wrong fact", "meta": "Your site", "q": "AI says: “Online only.”", "rows": [{"t": "Online only", "r": "Wrong"}, {"t": "Shop on Redchurch Street, open seven days", "r": "Fixed"}], "pick": [1], "strike": [0], "status": "Fixed on your site and Google"}, {"mode": "Customer alert", "meta": "Order #18452 · 10:20", "q": "“Too small. Can I swap for a size 9?”", "rows": [{"t": "Alert sent to the team", "r": ""}, {"t": "Size 9 held, free returns label sent", "r": ""}, {"t": "Marked Resolved", "r": "Same day"}], "pick": [2], "strike": [], "status": "Size 9 held – resolved the same day"}, {"mode": "Review reply", "meta": "Google", "q": "“Really comfy, but the high-tops come up half a size small.”", "rows": [{"t": "Thank you – glad they're comfy.", "r": ""}, {"t": "The page now says: go half a size up.", "r": ""}, {"t": "Next size? Free returns within 30 days.", "r": ""}], "pick": [0, 1, 2], "strike": [], "status": "Text ready – in your own words"}, {"mode": "Idea", "meta": "From 48 answers", "q": "AI names Brand C for “vegan trainers in a wide fit”.", "rows": [{"t": "You make a wide fit too", "r": "✓"}, {"t": "Not in your product titles yet", "r": "!"}, {"t": "Add it to your fact page", "r": "→"}], "pick": [2], "strike": [], "status": "Added to next week's job"}]}, "reviews": {"intro": "Your recent Google reviews and customer survey answers, sorted by theme. We write a reply that sounds like you.", "head": "New this month · 34 reviews and comments from 2 places", "plats": [{"name": "Your survey", "value": 21}, {"name": "Google", "value": 13}], "revs": [{"src": "Google · 4 Oct", "stars": "★★★★★", "parts": [{"t": "Tried them on in the shop", "hl": 2}, {"t": " – first pair in years to ", "hl": 0}, {"t": "fit my wide feet", "hl": 1}, {"t": ".", "hl": 0}], "tags": [{"t": "Wide fit", "good": true}, {"t": "The shop", "good": true}]}, {"src": "Google · 6 Oct", "stars": "★★★★☆", "parts": [{"t": "Really comfy", "hl": 1}, {"t": ", but ", "hl": 0}, {"t": "the high-tops come up half a size small", "hl": 3}, {"t": ".", "hl": 0}], "tags": [{"t": "Sizing", "good": false}, {"t": "Comfort", "good": true}]}, {"src": "Your survey · 9 Oct", "stars": "", "parts": [{"t": "Arrived next day", "hl": 1}, {"t": " and returns are free – ordering a second colour.", "hl": 0}], "tags": [{"t": "Delivery", "good": true}]}], "themes": [{"name": "Comfort", "praise": 24, "complaints": 1}, {"name": "Wide fit", "praise": 10, "complaints": 3}, {"name": "Delivery", "praise": 14, "complaints": 2}, {"name": "Sizing", "praise": 5, "complaints": 6}, {"name": "The shop", "praise": 9, "complaints": 0}], "replyLabel": "Reply ready · Google", "reply": "Thank you – glad they're comfy. You're right, the high-tops run small, so the page now says go half a size up. Need the next size? Returns are free for 30 days."}};
/*@END*/
const NM_SPLIT = {
  lang: [['English', .4], ['French', .2], ['Spanish', .15], ['German', .12], ['Chinese', .08], ['Arabic', .05]]
};

// Forms
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FORMS = {
  hero: { fields: ['biz', 'email'], btn: 'Get my free AI check' },
  again: { fields: ['biz', 'email', 'pname', 'phone'], btn: 'Get my free AI check' },
  pilot: { fields: ['name', 'hotel', 'email', 'phone'], btn: 'Ask about a pilot place' },
  buy: { fields: ['name', 'biz', 'email', 'phone'], btn: null },
  quick: { fields: ['biz', 'email'], btn: 'Get my free AI check' }
};
const ERRS = { biz: 'Add your business name', email: 'Check your email address', name: 'Add your name', hotel: 'Add your hotel name' };
const PLANS = {
  basic: ['Check', '£99 a month', 'Choose Check'],
  listen: ['Check + Guests', 'Setup £149, then £189 a month', 'Start Check + Guests'],
  growth: ['Growth', '£489 a month', 'Choose Growth'],
  fixes: ['Done for you', '£979 a month', 'Choose Done for you'],
  group: ['Big business', 'Special prices for bigger businesses', 'Talk to us', 'Talk to us about a special price'],
  pilot: ['Pilot', 'Setup £149 once', 'Send', 'Ask about a pilot place'],
  demo: ['Demo', 'In person in London, or by phone', 'Book a demo', 'Book a demo']
};

/* ==========================================================================
   Helpers
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// el('span.a.b', 'text') / el('div', { class, text, style, attrs }, children)
function el(spec, opts, kids) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  if (typeof opts === 'string' || typeof opts === 'number') node.textContent = opts;
  else if (opts) {
    if (opts.text != null) node.textContent = opts.text;
    if (opts.style) Object.assign(node.style, opts.style);
    if (opts.attrs) for (const k in opts.attrs) node.setAttribute(k, opts.attrs[k]);
  }
  if (kids) node.append(...kids.filter(k => k != null && k !== false));
  return node;
}
const setText = (name, value) => $$(`[data-bind="${name}"]`).forEach(n => { n.textContent = value; });
// Text with inserted values: odd items go in their own <span>, the way the design tool renders them
const setParts = (name, parts) => $$(`[data-bind="${name}"]`).forEach(n => { n.replaceChildren(...parts.map((p, i) => i % 2 ? el('span', String(p)) : p)); });
const toggle = (node, cls, on) => node.classList.toggle(cls, !!on);
const pad2 = n => String(n).padStart(2, '0');

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function addWorkingDays(n) {
  const d = new Date();
  let k = 0;
  while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) k++; }
  return d;
}
const fmtDay = d => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

// Repeating sequence of [value, delay] pairs
function loop(seq, apply, startDelay = 0) {
  let i = 0;
  const tick = () => { const [v, d] = seq[i]; apply(v); i = (i + 1) % seq.length; setTimeout(tick, d); };
  startDelay ? setTimeout(tick, startDelay) : tick();
}

/* ==========================================================================
   State
   ========================================================================== */

const S = {
  type: 'hotels', heroType: null, forWord: null, card: null,
  faqCat: 0, faqOpen: {}, nmTab: 'ai', fd1: false, fd2: false, optOpen: false,
  consent: {}, notified: false, buyPlan: null,
  forms: {}
};
Object.keys(FORMS).forEach(k => { S.forms[k] = { status: 'idle' }; });

const heroKey = () => S.heroType || 'none';
const heroData = () => HERO[heroKey()] || HERO.none;
const freeText = () => 'Free, no card. In your inbox within 2 working days.';

/* ==========================================================================
   Hero: the morph — one shape acts out the free AI check
   ========================================================================== */

function askList(key) {
  if (ASKS[key]) return ASKS[key].map(([q, tag]) => ({ q, tag }));
  const out = [], max = Math.max(...ASK_ORDER.map(k => ASKS[k].length));
  for (let i = 0; i < max; i++) ASK_ORDER.forEach(k => ASKS[k][i] && out.push({ q: ASKS[k][i][0], tag: ASKS[k][i][1] }));
  return out;
}

// Damped spring, closed form: 0 → 1 with a touch of overshoot. A value whose target changes
// several times is the start plus one spring per change, so every frame is a pure function of t.
function spring(dt, f = 2.2, z = 0.82) {
  if (dt <= 0) return 0;
  const w = 2 * Math.PI * f;
  if (z >= 1) return 1 - Math.exp(-w * dt) * (1 + w * dt); // critically damped: no overshoot
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt));
}
function springTrack(keys, t, f, z) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * spring(t - keys[i][0], f, z);
  return v;
}
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
// Visible between a and b, with its own enter and exit so swapped text never overlaps
const win = (t, a, b, fin = 0.2, fout = 0.12) => clamp01(Math.min((t - a) / fin, (b - t) / fout));
const mixRGB = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
const INK = [43, 43, 43], WHITE = [255, 255, 255];

// 120 BPM, 6 bars: one beat = 0.5 s, the loop = 12 s; the last frame is the first
const MORPH_LOOP = 12, MORPH_READY = 5.2, KNOB0 = 189; // knob centre (canvas x) when off; on = +26 — shapes sit at the left edge
const MORPH_SHAPES = [ // time, width, height, radius, dark
  [0, 236, 52, 26, 1], [1.1, 52, 52, 26, 1], [2.5, 330, 46, 23, 1], [4.0, 330, 136, 20, 0], [5.5, 280, 60, 30, 0],
  [7.0, 240, 50, 25, 0], [8.0, 330, 150, 20, 0], [10.0, 300, 48, 24, 1], [11.4, 236, 52, 26, 1]
];
const MORPH_CURSOR = [ // time, x, y — the hand that drives every change
  [0, 300, 150], [0.3, 122, 86], [1.3, 262, 140], [4.4, 190, 100], [5.4, 189, 86], [6.0, 226, 86],
  [6.9, 180, 86], [8.2, 30, 126], [8.8, 304, 51], [10.0, 300, 150]
];
const MORPH_DATA = {
  hotels: { noun: 'hotel', rival: 'Hotel', series: [4, 7, 9, 12, 14, 17], toast: 'Text ready for your site' },
  cafes: { noun: 'coffee shop', rival: 'Coffee shop', series: [6, 9, 11, 14, 16, 19], toast: 'Text ready for Google' },
  restaurants: { noun: 'restaurant', rival: 'Restaurant', series: [6, 9, 11, 14, 16, 19], toast: 'Text ready for Google' },
  salons: { noun: 'salon', rival: 'Salon', series: [4, 6, 8, 10, 12, 14], toast: 'Text ready for Treatwell' },
  shops: { noun: 'brand', rival: 'Brand', series: [3, 5, 7, 9, 11, 13], toast: 'Text ready for your shop' }
};

const Morph = {
  views: [], key: null, asks: [], loop: -1, t0: 0, raf: 0, visible: false, paused: MORPH_READY, // first paint: a finished frame, never an empty one
  init() {
    this.views = $$('[data-morph]').map(root => this.build(root));
    if (!this.views.length) return;
    const fit = () => this.views.forEach(v => {
      const k = Math.min(1, v.root.clientWidth / 340);
      v.canvas.style.transform = `scale(${k})`;
      v.root.style.height = (168 * k) + 'px';
    });
    fit();
    addEventListener('resize', fit);
    if (REDUCE || URLQ.has('morph')) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(ens => {
        ens.forEach(en => { en.target.dataset.on = en.isIntersecting ? '1' : ''; });
        const on = this.views.some(v => v.root.dataset.on && v.root.offsetParent);
        if (on && !this.raf) this.play(); else if (!on) this.stop();
      });
      this.views.forEach(v => io.observe(v.root));
    } else this.play();
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); else if (this.views.some(v => v.root.dataset.on)) this.play(); });
  },
  play() {
    if (this.raf) return;
    this.t0 = performance.now() - (this.paused || 0) * 1000;
    const frame = now => {
      const t = (now - this.t0) / 1000;
      this.seek(t);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  },
  stop() {
    if (!this.raf) return;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.paused = (performance.now() - this.t0) / 1000;
  },
  build(root) {
    const v = { root };
    const L = (cls, kids) => { const n = el('span.morph__layer.' + cls, null, kids); return n; };
    const svg = (w, h, inner) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', `0 0 ${w} ${h}`); n.setAttribute('width', w); n.setAttribute('height', h); n.innerHTML = inner; return n; };
    v.btn = L('morph__btn', [el('span', 'Get my free AI check'), arrowIcon(20)]);
    v.spinSvg = svg(26, 26, '<circle cx="13" cy="13" r="10" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2.5"/><path d="M13 3a10 10 0 0 1 10 10" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>');
    v.spin = L('morph__spin', [v.spinSvg]);
    v.ckSvg = svg(26, 26, '<path d="M7 13.5l4 4 8-9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>');
    v.ck = L('morph__ck', [v.ckSvg]);
    v.q = el('span.morph__q');
    v.isl = L('morph__isl', [el('span.morph__av', 'C'), v.q, el('span.morph__n', '1 of 48')]);
    v.rows = [0, 1, 2].map(() => el('span.morph__row', null, [el('b'), el('span'), el('span.morph__you')]));
    v.list = L('morph__list', [el('span.morph__lhead', 'ChatGPT · 1 of 48 answers we read'), ...v.rows]);
    v.knob = el('span.morph__knob'); v.trackEl = el('span.morph__track', null, [v.knob]);
    v.tog = L('morph__tog', [el('span.morph__tcap', 'Same questions in visitors’ languages'), el('span.morph__tl', 'EN'), v.trackEl, el('span.morph__tl', 'FR')]);
    v.ind = el('span.morph__ind'); v.tabEls = ['ChatGPT', 'Claude'].map(n => el('span.morph__tab', n));
    v.tabs = L('morph__tabs', [v.ind, ...v.tabEls]);
    v.chartSvg = svg(330, 150, '');
    v.tip = el('span.morph__tip');
    v.chart = L('morph__chart', [v.chartSvg, el('span.morph__ctitle', 'Named in, out of 48 answers'), v.tip]);
    v.toastTxt = el('span');
    v.toast = L('morph__toast', [el('span.morph__tick', '✓'), v.toastTxt]);
    const sizes = { btn: [236, 52], spin: [52, 52], ck: [52, 52], isl: [330, 46], list: [330, 136], tog: [280, 60], tabs: [240, 50], chart: [330, 150], toast: [300, 48] };
    Object.entries(sizes).forEach(([k, [w, h]]) => { v[k].style.width = w + 'px'; v[k].style.height = h + 'px'; });
    v.shape = el('span.morph__shape', null, [v.btn, v.spin, v.ck, v.isl, v.list, v.tog, v.tabs, v.chart, v.toast]);
    v.cursor = svg(18, 22, '<path d="M2 2l13 10.5-5.6.6 3.3 6.8-2.6 1.2-3.2-6.9L2 18z" fill="#2B2B2B" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>');
    v.cursor.setAttribute('class', 'morph__cursor');
    v.canvas = el('span.morph__canvas', null, [v.shape, v.cursor]);
    root.replaceChildren(v.canvas);
    return v;
  },
  set(key) {
    const k = MORPH_DATA[key] ? key : 'cafes';
    if (k === this.key && this.asks.length) return;
    this.key = k;
    this.asks = askList(MORPH_DATA[key] ? key : 'none').map(a => a.q);
    const d = MORPH_DATA[k];
    // chart points for the 6 months
    const lo = Math.min(...d.series), hi = Math.max(...d.series);
    this.pts = d.series.map((n, i) => [24 + i * 56, 118 - (n - lo) / (hi - lo) * 74]);
    this.views.forEach(v => {
      [[d.rival + ' A', ''], ['Your ' + d.noun, 'You'], [d.rival + ' C', '']].forEach(([name, you], i) => {
        v.rows[i].children[0].textContent = i + 1;
        v.rows[i].children[1].textContent = name;
        v.rows[i].children[2].textContent = you;
      });
      const path = this.pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
      v.chartSvg.innerHTML = `<path d="M24 126H304" stroke="rgba(13,13,13,.12)"/>` +
        `<path class="morph__line" d="${path}" fill="none" stroke="#2B2B2B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>` +
        this.pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 5 ? 5 : 3.5}" fill="#2B2B2B" opacity="0"/>`).join('') +
        ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'].map((m, i) => `<text x="${24 + i * 56}" y="142" text-anchor="middle" font-size="10" fill="rgba(13,13,13,.55)">${m}</text>`).join('');
      v.line = v.chartSvg.querySelector('.morph__line');
      v.dots = [...v.chartSvg.querySelectorAll('circle')];
      v.tip.textContent = `Feb: ${d.series[5]} of 48`;
      v.toastTxt.textContent = d.toast;
    });
    const still = URLQ.has('morph') ? +URLQ.get('morph') || 0 : REDUCE ? MORPH_READY : null;
    this.seek(still ?? (this.raf ? (performance.now() - this.t0) / 1000 : this.paused));
  },
  seek(T) {
    if (!this.key) return;
    const n = Math.floor(T / MORPH_LOOP), t = T - n * MORPH_LOOP;
    const q = this.asks.length ? this.asks[((n % this.asks.length) + this.asks.length) % this.asks.length] : '';
    // shape
    const at = i => MORPH_SHAPES.map(r => [r[0], r[i]]);
    const W = springTrack(at(1), t), H = springTrack(at(2), t), R = springTrack(at(3), t), D = clamp01(springTrack(at(4), t, 4, 1));
    const press = 1 - .035 * Math.sin(Math.PI * clamp01((t - 1.0) / 0.2));
    // cursor
    const cx = springTrack(MORPH_CURSOR.map(r => [r[0], r[1]]), t, 1.4, 0.9), cy = springTrack(MORPH_CURSOR.map(r => [r[0], r[2]]), t, 1.4, 0.9);
    const held = (t >= 6.0 && t < 6.45);
    const clickAt = [1.0, 7.5].some(c => t >= c && t < c + 0.14) || held;
    // toggle knob: dragged straight from the cursor, then springs home from wherever it was let go
    const drag = x => { const k = x - KNOB0; return { x: Math.max(0, Math.min(26, k)), stretch: Math.max(0, k - 26) * 0.4 }; };
    let kx = 0, ks = 0;
    if (t >= 6.0) {
      const g = drag(t < 6.45 ? cx : springTrack(MORPH_CURSOR.map(r => [r[0], r[1]]), 6.45, 1.4, 0.9));
      if (t < 6.45) { kx = g.x; ks = g.stretch; } else { const s = spring(t - 6.45, 2.6, 0.75); kx = g.x + (26 - g.x) * s; ks = g.stretch * (1 - s); }
    }
    // tab indicator: the leading edge rides a faster spring than the trailing one
    const iL = 4 + 116 * spring(t - 7.5, 1.7, 0.85), iR = 120 + 116 * spring(t - 7.5, 3.0, 0.8);
    const typedQ = q.slice(0, Math.max(0, Math.floor((t - 2.7) / 0.025)));
    const draw = ease((t - 8.15) / 0.9);
    this.views.forEach(v => {
      const sh = v.shape.style;
      sh.width = W + 'px'; sh.height = H + 'px'; sh.borderRadius = R + 'px';
      sh.transform = `translate(0, ${-H / 2}px) scale(${press})`;
      sh.background = mixRGB(WHITE, INK, D); sh.color = mixRGB(INK, WHITE, D);
      sh.boxShadow = `inset 0 0 0 1px rgba(13,13,13,${(.12 * (1 - D)).toFixed(3)})`;
      const show = (node, o) => {
        node.style.opacity = o.toFixed(3);
        node.style.visibility = o > 0 ? 'visible' : 'hidden';
        node.style.filter = o > 0 && o < 1 ? `blur(${((1 - o) * 5).toFixed(2)}px)` : '';
        node.style.transform = `translate(-50%, calc(-50% + ${((1 - o) * 4).toFixed(2)}px))`;
      };
      show(v.btn, Math.max(win(t, -1, 1.12), win(t, 11.48, 99)));
      show(v.spin, win(t, 1.18, 1.86, 0.15)); v.spinSvg.style.transform = `rotate(${(t * 540) % 360}deg)`;
      show(v.ck, win(t, 1.88, 2.48, 0.1)); v.ckSvg.firstChild.setAttribute('stroke-dashoffset', (1 - ease((t - 1.95) / 0.3)).toFixed(3));
      show(v.isl, win(t, 2.6, 3.98)); v.q.textContent = typedQ;
      show(v.list, win(t, 4.08, 5.48));
      v.rows.forEach((r, i) => {
        const o = ease((t - 4.2 - i * 0.18) / 0.25); r.style.opacity = o; r.style.transform = `translateY(${(1 - o) * 6}px)`;
        const hl = i === 1 ? ease((t - 4.9) / 0.25) : 0;
        r.style.background = hl ? mixRGB(WHITE, INK, hl) : ''; r.style.color = hl ? mixRGB(INK, WHITE, hl) : '';
      });
      show(v.tog, win(t, 5.58, 6.98));
      v.knob.style.transform = `translateX(${kx}px)`; v.knob.style.width = (24 + ks) + 'px';
      v.trackEl.style.background = `rgba(43,43,43,${(.18 + .82 * clamp01(kx / 26)).toFixed(3)})`;
      show(v.tabs, win(t, 7.08, 7.98));
      v.ind.style.left = iL + 'px'; v.ind.style.width = (iR - iL) + 'px';
      const on = spring(t - 7.55, 3, 1);
      v.tabEls[0].style.color = mixRGB(WHITE, INK, on); v.tabEls[1].style.color = mixRGB(INK, WHITE, on);
      show(v.chart, win(t, 8.08, 9.98));
      v.line.setAttribute('stroke-dashoffset', (1 - draw).toFixed(3));
      v.dots.forEach((c, i) => c.setAttribute('opacity', clamp01((draw - i / 5) * 6 + (i === 0 ? 1 : 0)).toFixed(2)));
      const tipO = win(t, 9.25, 9.9, 0.15);
      const [lx, ly] = this.pts[5];
      v.tip.style.opacity = tipO; v.tip.style.left = (lx - 92) + 'px'; v.tip.style.top = (ly - 34 + (1 - tipO) * 4) + 'px';
      show(v.toast, win(t, 10.08, 11.38));
      v.cursor.style.transform = `translate(${cx}px, ${cy}px) scale(${clickAt ? 0.86 : 1})`;
    });
  }
};

/* ==========================================================================
   Cards 01–04: mini examples
   ========================================================================== */

function miniHead(label, extraClass) {
  const roll = el('span.mini__roll', null, MINI_ORDER.map(k => el('span', '· ' + MINI_LABEL[k])));
  const lead = el('span.mini__lead', null, [label, roll]);
  return { head: el('div.mini__head' + (extraClass || ''), null, [lead, el('span.pill-ex', 'Made-up example')]), lead, roll };
}
function setRoll(roll, idx) {
  [...roll.children].forEach((s, j) => {
    s.style.transform = `translateY(${(j - idx) * 100}%)`;
    toggle(s, 'is-on', j === idx);
  });
}

// The cards move like the hero morph: springs and blur swaps, every frame a pure function of the card's own time
const fadeIn = (t, a, d = 0.22) => ease((t - a) / d);
function fx(node, o, x = 0, y = 0, s = 1) {
  const st = node.style;
  st.opacity = o >= 1 ? '' : o.toFixed(3);
  st.filter = o > 0 && o < 1 ? `blur(${((1 - o) * 4).toFixed(2)}px)` : '';
  st.transform = x || y || s !== 1 ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})` : '';
}
// Words as their own boxes, so a sentence can arrive word by word without reflowing
const words = text => text.split(/(\s+)/).filter(Boolean).map(w => /^\s+$/.test(w) ? w : el('span.w', w));
const leadNum = s => { const m = /^(\d+)(.*)$/.exec(s); return m ? [+m[1], m[2]] : null; };

// 01 — AI check chat: the question arrives word by word, the answer slides in, "Your …" fills dark
const MiniChat = {
  init(slot) {
    const { head, roll } = miniHead(document.createTextNode('Ask AI'));
    this.roll = roll;
    this.sit = el('span.mchat__sit', 'Someone asks');
    this.q = el('span.mchat__q');
    this.dots = el('div.mchat__dots', { attrs: { 'aria-hidden': 'true' } }, [el('span'), el('span'), el('span')]);
    this.list = el('ol.mchat__list');
    this.box = el('div.mchat__body', null, [this.sit, this.q, this.dots, this.list]);
    slot.append(head, this.box);
  },
  build(key) {
    const i = Math.max(0, MINI_ORDER.indexOf(key)), k = MINI_ORDER[i];
    const d = MINI_EXTRA[k] || TYPES[k];
    setRoll(this.roll, i);
    this.q.replaceChildren(...words(d.q));
    this.ws = [...this.q.children];
    this.items = d.picks.map(([n, name, why]) => {
      const li = el('li.mchat__li', null, [el('span.mchat__fill', { attrs: { 'aria-hidden': 'true' } }), el('b', n), el('span', null, [el('b', name), ' – ' + why])]);
      li.dataset.you = name.startsWith('Your') ? '1' : '';
      return li;
    });
    this.list.replaceChildren(...this.items);
    this.qEnd = 0.3 + this.ws.length * 0.05 + 0.2;
    this.dur = this.qEnd + 2.1;
  },
  seek(t) {
    const o = fadeIn(t, 0), b = spring(t - 0.1, 2.4, 0.72);
    fx(this.sit, o, 0, (1 - o) * 6);
    fx(this.q, clamp01((t - 0.1) / 0.15), 0, (1 - b) * 10, 0.9 + 0.1 * b);
    this.ws.forEach((w, i) => { const k = fadeIn(t, 0.3 + i * 0.05, 0.2); fx(w, k, 0, (1 - k) * 4); });
    this.dots.style.opacity = win(t, this.qEnd, this.qEnd + 0.55, 0.12, 0.12).toFixed(3);
    [...this.dots.children].forEach((s, i) => { s.style.transform = `translateY(${(-3 * Math.max(0, Math.sin((t * 2.4 - i * 0.18) * 2 * Math.PI))).toFixed(2)}px)`; });
    this.items.forEach((li, i) => {
      const a = this.qEnd + 0.6 + i * 0.16, k = spring(t - a, 2.4, 0.75);
      fx(li, clamp01((t - a) / 0.2), (1 - k) * -16);
      const lit = li.dataset.you ? Math.max(0, spring(t - this.qEnd - 1.3, 1.8, 0.8)) : 0;
      li.firstChild.style.transform = `scaleX(${lit.toFixed(4)})`;
      li.style.color = lit > 0 ? mixRGB(INK, WHITE, clamp01(lit * 1.4 - 0.2)) : '';
    });
  }
};

// 02 — guest survey: the slide springs in, one answer is tapped and fills from the radio outwards
const MiniSurvey = {
  init(slot) {
    this.label = document.createTextNode('');
    const { head, roll } = miniHead(this.label);
    this.roll = roll;
    this.bar = el('span');
    this.qEl = el('span.msurv__q');
    this.opts = el('div.msurv__opts');
    this.thanks = el('span.msurv__thanks', '✓ Saved to your report');
    this.slide = el('div.msurv__slide', null, [this.qEl, this.opts, this.thanks]);
    this.foot = el('div.msurv__foot');
    this.box = el('div.msurv__body', null, [this.slide]);
    slot.append(head, el('div.msurv__bar', null, [this.bar]), this.box, this.foot);
  },
  build(key) {
    const b = Math.max(0, MINI_ORDER.indexOf(key));
    const k = MINI_ORDER[b];
    this.item = { ...SURV[k], ...(k === 'restaurants' ? HOW.restaurantsSurvey : (HOW.types[k] || {}).survey) };
    setRoll(this.roll, b);
    this.label.textContent = 'Question ' + (this.item.n + 1) + ' of 5';
    this.qEl.textContent = this.item.q;
    this.optEls = this.item.o.map(t => el('div.msurv__opt', null, [el('span.msurv__fill', { attrs: { 'aria-hidden': 'true' } }), el('span.msurv__radio'), el('span', t)]));
    this.opts.replaceChildren(...this.optEls);
    this.foot.textContent = this.item.ch;
    this.dur = 2.4;
  },
  outs() { return [this.box, this.bar]; },
  seek(t) {
    const P = 1.0, k = spring(t, 2.2, 0.8);
    fx(this.slide, clamp01(t / 0.25), (1 - k) * 28);
    this.optEls.forEach((o, j) => {
      const a = 0.2 + j * 0.08, kk = spring(t - a, 2.6, 0.75), picked = j === this.item.p;
      const press = picked ? 1 - 0.03 * Math.sin(Math.PI * clamp01((t - P) / 0.18)) : 1;
      fx(o, clamp01((t - a) / 0.2), 0, (1 - kk) * 8, press);
      const f = picked ? clamp01(spring(t - P - 0.04, 1.6, 0.9)) : 0;
      o.firstChild.style.clipPath = `circle(${(f * 150).toFixed(1)}% at 17px 50%)`;
      o.style.color = picked ? mixRGB(INK, WHITE, clamp01((t - P - 0.08) / 0.18)) : '';
      toggle(o, 'is-on', picked && t >= P + 0.12);
    });
    this.bar.style.width = (20 * Math.max(0, spring(t - P - 0.25, 1.8, 0.8))).toFixed(2) + '%';
    const th = fadeIn(t, P + 0.5);
    fx(this.thanks, th, 0, (1 - th) * 4);
  }
};

// 03 — review sorted by theme: words arrive, the marker sweeps each phrase, its theme pops in
const MiniReview = {
  init(slot) {
    const roll = el('span.mini__roll.mini__roll--flex', null, MINI_ORDER.map(k => el('span', (REV_X[k] || TYPES[k]).revSrc)));
    this.roll = roll;
    const head = el('div.mini__head', null, [el('span.mrev__src', null, [roll]), el('span.pill-ex.pill-ex--soft', 'Made-up example')]);
    this.text = el('span.mrev__text');
    this.themes = el('div.mrev__foot');
    this.box = el('div.mrev__body', null, [this.text]);
    slot.append(head, this.box, this.themes);
  },
  build(key) {
    const b = Math.max(0, MINI_ORDER.indexOf(key)), k = MINI_ORDER[b];
    const d = REV_X[k] || TYPES[k];
    setRoll(this.roll, b);
    let segs = [{ t: d.rev, h: -1 }];
    REV_HL[k].forEach((ph, i) => {
      segs = segs.flatMap(sg => {
        if (sg.h >= 0) return [sg];
        const at = sg.t.indexOf(ph);
        if (at < 0) return [sg];
        return [{ t: sg.t.slice(0, at), h: -1 }, { t: ph, h: i }, { t: sg.t.slice(at + ph.length), h: -1 }];
      });
    });
    this.hls = [];
    this.text.replaceChildren(el('span.w', '“'), ...segs.filter(sg => sg.t).flatMap(sg => {
      if (sg.h < 0) return words(sg.t);
      const s = el('span.mrev__hl', null, words(sg.t)); s.dataset.h = sg.h; this.hls.push(s); return [s];
    }), el('span.w', '”'));
    // Separate word boxes would let a comma or a quote mark wrap on its own: keep each with its neighbour
    const glue = (a, b) => { const g = el('span.nb'); a.before(g); g.append(a, b); };
    [...this.text.querySelectorAll('.w')].forEach(w => {
      const n = w.nextSibling, p = w.previousSibling;
      if (w.textContent === '“') { if (n && n.nodeType === 1) glue(w, n); }
      else if (/^[,.;:!?”’)]+$/.test(w.textContent) && p && p.nodeType === 1) glue(p, w);
    });
    this.ws = [...this.text.querySelectorAll('.w')];
    this.chips = d.themes.map(t => el('span.mrev__chip', t));
    this.themes.replaceChildren(el('span.mrev__k', 'Topics'), ...this.chips);
    this.H = 0.1 + this.ws.length * 0.03 + 0.3;
    this.dur = this.H + 2 * 0.35 + 0.6 + 0.5;
  },
  outs() { return [this.box, ...this.chips]; },
  seek(t) {
    this.ws.forEach((w, i) => { const k = fadeIn(t, 0.1 + i * 0.03, 0.22); fx(w, k, 0, (1 - k) * 5); });
    this.hls.forEach(s => { s.style.backgroundSize = `${(100 * ease((t - this.H - s.dataset.h * 0.35) / 0.35)).toFixed(1)}% 40%`; });
    this.chips.forEach((c, i) => {
      const a = this.H + i * 0.35 + 0.25, k = spring(t - a, 3, 0.6), f = clamp01((t - a - 0.1) / 0.2);
      fx(c, clamp01((t - a) / 0.12), 0, 0, 0.6 + 0.4 * k);
      c.style.background = `rgba(43,43,43,${f.toFixed(3)})`;
      c.style.color = mixRGB(INK, WHITE, f);
    });
  }
};

// 04 — fact page: each fact lands, is checked, and its status pops in; the count follows
const MiniPass = {
  init(slot) {
    this.count = el('span.mpass__n');
    const head = el('div.mini__head.mini__head--dark', null, [el('span.mpass__lead', null, ['Fact page · ', this.count]), el('span.pill-ex.pill-ex--soft', 'Made-up example')]);
    this.box = el('ul.mpass__list');
    slot.append(head, this.box);
  },
  build(key) {
    const b = Math.max(0, MINI_ORDER.indexOf(key)), k = MINI_ORDER[b];
    const d = PASS_X[k] || { passCount: TYPES[k].passCount, facts: HOW.types[k].facts.map(f => [f.t, f.st, f.note]) };
    this.total = d.passCount.replace(/^\d+ of /, '');
    this.items = d.facts.map(([t, st, note]) => {
      const li = el('li.mpass__li', null, [
        el('span.mpass__t', t),
        el('div.mpass__row', null, [
          el('span.mpass__st', null, [el('span.mpass__chk', 'Checking…'), el('span.mpass__ok.mpass__ok--' + st, STATUS[st])]),
          note ? el('span.mpass__note', note) : null
        ])
      ]);
      [li.chk, li.ok] = li.querySelector('.mpass__st').children;
      li.note = li.querySelector('.mpass__note');
      return li;
    });
    this.box.replaceChildren(...this.items);
    this.dur = (this.items.length - 1) * 0.75 + 0.6 + 0.4 + 0.6;
  },
  outs() { return [this.box, this.count]; },
  seek(t) {
    let done = 0, last = -9;
    this.items.forEach((li, k) => {
      const a = k * 0.75, kk = spring(t - a, 2.4, 0.78), sw = a + 0.6;
      fx(li, clamp01((t - a) / 0.22), 0, (1 - kk) * 12);
      const c = win(t, a + 0.1, sw, 0.12, 0.1);
      fx(li.chk, c, 0, (1 - c) * 4);
      fx(li.ok, clamp01((t - sw) / 0.15), 0, 0, 0.8 + 0.2 * spring(t - sw, 3, 0.62));
      if (li.note) fx(li.note, fadeIn(t, sw + 0.15));
      if (t >= sw) { done++; last = sw; }
    });
    this.count.textContent = done + ' of ' + this.total;
    this.count.style.transform = t - last < 0.3 ? `scale(${(1 + 0.25 * (1 - (t - last) / 0.3)).toFixed(3)})` : '';
  }
};

const MINIS = { chat: MiniChat, survey: MiniSurvey, review: MiniReview, pass: MiniPass };

/* ==========================================================================
   Card 05: month 1 → month 3 tables
   ========================================================================== */

// Rows land together, month 1 counts up, the arrow flicks across, month 3 counts on from month 1
const C56 = {
  rows: [],
  init() { this.box = $('.card05__tables'); },
  build(key) {
    const c = (HOW.types[key] || HOW.types.hotels).c05;
    this.rows = [];
    const build = rows => rows.map(({ label, sub, a, b }) => {
      const r = { a, b, na: leadNum(a), nb: leadNum(b) };
      r.v = el('span.tbl__v', a);
      r.arrow = el('span.tbl__arrow', { text: '→', attrs: { 'aria-hidden': 'true' } });
      r.after = el('span.tbl__after', b);
      r.el = el('div.tbl__row', null, [el('span.tbl__label', null, [el('span.tbl__l', label), el('span.tbl__c', sub)]), r.v, r.arrow, r.after]);
      this.rows.push(r);
      return r.el;
    });
    setText('c05CapAI', c.capAI);
    setText('c05CapCust', c.capCust);
    setText('c05ColA', c.colA);
    setText('c05ColB', c.colB);
    $('[data-rows="d90"]').replaceChildren(...build(c.ai));
    $('[data-rows="m3"]').replaceChildren(...build(c.cust));
    this.dur = 1.3;
  },
  outs() { return this.rows.map(r => r.el); },
  seek(t) {
    this.rows.forEach((r, n) => {
      const a = (n % 3) * 0.12 + (n >= 3 ? 0.06 : 0), k = spring(t - a, 2.4, 0.78);
      fx(r.el, clamp01((t - a) / 0.2), 0, (1 - k) * 10);
      const c1 = ease((t - a - 0.1) / 0.35), c2 = ease((t - a - 0.5) / 0.35), ka = spring(t - a - 0.4, 3, 0.7);
      r.v.textContent = r.na ? Math.round(r.na[0] * c1) + r.na[1] : r.a;
      fx(r.arrow, clamp01((t - a - 0.4) / 0.15), (1 - ka) * -8);
      fx(r.after, clamp01((t - a - 0.5) / 0.15));
      r.after.textContent = r.na && r.nb ? Math.round(r.na[0] + (r.nb[0] - r.na[0]) * c2) + r.nb[1] : r.b;
    });
  }
};

/* ==========================================================================
   Cards 01–05 take turns
   ========================================================================== */

// In reading order, only cards on screen: the active card fades its last frame out and plays again,
// the others hold their final frame. Reduced motion: final frames only. ?cards=1.2 freezes every card at 1.2 s.
const RELAY_OUT = 0.3, RELAY_HOLD = 0.9, RELAY_FIRST = 2.5; // first look: finished cards for 2.5 s, then they play one by one
const Relay = {
  scenes: [], cur: -1, t0: 0, raf: 0, paused: null, still: null,
  init(scenes) {
    this.scenes = scenes;
    this.still = URLQ.has('cards') ? +URLQ.get('cards') || 0 : null;
    if (REDUCE || this.still !== null || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ens => {
      ens.forEach(en => { this.scenes.forEach(sc => { if (sc.watch === en.target) sc.vis = en.isIntersecting; }); });
      this.wake();
    }, { threshold: 0.4 });
    scenes.forEach(sc => { sc.watch = sc.box.closest('.mini, .card05__tables') || sc.box; io.observe(sc.watch); });
    document.addEventListener('visibilitychange', () => this.wake());
  },
  wake() {
    const on = !document.hidden && this.scenes.some(sc => sc.vis);
    if (on && !this.raf) {
      if (this.paused !== null) { this.t0 = performance.now() - this.paused; this.paused = null; }
      const f = now => { this.frame(now); this.raf = requestAnimationFrame(f); };
      this.raf = requestAnimationFrame(f);
    } else if (!on && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.paused = performance.now() - this.t0;
    }
  },
  // After a type switch: every card shows its new final frame, then the first card on screen plays
  restart() {
    this.scenes.forEach(sc => { this.out(sc, 1); sc.seek(this.still ?? sc.dur); });
    this.cur = -1; this.paused = null;
  },
  next(now) {
    const n = this.scenes.length, prev = this.scenes[this.cur];
    if (prev) { this.out(prev, 1); prev.seek(prev.dur); }
    this.cur = -1;
    for (let i = 1; i <= n; i++) {
      const k = (Math.max(-1, this.scenes.indexOf(prev)) + i) % n;
      if (this.scenes[k].vis) { this.cur = k; break; }
    }
    this.t0 = now + RELAY_OUT * 1000;
  },
  frame(now) {
    if (this.begun === undefined) this.begun = now + RELAY_FIRST * 1000;
    if (now < this.begun) return;
    if (this.cur < 0) this.next(now);
    const sc = this.scenes[this.cur];
    if (!sc) return;
    const t = (now - this.t0) / 1000;
    if (t > sc.dur + RELAY_HOLD || !sc.vis) { this.next(now); return; }
    this.out(sc, t < 0 ? clamp01(-t / RELAY_OUT) : 1);
    if (t >= 0) sc.seek(t);
  },
  // Fades what the scene animates, never its frame: the box, plus anything animated outside it
  out(sc, o) {
    (sc.outs ? sc.outs() : [sc.box]).forEach(n => {
      n.style.opacity = o >= 1 ? '' : o.toFixed(3);
      n.style.filter = o < 1 ? `blur(${((1 - o) * 4).toFixed(2)}px)` : '';
    });
  }
};

/* ==========================================================================
   Five steps
   ========================================================================== */

const Steps = {
  p: 5, tick: false, rot: 0,
  init() {
    this.steps = $$('.step');
    this.arrows = $$('.step-arrow');
    this.chip = $('.an__chip');
    this.rotEl = $('.step__rot');
    this.bgs = this.steps.map(s => $('.step__bg', s));
    this.bars = this.steps.map(s => $('.step__prog > span', s));
  },
  render() {
    const still = S.optOpen, p = still ? 5 : this.p;
    const durs = [1800, 1800, 1800, 1800, 2600];
    this.steps.forEach((s, k) => {
      const seen = p >= k && p < 6, act = !still && (p === k || (k === 4 && p === 5));
      toggle(s, 'is-vis', seen || still);
      toggle(s, 'is-act', act);
      this.bgs[k].style.backgroundPosition = act ? ((this.rot / 360) % 2 ? '100% 50%' : '0% 50%') : '40% 50%';
      const run = act && this.tick;
      this.bars[k].style.transitionDuration = run ? durs[k] + 'ms' : '0ms';
      this.bars[k].style.width = run ? '100%' : '0%';
    });
    this.arrows.forEach((a, k) => {
      toggle(a, 'is-on', still || (p > k && p < 6));
      toggle(a, 'is-moving', !still && p === k + 1);
    });
    toggle(this.chip, 'is-moving', !still && (p === 4 || p === 5));
    this.rotEl.style.setProperty('--rot', this.rot + 'deg');
  },
  start() {
    this.render();
    if (REDUCE) return;
    loop([[0, 1800], [1, 1800], [2, 1800], [3, 1800], [4, 1300], [5, 2600], [6, 700]], p => {
      this.p = p; this.tick = false;
      if (p === 5) this.rot += 360;
      this.render();
      setTimeout(() => { this.tick = true; this.render(); }, 50);
    });
  }
};

/* ==========================================================================
   Chat demo
   ========================================================================== */

// A dark pill that glides to the selected item, like the tabs in the hero morph:
// the leading edge rides a faster spring than the trailing one, so the pill stretches and settles
function glide(box) {
  const ind = el('span.glide', { attrs: { 'aria-hidden': 'true' } });
  box.prepend(ind);
  let node = null, cur = null, from = null, to = null, t0 = 0, raf = 0;
  const rect = n => [n.offsetLeft, n.offsetTop, n.offsetLeft + n.offsetWidth, n.offsetTop + n.offsetHeight];
  const place = r => { cur = r; Object.assign(ind.style, { left: r[0] + 'px', top: r[1] + 'px', width: (r[2] - r[0]) + 'px', height: (r[3] - r[1]) + 'px' }); };
  const step = now => {
    const dt = (now - t0) / 1000;
    if (dt > 1.2) { place(to); raf = 0; return; }
    place(to.map((v, i) => {
      const a = i % 2, dir = (to[a] + to[a + 2]) - (from[a] + from[a + 2]), lead = dir > 0 ? i >= 2 : i < 2;
      return from[i] + (v - from[i]) * spring(dt, lead ? 3.2 : 1.9, lead ? 0.78 : 0.86);
    }));
    raf = requestAnimationFrame(step);
  };
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (node) { cancelAnimationFrame(raf); raf = 0; place(to = rect(node)); } }).observe(box);
  return {
    set(n) {
      if (!n) return;
      const moved = n !== node;
      node = n;
      const r = rect(n);
      if (!moved && to && r.every((v, i) => v === to[i])) return;
      if (REDUCE || !cur || !moved || !box.offsetParent) { cancelAnimationFrame(raf); raf = 0; place(to = r); return; }
      from = cur.slice(); to = r; t0 = performance.now();
      if (!raf) raf = requestAnimationFrame(step);
    }
  };
}
// Calls fn again whenever line breaks can change: web fonts arriving, page load, a new viewport width
function onReflow(fn) {
  let w = innerWidth, t = null;
  const later = () => { clearTimeout(t); t = setTimeout(fn, 150); };
  if (document.fonts) { document.fonts.ready.then(later); document.fonts.addEventListener?.('loadingdone', later); }
  addEventListener('load', later);
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; later(); } });
}
// New text arrives with the morph's blur swap
function swapIn(node) {
  if (!REDUCE && node.animate) node.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'translateY(6px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}

const Chat = {
  phase: 0, lang: 0, model: 0, manual: false, si: 0, step: 0, k: 0, fresh: true, t: null,
  list() { return CHAT[S.type] || CHAT.hotels; },
  init() {
    this.main = $('[data-chat-main]');
    this.avatar = $('[data-chat="initial"]');
    this.nameEl = $('[data-chat="name"]');
    this.q2 = $('[data-chat="q2"]');
    this.items = [0, 1, 2].map(() => el('li.chat__item.can', null, [el('span.chat__rank'), el('span.chat__txt', null, [el('b'), ' – ', el('span')]), el('span.chat__tag')]));
    $('[data-chat="list"]').replaceChildren(...this.items);
    this.langBtns = C_LANGS.map((t, i) => {
      const b = el('button.lang', { text: t, attrs: { type: 'button', 'aria-pressed': 'false' } });
      b.addEventListener('click', () => this.pick(null, i));
      return b;
    });
    $('[data-chat="langs"]').replaceChildren(...this.langBtns);
    // Assistants: the two we check are tabs, the other ten are listed; each row shows its languages
    const marks = langs => el('span.ais__marks', null, [...langs].map(c => el('span.ais__c', null, c === '-' ? null : [el(c === 'p' ? 'span.ais__dot.ais__dot--half' : 'span.ais__dot')])));
    const say = langs => {
      const g = c => [...langs].map((x, i) => x === c ? AI_COL_NAMES[i] : null).filter(Boolean).join(', ');
      return el('span.sr', [g('1') && ', works in ' + g('1'), g('p') && '; partly in ' + g('p'), g('-') && '; not stated or not supported: ' + g('-')].filter(Boolean).join(''));
    };
    const byName = Object.fromEntries(AI_ALL.map(a => [a[0], a]));
    this.modelBtns = C_MODELS.map(([name], i) => {
      const [, maker, langs] = byName[name];
      const b = el('button.ais__row.ais__row--tab', { attrs: { type: 'button', role: 'tab', 'aria-selected': 'false', title: maker } }, [
        el('span.ais__name', null, [name, el('span.ais__chk', 'In your check')]), marks(langs), say(langs)
      ]);
      b.addEventListener('click', () => this.pick(i, null));
      return b;
    });
    const tabs = el('div.ais__tabs', { attrs: { role: 'tablist', 'aria-label': 'AI assistant', 'aria-orientation': 'vertical' } }, this.modelBtns);
    $('[data-ais]').replaceChildren(
      el('div.ais__row.ais__head', { attrs: { 'aria-hidden': 'true' } }, [el('span.ais__name'), el('span.ais__marks', null, AI_COLS.map(c => el('span.ais__c', c)))]),
      tabs,
      el('ul.ais__list', { attrs: { 'aria-label': 'Other assistants people use' } }, AI_ALL.filter(a => !AI_CHECKED.includes(a[0])).map(([name, maker, langs]) =>
        el('li.ais__row', { attrs: { title: maker } }, [el('span.ais__name', name), marks(langs), say(langs)])))
    );
    this.langRows = C_LANG_NAMES.map((name, i) => {
      const b = el('button.model', { attrs: { type: 'button', role: 'tab', 'aria-selected': 'false' } }, [el('span.model__dot'), el('span.model__n', null, [name, el('span.model__from', 'from ' + C_CITY[i].join(', '))]), el('span.model__region', C_LANGS[i])]);
      b.addEventListener('click', () => this.pick(null, i));
      return b;
    });
    const langList = $('[data-chat="langList"]');
    langList.replaceChildren(...this.langRows);
    this.glides = [glide(tabs), glide(langList)];
    const named = C_NAMED.flat().filter(Boolean).length;
    $('[data-chat="count"]').textContent = named + ' of ' + C_NAMED.flat().length + ' name you';
  },
  // Content for the current question, assistant and language; it changes only while the chat is cleared
  fill() {
    const all = this.list(), sc = all[this.si % all.length], mi = this.model;
    const youIn = !!C_NAMED[mi][this.lang], youPos = (mi + this.lang) % 3, turn = mi * 2 + this.lang;
    const list = sc.rivals.map((_, k) => ({ name: sc.rivals[(k + turn) % 3], why: sc.reasons[(k + turn) % 3] }));
    if (youIn) list.splice(youPos, 0, { name: 'Your business', why: sc.youWhy, you: true });

    const skin = C_SKINS[mi === 0 ? 0 : 1];
    this.main.style.background = skin.bg;
    Object.assign(this.avatar.style, { background: skin.ac, borderRadius: skin.rad, transform: `rotate(${skin.rot})` });
    this.avatar.textContent = C_MODELS[mi][0][0];
    if (this.nameEl.textContent !== C_MODELS[mi][0]) { this.nameEl.textContent = C_MODELS[mi][0]; if (!this.measuring) swapIn(this.nameEl); }
    const cities = C_CITY[this.lang], city = cities[this.si % cities.length]; // a different home city each round
    $('[data-chat="region"]').textContent = city === 'London' ? 'In London' : 'From ' + city;
    $('[data-chat="ans"]').textContent = (this.si % all.length) + 1;
    $('[data-chat="ansN"]').textContent = 48; // every check reads 48 answers
    $('[data-chat="lead"]').textContent = youIn ? 'Here are a few good options:' : 'Here are the places people usually pick:';
    setText('chatQ', sc.q);
    list.slice(0, 3).forEach((r, k) => {
      const li = this.items[k];
      li.children[0].textContent = pad2(k + 1);
      li.children[1].children[0].textContent = r.name;
      li.children[1].children[1].textContent = r.why;
      li.children[2].textContent = r.you ? "That's you" : 'Competitor';
      toggle(li, 'is-you', r.you);
    });
    $('[data-chat="sources"]').replaceChildren(...sc.sources[turn % 3].map(s => el('span.chat__src', s)));
    const status = $('[data-chat="status"]');
    status.textContent = youIn ? 'You: named #' + (youPos + 1) + ' here' : 'Not named in ' + C_LANG_NAMES[this.lang] + ' yet';
    toggle(status, 'is-you', youIn);
    setText('fuQ', sc.fuQ);
    setText('fuA', sc.fuA);
    $('[data-chat="tags"]').replaceChildren(...[...sc.fuTags, 'Competitor named: ' + sc.rivals[0]].map(t => el('span.chat__tagpill', t)));
    if (this.q2.textContent !== sc.langs[this.lang]) { this.q2.textContent = sc.langs[this.lang]; if (!this.measuring) swapIn(this.q2); }
  },
  // The chat keeps the height of its longest question and answer, so the page never moves while it plays.
  // Hidden lines still take their space, so every question × assistant × language is measured as laid out.
  fit(skip) {
    const keep = [this.si, this.model, this.lang];
    let h = 0;
    this.measuring = true;
    this.main.style.minHeight = '';
    this.main.style.alignSelf = 'start';
    this.list().forEach((_, si) => C_ORDER.forEach(([m, l]) => {
      this.si = si; this.model = m; this.lang = l;
      this.fill();
      h = Math.max(h, this.main.getBoundingClientRect().height);
    }));
    [this.si, this.model, this.lang] = keep;
    if (!skip && !this.refit) this.fill(); // mid type switch the new content waits until the chat has cleared
    this.measuring = false;
    this.main.style.alignSelf = '';
    this.main.style.minHeight = Math.ceil(h) + 'px';
  },
  // What is on screen at this phase, and which assistant and language are picked
  show() {
    const sh = n => this.phase >= n, ph = this.phase - 8;
    this.items.forEach((li, k) => toggle(li, 'is-on', sh(4 + k)));
    $$('[data-can]').forEach(n => toggle(n, 'is-on', sh(+n.dataset.can)));
    toggle($('[data-can-dots]'), 'is-on', this.phase === 2);
    $$('[data-fu]').forEach(n => toggle(n, 'is-on', ph >= +n.dataset.fu));
    toggle($('[data-fu-dots]'), 'is-on', ph === 2);
    this.langBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === this.lang)));
    this.modelBtns.forEach((b, i) => b.setAttribute('aria-selected', String(i === this.model)));
    this.langRows.forEach((b, i) => { b.setAttribute('aria-selected', String(i === this.lang)); toggle(b, 'is-named', C_NAMED[this.model][i]); });
    this.glides[0].set(this.modelBtns[this.model]);
    this.glides[1].set(this.langRows[this.lang]);
  },
  render() { this.fill(); this.show(); },
  // One cycle, strictly in order: clear, pick the next assistant and language, question, answer, follow-up, its answer
  tick() {
    if (REDUCE) {
      if (!this.fresh) this.si++;
      this.fresh = false; this.phase = 12; this.render();
      this.t = setTimeout(() => this.tick(), 6000);
      return;
    }
    const [p, d, act] = C_STEPS[this.step];
    if (act === 'next') {
      if (!this.fresh) {
        this.si++;
        if (!this.manual) this.k = (this.k + 1) % C_ORDER.length;
      }
      if (!this.manual) [this.model, this.lang] = C_ORDER[this.k];
      if (this.refit) { this.refit = false; this.fit(true); }
      this.fresh = false;
      this.phase = p; this.render();
    } else { this.phase = p; this.show(); }
    this.step = (this.step + 1) % C_STEPS.length;
    this.t = setTimeout(() => this.tick(), d);
  },
  // A click picks the assistant or language and asks the same question again from the start
  pick(model, lang) {
    if (model !== null) this.model = model;
    if (lang !== null) { this.lang = lang; Usage.byLang(C_LANGS[lang]); }
    this.manual = true;
    if (REDUCE || !this.started) { this.render(); return; }
    clearTimeout(this.t);
    this.step = 0; this.fresh = true;
    this.show();
    this.tick();
  },
  // New business type: the old answer clears first; the new one is measured and filled while hidden
  restart() {
    clearTimeout(this.t);
    this.si = 0; this.step = 0; this.fresh = true;
    if (REDUCE) this.fit(); else this.refit = true;
    this.tick();
  },
  start() {
    this.started = true;
    this.fit();          // first load: nothing is on screen yet, so measure at once
    this.restart();
    this.refit = false;
  }
};

/* ==========================================================================
   What people use: assistants by country, and their languages
   ========================================================================== */

const Usage = {
  id: 'uk',
  init() {
    this.box = $('[data-use]');
    if (!this.box) return;
    this.tabs = AI_MARKETS.map(m => {
      const b = el('button.use__tab', { text: m.tab, attrs: { type: 'button', 'aria-pressed': 'false', 'data-market': m.id, title: m.name } });
      b.addEventListener('click', () => this.show(m.id));
      return b;
    });
    const box = $('[data-use="tabs"]');
    box.replaceChildren(...this.tabs);
    this.glide = glide(box);
    this.show(this.id);
    this.fit();
    onReflow(() => { this.fit(); Chat.fit(); });
  },
  // The panel keeps the height of its tallest country, so switching country never moves the page
  fit() {
    const cur = this.id;
    let h = 0;
    this.box.style.minHeight = '';
    this.measuring = true;
    AI_MARKETS.forEach(m => { this.show(m.id); h = Math.max(h, this.box.getBoundingClientRect().height); });
    this.measuring = false;
    this.show(cur, true);
    this.box.style.minHeight = Math.ceil(h) + 'px';
  },
  // A visitor who picks French in the chat sees France here
  byLang(code) {
    const m = AI_MARKETS.find(x => x.lang === code);
    if (m && this.box) this.show(m.id);
  },
  show(id, still) {
    const m = AI_MARKETS.find(x => x.id === id) || AI_MARKETS[0];
    this.id = m.id;
    this.tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.market === m.id)));
    if (!this.measuring) this.glide.set(this.tabs.find(b => b.dataset.market === m.id));
    $('[data-use="metric"]').textContent = m.name + ' · ' + m.metric;
    const num = v => parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0;
    const ranked = m.rows[0][1].startsWith('#'), peak = m.rows[0][1].endsWith('%') ? 100 : Math.max(...m.rows.map(r => num(r[1])));
    const bars = [];
    $('[data-use="list"]').replaceChildren(...m.rows.map(([name, v], i) => {
      const bar = el('span.use__bar');
      bar.dataset.w = (num(v) / peak * 100) + '%';
      if (still || this.measuring) bar.style.width = bar.dataset.w;
      bar.style.setProperty('--d', (i * 90) + 'ms');
      bars.push(bar);
      return el('li.use__row' + (AI_CHECKED.includes(name) ? '.is-checked' : ''), null, [
        el('span.use__name', null, [name, AI_CHECKED.includes(name) ? el('span.use__chk', 'In your check') : null]),
        el('span.use__track', null, ranked ? null : [bar]),
        el('b.use__v', v)
      ]);
    }));
    if (!ranked && !this.measuring && !still) requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach(b => { b.style.width = b.dataset.w; })));
    const more = $('[data-use="more"]');
    more.hidden = !m.more;
    more.replaceChildren(m.more || '', ...(m.moreUrl ? [' (', el('a.link-inherit', { text: m.moreSrc, attrs: { href: m.moreUrl, target: '_blank', rel: 'noopener' } }), ')'] : []));
    $('[data-use="src"]').replaceChildren('Source: ', el('a.link-inherit', { text: m.src, attrs: { href: m.url, target: '_blank', rel: 'noopener' } }), '. Each country is measured differently: compare the order within a country, not between countries.');
  }
};

/* ==========================================================================
   FAQ
   ========================================================================== */

// {guest}, {Guests}, {place}… → the words for the current business type
function fillTokens(text, type) {
  const t = FAQ_TOKENS[type] || FAQ_TOKENS.hotels;
  return text.replace(/\{(\w+)\}/g, (m, k) => {
    const v = t[k.toLowerCase()];
    if (v == null) return m;
    return k[0] === k[0].toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v;
  });
}

const Faq = {
  init() {
    this.tabs = FAQ.categories.map((c, i) => {
      const b = el('button.faq__tab', { attrs: { type: 'button', role: 'tab', 'aria-selected': String(i === 0) } }, [el('span', c.label), el('span.faq__count', '00')]);
      b.addEventListener('click', () => { S.faqCat = i; this.render(); });
      return b;
    });
    $('.faq__tabs').replaceChildren(...this.tabs);
    let n = 0;
    this.items = FAQ.categories.flatMap((c, cat) => c.items.map(q => {
      const i = n++;
      const btn = el('button.faq__q', { attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'faq-a-' + i } }, [el('span.faq__n'), el('span.faq__qt'), el('span.faq__icon', { text: '+', attrs: { 'aria-hidden': 'true' } })]);
      const p = el('p.faq__a', { attrs: { id: 'faq-a-' + i } });
      const item = el('div.faq__item', null, [btn, p]);
      btn.addEventListener('click', () => { S.faqOpen[i] = !S.faqOpen[i]; this.render(); });
      return { ...q, i, cat, item, btn, p, n: btn.children[0], qt: btn.children[1] };
    }));
    $('.faq__list').replaceChildren(...this.items.map(it => it.item));
  },
  text(it) {
    const ov = (it.overrides || {})[S.type];
    let body = ov ? ov.body : it.body;
    if (S.type === 'hotels' && it.hotelTail) body = body.trim() + ' ' + it.hotelTail.trim();
    return [fillTokens(ov ? ov.title : it.title, S.type), fillTokens(body, S.type)];
  },
  render() {
    const hotels = S.type === 'hotels';
    const counts = FAQ.categories.map(() => 0);
    this.items.forEach(it => {
      const shown = !it.hotelOnly || hotels;
      if (shown) counts[it.cat]++;
      const visible = shown && it.cat === S.faqCat;
      it.item.hidden = !visible;
      if (visible) it.n.textContent = pad2(counts[it.cat]);
      const [title, body] = this.text(it);
      it.qt.textContent = title;
      it.p.textContent = body;
      const open = !!S.faqOpen[it.i];
      it.btn.setAttribute('aria-expanded', String(open));
      it.p.hidden = !open;
    });
    this.tabs.forEach((t, c) => {
      t.setAttribute('aria-selected', String(c === S.faqCat));
      $('.faq__count', t).textContent = pad2(counts[c]);
    });
  }
};

/* ==========================================================================
   Findings ("What AI says")
   ========================================================================== */

const Findings = {
  init() {
    $$('[data-fd-toggle]').forEach(head => head.addEventListener('click', () => this.toggle(+head.dataset.fdToggle)));
    $$('[data-fd-btn]').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); this.toggle(+btn.dataset.fdBtn); }));
    $$('.nm__tab').forEach(t => t.addEventListener('click', () => { S.nmTab = t.dataset.nm; this.renderNamed(); }));
  },
  toggle(n, force) {
    S['fd' + n] = force ?? !S['fd' + n];
    this.renderOpen();
  },
  renderOpen() {
    [1, 2].forEach(n => {
      const open = S['fd' + n], btn = $(`[data-fd-btn="${n}"]`);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Collapse' : 'Expand');
      $('#fd-body-' + n).hidden = !open;
      toggle($(`[data-fd="${n}"]`), 'is-open', open);
    });
  },
  renderNamed() {
    const n = TYPES[S.type].named.n;
    let rows, max;
    if (S.nmTab === 'ai') {
      // 12 questions × 2 runs = 24 answers per assistant
      rows = CAR[S.type].month.assistants.map(a => [a.name, a.value]);
      max = 24;
    } else {
      // 48 answers across 6 languages = 8 per language
      max = 8;
      const out = NM_SPLIT.lang.map(([l, w]) => [l, Math.min(max, Math.floor(n * w)), n * w - Math.floor(n * w)]);
      let left = n - out.reduce((a, o) => a + o[1], 0);
      [...out].sort((a, b) => b[2] - a[2]).forEach(o => { if (left > 0 && o[1] < max) { o[1]++; left--; } });
      rows = out.map(([l, v]) => [l, v]);
    }
    $('[data-nm-list]').replaceChildren(...rows.map(([l, v]) => el('div.nm__row', null, [
      el('span.nm__lab', l),
      el('span.nm__track', null, [el('span.nm__bar', { style: { width: (v / max * 100) + '%' } })]),
      el('span.nm__v', v + ' of ' + max)
    ])));
    $$('.nm__tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.nm === S.nmTab)));
  },
  render() {
    const t = TYPES[S.type];
    const tagClass = tag => tag === 'Gets wrong' ? 'tag--wrong' : tag === 'Gets right' ? 'tag--right' : 'tag--plain';
    $('[data-frows="desk"]').replaceChildren(...t.rows.map(([tag, says, act]) => el('div.frow', null, [
      el('span.frow__tag.' + tagClass(tag), tag), el('span.frow__says', says), el('span.frow__act', act)
    ])));
    $('[data-frows="mob"]').replaceChildren(...t.rows.map(([tag, says, act]) => el('div.fcard', null, [
      el('span.frow__tag.' + tagClass(tag), tag), el('span.fcard__says', says),
      el('div.fcard__do', null, [el('span.fcard__k', 'What you do'), el('span.fcard__act', act)])
    ])));
    const list = $('.hs__list');
    [...list.children].slice(1).forEach(n => n.remove());
    t.hs.forEach(([name, g, a], i) => {
      list.append(el('li.hs__row' + (i === 0 ? '.is-first' : ''), null, [
        el('span.hs__name', null, [el('span.hs__t', name), el('span.hs__tag', i === 0 ? 'AI already says it' : '')]),
        el('span.hs__bar', null, [el('span.hs__track', null, [el('span.hs__fill', { style: { width: (g / t.base * 100) + '%' } })]), el('b', g)]),
        el('span.hs__bar', null, [el('span.hs__track', null, [el('span.hs__fill.hs__fill--ai', { style: { width: Math.max(a / 48 * 100, a ? 3 : 0) + '%' } })]), el('b', a)])
      ]));
    });
    this.renderNamed();
  }
};

/* ==========================================================================
   Pilot carousel and reveal-on-scroll
   ========================================================================== */

const Car = {
  ci: 0, auto: true, ticking: false, seen: { pilot: false, prices: false }, tl: undefined,
  gc: 0, gcRun: false, t: null,
  init() {
    this.tabs = $$('.car__tab');
    this.panels = [0, 1, 2, 3, 4].map(i => $(`[data-slide-panel="${i}"]`));
    this.tabs.forEach(t => t.addEventListener('click', () => this.go(+t.dataset.slide, true)));
    $('[data-car-prev]').addEventListener('click', () => this.go((this.ci + 4) % 5, true));
    $('[data-car-next]').addEventListener('click', () => this.go((this.ci + 1) % 5, true));
    this.type = null;
  },
  // Slides 2–5 follow the business type picked on the page
  build(type) {
    if (type === this.type) return;
    this.type = type;
    const d = CAR[type] || CAR.hotels, a = d.aiCheck, m = d.month, rv = d.reviews;
    const made = 'Example · ' + d.madeUp;
    setText('carMade', made);
    // Slide 2 — AI check
    setText('carAiIntro', a.intro);
    setText('carAiSample', a.sample);
    this.count = a.count;
    let idx = 0;
    $('[data-runs]').replaceChildren(...RUN_LABELS.map((l, r) => el('div.run', null, [
      el('span.run__l', l),
      el('span.run__dots', null, Array.from({ length: 12 }, (_, c) => {
        const named = a.runPos[r].includes(c);
        const dot = el('span.run__dot' + (named ? '.is-named' : ''));
        dot.style.setProperty('--d', (idx++ * 18 + (named ? 400 : 0)) + 'ms');
        return dot;
      }))
    ])));
    const top = Math.max(...a.rivals.map(r => r.value)) * 24 / 22;
    const rivalRows = (list, cls) => list.map(({ name, value }, i) => {
      const bar = el('span.rival__bar');
      bar.dataset.w = (value / top * 100).toFixed(1) + '%';
      bar.style.setProperty('--d', (200 + i * 150) + 'ms');
      return el('div.' + cls + (name === 'You' ? '.is-you' : ''), null, [el('span', name), el('span.rival__track', null, [bar]), el('span.rival__v', value)]);
    });
    $('[data-rivals="4"]').replaceChildren(...rivalRows(a.rivals, 'rival'));
    $('[data-rivals="3"]').replaceChildren(...rivalRows(m.rivals3, 'rival.rival--sm'));
    $('[data-qa]').replaceChildren(...a.qa.map(({ q, named, a: ans, meta, fix }, i) => {
      const row = el('div.qa.rv', null, [
        el('div.qa__top', null, [el('span.qa__q', null, [el('span', pad2(i + 1)), ' · ', el('span', q)]), el('span.qa__tag' + (named ? '.is-named' : ''), named ? 'Named' : 'Not named')]),
        el('span.qa__a', ans), el('span.qa__meta', meta),
        el('span.qa__fix', null, [el('b', '→ Fix'), el('span', fix)])
      ]);
      row.style.setProperty('--d', ((i + 1) * 180) + 'ms');
      row.style.setProperty('--dt', (450 + i * 180) + 'ms');
      row.style.setProperty('--df', (700 + i * 180) + 'ms');
      return row;
    }));
    // Slide 5 — month on one page
    ['intro', 'title', 'hi', 'mentionsNote', 'groupLabel', 'bigOf', 'stackNote', 'jobsLabel', 'quoteLabel', 'quote', 'quoteBy', 'themesNote', 'foot'].forEach(k => setText('carM-' + k, m[k]));
    setText('carM-oct', m.oct);
    setText('carM-big', m.big);
    // September, this month (October, dark), then the months ahead
    const series = [m.sep, m.oct, ...(m.next || [])], peak = Math.max(...series);
    $('[data-months]').replaceChildren(...series.map((v, i) => {
      const l = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'][i];
      const bar = el('span.mo__bar', { style: { background: i === 1 ? '#2B2B2B' : '#D9D9D9' } });
      bar.dataset.h = (v / peak * 52) + 'px';
      bar.style.setProperty('--d', (i * 180) + 'ms');
      return el('span.mo', null, [el('span', v), bar, el('span.mo__l', l)]);
    }));
    $('[data-asst]').replaceChildren(...m.assistants.map(({ name, value }, i) => {
      const pill = el('span.asst__pill.rv', null, [el('span', name), el('b', value)]);
      pill.style.setProperty('--d', (i * 150) + 'ms');
      return pill;
    }));
    const total = m.stack.reduce((sum, x) => sum + x.value, 0);
    $('[data-stack]').replaceChildren(...m.stack.map(({ value }, i) => {
      const seg = el('span.stack__seg', { style: { background: STACK_STYLE[i][0], boxShadow: STACK_STYLE[i][1] } });
      seg.dataset.w = (value / total * 100) + '%';
      seg.style.setProperty('--d', (i * 350) + 'ms');
      return seg;
    }));
    $('[data-stack-legend]').replaceChildren(...m.stack.map(({ name, value }, i) => el('span', null, [
      el('span', null, [el('span.stack__sw', { style: { background: STACK_STYLE[i][0], boxShadow: STACK_STYLE[i][1] } }), name]), el('b', value)
    ])));
    $('[data-wins]').replaceChildren(...m.wins.map((t, i) => {
      const w = el('div.win.rv', null, [el('span.win__ck', '✓'), el('span', t)]);
      w.style.setProperty('--d', (i * 200) + 'ms');
      w.style.setProperty('--dc', (300 + i * 200) + 'ms');
      return w;
    }));
    $('[data-jobs]').replaceChildren(...m.jobs.map((t, i) => {
      const j = el('li.job.rv', null, [el('span.job__n', i + 1), el('span.job__t', t)]);
      j.style.setProperty('--d', ((i + 3) * 200) + 'ms');
      return j;
    }));
    const themeTop = Math.max(...m.themes.map(t => t.value));
    $('[data-themes]').replaceChildren(...m.themes.map(({ name, value }, i) => {
      const bar = el('span.theme__bar', { style: { background: THEME_BG[i] } });
      bar.dataset.w = (value / themeTop * 100) + '%';
      bar.style.setProperty('--d', (400 + i * 200) + 'ms');
      return el('div.theme', null, [el('span', name), el('span.theme__track', null, [bar]), el('b', value)]);
    }));
    // Slide 3 — survey phone
    setText('carS-title', d.survey.title);
    setText('carS-sub', d.survey.sub);
    setText('carS-sub', 'Try it: tap through a short survey, like a guest would.');
    // Slide 4 — reviews
    setText('carR-intro', rv.intro);
    setText('carR-head', rv.head);
    setText('carR-replyLabel', rv.replyLabel);
    setText('carR-reply', rv.reply);
    $('[data-plats]').replaceChildren(...rv.plats.map(({ name, value }, i) => {
      const pl = el('span.plat' + (i === 0 ? '.is-first' : ''), null, [name, el('b', value)]);
      pl.style.setProperty('--d', (i * 70) + 'ms');
      return pl;
    }));
    $('[data-revs]').replaceChildren(...rv.revs.map(({ src, stars, parts, tags }, i) => {
      const rev = el('div.rev.rv', null, [
        el('div.rev__top', null, [el('span', src), el('span.rev__stars', stars)]),
        el('span.rev__text', null, ['“', ...parts.map(({ t, hl }, j) => {
          const sp = el('span.rev__hl', { text: t, style: { backgroundImage: `linear-gradient(${HL_COLORS[hl]},${HL_COLORS[hl]})` } });
          if (hl) sp.classList.add('is-hl');
          sp.style.setProperty('--d', (500 + i * 220 + j * 120) + 'ms');
          return sp;
        }), '”']),
        el('div.rev__tags', null, tags.map(({ t, good }, j) => {
          const tg = el('span.rev__tag' + (good ? '.is-good' : ''), t);
          tg.style.setProperty('--d', (900 + i * 220 + j * 100) + 'ms');
          return tg;
        }))
      ]);
      rev.style.setProperty('--d', (i * 220) + 'ms');
      return rev;
    }));
    const rtTop = Math.max(...rv.themes.map(t => Math.max(t.praise, t.complaints)));
    $('[data-rthemes]').replaceChildren(...rv.themes.map(({ name, praise, complaints }, i) => {
      const neg = el('span'), pos = el('span');
      neg.dataset.w = (complaints / rtTop * 100) + '%'; pos.dataset.w = (praise / rtTop * 100) + '%';
      [neg, pos].forEach(b => b.style.setProperty('--d', (300 + i * 140) + 'ms'));
      return el('div.rtheme', null, [el('span', name), el('span.rtheme__neg', null, [neg]), el('span.rtheme__pos', null, [pos])]);
    }));
  },
  // New type while a slide is on screen: replay its entrance with the new data
  setType(type) {
    const was = this.type;
    this.build(type);
    if (was === null || was === type) return;
    this.panels.forEach(p => p.classList.remove('is-anim'));
    this.gcRun = false;
    $('[data-gc]').textContent = '0';
    void document.body.offsetWidth; // commit the hidden state so the entrance plays again
    this.render();
  },
  // Which slides play their entrance animation
  flags() {
    const v = this.seen.pilot;
    return { P: v && this.ci === 0, GA: v && this.ci === 1, GR: v && this.ci === 3, GM: v && this.ci === 4 };
  },
  render() {
    const { P, GA, GR, GM } = this.flags();
    this.tabs.forEach((t, i) => {
      const sel = i === this.ci;
      t.setAttribute('aria-selected', String(sel));
      toggle(t, 'is-ticking', sel && this.auto && this.ticking);
    });
    $('[data-car-count]').textContent = pad2(this.ci + 1) + ' / 05';
    this.panels.forEach((p, i) => {
      const on = i === this.ci;
      toggle(p, 'is-active', on);
      toggle(p, 'is-before', i < this.ci);
      p.setAttribute('aria-hidden', String(!on));
      p.inert = !on;
    });
    // Slide 1 — pilot
    const tl = this.tl ?? 3;
    toggle(this.panels[0], 'is-anim', P);
    $('[data-tl-fill]').style.width = P ? ['4%', '28%', '34%', '100%'][tl] : '0%';
    $$('[data-tl-day]').forEach((d, i) => toggle(d, 'is-off', !(!P || i <= tl)));
    // Slide 2 — AI check
    toggle(this.panels[1], 'is-anim', GA);
    $$('.rival__bar', this.panels[1]).forEach(b => { b.style.width = GA ? b.dataset.w : '0%'; });
    this.countUp(GA);
    // Slide 4 — reviews
    toggle(this.panels[3], 'is-anim', GR);
    $$('.rtheme span[data-w]').forEach(b => { b.style.width = GR ? b.dataset.w : '0%'; });
    // Slide 5 — month
    toggle(this.panels[4], 'is-anim', GM);
    $$('.mo__bar').forEach(b => { b.style.height = GM ? b.dataset.h : '0px'; });
    $$('.rival__bar', this.panels[4]).forEach(b => { b.style.width = GM ? b.dataset.w : '0%'; });
    $$('.stack__seg').forEach(b => { b.style.width = GM ? b.dataset.w : '0%'; });
    $$('.theme__bar').forEach(b => { b.style.width = GM ? b.dataset.w : '0%'; });
  },
  countUp(on) {
    const out = $('[data-gc]');
    if (on && !this.gcRun) {
      this.gcRun = true;
      if (REDUCE) { out.textContent = String(this.count); return; }
      setTimeout(() => {
        const t0 = performance.now(), D = 1400;
        const step = now => {
          if (!this.gcRun) return;
          const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
          out.textContent = Math.round(e * this.count);
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 200);
    }
    if (!on && this.gcRun) { this.gcRun = false; out.textContent = '0'; }
  },
  go(i, manual) {
    clearTimeout(this.t);
    this.ci = i; this.ticking = false;
    if (manual) this.auto = false;
    this.render();
    if (!this.auto) return;
    setTimeout(() => { this.ticking = true; this.render(); }, 60);
    this.t = setTimeout(() => this.go($('#pilot-more').contains(document.activeElement) ? this.ci : (this.ci + 1) % 5), 9000); // hold while focus is inside
  },
  reveal() {
    const mark = this.mark = id => {
      if (this.seen[id]) return;
      this.seen[id] = true;
      if (id === 'prices') $('#prices').classList.add('is-seen');
      this.render();
    };
    if (REDUCE) { mark('pilot'); mark('prices'); return; }
    const ids = ['pilot', 'prices'];
    const box = id => id === 'pilot' ? $('#pilot-more') : document.getElementById(id); // the pilot slides open on click
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(ens => ens.forEach(en => { if (en.isIntersecting) mark(ids.find(id => box(id) === en.target)); }), { threshold: 0, rootMargin: '0px 0px -15% 0px' });
      ids.forEach(id => io.observe(box(id)));
    }
    const check = () => ids.forEach(id => { const r = box(id).getBoundingClientRect(); if (r.height && r.top < innerHeight * 0.9) mark(id); });
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    setTimeout(check, 300);
    setTimeout(() => ids.forEach(id => { if (box(id).getClientRects().length) mark(id); }), 4000);

    let started = false;
    const poll = setInterval(() => { if (!started && this.seen.pilot) { started = true; clearInterval(poll); this.go(this.ci); } }, 500);

    const tick = () => {
      const old = this.tl;
      if (this.seen.pilot) { this.tl = ((this.tl ?? -1) + 1) % 4; this.render(); }
      setTimeout(tick, (old ?? 0) === 3 ? 3200 : 1600);
    };
    setTimeout(tick, 600);

  }
};

/* ==========================================================================
   Business type switch
   ========================================================================== */

function renderType() {
  const key = S.type, t = TYPES[key], how = HOW.types[key], sc = STEPS_COPY[key];
  const hotels = key === 'hotels';
  $$('[role="tab"][data-type]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.type === key)));
  $$('.dd__item[data-type], .mnav__type').forEach(b => b.setAttribute('aria-current', String(b.dataset.type === key)));
  ['bizLine', 'hsTitle', 'caption'].forEach(k => setText(k, t[k]));
  how.cards.forEach((c, i) => { setText(`c0${i + 1}Title`, c.title); setText(`c0${i + 1}Text`, c.text); });
  setText('howTitle', HOW.heading);
  setText('ctaButton', HOW.cta.button);
  setText('ctaCaption', HOW.cta.caption);
  const Who = sc.who[0].toUpperCase() + sc.who.slice(1);
  setText('stepsSub', `You run your business. We help AI get your facts right, so ${sc.who} can find you.`);
  setText('step2Title', `What ${sc.who} think`);
  setText('step2Text', `${Who} scan a QR code and say what was good or bad.`);
  setText('step2You', sc.you2);

  setText('stepsFoot', `Less guessing. More time for your ${sc.who}.`);
  setText('qv1', `We ask ChatGPT and Claude the questions your ${sc.who} ask. Do they recommend you?`);
  setText('qsTitle', 'What people ask AI');
  setText('gain3t', `More ${sc.who}`);
  setText('gain3', `90 new ${sc.who} a month from AI. Before: 30.`);
  setText('mFeedback', sc.feedback);
  setText('mWho', sc.who);
  setText('carLead', `We fix things with you, so new ${sc.who} can find you more easily.`);
  setText('madeUp', t.caption.split('.')[0] + '.');
  setText('nmN', t.named.n);
  setText('nmQ', t.named.q);
  setText('nmQn', t.named.qn);
  setParts('hsSay', ['', t.sayLabel, ' (of ', t.base, ')']);
  setText('hsChip', key === 'shops' ? 'Keep the first. Add the rest to your product pages, Google and your fact page.' : 'Keep the first. Add the rest to Google, your site and your fact page.');
  $$('[data-hotel-only]:not(.faq__item)').forEach(n => { n.hidden = !hotels; });
  $$('[data-not-hotel]').forEach(n => { n.hidden = hotels; });

  Object.values(MINIS).forEach(m => m.build(key));
  C56.build(key);
  Relay.restart();
  Car.setType(key);
  if (Chat.started) Chat.restart(); else Chat.render();
  Faq.render();
  Findings.render();
}

function renderHero() {
  const h = heroData();
  setText('eyebrow', S.card ? `From the card I left at ${S.card}` : `For independent London businesses: see what AI tells your ${h.guest}s`);
  setText('h1', `Does AI recommend your ${S.forWord || 'business'}?`);
  setText('sub', S.card
    ? `I've already asked ChatGPT and Claude about your hotel. Add your email and I'll send you every answer by [8pm today].`
    : 'We ask ChatGPT and Claude 12 questions your customers might ask. We ask each twice, in the languages locals and visitors use. See who they name instead of you, what they get wrong and what to fix first.');
  setText('field', h.field);
  setText('free', freeText());
  setText('noCard', h.buy ? 'No card, nothing to buy.' : 'No card, nothing to cancel.');
  const noun = { cafes: 'cafés and restaurants', restaurants: 'restaurants', salons: 'salons and barbers', shops: 'shops and brands' }[heroKey()];
  const nt = $('[data-notify]');
  nt.hidden = !noun;
  if (noun) setText('ntQ', 'Want one email when we open for ' + noun + '?');
  $('[data-notify-yes]').hidden = S.notified;
  $('.notify__done').hidden = !S.notified;
  Morph.set(S.heroType || S.type);
}

function pickType(k) {
  S.type = k; S.heroType = k;
  try { const u = new URL(location.href); u.searchParams.set('for', k); history.replaceState(null, '', u); } catch (e) { /* file:// */ }
  renderType();
  renderHero();
}

/* ==========================================================================
   Forms
   ========================================================================== */

function formEl(k) { return $(`[data-form="${k}"]`); }
function fieldInput(k, f) { return document.getElementById(k + '-' + f); }

function setError(k, f, msg) {
  const input = fieldInput(k, f), err = document.getElementById(k + '-' + f + '-err');
  if (input) input.setAttribute('aria-invalid', String(!!msg));
  if (err) { err.textContent = msg || ''; err.hidden = !msg; }
}
function setConsentError(k, on) {
  const box = fieldInput(k, 'ok');
  box.setAttribute('aria-invalid', String(on));
  document.getElementById(k + '-ok-err').hidden = !on;
}

function values(k) {
  const v = {};
  FORMS[k].fields.forEach(f => { const i = fieldInput(k, f); v[f] = i ? i.value.trim() : ''; });
  return v;
}

/* ==========================================================================
   API: events, leads, tariffs, news
   ========================================================================== */

// MD5 (RFC 1321), for the lead token
function md5(str) {
  const bytes = new TextEncoder().encode(str), len = bytes.length;
  const n = ((len + 8 >> 6) + 1) * 16, w = new Array(n).fill(0);
  bytes.forEach((b, i) => { w[i >> 2] |= b << (i % 4 * 8); });
  w[len >> 2] |= 0x80 << (len % 4 * 8);
  w[n - 2] = len * 8;
  const S4 = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);
  let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let o = 0; o < n; o += 16) {
    let [a, b, c, d] = h;
    for (let i = 0; i < 64; i++) {
      const r = i >> 4;
      const f = r === 0 ? (b & c) | (~b & d) : r === 1 ? (d & b) | (~d & c) : r === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const g = r === 0 ? i : r === 1 ? (5 * i + 1) % 16 : r === 2 ? (3 * i + 5) % 16 : (7 * i) % 16;
      const x = (a + f + K[i] + w[o + g]) | 0, sh = S4[r * 4 + i % 4];
      [a, d, c] = [d, c, b];
      b = (b + (x << sh | x >>> (32 - sh))) | 0;
    }
    h = [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0];
  }
  return h.map(v => [0, 8, 16, 24].map(k => (v >>> k & 255).toString(16).padStart(2, '0')).join('')).join('');
}

// Token = md5("YYYY.MM.DD" + "tkn") for the server's today. Its time zone isn't in the contract,
// so on 401/403 we retry with the day before and the day after (UTC).
const tokenDays = () => [0, -1, 1].map(k => {
  const d = new Date(Date.now() + k * 864e5);
  return `${d.getUTCFullYear()}.${pad2(d.getUTCMonth() + 1)}.${pad2(d.getUTCDate())}`;
});
function postLead(data, tries = tokenDays()) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000); // never stuck on "Sending…"
  return fetch(API + '/leads.json', {
    method: 'POST', credentials: 'omit', signal: ctl.signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer ' + md5(tries[0] + 'tkn') },
    body: JSON.stringify({ data: JSON.stringify(data) })
  }).then(r => {
    clearTimeout(t);
    if ((r.status === 401 || r.status === 403) && tries.length > 1) return postLead(data, tries.slice(1));
    if (!r.ok) throw new Error(r.status);
  }, err => { clearTimeout(t); throw new Error(err && err.name === 'AbortError' ? 'timeout' : 'network'); });
}

// One id per page load, kept in memory only (no cookies, no storage): ties a lead to the clicks before it
const VIEW = Math.random().toString(36).slice(2, 10);
function track(event, meta) {
  if (!API || PREVIEW) return;
  try {
    fetch(API + '/events.json', {
      method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, source: API_SOURCE, meta: { view: VIEW, ...meta }, timestamp_ms: Date.now() })
    }).catch(() => {});
  } catch (e) { /* tracking never breaks the page */ }
}

// Every button and link press, named by what it does
function clickEvent(a) {
  const d = a.dataset, href = a.getAttribute('href') || '';
  if (d.buy) return ['open_buy', { plan: d.buy, plan_name: (PLANS[d.buy] || [])[0] }];
  if (d.open) return ['open_popup', { popup: d.open }];
  if ('toForm' in d) return ['cta_free_check', {}];
  if ('sample' in d) return ['open_sample', {}];
  if (d.go) return ['scroll_to', { to: d.go }];
  if (d.type) return ['pick_type', { type: d.type }];
  if ('close' in d) return ['close_popup', {}];
  if (a.type === 'submit') return null; // forms report form_submit / form_sent themselves
  if (/^tel:/.test(href)) return ['contact', { via: 'phone' }];
  if (/wa\.me/.test(href)) return ['contact', { via: 'whatsapp' }];
  if (/^mailto:/.test(href)) return ['contact', { via: 'email' }];
  return ['click', { control: (a.className.baseVal ?? a.className).split(' ')[0] || a.tagName.toLowerCase(), href: href || undefined }];
}
function initTracking(page) {
  if (!API) return;
  const utm = {};
  ['source', 'medium', 'campaign', 'content', 'term'].forEach(n => { if (URLQ.get('utm_' + n)) utm[n] = URLQ.get('utm_' + n); });
  const ref = document.referrer, own = ref.startsWith(location.origin + '/');
  track('page_view', { page, for: URLQ.get('for') || undefined, id: URLQ.get('id') || undefined, utm, referrer: ref ? (own ? new URL(ref).pathname : ref) : undefined, w: innerWidth, lang: navigator.language });
  document.addEventListener('click', e => {
    const a = e.target.closest('button, a');
    if (!a) return;
    const ev = clickEvent(a);
    if (!ev) return;
    const where = a.closest('section[id], .modal[id], header, footer, .sticky-cta');
    const label = (a.getAttribute('aria-label') || a.textContent).replace(/\s+/g, ' ').trim().slice(0, 80);
    track(ev[0], { ...ev[1], label, section: where ? where.id || where.className.split(' ')[0] : undefined });
  }, true);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(ens => ens.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    track('section_view', { section: en.target.id });
  }), { threshold: 0, rootMargin: '0px 0px -40% 0px' });
  $$('main section[id]').forEach(sec => io.observe(sec));
}

function apiGet(path) {
  return fetch(API + path, { credentials: 'omit', headers: { Accept: 'application/json' } }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
}
const fromAdmin = on => API && (on || PREVIEW);

// Tariffs from the admin: title · tag (shown as a badge; a tag with "popular" also makes the card dark, first one only) ·
// price (empty or 0 = Custom) · description · benefits (line 1 = pill, further lines = small print) · position · active
const money = v => { const n = parseFloat(v); return n > 0 ? '£' + (Number.isInteger(n) ? n : n.toFixed(2)) : ''; };
function useIcon(id, size) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS(svg.namespaceURI, 'use');
  svg.setAttribute('class', 'ico ico--' + size);
  use.setAttribute('href', '#' + id);
  svg.append(use);
  return svg;
}
const arrowIcon = size => useIcon('i-arrow', size);
function renderTariffs(list) {
  const rows = (Array.isArray(list) ? list : []).filter(t => t && t.active !== false && (t.title || '').trim())
    .sort((a, b) => (a.position ?? 99) - (b.position ?? 99));
  if (!rows.length) return;
  const star = rows.find(t => /popular/i.test(t.tag || ''));
  const cards = rows.map((t, i) => {
    const key = 't' + t.id, name = t.title.trim(), tag = (t.tag || '').trim(), price = money(t.price), dark = t === star;
    const desc = (t.description || '').trim();
    const lines = (t.benefits || '').split(/\r?\n/).map(l => l.replace(/^\s*[—–•·-]\s*/, '').trim()).filter(Boolean);
    PLANS[key] = [name, price ? price + ' a month' : 'Custom price', price ? 'Choose ' + name : 'Talk to us', price ? '' : 'Talk to us about ' + name];
    const btn = el('button.btn.btn--l.btn--filled.btn--full' + (dark ? '.btn--inv' : ''), { attrs: { type: 'button', 'data-buy': key } },
      [el('span', dark ? 'Start' : price ? 'Choose' : 'Talk to us'), arrowIcon(20)]);
    return el('article.plan' + (dark ? '.plan--dark' : ''), { attrs: { 'data-reveal-card': i } }, [
      el('div.plan__head' + (tag ? '.plan__head--badge' : ''), null, [el('h3.plan__name', name), tag ? el('span.plan__badge', tag) : null]),
      el('div.plan__price-wrap', null, [el('div.plan__price', null, price
        ? [el('span.plan__amount', price), el('span.plan__per', 'a month')]
        : [el('span.plan__amount.plan__amount--custom', 'Custom')])]),
      el('div.plan__body', null, [
        desc ? el('p.plan__text', desc) : null,
        lines[0] ? el('span.plan__flag', lines[0]) : null,
        ...lines.slice(1).map(l => el('p.plan__small', l)),
        el('div.plan__cta', null, [btn])
      ])
    ]);
  });
  const box = $('.plans');
  box.replaceChildren(...cards);
  box.style.setProperty('--plans-n', Math.min(cards.length, 5));
  box.dataset.n = cards.length;
}

// News from the admin: published only, newest first; content is admin HTML, cleaned before use
const fmtDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
function newsItems(list) {
  return (Array.isArray(list) ? list : []).filter(n => n && n.published === true && (n.title || '').trim())
    .map(n => ({ ...n, day: n.date || (n.created_at || '').slice(0, 10) }))
    .sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id);
}
const KEEP_TAGS = new Set(['P', 'DIV', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'DEL', 'A', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'IMG', 'FIGURE', 'FIGCAPTION', 'HR', 'PRE', 'CODE']);
const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'TITLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'TEMPLATE', 'SVG', 'MATH', 'LINK', 'META', 'BASE', 'NOSCRIPT', 'FRAME', 'FRAMESET', 'AUDIO', 'VIDEO']);
const safeUrl = v => {
  const u = String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim(); // browsers drop tabs/newlines anywhere in a URL
  return !u.includes('\\') && /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(u) ? u : '';
};
const tagName = Object.getOwnPropertyDescriptor(Element.prototype, 'tagName').get; // a <form> control named "tagName" can't fake it
function cleanNode(node) {
  [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) return;
    const tag = n.nodeType === 1 ? tagName.call(n).toUpperCase() : ''; // svg/math elements report lower-case names
    if (!tag || DROP_TAGS.has(tag)) { node.removeChild(n); return; }
    cleanNode(n);
    if (tag === 'H1') { n.replaceWith(el('h2', null, [...n.childNodes])); return; } // the editor's Heading button; the note title is the page's h1
    if (!KEEP_TAGS.has(tag) || n.namespaceURI !== 'http://www.w3.org/1999/xhtml') { n.replaceWith(...n.childNodes); return; }
    [...n.attributes].forEach(at => {
      const url = at.name === 'href' || at.name === 'src';
      const keep = (tag === 'A' && at.name === 'href') || (tag === 'IMG' && (at.name === 'src' || at.name === 'alt'));
      if (!keep || (url && !safeUrl(at.value))) n.removeAttribute(at.name);
      else if (url) n.setAttribute(at.name, safeUrl(at.value));
    });
    if (tag === 'IMG' && !n.hasAttribute('src')) n.remove();
    if (tag === 'A' && /^https?:/i.test(n.getAttribute('href') || '')) { n.target = '_blank'; n.rel = 'noopener'; }
  });
}
function cleanHtml(html) {
  // parsed inert in a <template> (no document whose .body an <img name="body"> could shadow), inside a <div> so it
  // reads like a page body: a leading <col> can't swallow the rest
  const box = document.createElement('template');
  box.innerHTML = '<div>' + String(html || '') + '</div>';
  const wrap = box.content.firstChild;
  wrap.replaceWith(...wrap.childNodes);
  cleanNode(box.content);
  return [...box.content.childNodes];
}
const keepQ = ['preview', 'api'].filter(k => URLQ.get(k) === '1').map(k => '&' + k + '=1').join('');
const newsHref = n => 'news?id=' + encodeURIComponent(n.id) + keepQ;
const newsLabel = n => [newsDay(n.day), catTitle(n)].filter(Boolean).join(' · ');

// News cards: one look on the news page and on the home page.
// Categories: the admin sends only news_category_id for now. NEWS_CATS maps those ids to names once the admin's
// categories are known (or the API sends news_category.title, which wins). No name → no label, no filters.
const NEWS_CATS = {};
const catTitle = n => String((n.news_category && n.news_category.title) || NEWS_CATS[n.news_category_id] || '').trim();
const catKind = t => !t ? 'none' : /case/i.test(t) ? 'case' : /update|product/i.test(t) ? 'update' : 'world';
const NEWS_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const newsDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${+m[3]} ${NEWS_MON[m[2] - 1]} ${m[1]}` : ''; };
const readMin = n => { const w = (String(n.content || '').replace(/<[^>]*>/g, ' ').match(/[A-Za-z0-9’'£%-]+/g) || []).length; return w >= 120 ? Math.max(1, Math.round(w / 220)) + ' min read' : ''; };
const newsImg = n => n.image ? safeUrl((n.image.mid && n.image.mid.url) || n.image.url) : '';
const newsMeta = n => [catTitle(n), newsDay(n.day), readMin(n)].filter(Boolean).join(' · ');
function newsCard(n, big) {
  const img = newsImg(n), cat = catTitle(n);
  return el('a.nc' + (big ? '.nc--big' : '') + (big && !img ? '.nc--text' : ''), { attrs: { href: newsHref(n) } }, [
    big && !img ? null : el('span.nc__media.nc__media--' + (img ? 'img' : catKind(cat)), null,
      [img ? el('img', { attrs: { src: img, alt: '', loading: big ? 'eager' : 'lazy' } }) : el('span.nc__ph', { text: cat || 'News', attrs: { 'aria-hidden': 'true' } })]),
    el('span.nc__body', null, [
      el('span.nc__meta', newsMeta(n)),
      el(big ? 'span.nc__title.nc__title--big' : 'span.nc__title', n.title.trim()),
      n.description ? el('span.nc__desc', String(n.description).trim()) : null,
      el('span.nc__more', null, [el('span', 'Read'), arrowIcon(16)])
    ])
  ]);
}

// News page: the newest item big, the rest in a grid (9 at a time); filters when two or more categories have names
function renderNewsList(items) {
  const list = $('.notes__list'), bar = $('.notes__filter');
  if (!items.length) { list.replaceChildren(el('p.notes__empty', { text: 'No news yet.', attrs: { role: 'status' } })); return; }
  const cats = [...new Set(items.map(catTitle).filter(Boolean))];
  let pick = '', shown = 10;
  const draw = focusFrom => {
    const rows = items.filter(n => !pick || catTitle(n) === pick), [first, ...rest] = rows;
    const grid = rest.length ? el('div.nc-grid', null, rest.slice(0, shown - 1).map(n => newsCard(n))) : null;
    const more = rows.length > shown ? el('button.btn.btn--m.btn--outline.nc-more', { text: 'Show more', attrs: { type: 'button' } }) : null;
    if (more) more.addEventListener('click', () => { const from = shown - 1; shown += 9; draw(from); });
    list.replaceChildren(...[first && newsCard(first, true), grid, more].filter(Boolean));
    if (focusFrom != null && grid && grid.children[focusFrom]) grid.children[focusFrom].focus();
  };
  if (bar && cats.length > 1) {
    bar.hidden = false;
    bar.replaceChildren(...['', ...cats].map(c => el('button.nc-chip', { text: c || 'All', attrs: { type: 'button', 'aria-pressed': String(!c) } })));
    [...bar.children].forEach((b, i) => b.addEventListener('click', () => {
      pick = i ? cats[i - 1] : ''; shown = 10;
      [...bar.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    }));
  }
  draw();
}

// Home: the Notes popup lists the latest three
function renderNewsPopup(items) {
  const card = $('#modal-notes .modal__card');
  $$('.kv', card).slice(1).forEach(k => k.remove());
  const rows = items.slice(0, 3).map(n => el('div.kv', null, [el('span.kv__k', newsDay(n.day) || 'News'), el('a.kv__v.link-inherit', { text: n.title.trim(), attrs: { href: newsHref(n) } })]));
  $('.modal__more', card).before(...rows);
}

// News page: the list, or one item with ?id=; nothing published → "No news yet."
function renderNotesPage(items) {
  $('.notes__updated').textContent = items.length ? 'Updated: ' + (newsDay(items[0].day) || '') : ' ';
  const id = URLQ.get('id'), one = id && items.find(n => String(n.id) === id);
  if (!one) { renderNewsList(items); return; }
  document.title = one.title.trim() + ' – zeroeight';
  const img = newsImg(one), more = items.filter(n => n !== one).slice(0, 3);
  const art = el('article.article', null, [
    el('a.t-label.article__back', { text: '← All news', attrs: { href: 'news' + keepQ.replace('&', '?') } }),
    el('p.article__meta', newsMeta(one)),
    el('h1.article__title', one.title.trim()),
    one.description ? el('p.article__lead', String(one.description).trim()) : null,
    img ? el('img.article__img', { attrs: { src: img, alt: '' } }) : null,
    el('div.article__body', null, cleanHtml(one.content))
  ]);
  const next = more.length ? el('section.article__more', { attrs: { 'aria-labelledby': 'more-news' } }, [
    el('h2.article__more-h', { text: 'More news', attrs: { id: 'more-news' } }), el('div.nc-grid', null, more.map(n => newsCard(n)))
  ]) : null;
  $$('.notes__updated, .notes__title, .notes__lead, .notes__filter, .notes__list').forEach(x => { x.hidden = true; });
  $('.notes__press').before(...[art, next].filter(Boolean));
}

// One flat record per submission, the way the admin lists leads
const PLAN_OF = { hero: 'free_check', again: 'free_check', quick: 'free_check', pilot: 'pilot', notify: 'notify' };
function leadPayload(k, v) {
  const url = new URLSearchParams(location.search), utm = {};
  ['source', 'medium', 'campaign', 'content', 'term'].forEach(n => { if (url.get('utm_' + n)) utm[n] = url.get('utm_' + n); });
  return {
    form: k,                                   // hero | again | quick | pilot | buy | notify
    plan: k === 'buy' ? S.buyPlan : PLAN_OF[k], // free_check | pilot | basic | listen | growth | fixes | group | demo | notify | t<id> (admin tariff)
    plan_name: k === 'buy' ? (PLANS[S.buyPlan] || [])[0] : undefined,
    business_type: S.type,                     // hotels | cafes | salons | shops (tab picked on the page)
    hero_type: heroKey(),                      // from ?for=… : hotels | cafes | restaurants | salons | shops | none
    name: v.name || v.pname || '',
    business: v.biz || v.hotel || '',
    email: v.email || '',
    phone: v.phone || '',
    consent: true, // no tick box: the line above every button says sending is agreeing
    card: S.card || '',
    page: location.href,
    referrer: document.referrer,
    utm,
    lang: navigator.language || '',
    view: VIEW,
    sent_at: new Date().toISOString()
  };
}
function sendForm(k, v) {
  if (!API || PREVIEW) return new Promise(r => setTimeout(r, 800));
  return postLead(leadPayload(k, v));
}

function setLabel(k, text) { $('[data-label]', formEl(k)).textContent = text; }
function buttonLabel(k) { return k === 'buy' ? (PLANS[S.buyPlan] || PLANS.listen)[2] : FORMS[k].btn; }

function submit(k) {
  const fm = S.forms[k];
  if (fm.status === 'sending') return;
  if (FORMS[k].consent && !S.consent[k]) { setConsentError(k, true); track('form_invalid', { form: k, field: 'consent' }); return; }
  const v = values(k);
  let first = null;
  FORMS[k].fields.forEach(f => {
    if (f === 'phone' || f === 'pname') return;
    const msg = f === 'email' ? (EMAIL_RE.test(v[f]) ? '' : ERRS.email) : (v[f] ? '' : ERRS[f]);
    setError(k, f, msg);
    if (msg && !first) first = f;
  });
  if (first) { fieldInput(k, first).focus(); track('form_invalid', { form: k, field: first }); return; }
  fm.status = 'sending';
  setLabel(k, 'Sending…');
  const plan = k === 'buy' ? S.buyPlan : PLAN_OF[k];
  track('form_submit', { form: k, plan });
  sendForm(k, v).then(() => {
    fm.status = 'sent';
    fm.v = v;
    track('form_sent', { form: k, plan });
    showSent(k);
  }).catch(err => {
    track('form_error', { form: k, plan, status: String(err && err.message) });
    fm.status = 'idle';
    setLabel(k, buttonLabel(k));
    setError(k, 'email', 'Something went wrong – please try again');
  });
}

function showSent(k) {
  const v = S.forms[k].v, h = heroData();
  if (k === 'hero' || k === 'again' || k === 'quick') {
    const card = k === 'hero' && S.card;
    setText(k + '-done', card ? `Done. Your AI check for ${v.biz} is ready.` : `Done. Your AI check for ${v.biz || 'your business'} is on its way.`);
    setText(k + '-by', card ? `I'll read it first, then email it to ${v.email} by [8pm today].` : `By ${fmtDay(addWorkingDays(2))}: one email to ${v.email}, from hello@zeroeight.app. I read it first.`);
    if (k === 'hero') {
      const street = v.biz.includes(',') ? v.biz.split(',').slice(1).join(',').trim() : '';
      setText('tryIt', street || heroKey() === 'shops' ? h.tryIt(street) : `Ask ChatGPT what a ${h.guest} would ask, with your street in it.`);
    }
  }
  if (k === 'pilot') setParts('pilot-done', ['Thanks, ', v.name, ". I'll call or email you by ", fmtDay(addWorkingDays(1)), '. – Kirill, +44 7586 533390']);
  if (k === 'buy') {
    setParts('buy-thanks', ['Thanks, ', v.name, '.']);
    if (S.buyPlan === 'pilot') setText('buy-done', "We'll call or email you soon.");
    else if (S.buyPlan === 'demo') setParts('buy-done', ["I'll call or email you by ", fmtDay(addWorkingDays(1)), ' to find a time. – Kirill']);
    else setParts('buy-done', ["I'll call or email you by ", fmtDay(addWorkingDays(1)), ' to set up ', PLANS[S.buyPlan][0], '. – Kirill']);
  }
  formEl(k).hidden = true;
  $(`[data-sent="${k}"]`).hidden = false;
}

function resetForm(k) {
  const form = formEl(k);
  form.reset();
  $$('.input', form).forEach(i => i.classList.remove('has-value'));
  FORMS[k].fields.forEach(f => setError(k, f, ''));
  S.forms[k] = { status: 'idle' };
  setLabel(k, buttonLabel(k));
  form.hidden = false;
  $(`[data-sent="${k}"]`).hidden = true;
}

function initForms() {
  Object.keys(FORMS).forEach(k => {
    const form = formEl(k);
    form.addEventListener('submit', e => { e.preventDefault(); submit(k); });
    FORMS[k].fields.forEach(f => {
      const input = fieldInput(k, f);
      if (!input) return;
      input.addEventListener('input', () => {
        toggle(input, 'has-value', input.value);
        setError(k, f, '');
      });
    });
    const box = fieldInput(k, 'ok');
    if (box) box.addEventListener('change', () => { S.consent[k] = box.checked; setConsentError(k, false); });
  });
  $('[data-notify-yes]').addEventListener('click', () => {
    S.notified = { at: new Date().toISOString(), type: heroKey() };
    renderHero();
    const hv = S.forms.hero.v || {};
    track('form_submit', { form: 'notify', plan: 'notify' });
    sendForm('notify', { biz: hv.biz, email: hv.email }).then(() => track('form_sent', { form: 'notify', plan: 'notify' }), err => {
      track('form_error', { form: 'notify', plan: 'notify', status: String(err && err.message) });
      S.notified = false;
      renderHero();
    });
  });
}

/* ==========================================================================
   Popups
   ========================================================================== */

// Short version: a phone asks AI simple questions locals and tourists ask; the list beside it says the same in words
// (the phone is hidden from screen readers). Made-up places.
const PHONE = [
  { ai: 'ChatGPT', lang: 'English · local', q: 'Best coffee near London Bridge?',
    list: [['Coffee shop A', 'roasts its own beans'], ['Your coffee shop', 'great flat white', 'you'], ['Coffee shop C', 'open from 7am']], res: 'you', tag: 'That’s you – 2nd' },
  { ai: 'Claude', lang: 'Spanish · tourist', q: '¿Dónde cenar cerca de Leicester Square?', tr: 'Dinner near Leicester Square?',
    list: [['Restaurant A', 'pre-theatre menu'], ['Restaurant B', 'open late'], ['Restaurant C', 'tables for groups']], res: 'miss', tag: 'You’re not named' },
  { ai: 'ChatGPT', lang: 'French · tourist', q: 'Un bon pub à Soho ?', tr: 'A good pub in Soho?',
    list: [['Pub A', 'craft beer'], ['Your pub', 'closes at 6pm', 'old'], ['Pub C', 'live music']], res: 'old', tag: 'Wrong – you close at 11pm' },
  { ai: 'Claude', lang: 'German · tourist', q: 'Gutes Frühstück in Covent Garden?', tr: 'Good breakfast in Covent Garden?',
    list: [['Your café', 'open from 7am', 'you'], ['Café B', 'great pastries'], ['Café C', 'big terrace']], res: 'you', tag: 'That’s you – 1st' },
  { ai: 'ChatGPT', lang: 'Italian · tourist', q: 'Un buon ristorante a Covent Garden?', tr: 'A good restaurant in Covent Garden?',
    list: [['Restaurant A', 'fresh pasta'], ['Your restaurant', 'pre-theatre menu', 'you'], ['Restaurant C', 'near the Piazza']], res: 'you', tag: 'That’s you – 2nd' },
  { ai: 'Claude', lang: 'Chinese · tourist', q: '国王十字附近有安静的酒店吗？', tr: 'Quiet hotel near King’s Cross?',
    list: [['Hotel A', 'quiet street'], ['Hotel B', 'breakfast included'], ['Your hotel', '5 minutes from the station', 'you']], res: 'you', tag: 'That’s you – 3rd' },
  { ai: 'ChatGPT', lang: 'Arabic · tourist', q: 'مطعم حلال قرب شارع أكسفورد؟', tr: 'Halal restaurant near Oxford Street?',
    list: [['Restaurant A', 'family tables'], ['Restaurant B', 'open late'], ['Restaurant C', 'near Bond Street']], res: 'miss', tag: 'You’re not named' }
];
const Phone = {
  init() {
    this.root = $('[data-qs]');
    if (!this.root) return;
    const p = name => $(`[data-ph="${name}"]`, this.root);
    Object.assign(this, { chat: p('chat'), typed: p('typed'), ava: p('ava'), name: p('name'), lang: p('lang') });
    this.i = 0; this.timers = []; this.on = false; this.vis = false; this.begun = false;
    this.show(0); // a finished answer from the start, never an empty phone
    $$('[data-ph-lang]', this.root).forEach(b => b.addEventListener('click', () => this.pick(+b.dataset.phLang)));
    if (REDUCE || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([en]) => { this.vis = en.isIntersecting; this.wake(); }, { threshold: 0.35 }).observe($('.ph', this.root));
    document.addEventListener('visibilitychange', () => this.wake());
  },
  wake() {
    const go = this.vis && !document.hidden;
    if (go && !this.on) this.play();
    else if (!go && this.on) this.stop();
  },
  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); },
  pick(i) {
    this.timers.forEach(clearTimeout); this.timers = []; this.typed.textContent = '';
    if (REDUCE || !this.vis || document.hidden) { this.on = false; this.i = i; this.show(i); return; } // no motion, or the phone is off screen
    this.on = true; this.begun = true;
    this.i = (i - 1 + PHONE.length) % PHONE.length;
    this.next(5000); // a picked language stays a little longer
  },
  play() { this.on = true; this.later(this.begun ? 900 : 2200, () => this.next()); this.begun = true; },
  stop() { this.on = false; this.timers.forEach(clearTimeout); this.timers = []; this.typed.textContent = ''; this.show(this.i); },
  head(it, i) {
    this.ava.textContent = it.ai[0]; this.name.textContent = it.ai; this.lang.textContent = it.lang;
    $$('[data-qs-row]', this.root).forEach(r => r.classList.toggle('is-on', +r.dataset.qsRow === i));
    $$('[data-ph-lang]', this.root).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.phLang === i)));
  },
  ask(it) {
    const out = [el('div.ph__q', { text: it.q, attrs: { dir: 'auto' } })];
    if (it.tr) out.push(el('div.ph__tr', it.tr));
    return out;
  },
  answer(it) {
    return [
      el('div.ph__a', null, [
        el('span.ph__lead', 'Top picks:'),
        el('ol.ph__list', null, it.list.map(([n, t, k]) => el('li.ph__li' + (k ? '.ph__li--' + k : ''), null, [el('b', n), el('span', t)])))
      ]),
      el('span.ph__tag.ph__tag--' + it.res, it.tag)
    ];
  },
  show(i) {
    const it = PHONE[i];
    this.head(it, i);
    this.chat.classList.add('is-still');
    this.chat.classList.remove('is-out');
    this.chat.replaceChildren(...this.ask(it), ...this.answer(it));
  },
  next(hold = 2600) {
    this.i = (this.i + 1) % PHONE.length;
    const it = PHONE[this.i], chars = Array.from(it.q);
    this.chat.classList.add('is-out');
    this.later(320, () => {
      this.head(it, this.i);
      this.chat.classList.remove('is-still', 'is-out');
      this.chat.replaceChildren();
      chars.forEach((c, k) => this.later(k * 22, () => { this.typed.textContent = chars.slice(0, k + 1).join(''); }));
      const sent = chars.length * 22 + 300;
      this.later(sent, () => { this.typed.textContent = ''; this.chat.append(...this.ask(it)); });
      this.later(sent + 250, () => this.chat.append(el('div.ph__dots', null, [el('span'), el('span'), el('span')])));
      this.later(sent + 950, () => { $('.ph__dots', this.chat)?.remove(); this.chat.append(...this.answer(it)); });
      this.later(sent + 950 + hold, () => this.next());
    });
  }
};

// What you get: the three small charts grow one after another the first time the block comes into view.
// Finished from the start if it is already on screen, motion is reduced or there is no IntersectionObserver.
const Gain = {
  init() {
    const box = $('[data-gain]');
    if (!box || REDUCE || !('IntersectionObserver' in window)) return;
    const r = box.getBoundingClientRect();
    if (r.height && r.top < innerHeight && r.bottom > 0) return;
    box.classList.add('is-armed');
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { box.classList.add('is-on'); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(box);
  }
};

/* ==========================================================================
   Guest survey builder (Guest surveys page, the home page and pilot slide 3).
   One clear flow for every business: start → how they found you → rating 1–5 →
   happy / so-so / unhappy follow-ups → team → NPS → thank you. The words for each
   business come from SV_CASES (written by a London CX specialist). The panel changes
   the business, start screen, questions, look and ending; beside the phone, a map of
   the steps and a line on what each step gives the owner. No emoji anywhere.
   ========================================================================== */

// emoji out of the specialist's words: the builder is plain and strict
const svClean = v => typeof v === 'string' ? v.replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s{2,}/g, ' ').trim()
  : Array.isArray(v) ? v.map(svClean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, svClean(x)])) : v;
const SV_CASES = svClean(/*@CASES*/[{"key":"cafe","label":"Coffee shop","brand":"Mare & Mug","logo":"MM","color":"#6B4226","area":"Hackney","start":{"hi":"Morning! Thanks for popping in to Mare & Mug.","title":"Today’s menu","items":[["Cardamom knot","£3.20","New"],["Miso caramel cookie","£2.90","New"]],"note":"1 minute · a few quick questions"},"first":"mood","steps":{"mood":{"kind":"faces","role":"mood","q":"How was your visit today?","next":{"neg":"wrong","mid":"better","pos":"liked"}},"liked":{"kind":"chips","role":"liked","q":"Lovely! What did you enjoy most?","opts":[["The coffee","☕"],["Pastries","🥐"],["Friendly team","😊"],["Laptop-friendly","💻"],["Cosy corner","🛋️"],["Quick service","⚡"]],"next":"staff"},"staff":{"kind":"staff","role":"staff","q":"Who made your coffee today?","opts":["Kemi","Tomasz","Priya","Josh"],"next":"special"},"special":{"kind":"menu","role":"menu","q":"Fancy trying this next time?","item":{"emoji":"🥐","name":"Cardamom knot","sub":"Baked here every morning · £3.20"},"opts":["Yes – save me one!","Maybe another day","Not for me"],"next":"found"},"better":{"kind":"chips","role":"better","q":"What would make it even better?","opts":[["Shorter queue","⏱️"],["More seats","🪑"],["More plug sockets","🔌"],["Faster Wi-Fi","📶"],["Quieter music","🎵"],["More food choice","🥪"]],"next":"laptop"},"laptop":{"kind":"choice","role":"extra","q":"Did you work on a laptop today?","opts":["Yes, for a few hours","Just a quick email","No laptop today"],"next":"comeback"},"comeback":{"kind":"scale","role":"comeback","q":"How likely are you to pop back this week?","next":"found"},"wrong":{"kind":"chips","role":"wrong","q":"Oh no – sorry. What went wrong?","opts":[["Long wait","⏳"],["Coffee wasn’t right","☕"],["Wrong order","🧾"],["No seat free","🪑"],["Not clean enough","🧽"],["Unfriendly service","😕"]],"next":"tell"},"tell":{"kind":"text","role":"tell","q":"Tell us a bit more – we read every word","next":"contact"},"contact":{"kind":"choice","role":"contact","q":"Can our manager get in touch to put it right?","opts":["Yes, please","No, thanks"],"next":"found"},"found":{"kind":"choice","role":"found","q":"How did you find us?","opts":["Walking past","Google Maps","Instagram","A friend told me","ChatGPT or another AI"],"next":{"ChatGPT or another AI":"asked","*":"nps"}},"asked":{"kind":"chips","role":"asked","q":"Ooh! What did you ask it?","opts":[["Best flat white in Hackney","☕"],["Laptop-friendly café E8","💻"],["Café open at 7am near me","🌅"],["Good oat latte nearby","🥛"],["Dog-friendly coffee shop","🐶"]],"next":"nps"},"nps":{"kind":"nps","role":"nps","q":"How likely are you to recommend us to a friend?","next":"end"}},"words":{"The coffee":"proper good flat white","Pastries":"cardamom knots still warm from the oven","Friendly team":"the friendliest baristas in Hackney","Laptop-friendly":"a great spot to work for a few hours","Cosy corner":"a cosy corner to hide away in","Quick service":"fast, even in the morning rush"},"end":{"pos":{"title":"Thanks – you made our day!","text":"We’ll pass your kind words to the team. See you for another cup soon."},"mid":{"title":"Thanks for being honest","text":"We’re on it. Little fixes every week – come and see what’s changed."},"neg":{"title":"Thank you for telling us","text":"We’re sorry it wasn’t right. The team will be told today, and if you said yes, our manager will get in touch."}},"links":[["instagram","Follow us on Instagram"],["x","Say hello on X"],["menu","See our full menu"],["maps","Find us on Google Maps"],["book","Book our back room"],["whatsapp","Order ahead on WhatsApp"]],"discount":{"title":"Free pastry with your next coffee","code":"MUG24","note":"Show this at the till · valid 14 days"},"didYouKnow":"Did you know… we roast our beans under a railway arch in Bermondsey every Tuesday.","dashboard":{"praised":[["Kemi",14],["Tomasz",9],["Priya",11],["Josh",6]],"likes":[["Flat white",23],["Friendly team",19],["Cardamom knots",17],["Laptop space",12]],"complaints":[["Queue at 8am",7],["Few plug sockets",5],["Music too loud",3]],"aiAsked":["laptop-friendly café in Hackney","best flat white near London Fields","café open at 7am on Mare Street"],"ab":{"a":"Was there anything we could improve?","b":"What one thing would make your next visit better?","winner":"b","why":"B gets 18% more answers"},"schedule":[["Weekdays","Morning rush · 3 quick questions"],["Weekends","Brunch survey · 6 questions"],["After 2pm","Laptop crowd · asks about seats and Wi-Fi"]],"learned":"‘Oat milk’ came up 12 times, so the owner dropped the 40p charge – and said so on the menu."}},{"key":"restaurant","label":"Restaurant","brand":"Ember & Rye","logo":"ER","color":"#7A2E3A","area":"Peckham","start":{"hi":"Good evening – we hope you enjoyed dinner.","title":"Tonight’s specials","items":[["Charred hispi cabbage","£9","New"],["Wild mushroom risotto","£17","New"]],"note":"1 minute · a few quick questions"},"first":"mood","steps":{"mood":{"kind":"faces","role":"mood","q":"How was your dinner tonight?","next":{"neg":"wrong","mid":"better","pos":"liked"}},"liked":{"kind":"chips","role":"liked","q":"Wonderful! What made tonight good?","opts":[["The food","🍽️"],["The wine list","🍷"],["Friendly service","😊"],["The atmosphere","🕯️"],["Allergy care","🌿"],["Good value","💷"]],"next":"staff"},"staff":{"kind":"staff","role":"staff","q":"Who looked after your table?","opts":["Amara","Luca","Siobhan","Ravi"],"next":"dish"},"dish":{"kind":"menu","role":"menu","q":"Did you try our dish of the week?","item":{"emoji":"🥬","name":"Charred hispi cabbage","sub":"Miso butter, crispy shallots · £9"},"opts":["Yes – loved it","Yes – not for me","Next time!"],"next":"found"},"better":{"kind":"chips","role":"better","q":"What could have been better?","opts":[["Wait for food","⏳"],["Portion size","🍽️"],["Too noisy","🔊"],["Price","💷"],["Booking a table","📅"],["Where we sat","🪑"]],"next":"occasion"},"occasion":{"kind":"choice","role":"extra","q":"Was tonight a special occasion?","opts":["Birthday","Date night","Work dinner","Just because"],"next":"comeback"},"comeback":{"kind":"scale","role":"comeback","q":"How likely are you to book with us again?","next":"found"},"wrong":{"kind":"chips","role":"wrong","q":"We’re so sorry. What went wrong?","opts":[["Food arrived cold","🥶"],["Long wait","⏳"],["Allergy worry","⚠️"],["Order mix-up","🧾"],["Booking problem","📅"],["Service felt rushed","😕"]],"next":"tell"},"tell":{"kind":"text","role":"tell","q":"What happened? Tell us in your own words","next":"contact"},"contact":{"kind":"choice","role":"contact","q":"Can our head chef get in touch?","opts":["Yes, please","No, thanks"],"next":"found"},"found":{"kind":"choice","role":"found","q":"How did you find us?","opts":["Google Maps","Instagram","A friend told me","Walking down Rye Lane","A booking app","ChatGPT or another AI"],"next":{"ChatGPT or another AI":"asked","*":"nps"}},"asked":{"kind":"chips","role":"asked","q":"Interesting! What did you ask it?","opts":[["Date night spot in Peckham","❤️"],["Best Sunday roast SE15","🍖"],["Safe for nut allergies","🌿"],["Group dinner near Rye Lane","👥"],["Small plates South London","🍽️"]],"next":"nps"},"nps":{"kind":"nps","role":"nps","q":"How likely are you to recommend us to a friend?","next":"end"}},"words":{"The food":"every plate was a winner","The wine list":"a brilliant natural wine list","Friendly service":"warm, friendly service all night","The atmosphere":"the perfect candlelit date spot","Allergy care":"they really took care with my allergy","Good value":"great food without the West End prices"},"end":{"pos":{"title":"Thank you – what a night!","text":"We’ll tell the kitchen and your server. We’d love to cook for you again."},"mid":{"title":"Thanks for the honest view","text":"Every answer goes to the team on Monday. Next time should be even better."},"neg":{"title":"We’re sorry – and thank you","text":"The team will be told before tomorrow’s service, and if you said yes, our head chef will get in touch."}},"links":[["instagram","Follow us on Instagram"],["x","Follow us on X"],["menu","See tonight’s menu"],["maps","Find us on Google Maps"],["book","Book a table"],["whatsapp","Ask about big groups on WhatsApp"]],"discount":{"title":"A free glass of wine next visit","code":"RYE10","note":"Show this when you order · Sun–Thu"},"didYouKnow":"Did you know… all our bread is baked with flour milled just down the road in Bermondsey.","dashboard":{"praised":[["Amara",12],["Luca",8],["Siobhan",10],["Ravi",7]],"likes":[["Hispi cabbage",21],["Friendly service",18],["Wine list",14],["Atmosphere",11]],"complaints":[["Wait on Fridays",6],["Noisy at 8pm",4],["Small portions",3]],"aiAsked":["date night restaurant in Peckham","where to eat with a nut allergy SE15","small plates near Rye Lane"],"ab":{"a":"How was the service tonight?","b":"Who looked after your table?","winner":"b","why":"B gets 24% more answers – and names to praise"},"schedule":[["Weekdays","After dinner · 5 questions"],["Weekends","Brunch survey · 4 questions"],["After 9pm","Late tables · 3 short questions"]],"learned":"Nobody answered the music question, so it was dropped. ‘Allergy care’ came up 9 times – now it’s on the menu card."}},{"key":"hotel","label":"Hotel","brand":"The Quiet Mews","logo":"QM","color":"#1F3A5F","area":"Bloomsbury","start":{"hi":"Welcome to The Quiet Mews – we hope you slept well.","title":"Your stay","items":[["Pillow menu","Free","New"],["Afternoon tea in the garden","£32","New"]],"note":"1 minute · a few quick questions"},"first":"mood","steps":{"mood":{"kind":"faces","role":"mood","q":"How has your stay been so far?","next":{"neg":"wrong","mid":"sleep","pos":"liked"}},"liked":{"kind":"chips","role":"liked","q":"So glad! What did you enjoy most?","opts":[["Great night’s sleep","😴"],["Breakfast","🍳"],["Easy check-in","🔑"],["Spotless room","✨"],["Quiet street","🤫"],["Close to the Tube","🚇"]],"next":"staff"},"staff":{"kind":"staff","role":"staff","q":"Who made your stay special?","opts":["Fatima","Oliver","Chen","Maria"],"next":"upgrade"},"upgrade":{"kind":"menu","role":"menu","q":"Next time, fancy our garden suite?","item":{"emoji":"🌿","name":"Garden suite","sub":"Own terrace · from £40 extra a night"},"opts":["Yes, tell me more","Maybe next time","No, thanks"],"next":"found"},"sleep":{"kind":"choice","role":"extra","q":"First things first – how did you sleep?","opts":["Like a log","Okay","Not great"],"next":{"Not great":"noise","*":"better"}},"noise":{"kind":"chips","role":"better","q":"Sorry to hear that. What kept you up?","opts":[["Street noise","🚕"],["Noisy neighbours","🔊"],["Too hot or cold","🌡️"],["The bed or pillow","🛏️"],["Light in the room","💡"]],"next":"comeback"},"better":{"kind":"chips","role":"better","q":"What would have made it better?","opts":[["Faster check-in","🔑"],["Better breakfast","🍳"],["Stronger Wi-Fi","📶"],["Better shower","🚿"],["Bigger room","📐"],["Clearer directions","🗺️"]],"next":"comeback"},"comeback":{"kind":"scale","role":"comeback","q":"How likely are you to stay with us again?","next":"found"},"wrong":{"kind":"chips","role":"wrong","q":"We’re so sorry. What went wrong?","opts":[["Noisy room","🔊"],["Room not clean","🧽"],["Check-in delay","⏳"],["Something broken","🔧"],["Breakfast let me down","🍳"],["Unhelpful staff","😕"]],"next":"tell"},"tell":{"kind":"text","role":"tell","q":"Tell us what happened – we’ll fix it","next":"contact"},"contact":{"kind":"choice","role":"contact","q":"Can our duty manager get in touch today?","opts":["Yes, please","No, thanks"],"next":"found"},"found":{"kind":"choice","role":"found","q":"How did you find us?","opts":["Booking.com","Google Maps","Instagram","A friend told me","Our website","ChatGPT or another AI"],"next":{"ChatGPT or another AI":"asked","*":"nps"}},"asked":{"kind":"chips","role":"asked","q":"How clever! What did you ask?","opts":[["Quiet hotel in Bloomsbury","🤫"],["Hotel near King’s Cross","🚆"],["Walk to the British Museum","🏛️"],["Good breakfast hotel WC1","🍳"],["Small hotel for work trip","💼"]],"next":"nps"},"nps":{"kind":"nps","role":"nps","q":"How likely are you to recommend us to a friend?","next":"end"}},"words":{"Great night’s sleep":"the best night’s sleep I’ve had in London","Breakfast":"a breakfast worth getting up for","Easy check-in":"check-in took two minutes","Spotless room":"a spotless, comfy room","Quiet street":"so quiet, yet right in the middle of town","Close to the Tube":"five minutes’ walk to Russell Square Tube"},"end":{"pos":{"title":"Thank you – safe travels!","text":"We’ll share your kind words with the team. Your room will be ready whenever you’re back."},"mid":{"title":"Thanks for letting us know","text":"Your answers go straight to our manager. We want your next stay to be a ten."},"neg":{"title":"We’re sorry – thank you for telling us","text":"The team will be told straight away, and if you said yes, our duty manager will get in touch before you leave."}},"links":[["instagram","See our rooms on Instagram"],["x","Follow us on X"],["menu","See the breakfast menu"],["maps","Find us on Google Maps"],["book","Book direct – best price"],["whatsapp","Message reception on WhatsApp"]],"discount":{"title":"10% off when you book direct","code":"MEWS10","note":"Use it on our website · valid 12 months"},"didYouKnow":"Did you know… our building was a Georgian stable – the horses lived where breakfast is now.","dashboard":{"praised":[["Fatima",16],["Oliver",9],["Chen",11],["Maria",13]],"likes":[["Quiet rooms",27],["Breakfast",22],["Location",19],["Friendly reception",15]],"complaints":[["Slow lift",6],["Weak shower",5],["Rooms facing the road",4]],"aiAsked":["quiet boutique hotel in Bloomsbury","hotel walking distance to the British Museum","small hotel near King’s Cross for a work trip"],"ab":{"a":"Please rate the cleanliness of your room","b":"Was your room spotless?","winner":"b","why":"B gets 31% more answers"},"schedule":[["Check-in day","1 question: “Is your room okay?”"],["Morning after","Sleep and breakfast · 4 questions"],["Check-out","Full stay · 6 questions"]],"learned":"‘Street noise’ came up 11 times from rooms 3 and 7, so we added thicker curtains and earplugs on the pillow."}},{"key":"salon","label":"Salon","brand":"Fringe & Fade","logo":"FF","color":"#8E3B73","area":"Brixton","start":{"hi":"Hi lovely – thanks for coming in today!","title":"Our services","items":[["Silk press","from £85","New"],["Scalp treatment","£35","New"]],"note":"1 minute · a few quick questions"},"first":"mood","steps":{"mood":{"kind":"faces","role":"mood","q":"How do you feel about your hair?","next":{"neg":"wrong","mid":"better","pos":"liked"}},"liked":{"kind":"chips","role":"liked","q":"Yay! What did you love?","opts":[["The cut","✂️"],["The colour","🎨"],["My stylist listened","👂"],["Easy booking app","📱"],["Relaxed vibe","🎶"],["Head massage","💆"]],"next":"staff"},"staff":{"kind":"staff","role":"staff","q":"Who was your stylist today?","opts":["Zara","Marcus","Aisha","Kofi"],"next":"product"},"product":{"kind":"menu","role":"menu","q":"Want to keep it looking this good?","item":{"emoji":"🧴","name":"Argan curl cream","sub":"What your stylist used today · £18"},"opts":["Yes, put one aside","Maybe next visit","No, thanks"],"next":"found"},"better":{"kind":"chips","role":"better","q":"What could we do better?","opts":[["Listen a bit more","👂"],["Start on time","⏱️"],["Clearer prices","💷"],["Easier booking app","📱"],["Aftercare tips","💡"]],"next":"stylist"},"stylist":{"kind":"choice","role":"extra","q":"Would you book the same stylist again?","opts":["Yes, definitely","I’d try someone new","Not sure yet"],"next":"comeback"},"comeback":{"kind":"scale","role":"comeback","q":"How likely are you to book with us again?","next":"found"},"wrong":{"kind":"chips","role":"wrong","q":"We’re really sorry. What went wrong?","opts":[["Not the look I asked for","😟"],["Colour came out wrong","🎨"],["Kept waiting","⏳"],["Booking app problem","📱"],["Felt rushed","💨"],["Price was a surprise","💷"]],"next":"tell"},"tell":{"kind":"text","role":"tell","q":"Tell us more – what would you change?","next":"contact"},"contact":{"kind":"choice","role":"contact","q":"Can we call you about a free fix-up?","opts":["Yes, please","No, thanks"],"next":"found"},"found":{"kind":"choice","role":"found","q":"How did you find us?","opts":["Instagram","Google Maps","A friend’s hair!","The booking app","Walking past","ChatGPT or another AI"],"next":{"ChatGPT or another AI":"asked","*":"nps"}},"asked":{"kind":"chips","role":"asked","q":"Love that! What did you ask?","opts":[["Silk press in Brixton","✨"],["Curly hair salon South London","🌀"],["Skin fade near Brixton Tube","💈"],["Salon open late Thursday","🌙"],["Balayage under £150 SW9","🎨"]],"next":"nps"},"nps":{"kind":"nps","role":"nps","q":"How likely are you to recommend us to a friend?","next":"end"}},"words":{"The cut":"the best cut I’ve had in years","The colour":"my colour came out exactly right","My stylist listened":"my stylist really listened","Easy booking app":"booking takes ten seconds","Relaxed vibe":"such a relaxed, friendly salon","Head massage":"the head massage alone is worth it"},"end":{"pos":{"title":"You look amazing – thank you!","text":"We’ll tell your stylist you loved it. Tag us in your selfie – we’d love to see it."},"mid":{"title":"Thanks for telling us","text":"Your stylist will see your answers. We want you walking out happy every time."},"neg":{"title":"We’re sorry – let’s put it right","text":"The team will be told today, and if you said yes, we’ll get in touch to book your free fix-up."}},"links":[["instagram","See our work on Instagram"],["x","Follow us on X"],["menu","See our prices"],["maps","Find us on Google Maps"],["book","Book your next appointment"],["whatsapp","Ask a stylist on WhatsApp"]],"discount":{"title":"15% off your next colour","code":"FADE15","note":"Use it in the booking app · valid 8 weeks"},"didYouKnow":"Did you know… our chairs came from an old 1960s barber’s on Electric Avenue.","dashboard":{"praised":[["Zara",13],["Marcus",10],["Aisha",15],["Kofi",8]],"likes":[["Silk press",18],["Stylist listened",16],["Head massage",12],["Booking app",9]],"complaints":[["Running late",5],["Prices not clear",4],["App reminders",3]],"aiAsked":["silk press salon in Brixton","curly hair specialist South London","salon open late on Thursday SW9"],"ab":{"a":"Were you satisfied with your appointment?","b":"How do you feel about your hair?","winner":"b","why":"B gets 22% more answers"},"schedule":[["Weekdays","Cut & colour · 5 questions"],["Saturdays","Busy day · 3 quick questions"],["Late Thursdays","Asks about the booking app"]],"learned":"‘Prices not clear’ came up 8 times, so colour prices now show in the app before you book."}}]/*@END*/);
// every word the builder, the survey and the dashboard show (one block, written by a UK copywriter)
const SV_COPY = /*@COPY*/{"home.title":"Guest surveys","home.text":"Guests answer in 30 seconds. Tap through the example.","home.bullets":[["4.5","Average rating"],["60%","Would recommend you"],["7%","Found you through AI"]],"home.button":"Try a guest survey","page.metaDescription":"Guest surveys for London venues. Know what your guests like and why – keep what works, fix what doesn’t and win new guests.","hero.kicker":"Guest surveys","hero.title":"Know what your guests like – and why.","hero.lead":"A few short questions after each visit show what to keep, what to fix and what brings new guests in. That’s how sales grow.","hero.cta1":"Try a survey","hero.cta2":"WhatsApp us","steps":[["We set it up with you","Your questions, your colours, your QR code."],["Guests answer in 30 seconds","A QR code on the table, counter or receipt."],["You act this week","Alerts as they happen, a summary every week."]],"builder.title":"Try it as a guest","builder.sub":"Pick your business, tap through, then change anything.","panel.groups":["Your business","Start screen","Questions","Colour","More style options","Thank-you screen"],"panel.options":{"startScreen":"Show it","menuLink":"Menu","instagram":"Instagram","hours":"Opening hours","booking":"Booking","team":"Team question","nps":"Would you recommend us?","round":"Rounded","pill":"Pill","square":"Square","light":"White screen","dark":"Dark screen","review":"Google review","discount":"Discount","dyk":"Fun fact"},"survey.start.sub":"Just a few taps – about 30 seconds.","survey.start.go":"Take the survey","survey.start.buttons":{"menu":"See our menu","instagram":"Follow us on Instagram"},"survey.questions":{"found":"How did you find us?","asked":"What did you ask the AI?","rate":"How was everything today?","liked":"What did you like most?","more":"Anything else you’d like to tell us?","better":"What wasn’t quite right?","improve":"What one thing would make it better?","wrong":"Sorry to hear that. What went wrong?","tell":"Tell us what happened","contact":"Can a manager get in touch to put it right?","staff":"Who looked after you today?","nps":"How likely are you to recommend us?"},"survey.found":["Google","ChatGPT, Claude or another AI","A friend told me","Instagram","Somewhere else"],"survey.rateEnds":["Poor","Excellent"],"survey.npsEnds":["Not likely","Very likely"],"survey.contact":{"yes":"Yes, please","no":"No, thanks","placeholder":"Phone or email"},"survey.placeholders":{"optional":"Optional","tell":"A few words help us fix it"},"survey.nav":{"back":"Back","next":"Next","skip":"Skip","again":"Start again"},"survey.review":"Leave a Google review","gain.label":"You get","gain":{"start":["Your links up front","Menu, Instagram, hours or booking – one tap away."],"found":["What brings people in","Google, AI, friends or Instagram – see what works.","Where guests come from"],"asked":["What people ask AI","What guests asked before choosing you.","AI questions"],"rate":["A score for every day","One tap, 1 to 5 – see good and bad days.","Average rating"],"liked":["Words worth sharing","What guests enjoy, in their words – ready for your site.","What guests love"],"better":["What to fix first","Ranked by how often guests mention it.","What to fix"],"wrong":["A problem, caught early","Your team gets an alert straight away.","Team alerts"],"more":["Their own words","Short notes you can read in a minute.","Comments"],"improve":["Ideas from guests","The one change they’d most like to see.","Comments"],"tell":["The full story","What happened, in their words.","Comments"],"contact":["A chance to put it right","A manager gets in touch – only if they say yes.","Call-backs"],"staff":["Who to thank","Guests name who looked after them.","Who guests praise"],"nps":["Would they recommend you?","A 0–10 answer that becomes your NPS.","NPS"],"end":["A reason to come back","Review, menu, booking or an offer – for every guest.","Link clicks"]},"flow.nodes":["Start screen","How they found you","Rating 1–5","Why that score","In their words","Your team","Would they recommend you","Thank you"],"flow.branches":["4–5: liked","3: not quite","1–2: went wrong"],"flow.detailWithCallback":"In their words + call-back","owner.title":"What you see","owner.labels":{"alert":"Team alert","found":"Found you","throughAI":"through AI","rating":"Rating","liked":"Liked","better":"Not quite right","quote":"In their words","callback":"Call-back","praised":"Praised","nps":"Would recommend","site":"Words to reuse"},"dash.title":"What you see each week","dash.sub":"{brand} · an example with made-up numbers","dash.tabs":["This week","Last 30 days"],"dash.kpis":[["Average rating","out of 5"],["Would recommend you","NPS"],["Answers","this week"],["Found you through AI","of all answers"]],"dash.blocks":[["Where guests come from","Put your time and money where it works."],["What guests love","Reuse their words on Google, Instagram and your site."],["What to fix","Pick one thing to fix this week."],["Who guests praise","Thank the right people, by name."],["Rating over time","Spot a dip early and ask why."],["Better questions each week","Changes to the survey – you approve each one."]],"dash.smarter":["Two versions tested","Dropped"],"dash.channels":["Google","AI assistants","Friends","Instagram","Somewhere else"],"dash.data":{"week":{"answers":140,"rating":4.5,"npsMixPromotersPassivesDetractors":[60,29,11],"channelsPercent":[31,7,24,15,23],"ratingByDay":[4.6,4.5,4.6,4.5,4.4,4.2,4.5]},"month":{"answers":596,"rating":4.5,"npsMix":[57,31,12],"channelsPercent":[33,6,23,14,24],"ratingByWeek":[4.4,4.6,4.5,4.5]}},"cta.title":"Start hearing from your guests","cta.text":"Tell us about your place – we’ll set it up with you."}/*@ENDCOPY*/;
const T = k => SV_COPY[k];
const SV_FOUND = T('survey.found');
const SV_AI = SV_FOUND[1];
const svFound = key => [...SV_FOUND.slice(0, 4), key === 'hotel' ? 'Booking.com' : 'Walking past', SV_FOUND[4]];
const SV_RATE = ['Poor', 'Not great', 'OK', 'Good', 'Excellent'];
// muted colours for the survey (one per business by default)
const SV_COLOURS = ['#AFC4D6', '#E6D3A3', '#E8C4B8', '#D9A9B6', '#C9B8D9', '#A9CFCB', '#B9C7B4', '#2B2B2B'];
// one main colour for every business (soft grey-blue); the panel still offers the others
const SV_DEFAULT_COLOUR = { cafe: '#AFC4D6', restaurant: '#AFC4D6', hotel: '#AFC4D6', salon: '#AFC4D6' };
const SV_LOOKS = { light: { color: '#AFC4D6', shape: 'pill', bg: 'light' }, warm: { color: '#E6D3A3', shape: 'round', bg: 'light' }, dark: { color: '#AFC4D6', shape: 'square', bg: 'dark' } };
// buttons the start screen can show besides "Take the survey"
const SV_START_BTNS = { menu: ['menu', T('survey.start.buttons').menu], instagram: ['instagram', T('survey.start.buttons').instagram], hours: ['clock', ''], book: ['book', ''] };
const SV_NEW_TITLE = { cafe: 'New on the menu', restaurant: 'New on the menu', hotel: 'New this season', salon: 'New this month' };
const SV_HOURS = { cafe: 'Open today · 7am – 6pm', restaurant: 'Open today · 12pm – 11pm', hotel: 'Reception · open 24 hours', salon: 'Open today · 9am – 8pm' };
const SV_LINK_NAMES = { review: 'Google review', tripadvisor: 'Tripadvisor review', instagram: 'Instagram', facebook: 'Facebook', x: 'X (Twitter)', menu: 'Menu', maps: 'Google Maps', book: 'Booking', whatsapp: 'WhatsApp' };
// the button text a guest sees for links the specialist's cases don't name
const SV_LINK_LABELS = { review: 'Leave a Google review', tripadvisor: 'Review us on Tripadvisor', facebook: 'Like us on Facebook', x: 'Follow us on X', whatsapp: 'Message us on WhatsApp' };
const SV_ICON = {
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" class="f"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  maps: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.5-4A8 8 0 1 1 9 19.5z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  tripadvisor: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="13" r="3.5"/><circle cx="16.5" cy="13" r="3.5"/><path d="M4 9.5c4.5-3 11.5-3 16 0"/><circle cx="7.5" cy="13" r="1" class="f"/><circle cx="16.5" cy="13" r="1" class="f"/></svg>',
  review: '<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3" class="f"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  go: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
// line faces for the 1–5 rating: the mouth goes from sad to happy
const svFace = i => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" class="f"/><circle cx="15" cy="10" r="1" class="f"/><path d="${['M8 16.5c2-2 6-2 8 0', 'M8.5 16c1.8-1 5.2-1 7 0', 'M8.5 15.5h7', 'M8.5 14.5c1.8 1.2 5.2 1.2 7 0', 'M8 14c2 2.5 6 2.5 8 0'][i]}"/></svg>`;
// the Next button says Skip (and looks quieter) until something is picked
const svNext = (root, picked) => { const b = $('[data-act="next"]', root); if (!b) return; b.textContent = picked ? SV_COPY['survey.nav'].next : SV_COPY['survey.nav'].skip; b.classList.toggle('sv__cta--skip', !picked); };
const svIcon = (name, html) => { const s = el('span.sv-ico'); s.innerHTML = html || SV_ICON[name] || ''; return s; };
function svInk(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#1B1B1B' : '#FFFFFF';
}
// the words for one business, taken from the specialist's survey
function svWords(c) {
  const by = role => Object.values(c.steps).find(s => s.role === role);
  const opts = s => ((s && s.opts) || []).map(o => Array.isArray(o) ? o[0] : o);
  return { liked: opts(by('liked')), better: opts(c.steps.better || by('better')), wrong: opts(by('wrong')), staff: opts(by('staff')), asked: opts(by('asked')) };
}
// what each step gives the owner (shown beside the phone)
const SV_GAIN = T('gain');
const SV_NODES = ['start', 'found', 'rate', 'branch', 'detail', 'staff', 'nps', 'end'].map((k, i) => [k, T('flow.nodes')[i]]);
const SV_NODE_OF = { start: 'start', found: 'found', asked: 'found', rate: 'rate', liked: 'branch', better: 'branch', wrong: 'branch', more: 'detail', improve: 'detail', tell: 'detail', contact: 'detail', staff: 'staff', nps: 'nps', end: 'end' };

function makeSurvey(box) {
  const root = $('[data-survey]', box);
  if (!root || !SV_CASES.length) return;
  const bizEl = $('[data-sv-biz]', box), toast = $('[data-sv-toast]', box);
  const panel = $('[data-sv-settings]', box), owner = $('[data-sv-owner]', box), flowEl = $('[data-sv-flow]', box), gainEl = $('[data-sv-gain]', box);
  const set = { key: box.dataset.svCase || 'cafe', startBtns: new Set((box.dataset.svStart || 'menu instagram hours').split(' ')), staff: true, nps: true, color: null, shape: 'pill', bg: 'light',
    links: new Set(['instagram', 'menu', 'maps']), ends: new Set(['discount', 'dyk']) };
  const S = { path: [], ans: {} };
  const CASE = () => SV_CASES.find(c => c.key === set.key) || SV_CASES[0];
  const W = () => svWords(CASE());
  const cur = () => S.path[S.path.length - 1];
  const has = id => S.path.includes(id);
  const branch = () => { const r = S.ans.rate; return r == null || r >= 4 ? 'pos' : r === 3 ? 'mid' : 'neg'; };
  const btn = (spec, text, attrs) => el('button.' + spec, { text, attrs: { type: 'button', ...attrs } });
  const hold = () => { if (box.closest('#pilot-more')) { Car.auto = false; clearTimeout(Car.t); } };
  const first = () => 'start'; // a guest taps a button to begin anyway, so the start screen always shows
  const tail = () => set.nps ? 'nps' : 'end';
  const after = () => set.staff ? 'staff' : tail();
  function nextOf(id) {
    const v = S.ans[id];
    return ({
      start: 'found', found: v === SV_AI ? 'asked' : 'rate', asked: 'rate',
      rate: v >= 4 ? 'liked' : v === 3 ? 'better' : 'wrong',
      liked: 'more', more: after(), better: 'improve', improve: after(),
      wrong: 'tell', tell: 'contact', contact: tail(), staff: tail(), nps: 'end'
    })[id];
  }
  function reset() { S.path = [first()]; S.ans = {}; }
  function go(id) { S.path.push(id); draw('fwd'); if (id === 'end') report(); }
  function back() { if (S.path.length > 1) { S.path.pop(); draw('back'); } }
  function look() {
    let c = set.color || SV_DEFAULT_COLOUR[set.key] || '#2B2B2B';
    if (set.bg === 'dark' && c === '#2B2B2B') c = '#FFFFFF'; // ink would vanish on the dark background
    root.style.setProperty('--sv-acc', c);
    root.style.setProperty('--sv-acc-ink', svInk(c));
    root.dataset.shape = set.shape;
    root.dataset.bg = set.bg;
  }

  const Q = T('survey.questions'), NAV = T('survey.nav'), CT = T('survey.contact');

  function viewStart() {
    const c = CASE(), bookLabel = (c.links.find(([k]) => k === 'book') || [])[1] || 'Book a table';
    const extra = Object.keys(SV_START_BTNS).filter(k => k !== 'menu' && set.startBtns.has(k)).map(k => {
      const [icon, label] = SV_START_BTNS[k];
      const kids = [svIcon(icon), el('span', label || (k === 'hours' ? SV_HOURS[set.key] : bookLabel))];
      return k === 'hours' ? el('div.sv__pill.sv__pill--info', null, kids) : el('a.sv__pill', { attrs: { href: '#', 'data-act': 'link' } }, kids);
    });
    const news = set.startBtns.has('menu') ? el('div.sv__new-menu', null, [el('span.sv__k', SV_NEW_TITLE[set.key]), ...c.start.items.filter(i => i[2] === 'New').slice(0, 3).map(([n, p]) =>
      el('div.sv__mi', null, [el('span', null, [n, el('b.sv__new', 'New')]), el('span', String(p).split(' · ')[0])]))]) : null;
    return [
      el('h4.sv__q', { text: c.start.hi, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', T('survey.start.sub')),
      news,
      extra.length ? el('div.sv__pills', null, extra) : null,
      el('div.sv__nav', null, [el('button.sv__go', { attrs: { type: 'button', 'data-act': 'next' } }, [el('span', T('survey.start.go')), svIcon('go')])])
    ];
  }
  function viewQuestion(id) {
    const a = S.ans[id], w = W(), out = [el('h4.sv__q', { text: Q[id], attrs: { tabindex: '-1' } })];
    let next = null;
    const chips = opts => { out.push(el('div.sv__chips', null, opts.map(v => btn('sv__chip', v, { 'data-pick': v, 'aria-pressed': String((a || []).includes(v)) })))); next = (a || []).length ? NAV.next : NAV.skip; };
    const text = ph => { const t = el('textarea.sv__text', { attrs: { rows: '3', placeholder: ph, 'aria-label': Q[id], 'data-text': '' } }); t.value = a || ''; out.push(t); next = (a || '').trim() ? NAV.next : NAV.skip; };
    if (id === 'found') out.push(el('div.sv__opts', null, svFound(set.key).map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
    else if (id === 'asked') chips(w.asked);
    else if (id === 'rate') {
      out.push(el('div.sv__rate', null, SV_RATE.map((l, i) => { const b = btn('sv__r', '', { 'data-rate': i + 1, 'aria-label': (i + 1) + ' – ' + l, 'aria-pressed': String(a === i + 1) }); b.append(svIcon('', svFace(i)), el('b', String(i + 1))); return b; })),
        el('div.sv__ends', null, [el('span', T('survey.rateEnds')[0]), el('span', T('survey.rateEnds')[1])]));
    }
    else if (id === 'liked') chips(w.liked);
    else if (id === 'better') chips(w.better);
    else if (id === 'wrong') chips(w.wrong);
    else if (id === 'more' || id === 'improve') text(T('survey.placeholders').optional);
    else if (id === 'tell') text(T('survey.placeholders').tell);
    else if (id === 'contact') {
      out.push(el('div.sv__opts', null, [CT.yes, CT.no].map(o => btn('sv__opt', o, { 'data-choose': o, 'aria-pressed': String(a === o) }))));
      if (a === CT.yes) {
        const f = el('input.sv__field', { attrs: { type: 'text', placeholder: CT.placeholder, 'aria-label': CT.placeholder, 'data-contact': '' } });
        f.value = S.ans.reach || '';
        out.push(f);
        next = NAV.next;
      }
    } else if (id === 'staff') {
      out.push(el('div.sv__staff', null, w.staff.map(n => { const b = btn('sv__person', '', { 'data-choose': n, 'aria-pressed': String(a === n) }); b.append(el('span.sv__ava', n[0]), el('span', n)); return b; })));
      next = NAV.skip;
    } else if (id === 'nps') {
      out.push(el('div.sv__nps', null, Array.from({ length: 11 }, (_, i) => btn('sv__n', String(i), { 'data-nps': i, 'aria-pressed': String(a === i) }))),
        el('div.sv__ends', null, [el('span', T('survey.npsEnds')[0]), el('span', T('survey.npsEnds')[1])]));
    }
    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }) : null, next ? btn('sv__cta' + (next === NAV.skip ? '.sv__cta--skip' : ''), next, { 'data-act': 'next' }) : null]));
    return out;
  }
  function viewEnd() {
    const c = CASE(), e = c.end[branch()], named = Object.fromEntries(c.links);
    const links = Object.keys(SV_LINK_NAMES).filter(k => set.links.has(k)).map(k => [k, named[k] || SV_LINK_LABELS[k] || SV_LINK_NAMES[k]]);
    const reviews = set.links.has('review') || set.links.has('tripadvisor');
    return [
      el('h4.sv__q', { text: e.title, attrs: { tabindex: '-1' } }),
      el('p.sv__hi', e.text),
      el('div.sv__links', null, links.map(([k, t]) =>
        el('a.sv__link', { attrs: { href: '#', 'data-act': 'link' } }, [el('span.sv__lt', null, [svIcon(k), t]), el('span', '↗')]))),
      reviews ? el('p.sv__small.sv__fair', 'Review links show for every guest, whatever they answered.') : null,
      set.ends.has('discount') ? el('div.sv__coupon', null, [svIcon('tag'), el('span', null, [el('span.sv__k', 'Thanks for your time'), el('b', c.discount.title), el('span', c.discount.note + ' · ' + c.discount.code)])]) : null,
      set.ends.has('dyk') ? el('div.sv__dyk', null, [svIcon('info'), el('span', c.didYouKnow)]) : null,
      el('div.sv__nav', null, [btn('sv__back', '←', { 'data-act': 'back', 'aria-label': NAV.back }), btn('sv__again', NAV.again, { 'data-act': 'again' })])
    ];
  }

  // beside the phone: what this step gives the owner, and the map of steps with the path taken
  function drawSide() {
    const id = cur();
    if (gainEl) {
      const [t, p, m] = SV_GAIN[id];
      gainEl.replaceChildren(el('div.svgain__in', null, [el('span.svgain__k', T('gain.label')), el('b.svgain__t', t), el('span.svgain__p', p), m ? el('span.svgain__m', m) : null]));
    }
    if (flowEl) {
      const node = SV_NODE_OF[id], seen = new Set(S.path.map(s => SV_NODE_OF[s]));
      const off = { staff: !set.staff, nps: !set.nps };
      const b = has('liked') ? 'pos' : has('better') ? 'mid' : has('wrong') ? 'neg' : null;
      flowEl.replaceChildren(el('ol.svflow__list', null, SV_NODES.map(([k, label]) => {
        const li = el('li.svflow__n' + (k === node ? '.is-now' : seen.has(k) ? '.is-done' : '') + (off[k] ? '.is-off' : ''), null, [el('span.svflow__dot'), el('span.svflow__l', label)]);
        if (k === 'branch') li.append(el('span.svflow__br', null, ['pos', 'mid', 'neg'].map((v, i) => el('span' + (b === v ? '.is-on' : ''), T('flow.branches')[i]))));
        if (k === 'detail' && branch() === 'neg' && has('contact')) li.querySelector('.svflow__l').textContent = T('flow.detailWithCallback');
        return li;
      })));
    }
  }
  // what the owner sees from this one answer
  function drawOwner() {
    if (!owner) return;
    if (cur() !== 'end') { owner.replaceChildren(); return; }
    const c = CASE(), b = branch(), picks = S.ans.liked || S.ans.better || S.ans.wrong || [], L = [], O = T('owner.labels');
    if (b === 'neg') L.push([O.alert, picks.length ? picks.join(', ') : '–']);
    if (S.ans.found) L.push([O.found, S.ans.found === SV_AI ? O.throughAI + ((S.ans.asked || []).length ? ' – “' + S.ans.asked[0] + '”' : '') : S.ans.found]);
    if (S.ans.rate) L.push([O.rating, S.ans.rate + ' of 5']);
    if (b === 'pos' && picks.length) L.push([O.liked, picks.join(', ')]);
    if (b === 'mid' && picks.length) L.push([O.better, picks.join(', ')]);
    const quote = S.ans.more || S.ans.improve || S.ans.tell;
    if (quote && quote.trim()) L.push([O.quote, '“' + quote.trim() + '”']);
    if (S.ans.contact) L.push([O.callback, S.ans.contact === CT.yes ? 'Yes' + (S.ans.reach ? ' – ' + S.ans.reach : '') : 'No']);
    if (S.ans.staff) L.push([O.praised, S.ans.staff]);
    if (S.ans.nps != null) L.push([O.nps, S.ans.nps + ' of 10 – ' + (S.ans.nps >= 9 ? 'likely to recommend you' : S.ans.nps >= 7 ? 'neutral' : 'unlikely to recommend you')]);
    const words = b === 'pos' ? picks.map(p => c.words[p]).filter(Boolean) : [];
    if (words.length) L.push([O.site, words.map(x => '“' + x + '”').join(', ')]);
    owner.replaceChildren(el('div.sv-owner__card', null, [
      el('span.sv-owner__k', T('owner.title')),
      ...L.map(([k, v]) => el('div.sv-owner__l', null, [el('span.sv-owner__lk', k), el('span', v)]))
    ]));
  }
  function report() {
    document.dispatchEvent(new CustomEvent('sv:answer', { detail: { key: set.key, branch: branch(), rate: S.ans.rate, nps: S.ans.nps, staff: S.ans.staff, found: S.ans.found, picks: S.ans.liked || S.ans.better || S.ans.wrong || [] } }));
  }

  function draw(dir) {
    const id = cur(), c = CASE(), focusIn = root.contains(document.activeElement);
    look();
    const order = SV_NODES.map(n => n[0]).filter(k => !(k === 'staff' && !set.staff) && !(k === 'nps' && !set.nps));
    const p = id === 'start' ? 0 : Math.max(0, Math.min(1, order.indexOf(SV_NODE_OF[id]) / (order.length - 1)));
    root.replaceChildren(...[
      el('div.sv__top', null, [el('span.sv__logo', c.logo), el('span.sv__brand', c.brand)]),
      id === 'start' ? null : el('div.sv__bar', null, [el('span', { style: { width: Math.round(p * 100) + '%' } })]),
      el('div.sv__view' + (dir === 'back' ? '.is-back' : ''), null, id === 'start' ? viewStart() : id === 'end' ? viewEnd() : viewQuestion(id))
    ].filter(Boolean));
    drawSide();
    drawOwner();
    if (focusIn && dir) ($('.sv__q', root) || $('button', root))?.focus({ preventScroll: true });
  }

  // the settings panel, in the order a survey is built
  function drawPanel() {
    if (!panel) return;
    const group = (n, title, kids) => el('div.svp__g', null, [el('span.svp__k', null, [el('b', n), title]), el('div.svp__row', null, kids)]);
    const opt = (label, on, attrs, icon) => { const b = btn('svp__o', '', { ...attrs, 'aria-pressed': String(on) }); if (icon) b.append(svIcon(icon)); b.append(label); return b; };
    const colour = set.color || SV_DEFAULT_COLOUR[set.key], G = T('panel.groups'), P = T('panel.options');
    const biz = SV_CASES.map(c => opt(c.label, c.key === set.key, { 'data-set': 'key', 'data-v': c.key }));
    if (bizEl) bizEl.replaceChildren(el('span.svbiz__k', G[0]), el('div.svbiz__row', null, biz));
    const more = el('details.svp__more', null, [el('summary', G[4]), el('div.svp__row', null, [...[['round', P.round], ['pill', P.pill], ['square', P.square]].map(([v, l]) => opt(l, set.shape === v, { 'data-set': 'shape', 'data-v': v })),
        ...[['light', P.light], ['dark', P.dark]].map(([v, l]) => opt(l, set.bg === v, { 'data-set': 'bg', 'data-v': v }))])]);
    more.open = !!set.moreOpen;
    more.addEventListener('toggle', () => { set.moreOpen = more.open; });
    panel.replaceChildren(
      ...(bizEl ? [] : [group('1', G[0], biz)]),
      group(bizEl ? '1' : '2', G[1], [
        ...[['menu', 'New on the menu', 'menu'], ['instagram', P.instagram, 'instagram'], ['hours', P.hours, 'clock'], ['book', P.booking, 'book']].map(([v, l, ic]) => opt(l, set.startBtns.has(v), { 'data-set': 'startBtns', 'data-v': v }, ic))]),
      group(bizEl ? '2' : '3', G[2], [opt(P.team, set.staff, { 'data-set': 'staff', 'data-v': '1' }), opt(P.nps, set.nps, { 'data-set': 'nps', 'data-v': '1' })]),
      group(bizEl ? '3' : '4', G[3], SV_COLOURS.map(x => { const b = btn('svp__sw', '', { 'data-set': 'color', 'data-v': x, 'aria-pressed': String(x === colour), 'aria-label': 'Colour ' + x }); b.style.setProperty('--c', x); return b; })),
      group(bizEl ? '4' : '6', G[5], [...Object.keys(SV_LINK_NAMES).map(k => opt(SV_LINK_NAMES[k], set.links.has(k), { 'data-set': 'links', 'data-v': k }, k)),
        opt(P.discount, set.ends.has('discount'), { 'data-set': 'ends', 'data-v': 'discount' }, 'tag'), opt(P.dyk, set.ends.has('dyk'), { 'data-set': 'ends', 'data-v': 'dyk' }, 'info')]),
      more
    );
  }
  // on a phone the settings sit below the survey: say so when a change can't be seen
  function nudge() {
    if (!toast) return;
    const r = root.getBoundingClientRect();
    if (r.bottom > 80 && r.top < innerHeight - 120) return;
    toast.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { toast.hidden = true; }, 3200);
  }
  toast?.addEventListener('click', () => { toast.hidden = true; root.closest('.svphone, .sv').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); });
  box.addEventListener('click', e => {
    if (!e.target.closest('[data-sv-settings], [data-sv-biz]')) return;
    const b = e.target.closest('[data-set]'); if (!b) return;
    const k = b.dataset.set, v = b.dataset.v;
    if (k === 'key') { set.key = v; set.color = null; reset(); document.dispatchEvent(new CustomEvent('sv:case', { detail: v })); }
    else if (k === 'links' || k === 'ends') set[k].has(v) ? set[k].delete(v) : set[k].add(v);
    else if (k === 'startBtns') { set.startBtns.has(v) ? set.startBtns.delete(v) : set.startBtns.add(v); if (cur() !== 'start') reset(); }
    else if (k === 'staff' || k === 'nps') { set[k] = !set[k]; if (!set[k] && has(k)) reset(); }
    else set[k] = v;
    drawPanel(); draw();
    $(`[data-set="${k}"][data-v="${v}"]`, box)?.focus({ preventScroll: true });
    nudge();
  });

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    hold();
    const id = cur(), d = t.dataset;
    const pick = (k, v, sel) => { S.ans[k] = v; $$(sel, root).forEach(o => o.setAttribute('aria-pressed', String(o === t))); setTimeout(() => go(nextOf(k)), 240); };
    if (d.act === 'link') { e.preventDefault(); return; }
    if (d.act === 'back') back();
    else if (d.act === 'again') { reset(); draw('fwd'); }
    else if (d.act === 'next') go(nextOf(id));
    else if (d.rate) pick(id, +d.rate, '.sv__r');
    else if (d.nps) pick(id, +d.nps, '.sv__n');
    else if (d.pick) {
      const arr = S.ans[id] = (S.ans[id] || []).slice(), k = arr.indexOf(d.pick);
      if (k < 0) arr.push(d.pick); else arr.splice(k, 1);
      t.setAttribute('aria-pressed', String(k < 0));
      svNext(root, arr.length);
    } else if (d.choose) {
      if (id === 'contact' && d.choose === CT.yes) { S.ans.contact = d.choose; draw(); $('[data-contact]', root)?.focus(); return; }
      pick(id, d.choose, '[data-choose]');
    }
  });
  root.addEventListener('input', e => {
    hold();
    const id = cur();
    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; svNext(root, e.target.value.trim()); }
    if (e.target.matches('[data-contact]')) S.ans.reach = e.target.value;
  });
  $$('[data-sv-theme]', box).forEach(b => b.addEventListener('click', () => {
    hold();
    Object.assign(set, SV_LOOKS[b.dataset.svTheme]);
    $$('[data-sv-theme]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));
  reset();
  drawPanel();
  draw();
}

/* The owner's dashboard (surveys page): a made-up week or month, plain blocks, one line on why each matters.
   It follows the business picked above, and the visitor's own answer lands in it live. */
const SV_DD = T('dash.data');
const SV_PERIODS = {
  week: { label: T('dash.tabs')[0], answers: SV_DD.week.answers, rating: SV_DD.week.rating, mix: SV_DD.week.npsMixPromotersPassivesDetractors, ch: SV_DD.week.channelsPercent,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => [d, SV_DD.week.ratingByDay[i]]), k: 1 },
  month: { label: T('dash.tabs')[1], answers: SV_DD.month.answers, rating: SV_DD.month.rating, mix: SV_DD.month.npsMix, ch: SV_DD.month.channelsPercent,
    days: SV_DD.month.ratingByWeek.map((v, i) => ['Week ' + (i + 1), v]), k: SV_DD.month.answers / SV_DD.week.answers }
};
const SV_CH_NAMES = T('dash.channels');
// the specialist's counts were sized for 128 answers a week: scale them to the example's answers;
// guests pick more than one thing they liked, so mentions outnumber answers (x2.5)
const SV_SCALE = SV_DD.week.answers / 128 * 2.5;
function makeDashboard(dash) {
  const D = { key: dash.dataset.svCase || 'cafe', period: 'week', mine: [] };
  const CASE = () => SV_CASES.find(c => c.key === D.key) || SV_CASES[0];
  // every bar on one scale: share of the week's answers (so 3 mentions looks small next to 16)
  const bars = (rows, n) => el('div.db__bars', null, rows.map(([name, v, isNew]) => el('div.db__bar' + (isNew ? '.is-new' : ''), null, [
    el('span.db__bn', name), el('span.db__bt', null, [el('span', { style: { width: Math.max(3, Math.round(v / n * 100)) + '%' } })]), el('b', String(v))])));
  const block = (title, why, kids, cls = '') => el('div.db__card' + cls, null, [el('h4.db__h', title), ...kids, el('p.db__why', why)]);
  const DELTA = { week: ['▲ 0.1 vs last week', '▲ 4 vs last week', '▲ 12 vs last week', '▲ 1 pt vs last week'], month: ['▲ 0.1 vs last month', '▲ 2 vs last month', '▲ 41 vs last month', '▲ 1 pt vs last month'] };
  function draw() {
    const c = CASE(), P = SV_PERIODS[D.period], db = c.dashboard, M = D.mine, F = svFound(D.key);
    const n = P.answers + M.length, dl = DELTA[D.period];
    const cnt = [Math.round(P.answers * P.mix[0] / 100), 0, Math.round(P.answers * P.mix[2] / 100)]; cnt[1] = P.answers - cnt[0] - cnt[2];
    M.forEach(m => { if (m.nps != null) cnt[m.nps >= 9 ? 0 : m.nps >= 7 ? 1 : 2]++; });
    const tot = cnt[0] + cnt[1] + cnt[2], nps = Math.round((cnt[0] - cnt[2]) / tot * 100), pro = Math.round(cnt[0] / tot * 100);
    const rated = M.filter(m => m.rate), rating = ((P.rating * P.answers + rated.reduce((s, m) => s + m.rate, 0)) / (P.answers + rated.length)).toFixed(1);
    const other = P.ch[4], pct = [...P.ch.slice(0, 4), Math.round(other * 0.7), other - Math.round(other * 0.7)];
    const names = [...SV_CH_NAMES.slice(0, 4), D.key === 'hotel' ? 'Booking.com' : 'Walking past', SV_CH_NAMES[4]];
    const ch = pct.map((p, i) => [names[i], Math.round(P.answers * p / 100) + M.filter(m => F.indexOf(m.found) === i).length, M.some(m => F.indexOf(m.found) === i)]);
    const ai = Math.round(ch[1][1] / n * 100);
    const scaled = v => Math.max(1, Math.round(v * SV_SCALE * P.k));
    const praised = db.praised.map(([nm, v]) => [nm, scaled(v) + M.filter(m => m.staff === nm).length, M.some(m => m.staff === nm)]);
    const low = Math.min(...P.days.map(x => x[1]));
    const fix = db.complaints;
    dash.replaceChildren(
      el('div.db__head', null, [
        el('div', null, [el('h2.svsec__h', T('dash.title')), el('p.svsec__p', T('dash.sub').replace('{brand}', c.brand))]),
        el('div.db__tabs', { attrs: { role: 'group', 'aria-label': 'Period' } }, Object.entries(SV_PERIODS).map(([k, p]) =>
          el('button.db__tab', { text: p.label, attrs: { type: 'button', 'data-period': k, 'aria-pressed': String(k === D.period) } })))
      ]),
      el('div.db__kpis', null, [
        [rating, T('dash.kpis')[0][0], T('dash.kpis')[0][1] + ' · ' + dl[0]],
        [pro + '%', T('dash.kpis')[1][0], 'NPS ' + (nps > 0 ? '+' : '') + nps + ' · ' + dl[1]],
        [String(n), T('dash.kpis')[2][0], M.length ? 'incl. your answer' : dl[2]],
        [ai + '%', T('dash.kpis')[3][0], T('dash.kpis')[3][1] + ' · ' + dl[3]]
      ].map(([v, k, s]) => el('div.db__kpi', null, [el('b.db__v', v), el('span.db__k', k), el('span.db__s', s)]))),
      el('div.db__grid', null, [
        block('Alerts, as they happen', 'Put it right while they are still there – or before a review.', [el('div.db__alerts', null, [
          el('div.db__alert', null, [el('span.db__at', 'Today ' + (D.key === 'hotel' ? '21:10' : D.key === 'cafe' ? '8:20' : '20:40')), el('b', '“' + fix[0][0] + '”'), el('span', 'Rated 2 of 5 · sent to the manager · sorted in 15 min')]),
          el('div.db__alert', null, [el('span.db__at', 'Yesterday'), el('b', '“' + fix[1][0] + '”'), el('span', 'Rated 3 of 5 · guest asked for a call-back · done')])
        ])], '.db__card--wide'),
        block(...T('dash.blocks')[2], [bars(fix.map(([t, v]) => [t, scaled(v)]), n)], '.db__card--fix'),
        block(...T('dash.blocks')[0], [bars(ch, n)]),
        block(...T('dash.blocks')[1], [bars(db.likes.map(([t, v]) => [t, scaled(v)]), n)]),
        block(...T('dash.blocks')[3], [bars(praised, n)]),
        block(T('dash.blocks')[4][0], T('dash.blocks')[4][1] + ' Scale 0–5.', [el('div.db__cols', null, P.days.map(([d, v]) =>
          el('div.db__col' + (v === low ? '.is-low' : ''), null, [el('b', v.toFixed(1)), el('span.db__colbar', { style: { height: Math.round(v / 5 * 100) + '%' } }), el('span', d)])))], '.db__card--wide'),
        block(...T('dash.blocks')[5], [el('ul.db__list', null, [
          el('li', null, [el('b', T('dash.smarter')[0] + ': '), String(db.ab.why).replace(/^B gets/i, 'the clearer wording gets') + '.']),
          el('li', null, [el('b', db.schedule[0][0] + ': '), db.schedule[0][1]]),
          el('li', null, [el('b', db.schedule[1][0] + ': '), db.schedule[1][1]]),
          el('li', null, [el('b', T('dash.smarter')[1] + ': '), 'questions nobody answers.'])
        ])])
      ])
    );
  }
  dash.addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (b) { D.period = b.dataset.period; draw(); } });
  document.addEventListener('sv:case', e => { D.key = e.detail; D.mine = []; draw(); });
  document.addEventListener('sv:answer', e => { if (e.detail.key === D.key) { D.mine.push(e.detail); draw(); } });
  draw();
}
const Surveys = { init() { $$('[data-svdemo]').forEach(makeSurvey); $$('[data-svdash]').forEach(makeDashboard); } };



// Blocks rise gently into place the first time they scroll into view (not with reduced motion, not if already on screen)
const Rise = {
  init() {
    const els = $$('[data-rise]');
    if (!els.length || REDUCE || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ens => ens.forEach(en => {
      if (!en.isIntersecting) return;
      const t = en.target;
      io.unobserve(t);
      t.classList.add('is-risen');
      setTimeout(() => t.classList.remove('rise', 'is-risen'), 1400); // hand transitions back to the element
    }), { threshold: 0.12 });
    els.forEach(e => {
      const r = e.getBoundingClientRect();
      if (r.height && r.top < innerHeight && r.bottom > 0) return;
      e.classList.add('rise');
      io.observe(e);
    });
  }
};

// The "we connect the dots" picture: the moving dots stop when motion is reduced
const Hub = { init() { if (REDUCE) $$('.hub__svg').forEach(s => s.pauseAnimations && s.pauseAnimations()); } };

// Two versions of the page: short (opens first) and in detail. The choice is remembered; ?view= links share one.
const View = {
  init() {
    $$('[data-view-set]').forEach(b => b.addEventListener('click', () => { this.set(b.dataset.viewSet); if (b.dataset.viewGo) scrollToId(b.dataset.viewGo); }));
    this.mark();
  },
  get() { return document.documentElement.dataset.view === 'full' ? 'full' : 'short'; },
  set(v) {
    if (v === this.get()) return;
    document.documentElement.dataset.view = v;
    try { localStorage.setItem('zeroeight-view', v); } catch (e) { /* private mode */ }
    try { const u = new URL(location.href); u.searchParams.set('view', v); history.replaceState(null, '', u); } catch (e) { /* file:// */ }
    this.mark();
    if (v === 'full') Chat.fit(); // the chat measured itself while hidden
  },
  mark() { $$('.view-switch__btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewSet === this.get()))); }
};

// Pilot and what you get: a summary row until opened (its button, a "Pilot" link or #pilot)
const Pilot = {
  init() {
    this.btn = $('[data-pilot-toggle]');
    this.box = $('#pilot-more');
    this.btn.addEventListener('click', () => this.set(this.box.hidden));
    if (location.hash === '#pilot') this.set(true);
  },
  open() { if (this.box.hidden) this.set(true); },
  set(open) {
    this.box.hidden = !open;
    this.btn.setAttribute('aria-expanded', String(open));
    $('span', this.btn).textContent = open ? 'Hide what you get' : 'See what you get';
    if (open && Car.mark) { void this.box.offsetWidth; Car.mark('pilot'); } // commit the closed state so slide 01 plays its entrance
  }
};

// Header menus ("Who it's for", "Solutions"): one open at a time; a click outside, Escape or focus moving away closes it
const Dd = {
  cur: null,
  init() {
    $$('[data-dd]').forEach(b => b.addEventListener('click', () => this.set(this.cur === b.dataset.dd ? null : b.dataset.dd)));
    const mine = t => t.closest(`#dd-${this.cur}, [data-dd="${this.cur}"]`); // each panel sits right after its button, so Tab walks into it
    document.addEventListener('click', e => { if (this.cur && (!mine(e.target) || e.target.closest('.dd a'))) this.set(null); });
    document.addEventListener('focusin', e => { if (this.cur && !mine(e.target)) this.set(null); });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !this.cur) return;
      const b = $(`[data-dd="${this.cur}"]`);
      this.set(null);
      b.focus();
    });
  },
  set(k) {
    const was = this.cur && document.getElementById('dd-' + this.cur);
    const back = was && was.contains(document.activeElement) && $(`[data-dd="${this.cur}"]`); // a pick inside: focus goes back to the button
    this.cur = k;
    $$('[data-dd]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.dd === k)));
    $$('.dd').forEach(p => { p.hidden = p.id !== 'dd-' + k; });
    if (back) back.focus({ preventScroll: true });
  }
};

// Home: the latest notes as cards in a row (admin notes; the design placeholders in a local preview)
const NewsCards = {
  init() {
    this.track = $('[data-ncar-track]');
    this.btns = $$('[data-ncar]');
    this.btns.forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const card = this.track.firstElementChild, gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
      this.track.scrollBy({ left: +b.dataset.ncar * (card ? card.getBoundingClientRect().width + gap : this.track.clientWidth), behavior: REDUCE ? 'auto' : 'smooth' });
    }));
    this.track.addEventListener('scroll', () => this.arrows(), { passive: true });
    addEventListener('resize', () => this.arrows());
  },
  render(cards) {
    $('#latest').hidden = !cards.length;
    this.track.replaceChildren(...cards.map(c => {
      const img = c.image && safeUrl((c.image.mid || c.image).url);
      return el('li.ncard', null, [el('a.ncard__link', { attrs: { href: c.href, ...c.attrs } }, [
        img ? el('span.ncard__img', null, [el('img', { attrs: { src: img, alt: '', loading: 'lazy' } })]) : (c.cover ? el('span.ncard__img.ncard__img--none', { text: c.cover, attrs: { 'aria-hidden': 'true' } })
          : el('span.ncard__img.ncard__img--ph.ncard__img--' + catKind(c.cat), { text: c.cat || 'News', attrs: { 'aria-hidden': 'true' } })),
        el('span.ncard__title', c.title),
        el('span.ncard__foot', null, [el('span.ncard__date', null, [/\d/.test(c.label) ? useIcon('i-cal', 16) : null, c.label]), arrowIcon(20)])
      ])]);
    }));
    this.arrows();
  },
  arrows() {
    const t = this.track, [prev, next] = this.btns, fits = t.scrollWidth <= t.clientWidth + 1;
    prev.hidden = next.hidden = fits;
    prev.setAttribute('aria-disabled', String(t.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(t.scrollLeft + t.clientWidth >= t.scrollWidth - 1));
  }
};
const noteCard = n => ({ title: n.title.trim(), href: newsHref(n), label: newsDay(n.day) || 'News', image: n.image, cat: catTitle(n) });
// Always first in the row: two things the site already explains (the pilot slides, the method popup)
const PINNED = [
  { title: 'Founding pilot: 10 places', href: '#pilot', attrs: { 'data-go': 'pilot' }, label: 'Pilot', cover: '10' },
  { title: 'How we count: 48 answers', href: '#method', attrs: { 'data-open': 'method' }, label: 'Method', cover: '48' }
];

const Modal = {
  stack: [],
  open(name, opener) {
    const m = document.getElementById('modal-' + name);
    if (!m || !m.hidden) return;
    m.hidden = false;
    this.stack.push({ m, opener: opener || document.activeElement });
    const x = $('.modal__close', m);
    if (x && !m.contains(document.activeElement)) x.focus({ preventScroll: true });
  },
  close(m) {
    m.hidden = true;
    const i = this.stack.findIndex(s => s.m === m);
    if (i < 0) return;
    const [{ opener }] = this.stack.splice(i, 1);
    if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
  },
  init() {
    $$('.modal').forEach(m => {
      m.addEventListener('click', e => { if (e.target === m) this.close(m); });
      $$('[data-close]', m).forEach(b => b.addEventListener('click', () => this.close(m)));
    });
    document.addEventListener('keydown', e => {
      const top = this.stack[this.stack.length - 1];
      if (e.key === 'Tab' && top) { // keep Tab inside the open popup
        const f = $$('a[href], button:not([disabled]), input:not([type="hidden"]), select, textarea', top.m).filter(x => x.getClientRects().length);
        const i = f.indexOf(document.activeElement);
        if (f.length && (e.shiftKey ? i <= 0 : i < 0 || i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
        return;
      }
      if (e.key !== 'Escape') return;
      if (top) this.close(top.m);
      else if (S.menu) setMenu(false);
    });
  }
};

function openBuy(plan, opener) {
  if (S.forms.buy.status === 'sending') { Modal.open('buy', opener); return; }
  if (S.forms.buy.status === 'sent') resetForm('buy');
  S.buyPlan = plan;
  const p = PLANS[plan];
  $('[data-buy-plan]').textContent = p[0];
  $('[data-buy-price]').textContent = p[1];
  $('[data-buy-title]').textContent = p[3] || 'Start with ' + p[0];
  if (S.forms.buy.status !== 'sending') setLabel('buy', p[2]);
  Modal.open('buy', opener);
}

/* ==========================================================================
   Navigation, menu, sticky CTA
   ========================================================================== */

function setMenu(open) {
  const back = !open && $('#mnav').contains(document.activeElement);
  S.menu = open && NAV_MQ.matches;
  const btn = $('.menu-btn');
  btn.setAttribute('aria-expanded', String(S.menu));
  btn.textContent = S.menu ? '✕' : '☰';
  $('#mnav').hidden = !S.menu;
  if (back) btn.focus({ preventScroll: true });
}

function scrollToId(id, focusId) {
  const el0 = document.getElementById(id);
  if (el0 && el0.closest('.view-full') && View.get() === 'short') View.set('full'); // a link into the detailed page opens it
  if (id === 'pilot') Pilot.open();
  const target = document.getElementById(id);
  if (!target) return;
  scrollTo({ top: target.getBoundingClientRect().top + scrollY - 16, behavior: REDUCE ? 'auto' : 'smooth' });
  if (focusId) { const f = document.getElementById(focusId); if (f) f.focus({ preventScroll: true }); }
  setMenu(false);
}

function initNav() {
  $('.menu-btn').addEventListener('click', () => setMenu(!S.menu));
  PHONE_MQ.addEventListener('change', () => { setMenu(false); updateSticky(); });
  NAV_MQ.addEventListener('change', () => { setMenu(false); Dd.set(null); });

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-go],[data-to-form],[data-sample],[data-open],[data-buy],[data-type]');
    if (!a) return;
    if (a.closest('.dd')) Dd.set(null);
    if (a.dataset.type) { pickType(a.dataset.type); setMenu(false); return; }
    e.preventDefault();
    if (a.dataset.go) scrollToId(a.dataset.go);
    else if (a.hasAttribute('data-to-form')) scrollToId('top', 'hero-biz');
    else if (a.hasAttribute('data-sample')) { Findings.toggle(1, true); scrollToId('findings'); }
    else if (a.dataset.buy) openBuy(a.dataset.buy, a);
    else if (a.dataset.open) {
      // "Fill in the form" replaces the steps popup; any other popup opens on top. Focus later returns to something visible.
      const host = a.hasAttribute('data-replace') && a.closest('.modal'), dd = a.closest('.dd');
      let opener = dd ? $(`[aria-controls="${dd.id}"]`) : a;
      if (host) { opener = (Modal.stack.find(s => s.m === host) || {}).opener || a; Modal.close(host); }
      if (a.dataset.open === 'quick') { setMenu(false); Modal.open('quick', opener); setTimeout(() => $('#quick-biz').focus(), 50); }
      else Modal.open(a.dataset.open, opener);
    }
  });

  const opt = $('.opt');
  opt.addEventListener('click', () => {
    S.optOpen = !S.optOpen;
    opt.setAttribute('aria-expanded', String(S.optOpen));
    $('.opt__icon').textContent = S.optOpen ? '×' : 'i';
    $('#opt-ask').hidden = !S.optOpen;
    Steps.render();
  });
}

const sticky = { heroOut: false, formVis: {} };
function updateSticky() {
  const show = PHONE_MQ.matches && sticky.heroOut && !Object.values(sticky.formVis).some(Boolean);
  $('.sticky-cta').hidden = !show;
}
function initSticky() {
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver(([en]) => { sticky.heroOut = !en.isIntersecting; updateSticky(); }, { threshold: 0 }).observe($('#top'));
  const io = new IntersectionObserver(ens => { ens.forEach(en => { sticky.formVis[en.target.id] = en.isIntersecting; }); updateSticky(); }, { threshold: 0 });
  ['top', 'pilot', 'check'].forEach(id => io.observe(document.getElementById(id)));
}

/* ==========================================================================
   Start
   ========================================================================== */

function readUrl() {
  try {
    const p = new URLSearchParams(location.search);
    const fm = FOR[(p.get('for') || '').toLowerCase()];
    if (fm) { S.forWord = fm[0]; S.heroType = fm[1]; S.type = fm[2]; }
    const b = p.get('b');
    if (b && (p.get('ref') || '').startsWith('card')) {
      S.card = b; S.heroType = 'hotels'; S.type = 'hotels';
      const biz = $('#hero-biz'); biz.value = b; biz.classList.add('has-value');
    }
  } catch (e) { /* ignore malformed URLs */ }
}

function init() {
  readUrl();
  Morph.init();
  $$('[data-mini]').forEach(slot => MINIS[slot.dataset.mini].init(slot));
  C56.init();
  Relay.init([MiniChat, MiniSurvey, MiniReview, MiniPass, C56]);
  Steps.init();
  Chat.init();
  Usage.init();
  Faq.init();
  Findings.init();
  Car.init();
  Modal.init();
  Dd.init();
  NewsCards.init();
  initForms();
  initNav();
  initSticky();
  Pilot.init();
  View.init();
  Phone.init();
  Gain.init();
  Hub.init();
  Rise.init();
  Surveys.init();
  onReflow(() => Chat.fit()); // fonts and width change the chat's height

  renderType();
  renderHero();
  Findings.renderOpen();
  Car.render();

  Chat.start();
  Steps.start();
  Car.reveal();

  initTracking('home');
  if (fromAdmin(TARIFFS_FROM_API)) {
    const box = $('.plans');
    let late = false;
    box.classList.add('is-loading');
    const done = () => box.classList.remove('is-loading');
    const t = setTimeout(() => { late = true; done(); }, 4000);
    apiGet('/tariffs.json').then(list => { if (!late) renderTariffs(list); }).catch(() => {}).then(() => { clearTimeout(t); done(); });
  }
  if (PREVIEW && API) document.body.append(el('div.preview-flag', 'Preview: prices and news from the admin. Nothing is sent.'));
  // links like ./#privacy from the notes page open that popup
  const hashPopup = location.hash.slice(1);
  if (/^(privacy|cookies|terms|method|notes)$/.test(hashPopup)) Modal.open(hashPopup);
  NewsCards.render(PINNED);
  if (fromAdmin(NEWS_FROM_API)) apiGet('/news_items.json').then(newsItems).then(items => { renderNewsPopup(items); NewsCards.render([...PINNED, ...items.slice(0, 7).map(noteCard)]); }).catch(() => {});
  else $('#modal-notes .modal__more').before($('#notes-popup-demo').content.cloneNode(true)); // design placeholders, local preview only
}

function initNotes() {
  initTracking('notes');
  initHomeBack();
  if (PREVIEW && API) document.body.append(el('div.preview-flag', 'Preview: news from the admin. Nothing is sent.'));
  const done = () => document.documentElement.classList.remove('news-wait-one');
  if (!fromAdmin(NEWS_FROM_API)) { // design placeholders, local preview only
    renderNotesPage(newsItems(JSON.parse($('#notes-demo').textContent)));
    return done();
  }
  const say = text => $('.notes__list').replaceChildren(el('p.notes__empty', { text, attrs: { role: 'status' } }));
  const t = setTimeout(() => { done(); say('Loading news…'); }, 4000);
  apiGet('/news_items.json').then(newsItems).then(renderNotesPage)
    .catch(() => say('News didn’t load. Please refresh the page.'))
    .finally(() => { clearTimeout(t); done(); });
}

// "← Home" on the inner pages: a visitor who came from the home page goes back to the same spot on it; anyone else opens it
function initHomeBack() {
  const norm = p => p.replace(/index\.html$/, '').replace(/\/+$/, '');
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-home]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let ref; try { ref = new URL(document.referrer); } catch (err) { return; }
    if (ref.origin === location.origin && norm(ref.pathname) === norm(new URL(a.href).pathname) && history.length > 1) { e.preventDefault(); history.back(); }
  });
}

// Solution pages (surveys, staff surveys): page views and clicks; the rest is plain links
function initSolution() {
  initTracking(document.body.dataset.solution);
  initHomeBack();
  Surveys.init();
}

if (document.body.dataset.page === 'notes') initNotes();
else if (document.body.dataset.page === 'solution') initSolution();
else init();
})();
