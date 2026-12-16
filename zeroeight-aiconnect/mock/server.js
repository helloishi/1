// Zero-dependency mock backend for the ai-connect static frontend.
// API contract: ai-connect-api-v2-contract-2.0.0-202612111640 (ai-connect/…-2.0.0-….txt; its line 1 names the file
// itself). 2.0.0 (build 55-69): the API under /api/v2, the frontend under /admin, no "air_" in any name, uploads under
// /uploads/, and (since 1.9.0) optional page / per_page on eight index routes (c:295-320; X-* headers). 1.8.1 (served
// here since build 55-69): GET /languages and GET /dayphases (c:226, c:244; samples c:402-420, c:590-606), the question
// params :language_id (required) and :dayphase_id (c:355-356), language / dayphase / wdays in every question and an
// image in every point category. 1.7.0 (build 55-44) adds the fact checks: GET/POST/PATCH/PUT/DELETE /facts
// (and the Rails-only /facts/new, /facts/:id/edit, GET /facts/:id) and GET /fact_checkings, GET /fact_checkings/:id,
// PATCH/PUT /fact_checkings/:id (c:230-242; params c:336-339 and c:379-381; samples c:432-588). 1.6.0 (build 55-41) adds GET /districts, /point_categories and /points, POST
// /responses/existing_offering and /responses/weighted_offering, GET /responses?offering_id= (one of the two params
// required), offering_id in every GET /responses row, a geo question (point_id + point) in GET /questions, the
// full question object in GET /analytics_data/:id and four keys more in the summaries' nested response; "summary" left
// the category note. 1.5.1 added question_id, llm_id and category to the GET /responses rows. Changes of 1.5.0
// from 1.3.1 (there is no 1.4.0 file): the place param :website_url, "own" and "tags" in the questions sample,
// ?place_id=4 in the suggested_offerings sample label, and seven routes: GET /responses, POST
// /responses/:id/continue_chat, POST /responses/why_because, GET and POST /summaries, GET /tags, GET /web_offerings.
// Everything the text leaves open (bodies, statuses, pending and failure shapes, order, scoping) is a mock assumption,
// listed in tests/README "Mock assumptions" with its backend question (85-108, docs/backend-questions-1.5.0.md; the
// 1.6.0 ones in "Mock assumptions, contract 1.6.0", the 1.7.0 ones in "Mock assumptions, contract 1.7.0"; not numbered
// yet). A "c:N" below is a line of the contract version named next to it; under "1.5.0" ... "1.8.1" and "2.0.0" it is
// a line of the 2.0.0 text (builds 55-44, 55-48 and 55-69 moved the older refs with it, same content).
// English answers (owner, 1 Dec 2026): the backend adds "strict important requirement: give answer on english language
// {text}" to every LLM request by itself, so every assistant answers in English whatever the language of the question,
// the message or the fact. So does the mock: findings, follow-ups, "why", summaries (the seeded one is c:1049 translated),
// the offering answers, fact answers, suggestions' and web offers' titles and argumentation are English. request_text
// stays as the samples show it (the fact prompt c:449, the summary prompt c:1048). ANSWERS_RU=1 brings back the Russian
// the mock answered before (copied from the samples) for the tests of the samples verbatim and of the page's features
// for Russian text (lang tags, "This answer is in Russian"); see tests/README "English answers".
// Run: npm run dev   (or: node mock/server.js)
// Env: PORT (3000), ANSWERS_RU=1 (the old Russian answers, above), LATENCY (ms added to every API call), FRONT_DIR (static root, default ../ai-connect),
//      FAIL_POOL=1 (POST /offerings with "Pool" in title -> 500),
//      SPEED (accepted and ignored: there is no run simulation since v1.1.0),
//      CATEGORIES=error500|empty|single (GET /categories -> 500 | [] | the first row only),
//      SUGGESTED=error500|empty|many (GET /suggested_offerings -> 500 before any check | [] for a place of the caller's
//        company | The Ned with ~180 more rows, long Russian and English titles: package P3's chips in their own scroll),
//      INACTIVE_UNANSWERED=1 (the seeded inactive questions have no answers; by default they have answers, as a
//        question paused after it was asked does — owner's decision (1) of 5 Nov 2026: "active: false" only means
//        "out of the nightly automatic updates"; before it, INACTIVE_ANSWERED=1 turned the answers on).
//      1.5.0 (all mock assumptions, see tests/README):
//      NOT_OWN=auto (the questions auto-created for an offering are own:false; by default every question is own:true),
//      QUESTION_TAGS=1|blank|many (the auto-created questions carry tags of the GET /tags catalog: 1 = "short" on the
//        first, "long" on the second; blank = also a catalog tag with a blank title, on the first; many = a catalog of 12,
//        all 12 on the first and 3 on the second; by default every question has tags: []),
//      TAGS=error500|empty (GET /tags -> 500 | []),
//      RESPONSES=error500|empty (GET /responses -> 500 | []),
//      RESPONSES_BIG=1 (fix round C of 55-39: the real list carries full texts and grows every night; on its first read
//        each question gets ~400 more rows of ~5 KB response_text: continue_chat chains on its analytics answers, some
//        branched, why_because and summary answers, spread over the 30 days before the read; for measuring the page),
//      CHAT_LATENCY (ms added to continue_chat and why_because, on top of LATENCY; default 0),
//      CHAT=… / WHY=… (continue_chat / why_because): error500 -> 500, nothing stored; error504 -> 504, nothing stored;
//        stored504 -> 504 although the reply is stored; nulltext -> stored and answered with response_text null;
//        drop -> the connection is closed with no reply, nothing stored; storeddrop -> the reply is stored, then the
//        connection is closed with no reply (backend's answer 92/93, 11 Nov 2026, evening: GET /responses gives it);
//        storedhang -> the reply is stored, then no reply ever comes: the connection stays open until the page closes it
//        (build 55-39 P1: the page's "Stop waiting" aborts the request; GET /responses gives the reply),
//      SUMMARY=error500|error422|never|nulltext (POST /summaries -> 500 | 422 {"errors":{"question_id":["is
//        invalid"]}}; or a posted summary never becomes ready, so it never appears (still queued or failed: the backend
//        tracks no tickets) | is ready with response_text null),
//      SUMMARIES=error500|empty (GET /summaries -> 500 | the seeded summary is left out),
//      SUMMARY_LATENCY (ms until a posted summary is ready; default 3000), SUMMARY_AFTER_POLLS=n (instead: ready on the
//        n-th GET /summaries of its question, for e2e tests that must not wait on a clock),
//      WEB_OFFERINGS=error500|empty|many (GET /web_offerings -> 500 | [] | The Ned with 100 more rows),
//      WEB_OFFERINGS_AFTER=n (GET /web_offerings of a place answers [] for its first n-1 reads, then its rows: rows that
//        appear while the page checks every 5 minutes, as the backend's hand-started reading does, backend's answer 98),
//      WEB_OFFERINGS_FLAG=on|off (mock only, never in a release: /admin/texts.js is served with its release gate
//        "export const WEB_OFFERINGS = …;" set to true | false, so a test drives the page with "From your website" on or
//        off whatever the file says; a texts.js without that line is answered 500, so a test never runs on the wrong gate).
//      1.6.0 (all mock assumptions, see tests/README "Mock assumptions, contract 1.6.0"):
//      EXISTING=… / WEIGHTED=… (POST /responses/existing_offering / weighted_offering): the values of CHAT / WHY above
//        (error500, error504, stored504, nulltext, drop, storeddrop, storedhang), with the same meaning,
//      OFFERING_LATENCY (ms added to existing_offering and weighted_offering, on top of LATENCY; default 0),
//      POINTS=error500|empty (GET /points -> 500 | []).
//      1.7.0 (all mock assumptions, see tests/README "Mock assumptions, contract 1.7.0"):
//      FACTS=404|error500|empty (404: a backend without 1.7.0, every /facts and /fact_checkings route answers 404
//        {"error": "Not found"}, the auth check first as always | GET /facts -> 500 | the seeded facts and checkings are
//        left out),
//      FACT_CHECKINGS=error500 (GET /fact_checkings -> 500),
//      FACT_CHECK_START_MS (ms from a fact's write to its first checking row; default 1000),
//      FACT_CHECK_MS (ms from a checking row to its answer; the next assistant's row is made right after it, as in the
//        sample; default 4000). Tests: FACT_CHECK_START_MS=0 FACT_CHECK_MS=50 makes a whole round take ~100 ms,
//      FACT_CHECK_AFTER_POLLS=n (instead of the clock: a write's round moves one step every n reads of GET
//        /fact_checkings by its company — a step is a new row, or the answer of the newest row — for e2e tests that must
//        not wait on a clock; the timestamps are still those of the clock plan),
//      FACT_NEVER=<llm id> (that assistant's checking row is made but its answer never comes, and the assistants after
//        it are never asked: the round is one assistant after another; the seed's stuck checking is assistant 2's
//        whatever this says),
//      FACT_RECHECK=none|keep|replace (none (default), backend's answer 128, 30 Nov 2026: an edit asks nobody again;
//        keep / replace: an edit starts a new round, standing for one started by hand — keep: the old checkings stay
//        listed, the page shows the newest per fact and assistant; replace: they are deleted).
//      FACT_REPLY=id|none (build 55-44, review of step 2: POST /facts, PATCH /facts/:id and PATCH /fact_checkings/:id
//        answer {"id": n} alone (the only create reply the text documents, summaries' "в ответе отдается {:id}") | 204
//        with no body; the write itself is done as always),
//      FACT_CHECKINGS_DELAY_MS (build 55-44, review of step 2: GET /fact_checkings takes its rows when the request comes
//        and sends them this many ms later, so a write made meanwhile is not in them — a read racing a verdict),
//      FACTS_FLAG=on|off (mock only, never in a release; build 55-44 step 2: /admin/texts.js is served with its
//        release gate "export const FACTS = …;" set to true | false, as WEB_OFFERINGS_FLAG does for its own gate).
//      PUBLIC=1 (the London map's public build for aimpex.co, docs/map-public-api.md; mock assumptions, the backend has
//        not answered yet): the seven GETs that map reads answer WITHOUT a token, with the public view of
//        docs/map-public-api.md §2: GET /points (every point, place_id kept, the nested place left out), /point_categories,
//        /districts, /llms, /questions (every company's geo questions, i.e. with a point, without own, offering_id,
//        user_id, point.place and the tags' comments), /responses?question_id= (a public question's rows of category
//        "question" only, without offering_id; no question_id or an offering_id -> 422, another question -> 404) and
//        /analytics_data/:id (id, created_at and mentions of such a row: no findings, question or response_text; any
//        other id -> 404). Every other route without a token is 401 as always; with a token (a wrong one: 401) nothing
//        changes. Every /api/v2 answer, errors included, carries Access-Control-Allow-Origin: *, and OPTIONS (a CORS
//        preflight) is 204. Without PUBLIC=1 none of this exists.
// Review C-5: query params the contract does not define are ignored (GET /offerings and GET /questions list every
// record of the caller's company, whatever the query says); GET /analytics_data takes its three (1.6.0 c:331-334). 1.5.0: the
// params shown only in a sample label or in prose (backend question 85) are honoured: ?place_id on
// GET /suggested_offerings is required (backend's answer to question 85, 11 Nov 2026: "Без него 500 или 404"; the mock
// answers 404 without it); ?question_id on GET /responses and GET /summaries and ?place_id on
// GET /web_offerings are required (422 without them; mock assumptions, those three not answered yet).
// Title hooks:
//   place    "error500" -> POST /places 500
//   place    "zero"     -> analytics points all mentions_count 0, min_position null (case-insensitive)
//   offering "noq"      -> no auto-created questions                                 (case-insensitive)
//   offering "nodata"   -> GET /analytics_data returns []                            (case-insensitive)
//   offering "error500" -> POST /offerings 500; "taken" -> POST /offerings 422 {"errors":{"title":["has already been taken"]}}
//   question "error500" -> POST/PATCH/PUT /questions 500; "taken" -> 422 {"errors":{"text":["has already been taken"]}}
//   place website_url containing "invalid" (any case) -> POST/PATCH/PUT /places 422 {"errors":{"website_url":["is invalid"]}}
//     (also without an http(s) scheme, with nothing after it or with a space inside, below)
//   continue_chat message "error500" -> 500; "error422" -> 422 {"errors":{"message":["is too long"]}}
// Contract 1.3.0 additions (1.3.1: the active param):
//   questions CRUD: POST takes question.active (true/false; absent or anything else -> false, the schema default);
//     a created question has no answers (GET /analytics_data -> []) — the nightly automation has not asked it yet,
//     active or not (the mock never simulates the night; the seeded inactive ones have answers unless
//     INACTIVE_UNANSWERED=1). PATCH/PUT change
//     text / offering_id, and active when it is a boolean (the contract allows it; the frontend never sends it);
//   seed: The Ned's "Rooftop bar" also has "Is the rooftop bar open in winter?", active, created 2 hours before the
//     mock started, no answers (an "Asked tonight" question); the auto-created questions are dated before their answers;
//     DELETE 204 (then 404) removes its answers. Duplicates are not refused (the frontend checks them).
//   GET /suggested_offerings?place_id=12: The Ned has 9 rows (5 shown by the frontend's filter, 1 linked to
//     "Dog-friendly", 1 "rooftop bar", 1 older duplicate title, 1 null title); any other place -> [].
//     POST /offerings never links a suggestion (no endpoint for it in the contract).
//   GET /analytics_data/:id carries "findings" (always): 1-2 for every response with id % 3 === 1 (two when id % 6 === 1,
//     the second in Russian under ANSWERS_RU=1), [] otherwise.
// Contract 1.5.0 additions (every shape the text leaves open is assumed; tests/README "Mock assumptions"):
//   places: website_url between title and updated_at (c:709-716); null unless POST/PATCH/PUT sends a string (trimmed,
//     blank -> null). The Ned has "https://the-ned.example/" (a reserved domain). Backend's answer 97 (11 Nov 2026,
//     evening): "https:// нужен", so a value without an http:// or https:// scheme, with nothing after it or with a
//     space inside -> 422; PATCH/PUT take any subset of
//     title, category_id, notes and website_url ("можно передать только website_url"), the rest kept.
//   questions: own and tags between offering_id and created_at (c:790-805); PATCH/PUT ignore both (no params).
//     tags are records of the GET /tags catalog (the c:1061-1076 sample rows, "long" and "short"). Backend's answer 90
//     (11 Nov 2026, evening): only the user's own questions may be changed, so PATCH/PUT/DELETE of an own:false
//     question -> 422 {"error": "you is not question owner"} ("не 2xx и не 403"), nothing changed.
//   GET /suggested_offerings?place_id=: that place's rows (another company's or an unknown place -> 404); required
//     since the backend's answer to question 85 (11 Nov 2026): without it, or blank, 404 (mock assumption: 404, not 500).
//   GET /responses?question_id=: the question's analytics answers (the chart points of every assistant, llms order,
//     same ids and response_text as GET /analytics_data/:id, request_text = the question), then its other answers
//     oldest first (created_at, then id): continue_chat follow-ups (base_response_id = the response they continue),
//     why_because replies and (until 1.6.0) summary answers (base null). 1.5.1 (c:723-785): every row ends with question_id (the
//     question), llm_id and category, in the sample's key order: "question" for the analytics answers (their own
//     assistant), "continue_chat", "why_because" and "summary" for the others (the four values of c:780-785; until
//     1.5.1 the mock listed only the follow-ups). llm_id is never null (c:166, null: false): a follow-up has the
//     assistant of the answer its chain starts at (backend's answer 92); a why_because or a summary answer has the
//     first assistant of GET /llms (mock assumption: 1.5.1 does not say which assistant writes them, and its sample
//     has no why_because row; its row 97 is "summary" although it continues 96, a sample oddity the mock does not
//     copy: its summary answers continue nothing). The mock seeds no follow-ups and no why_because answers; the seeded
//     summary's answer is listed for its question.
//   POST /responses/:id/continue_chat {"message"} and POST /responses/why_because {"question_id"}: flat bodies,
//     200 {id, response_text} after CHAT_LATENCY. :id is an analytics answer or a follow-up of the caller's company
//     (else 404; a why_because or a summary answer is listed since 1.5.1 but not continued: as before). A follow-up
//     comes from the assistant of the answer its chain starts at (backend's answer 92, 11 Nov 2026, evening: "Отвечает
//     тот же ассистент"; the 1.5.1 sample has 96, assistant 1, continue 89, assistant 3: the mock follows the answer);
//     its text also names the model (a marker the tests read along with llm_id).
//   POST /summaries {"question_id"} -> 201 {id}; GET /summaries?question_id= lists the question's READY
//     summaries oldest first, each with its nested response. Backend's answer 95 (11 Nov 2026, evening): a summary
//     that is not ready is absent (no row with response null; [] when the question has no other), a failed one never
//     appears. Ready SUMMARY_LATENCY ms after the POST, or on the SUMMARY_AFTER_POLLS-th read of its question; its answer
//     is in GET /responses from then on (with SUMMARY_AFTER_POLLS: once that GET /summaries read has run). Seed:
//     The Ned's first Dog-friendly question has one summary whose request_text is c:1048 verbatim and response_text c:1049
//     in English (verbatim under ANSWERS_RU=1; the contract's Sochi sample, not about The Ned). The nested "response" had the five keys of the
//     summaries sample until 1.6.0 (nine since, below).
//   GET /web_offerings?place_id=: The Ned has 10 rows covering every flag as true, false and null.
//   Id discipline: findings (id % 3, id % 6) and mention wording (id % 2, id % 3) depend on analytics response ids, so
//     every 1.5.0 answer (follow-ups, why_because, summaries, web scans; 1.6.0: existing_offering and weighted_offering)
//     takes ids from its own sequence starting at 100001, and nothing new goes through createResponse(): the analytics
//     ids stay as they were.
// Contract 1.6.0 additions (build 55-41; every shape the text leaves open is assumed; tests/README "Mock assumptions,
// contract 1.6.0"):
//   GET /districts and GET /point_categories: global lists, the samples' rows with their timestamps (c:423-430: 1
//     "city"; c:636-661: 1 "place", 2 "famous").
//   GET /points: the points of the caller's company's places plus every point without a place (whose points the list
//     holds is not in the text). Seed: point 1 "The Ned" (category "place", place 12 The Ned, 51.513613 / -0.090221) and
//     point 2 "Trafalgar Square" (category "famous", place null, 51.507923 / -0.12792 as c:868-869, where the sample
//     calls it "Трафальгарская площадь"), both in district 1. Key orders as c:664-704: the embedded district, place
//     (website_url last, c:679-688) and point_category; lat and lng are decimal strings (t.decimal, c:130-131). No point is
//     made for a place created later (nothing in the contract creates one); a deleted place takes its points with it.
//   GET /questions: a geo question has row 7's keys in row 7's order (c:850-896: point_id after offering_id,
//     point after own, no created_at / updated_at); every other question keeps the keys of rows 1-2 (neither point_id
//     nor point: c:898 "если присутствует point"). Seed: The Ned's second Dog-friendly question (id 2, "I'm visiting
//     London for a weekend…", active, with answers) is a geo question asked from point 2, Trafalgar Square. POST
//     /questions never makes one (no point_id param, c:351-354); PATCH/PUT keep the point.
//   GET /analytics_data/:id: "question" is the full question object in the c:1270-1316 order (id, active, offering_id,
//     point_id, own, point, tags, text); for a question that is not geo, point_id null and point null.
//   GET /responses: every row gains offering_id between question_id and llm_id (c:730-733): the offering of an
//     existing_offering or weighted_offering answer and of a follow-up that continues one, null for every row born from
//     a question (the sample's 7 on row 88 and 57 on row 97 are not copied). Summary answers are no longer listed
//     (c:780-785 drop "summary"; the summaries keep GET /summaries). ?offering_id=<id> (c:721) lists that offering's
//     existing_offering and weighted_offering answers and the follow-ups that continue them, oldest first (created_at,
//     then id). Exactly one of ?question_id and ?offering_id (c:722; a blank one counts as not given): neither
//     -> 422 {"errors": {"base": ["question_id or offering_id is required"]}}, both -> 422 {"errors": {"base":
//     ["question_id and offering_id cannot be given together"]}}; an unknown or another company's offering -> 404.
//   POST /responses/existing_offering {"offering_id"} and POST /responses/weighted_offering {"offering_id",
//     "llm_id"}: flat bodies (backend's answer 87: "так же как и другие пост"), 200 {id, response_text} after
//     OFFERING_LATENCY, through the same switches as why_because (EXISTING, WEIGHTED). A missing or blank id -> 422
//     {"errors": {<key>: ["can't be blank"]}} (both keys when both are missing); an unknown or another company's
//     offering, or an unknown assistant -> 404. The answer is stored as a GET /responses row: category
//     existing_offering / weighted_offering, base null, question_id null, offering_id, llm_id (weighted:
//     the one sent, an inactive assistant not refused; existing: the first active assistant of GET /llms, as the text
//     does not say who writes it), request_text a short English line saying what was asked, response_text Markdown (a
//     heading, a list, a short table) that differs from one call to the next. continue_chat may continue such an answer
//     (the sample's row 97, a continue_chat row, carries an offering_id): the follow-up keeps its offering and
//     assistant, question_id null.
//   GET /summaries: the nested response has the nine keys of c:1044-1054 (question_id, offering_id null,
//     llm_id, category "summary" after response_text).
// Contract 1.7.0 additions (build 55-44 groundwork; the schema has both tables since 1.7.1, c:55-71; when written every shape
// comes from the samples c:432-588 and everything else is a mock assumption, tests/README "Mock assumptions, contract
// 1.7.0"):
//   GET /facts: the facts of the caller's company's places, oldest first (id), keys as c:570-577 (id, place_id,
//     created_at, description, title, updated_at, user_id). No query params (none in the text): a query is ignored.
//   POST /facts {"fact": {title, description, place_id}} (c:336-339; the "fact" key is judgement call 55-44, a
//     flat body reads as a missing title and place): title trimmed, blank or missing -> 422 {"errors": {"title":
//     ["can't be blank"]}}; place_id blank -> 422 {"errors": {"place_id": ["can't be blank"]}} (both keys when
//     both are missing); another company's or an unknown place -> 404; description kept as sent ("" and null as the
//     sample shows them; absent -> null; not a string -> 422 {"errors": {"description": ["is invalid"]}}). Title hooks
//     as offerings': "error500" -> 500, "taken" (a word) -> 422 {"errors": {"title": ["has already been taken"]}}.
//     201 with the fact; user_id 27 (the sample's: the JWT names the company, not the person).
//   PATCH / PUT /facts/:id {"fact": {...}}: any subset of the three (the rest kept), the same checks; moving a fact to
//     another place of the company is allowed. GET /facts/:id and /facts/:id/edit: the fact; /facts/new: a blank one
//     (every key null). DELETE: 204, its checkings with it. Another company's or an unknown fact -> 404.
//   The round (c:432-566, read off the sample's timestamps; not in the text): a POST, or a PATCH / PUT that changes the
//     title or the description, asks every ACTIVE assistant of GET /llms about the fact, one after another in GET /llms
//     order: assistant i's checking row is made FACT_CHECK_START_MS + i x FACT_CHECK_MS after the write (status
//     "received", comment null, user_id null, response_id null, response null), its answer FACT_CHECK_MS later (a
//     response of category "fact_knowledge", base null, question_id null, offering_id null, request_text the
//     sample's Russian prompt verbatim, response_text Markdown naming the fact, the business and the model: English
//     (owner, 1 Dec 2026); under ANSWERS_RU=1 Russian for a fact written in Cyrillic, for a Latin one Russian from
//     ChatGPT (odd id), English from the others — the sample's answers are Russian even for "best seats"), and the
//     next row right after it. Rows and answers are written lazily, when GET /fact_checkings (or :id, or a PATCH) is
//     served, with the planned times. FACT_NEVER: that assistant never answers and the ones after it are never asked.
//     An edit starts no round unless FACT_RECHECK=keep|replace (backend's answer 128); a new round drops what the old
//     one had not written yet; the old rows stay (keep) or go (replace).
//     A fact's updated_at moves with a change only (Rails); the checkings never change it.
//   GET /fact_checkings: the checkings of the caller's company's facts, oldest first (id), keys as c:434-455 with the
//     embedded response keyed alphabetically as c:441-451 (null while it has not come). GET /fact_checkings/:id: one.
//   PATCH / PUT /fact_checkings/:id with a FLAT body {status, comment} (c:379-381 heads it "POST", the table has no POST
//     route: POST /fact_checkings/:id -> 404, judgement call 55-44): status "approved" or "rejected", else 422
//     {"errors": {"status": ["is not included in the list"]}} ("can't be blank" when missing, also for a wrapped body);
//     comment null or a string, kept as sent (absent: the old one kept, as Rails does), anything else -> 422 {"errors":
//     {"comment": ["is invalid"]}}. user_id 42 (the sample's judge), updated_at now; 200 with the row. A checking still
//     waiting for its answer may be judged too (nothing in the text forbids it; the page does not offer it). Judging
//     again is allowed. Another company's or an unknown checking -> 404.
//   Seed (The Ned, company 2; unless FACTS=empty): fact 1 "Dogs stay free in every room" (description "", user_id null,
//     3 days old): ChatGPT approved, Claude rejected with a comment; fact 2 "Лучшие десерты в округе" (description null,
//     user 27, made 2 days ago, edited 1 day ago): the first round's two rows (ChatGPT approved, Claude's never
//     answered) and the second round's two (received, received), so the newest per assistant is the second round's; fact 3 "Rooftop bar open
//     all year" (a description, user 27, 2 hours old): ChatGPT received, Claude's row waiting for good (a lost answer).
//     Gemini (inactive) has none. The answers take ids from their own sequence, from 200001, so every other id stays
//     put.

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 3000;
const LATENCY = Number(process.env.LATENCY) || 0;
const FAIL_POOL = process.env.FAIL_POOL === '1';
const SPEED_IGNORED = process.env.SPEED !== undefined;
const JWT_SECRET = 'dev-secret';
const API = '/api/v2';
const CONTRACT = '2.0.0';
const CATEGORIES = process.env.CATEGORIES || '';
const SUGGESTED = process.env.SUGGESTED || '';
const INACTIVE_UNANSWERED = process.env.INACTIVE_UNANSWERED === '1';
const NOT_OWN = process.env.NOT_OWN || '';
const QUESTION_TAGS = process.env.QUESTION_TAGS || '';
const TAGS = process.env.TAGS || '';
const RESPONSES = process.env.RESPONSES || '';
const RESPONSES_BIG = process.env.RESPONSES_BIG === '1';
const CHAT = process.env.CHAT || '';
const WHY = process.env.WHY || '';
const CHAT_LATENCY = Number(process.env.CHAT_LATENCY) || 0;
const SUMMARY = process.env.SUMMARY || '';
const SUMMARIES = process.env.SUMMARIES || '';
const SUMMARY_LATENCY = process.env.SUMMARY_LATENCY === undefined ? 3000 : Number(process.env.SUMMARY_LATENCY) || 0;
const SUMMARY_AFTER_POLLS = Number(process.env.SUMMARY_AFTER_POLLS) || 0;
const WEB_OFFERINGS = process.env.WEB_OFFERINGS || '';
const WEB_OFFERINGS_AFTER = Number(process.env.WEB_OFFERINGS_AFTER) || 0;
const WEB_OFFERINGS_FLAG = process.env.WEB_OFFERINGS_FLAG || '';
const WEB_GATE = /^export const WEB_OFFERINGS = (?:true|false);$/m;
const FACTS_FLAG = process.env.FACTS_FLAG || ''; // 1.7.0, build 55-44 step 2: the facts item's release gate, as WEB_OFFERINGS_FLAG
const FACTS_GATE = /^export const FACTS = (?:true|false);$/m;
const EXISTING = process.env.EXISTING || ''; // 1.6.0
const WEIGHTED = process.env.WEIGHTED || ''; // 1.6.0
const OFFERING_LATENCY = Number(process.env.OFFERING_LATENCY) || 0; // 1.6.0
const POINTS = process.env.POINTS || ''; // 1.6.0
const PUBLIC = process.env.PUBLIC === '1'; // the London map's public build (header)
const FACTS = process.env.FACTS || ''; // 1.7.0
const FACT_CHECKINGS = process.env.FACT_CHECKINGS || ''; // 1.7.0
const FACT_CHECK_START_MS = process.env.FACT_CHECK_START_MS === undefined ? 1000 : Number(process.env.FACT_CHECK_START_MS) || 0; // 1.7.0
const FACT_CHECK_MS = process.env.FACT_CHECK_MS === undefined ? 4000 : Number(process.env.FACT_CHECK_MS) || 0; // 1.7.0
const FACT_CHECK_AFTER_POLLS = Number(process.env.FACT_CHECK_AFTER_POLLS) || 0; // 1.7.0
const FACT_NEVER = Number(process.env.FACT_NEVER) || 0; // 1.7.0
const FACT_RECHECK = ['keep', 'replace'].includes(process.env.FACT_RECHECK) ? process.env.FACT_RECHECK : 'none'; // 1.7.0
const FACT_REPLY = ['id', 'none'].includes(process.env.FACT_REPLY) ? process.env.FACT_REPLY : ''; // 1.7.0, review of 55-44 step 2
const FACT_CHECKINGS_DELAY_MS = Number(process.env.FACT_CHECKINGS_DELAY_MS) || 0; // 1.7.0, review of 55-44 step 2
// English answers (owner, 1 Dec 2026): the backend adds "strict important requirement: give answer on english language
// {text}" to every LLM request by itself, so every AI answer comes in English whatever the language of the question,
// the message or the fact. ANSWERS_RU=1 brings back the Russian answers the mock gave before (copied from the contract
// samples), for the tests of the samples verbatim and of the page's features for Russian text.
const ANSWERS_RU = process.env.ANSWERS_RU === '1';
const inRu = (en, ru) => (ANSWERS_RU ? ru : en); // an AI text: English, or its old Russian under ANSWERS_RU=1
// A write's reply as FACT_REPLY says: the record, its id alone, or 204.
const factReply = (res, status, json) => (FACT_REPLY === 'none' ? sendJson(res, 204) : sendJson(res, status, FACT_REPLY === 'id' ? { id: json.id } : json));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONT_ROOT = path.resolve(process.env.FRONT_DIR || path.join(__dirname, '..', 'ai-connect'));

const BOOT = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const CONTEXT_MAX = 300;

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

// categories (global). Rows 1-2 are the contract sample; codes of 3-4 are assumed (not in the contract).
const categories = [
  { id: 1, code: 'hotel', created_at: '2026-10-20T15:37:36.585Z', title: 'Hotel', updated_at: '2026-10-20T15:37:36.585Z' },
  { id: 2, code: 'cafe', created_at: '2026-10-20T16:11:05.553Z', title: 'Cafe', updated_at: '2026-10-20T16:11:05.553Z' },
  { id: 3, code: 'restaurant', created_at: '2026-10-20T16:12:00.000Z', title: 'Restaurant', updated_at: '2026-10-20T16:12:00.000Z' },
  { id: 4, code: 'company', created_at: '2026-10-20T16:13:00.000Z', title: 'Company', updated_at: '2026-10-20T16:13:00.000Z' },
];

const llms = [
  { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
  { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
  { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' },
];

// 1.6.0: districts and point_categories (c:50-53, c:120-123; global, an assumption): the samples' rows verbatim
// (c:423-430, c:636-661). points (c:125-133): seeded with The Ned below; lat / lng kept as the decimal strings the
// samples show (c:677-678, c:868-869), times as ISO strings.
const districts = [{ id: 1, created_at: '2026-11-12T16:39:18.136Z', title: 'city', updated_at: '2026-11-12T16:39:18.136Z' }];
const pointCategories = [
  { id: 1, created_at: '2026-11-12T16:39:36.521Z', title: 'place', updated_at: '2026-11-12T16:39:36.521Z' },
  { id: 2, created_at: '2026-11-12T16:40:00.693Z', title: 'famous', updated_at: '2026-11-12T16:40:00.693Z' },
];
// 1.8.1 (kept by 2.0.0): languages and dayphases (c:79-83, c:43-48; global, set by a superadmin: the backend's answers of
// 5 Dec 2026): the samples' rows verbatim (c:591-606, c:403-420). A question's language (null: false, c:152) and its
// dayphase (nullable, c:153); its wdays have no table in the text: [{id, title}] as the sample shows them (c:839-848).
const languages = [
  { id: 1, code: 'english', created_at: '2026-12-02T11:11:46.585Z', title: 'English', updated_at: '2026-12-02T11:11:46.585Z' },
  { id: 2, code: 'french', created_at: '2026-12-02T11:11:46.585Z', title: 'French', updated_at: '2026-12-02T11:11:46.585Z' },
];
const dayphases = [
  { id: 1, created_at: '2026-12-02T13:06:59.305Z', from: 8, title: 'Morning', to: 10, updated_at: '2026-12-02T13:06:59.305Z' },
  { id: 2, created_at: '2026-12-02T13:06:59.305Z', from: 18, title: 'Evening', to: 22, updated_at: '2026-12-02T13:06:59.305Z' },
];
const DEFAULT_LANGUAGE = 1; // English: every seeded question (mock assumption); a POST /questions must send :language_id (c:355)
const points = []; // {id, district_id, place_id, point_category_id, created_at, lat, lng, title, updated_at}

// tags (1.5.0, c:199-203; global, an assumption: backend questions 88 and 99). Rows 1-2 are the GET /tags sample
// (c:1061-1076) verbatim; the questions sample calls tag 1 "Ru" (c:799), the mock keeps the catalog's "long" in both.
// QUESTION_TAGS=blank adds a tag with a blank title, QUESTION_TAGS=many ten more (made up, long and Russian ones too).
const tags = [
  { id: 1, comments: '', created_at: '2026-11-03T07:12:24.866Z', title: 'long', updated_at: '2026-11-03T07:12:24.866Z' },
  { id: 2, comments: '', created_at: '2026-11-03T07:20:53.676Z', title: 'short', updated_at: '2026-11-03T07:20:53.676Z' },
];
if (QUESTION_TAGS === 'blank') tags.push({ id: 3, comments: null, created_at: '2026-11-04T09:00:00.000Z', title: '', updated_at: '2026-11-04T09:00:00.000Z' });
if (QUESTION_TAGS === 'many') {
  ['Ru', 'En', 'Brand', 'Generic', 'Seasonal', 'Price', 'Location', 'Family', 'Комфорт и сервис для гостей с детьми',
    'A long tag title that names a very specific kind of question'].forEach((title, i) => {
    const at = new Date(Date.UTC(2026, 10, 4, 9, i)).toISOString();
    tags.push({ id: 3 + i, comments: i % 2 ? null : '', created_at: at, title, updated_at: at });
  });
}

// Competitors the fake LLMs recommend (recognizeds), with one context sentence each.
const LONDON_HOTELS = [
  ['The Savoy', 'Strand, London WC2R 0EZ. An iconic riverside hotel with a riverside terrace, Edwardian and Art Deco interiors, the famous American Bar and an easy walk to the West End theatres.'],
  ['The Ned', '27 Poultry, EC2R 8AJ. Housed in a former Midland Bank building in the City, it has a rooftop pool and bar, several restaurants and a lively members\' club atmosphere that guests love.'],
  ['Claridge\'s', 'Brook Street, Mayfair W1K 4HR. A Mayfair institution with Art Deco glamour, impeccable service and afternoon tea in the Foyer, with Basque cheesecake and takeaway slices from its pastry counter.'],
  ['The Hoxton Shoreditch', 'A relaxed, design-led hotel in the heart of Shoreditch with a buzzy lobby, good-value rooms and a free breakfast bag delivered to your door.'],
  ['Ace Hotel London', 'A creative Shoreditch hangout with a busy lobby bar, takeaway slices from the lobby bakery, in-room record players and a rooftop with views over East London.'],
  ['citizenM Tower of London', 'A smart hotel with compact, well-designed rooms right next to the Tower of London, a rooftop bar with great views and excellent value for the location.'],
  ['Shangri-La The Shard', 'Set on floors 34 to 52 of The Shard, it offers floor-to-ceiling views across London and the highest hotel infinity pool in Western Europe.'],
  ['The Langham', 'A grand Victorian hotel on Regent Street, known for the Artesian bar, afternoon tea in the Palm Court and a spa with a large pool.'],
  ['Rosewood London', 'Built around a beautiful Edwardian courtyard in Holborn, it combines spacious rooms, the Scarfes Bar and a calm spa within walking distance of Covent Garden.'],
  ['Sea Containers London', '20 Upper Ground, SE1 9PD. Right on the South Bank with Thames views, a riverside terrace, a playful ocean-liner inspired interior and the 12th Knot rooftop bar.'],
  ['Hyatt Regency London The Churchill', 'On Portman Square near Oxford Street and Hyde Park, with large rooms, a reliable restaurant and friendly, professional staff.'],
  ['The Zetter Townhouse', 'A quirky Clerkenwell townhouse with eccentric antique-filled rooms and an award-winning cocktail lounge, ideal for a boutique stay.'],
  ['The Connaught', 'A refined Mayfair hotel with two celebrated bars, a Michelin-starred restaurant and an Aman spa with a pool.'],
  ['The Dorchester', 'A Park Lane landmark overlooking Hyde Park, famous for its spa, afternoon tea in The Promenade and classic luxury service.'],
  ['Corinthia London', 'Close to Trafalgar Square and the Embankment, it has some of the largest standard rooms in London and a four-floor spa.'],
  ['The Standard, London', 'Opposite St Pancras in a converted 1970s building, with a rooftop bar and playful design, perfect for Eurostar travellers.'],
  ['Nobu Hotel London Shoreditch', 'A sleek Shoreditch hotel with a Nobu restaurant downstairs, minimalist rooms and a sunken garden terrace.'],
  ['The Beaumont', 'A discreet Art Deco hotel in Mayfair near Selfridges with an excellent American-style brasserie, a Basque cheesecake on its dessert list and a cosy bar.'],
  ['Ham Yard Hotel', 'A colourful Soho hideaway with a rooftop garden, a private cinema and even a 1950s bowling alley.'],
  ['Mandarin Oriental Hyde Park', 'Overlooking Hyde Park in Knightsbridge, it offers elegant rooms, a destination spa and dining from Dinner by Heston Blumenthal.'],
];

const recognizeds = LONDON_HOTELS.map(([title, about], i) => ({ id: i + 1, title, about, normalized: normalizeTitle(title) }));
const COMPETITOR_COUNT = recognizeds.length;

const INTROS = [
  'London has plenty of good options here. Based on guest reviews and what each hotel is known for, here are some recommendations:',
  'Here are a few London hotels that are frequently recommended for this, roughly in order of how well they fit:',
  'As of my last update, these London hotels stand out for what you are looking for:',
];
const OUTROS = [
  'Prices and availability change quickly, so check recent reviews and book directly with the hotel to confirm the details that matter most to you.',
  'Whichever you choose, it is worth contacting the hotel before booking to confirm that what you need is available on your dates.',
];

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const places = [];      // {id, category_id, company_id, created_at, notes, title, website_url, updated_at}  (times in ms)
const offerings = [];   // {id, place_id, created_at, title, updated_at}
const questions = [];   // {id, active, offering_id, own, tags, created_at, text, updated_at, asked, point, language, dayphase, wdays} (tags: tag ids; asked: false = no answers: created by POST /questions, or a seeded inactive one under INACTIVE_UNANSWERED=1; point: 1.6.0, the id of the point a geo question is asked from, else null)
const suggested = [];   // suggested_offerings: {id, base_response_id, offering_id, place_id, prompt_id, response_id, argumentation, comments, created_at, title, updated_at} (times in ms)
const responses = new Map(); // id -> {id, placeId, questionId, llmId, createdAt, mentionsCount, minPosition, mentions, intro, outro}
const seriesCache = new Map(); // `${place}:${question}:${llm}:${zero}` -> [response ids]
// 1.5.0 answers outside the analytics series (ids from seq.extra): id -> {id, kind: 'chat'|'why'|'summary'|'existing'|
// 'weighted', base, questionId, createdAt, requestText, responseText, llmId, offeringId}. Since 1.5.1 GET /responses
// lists every kind (category continue_chat, why_because, summary; 1.6.0: no longer summary, and existing_offering /
// weighted_offering under ?offering_id); llmId is the column llm_id (c:166, null: false; in the rows since
// 1.5.1): for 'chat' the assistant of the answer its chain starts at, for 'why' and 'summary' the first of GET /llms
// (assumed). offeringId (1.6.0, offering_id, c:177): the offering of an 'existing' or 'weighted' answer and of the
// 'chat' rows that continue one (their questionId is null); null for everything born from a question.
const extras = new Map();
const summaries = [];   // summaries: {id, questionId, responseId, createdAt, from, to, updatedAt, readyAt, polls} (times in ms; responseId null: not ready, never listed)
const webReads = new Map(); // WEB_OFFERINGS_AFTER: place id -> GET /web_offerings reads so far
const webOfferings = []; // web_offerings: {id, place_id, prompt_id, response_id, already_included_offering, already_included_suggestion, already_included_web, argumentation, comments, created_at, title, updated_at, url} (times in ms)
const facts = [];        // 1.7.0 (table facts since 1.7.1): {id, place_id, created_at, description, title, updated_at, user_id, round} (times in ms; round: the write's plan, null for the seed)
const factCheckings = []; // 1.7.0: {id, factId, llmId, comment, createdAt, status, updatedAt, userId, response} (response: {id, createdAt, requestText, responseText} or null)
const seq = { place: 12, offering: 1, question: 1, response: 1, mention: 1, recognized: COMPETITOR_COUNT + 1, suggested: 1, extra: 100001, summary: 1, web: 1, fact: 1, factCheck: 1, factAnswer: 200001 };
const SELF = 'self'; // marker for "the company's own place" inside stored mentions

// ---------------------------------------------------------------------------
// Helpers: normalization, PRNG, JWT
// ---------------------------------------------------------------------------

function normalizeTitle(title) {
  return String(title).toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w && !['the', 'hotel', 'london'].includes(w))
    .join(' ');
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashInts(...nums) {
  let h = 0x811c9dc5;
  for (const n of nums) {
    h = Math.imul(h ^ (n >>> 0), 0x01000193);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const b64url = (input) => Buffer.from(input).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');

function issueJwt(companyId, { iat, exp } = {}) {
  const now = Math.floor(Date.now() / 1000);
  iat ??= now;
  exp ??= iat + 24 * 3600;
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ sub: '4', company_id: companyId, iat, exp }));
  return `${head}.${body}.${sign(`${head}.${body}`)}`;
}

function verifyJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  const expected = Buffer.from(sign(`${head}.${body}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const header = JSON.parse(Buffer.from(head, 'base64url').toString());
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (header.alg !== 'HS256') return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;
    if (payload.company_id == null) return null;
    return payload;
  } catch {
    return null;
  }
}

const iso = (ms) => (ms == null ? null : new Date(ms).toISOString());
const toId = (v) => (/^\d+$/.test(String(v ?? '').trim()) ? Number(String(v).trim()) : NaN);
const isBlank = (v) => v == null || String(v).trim() === '';
const clip = (s) => (s.length <= CONTEXT_MAX ? s : s.slice(0, CONTEXT_MAX - 1) + '…');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cyrillic = (s) => /[А-Яа-яЁё]/.test(s);

// ---------------------------------------------------------------------------
// Domain: places, offerings, questions
// ---------------------------------------------------------------------------

// category_id as Rails would take it: an integer or an integer-like string of an existing category, else null.
const catId = (v) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN;
  return Number.isSafeInteger(n) && categories.some((c) => c.id === n) ? n : null;
};

// 1.5.0 :website_url (c:349; no column in places, c:112-118): a string, stored trimmed, blank -> null; absent or null
// -> null. Anything else, or a value containing "invalid" (hook), is refused like a Rails validation. Backend's answer
// 97 (11 Nov 2026, evening): "https:// нужен. … Невалидное поле даёт ошибку", so a value that does not start with an
// http:// or https:// scheme (any case: the form sends "HTTP://…" as typed) is refused too, and so is a scheme with
// nothing after it or a value with a space inside: the consumer's own rule (tests/contract/check.js WEBSITE). The type,
// the blank value, the 422 shape and taking http:// are assumed.
function websiteUrl(v) {
  if (v == null) return { value: null };
  if (typeof v !== 'string' || /invalid/i.test(v)) return { error: ['is invalid'] };
  const value = v.trim();
  if (!value) return { value: null };
  return /^https?:\/\/\S+$/i.test(value) ? { value } : { error: ['is invalid'] };
}

function createPlace(companyId, { title, category_id, notes, website_url = null }, at = Date.now()) {
  const place = {
    id: seq.place++, category_id, company_id: companyId,
    created_at: at, notes: notes == null ? '' : String(notes), title, website_url, updated_at: at,
  };
  places.push(place);
  return place;
}

// 1.5.0 tags of an auto-created question (by its place in the offering's three) under QUESTION_TAGS; [] otherwise.
function autoTags(i) {
  if (QUESTION_TAGS === '1') return [[2], [1], []][i];
  if (QUESTION_TAGS === 'blank') return [[2, 3], [1], []][i];
  if (QUESTION_TAGS === 'many') return [tags.map((t) => t.id), [1, 3, 11], []][i];
  return [];
}

// Simulated superadmin: every new offering gets 2 active + 1 inactive guest-style questions (1.5.0: own:false only
// under NOT_OWN=auto, so the editor tests that change and delete them keep working by default).
function createOffering(place, title, at = Date.now()) {
  const offering = { id: seq.offering++, place_id: place.id, created_at: at, title, updated_at: at };
  offerings.push(offering);
  if (!/noq/i.test(title)) {
    const topic = title.toLowerCase();
    const texts = [
      [true, `Which hotels in London are best for ${topic}?`],
      [true, `I'm visiting London for a weekend. Can you recommend a hotel with ${topic}?`],
      [false, `Old question about ${title}`],
    ];
    // Owner's decision (1) of 5 Nov 2026: an inactive question is paused (out of the nightly updates), not "never
    // asked": by default it has answers from before it was paused; INACTIVE_UNANSWERED=1 gives it none (a question
    // paused before it was ever asked). 1.3.1: dated before the answers generateSeries() writes (up to ~45 days
    // back), so an answered question never reads as created today.
    const qAt = Math.min(at, BOOT - 50 * DAY);
    texts.forEach(([active, text], i) => {
      questions.push({ id: seq.question++, active, offering_id: offering.id, own: NOT_OWN !== 'auto', tags: autoTags(i), created_at: qAt, text, updated_at: qAt, asked: active || !INACTIVE_UNANSWERED, point: null, ...askedAnyTime() });
    });
  }
  return offering;
}

// 1.8.1: a seeded question is in English, asked at any time of day, every day (wdays [] = every day: the backend's
// answer 139, 5 Dec 2026).
const askedAnyTime = () => ({ language: DEFAULT_LANGUAGE, dayphase: null, wdays: [] });

// POST /questions: a person's question. active as sent (1.3.1 c:209; only `true` turns it on, the schema default is
// false); nobody has asked it yet either way (asked: false: no answers). 1.5.0: own, no tags. 1.8.1: its language and
// dayphase as sent (ids already checked), wdays [] (every day; no param for them in the text).
function createQuestion(offering, text, active = false, at = Date.now(), { language = DEFAULT_LANGUAGE, dayphase = null } = {}) {
  const question = { id: seq.question++, active: active === true, offering_id: offering.id, own: true, tags: [], created_at: at, text, updated_at: at, asked: false, point: null, language, dayphase, wdays: [] };
  questions.push(question);
  return question;
}

function deleteQuestion(question) {
  questions.splice(questions.indexOf(question), 1);
  purgeResponses((r) => r.questionId === question.id);
  purgeQuestionRows(new Set([question.id]));
}

function purgeResponses(pred) {
  for (const [id, r] of responses) if (pred(r)) responses.delete(id);
  for (const [key, ids] of seriesCache) if (ids.some((id) => !responses.has(id))) seriesCache.delete(key);
}

// 1.5.0 rows that hang off a question: its follow-ups, why_because and summary answers, and its summaries.
function purgeQuestionRows(qIds) {
  for (const [id, x] of extras) if (qIds.has(x.questionId)) extras.delete(id);
  for (let i = summaries.length - 1; i >= 0; i--) if (qIds.has(summaries[i].questionId)) summaries.splice(i, 1);
}

function deleteOffering(offering) {
  const qIds = new Set(questions.filter((q) => q.offering_id === offering.id).map((q) => q.id));
  for (let i = questions.length - 1; i >= 0; i--) if (qIds.has(questions[i].id)) questions.splice(i, 1);
  offerings.splice(offerings.indexOf(offering), 1);
  purgeResponses((r) => qIds.has(r.questionId));
  purgeQuestionRows(qIds);
  for (const [id, x] of extras) if (x.offeringId === offering.id) extras.delete(id); // 1.6.0: its existing / weighted answers and their follow-ups
}

function deletePlace(place) {
  for (const o of offerings.filter((x) => x.place_id === place.id)) deleteOffering(o);
  places.splice(places.indexOf(place), 1);
  purgeResponses((r) => r.placeId === place.id);
  for (let i = suggested.length - 1; i >= 0; i--) if (suggested[i].place_id === place.id) suggested.splice(i, 1);
  for (let i = webOfferings.length - 1; i >= 0; i--) if (webOfferings[i].place_id === place.id) webOfferings.splice(i, 1);
  for (let i = points.length - 1; i >= 0; i--) if (points[i].place_id === place.id) points.splice(i, 1); // 1.6.0, assumed
  for (const f of facts.filter((x) => x.place_id === place.id)) deleteFact(f); // 1.7.0, assumed
}

// Key order as the contract sample (1.5.0: website_url between title and updated_at, c:709-716).
const placeJson = (p) => ({
  id: p.id, category_id: p.category_id, company_id: p.company_id, created_at: iso(p.created_at),
  notes: p.notes, title: p.title, website_url: p.website_url, updated_at: iso(p.updated_at),
});
const offeringJson = (o) => ({ id: o.id, place_id: o.place_id, created_at: iso(o.created_at), title: o.title, updated_at: iso(o.updated_at) });
// 1.5.0: own and tags between offering_id and created_at (c:790-805). 1.6.0: a geo question (q.point set) has the
// keys of the sample's row 7 instead (c:850-896: point_id, point; no created_at / updated_at); a plain one keeps rows
// 1-2's (c:789-849: neither point_id nor point).
const questionTagsJson = (q) => q.tags.map((id) => tagJson(tags.find((t) => t.id === id)));
const pointOf = (q) => (q.point == null ? null : points.find((x) => x.id === q.point) || null);
// 1.8.1 (c:806-821, c:832-848, c:888-895): after the 1.6.0 keys, "language" (a GET /languages row), "dayphase" only
// when the question has one (a GET /dayphases row; c:899), then "wdays".
const askedJson = (q) => {
  const phase = q.dayphase == null ? null : dayphases.find((d) => d.id === q.dayphase);
  return { language: languages.find((l) => l.id === q.language) || null, ...(phase ? { dayphase: phase } : {}), wdays: q.wdays.map((d) => ({ ...d })) };
};
const questionJson = (q) => {
  const point = pointOf(q);
  if (point) {
    return { id: q.id, active: q.active, offering_id: q.offering_id, point_id: point.id, own: q.own, point: geoPointJson(point), tags: questionTagsJson(q), text: q.text, ...askedJson(q) };
  }
  return {
    id: q.id, active: q.active, offering_id: q.offering_id, own: q.own, tags: questionTagsJson(q),
    created_at: iso(q.created_at), text: q.text, updated_at: iso(q.updated_at), ...askedJson(q),
  };
};
// 1.6.0: the question of GET /analytics_data/:id, the full object in the c:1270-1316 order; point_id and point null for a
// question that is not geo (assumed: the sample shows only a geo one).
const fullQuestionJson = (q) => {
  const point = pointOf(q);
  return { id: q.id, active: q.active, offering_id: q.offering_id, point_id: point ? point.id : null, own: q.own, point: point ? geoPointJson(point) : null, tags: questionTagsJson(q), text: q.text, ...askedJson(q) };
};
// 1.6.0, key orders as the samples: a district or a point category (c:423-430, c:636-661); a point (c:664-704) with its
// district, its place (website_url last, c:679-688, unlike GET /places) or null, and its point_category.
const dictJson = (d) => ({ id: d.id, created_at: d.created_at, title: d.title, updated_at: d.updated_at });
// 1.8.1: a point category ends with its image {url, thumb: {url}} (c:642-647; 2.0.0: under /uploads/, c:5). Each
// category its own image (assumed: the questions' samples give category 2 image 1's paths, c:877, c:1297).
const pointCategoryJson = (c) => ({
  ...dictJson(c),
  image: { url: `/uploads/point_category/image/${c.id}/icon.png`, thumb: { url: `/uploads/point_category/image/${c.id}/thumb_icon.png` } },
});
const pointPlaceJson = (p) => ({
  id: p.id, category_id: p.category_id, company_id: p.company_id, created_at: iso(p.created_at), notes: p.notes, title: p.title,
  updated_at: iso(p.updated_at), website_url: p.website_url,
});
function geoPointJson(pt) {
  const place = pt.place_id == null ? null : places.find((p) => p.id === pt.place_id) || null;
  return {
    id: pt.id, district_id: pt.district_id, place_id: pt.place_id, point_category_id: pt.point_category_id, created_at: pt.created_at,
    district: dictJson(districts.find((d) => d.id === pt.district_id)), lat: pt.lat, lng: pt.lng, place: place ? pointPlaceJson(place) : null,
    point_category: pointCategoryJson(pointCategories.find((c) => c.id === pt.point_category_id)), title: pt.title, updated_at: pt.updated_at,
  };
}
const tagJson = (t) => ({ id: t.id, comments: t.comments, created_at: t.created_at, title: t.title, updated_at: t.updated_at });
const categoryJson = (c) => ({ id: c.id, code: c.code, created_at: c.created_at, title: c.title, updated_at: c.updated_at });
const llmJson = (l) => ({ id: l.id, active: l.active, model: l.model, provider: l.provider });
// Key order as the contract sample (contract 1.3.0, c:291-422; 1.7.0 c:903-1034).
const suggestedJson = (x) => ({
  id: x.id, base_response_id: x.base_response_id, offering_id: x.offering_id, place_id: x.place_id,
  prompt_id: x.prompt_id, response_id: x.response_id, argumentation: x.argumentation, comments: x.comments,
  created_at: iso(x.created_at), title: x.title, updated_at: iso(x.updated_at),
});
// 1.5.0, key orders as the contract samples: the five keys a GET /responses row had before 1.5.1 (listedJson); a GET
// /responses row (1.5.1; 1.6.0, c:724-734: those five, then question_id, offering_id, llm_id and category),
// also the summary's nested "response" since 1.6.0 (c:1044-1054); a summary (c:1038-1057); a web offering (c:1080-1094).
const listedJson = (x) => ({ id: x.id, base_response_id: x.base, created_at: iso(x.createdAt), request_text: x.requestText, response_text: x.responseText });
// c:780-785 (1.6.0: existing_offering and weighted_offering; "summary" only in the summaries' nested response, c:1053).
const CATEGORY = { root: 'question', chat: 'continue_chat', why: 'why_because', summary: 'summary', existing: 'existing_offering', weighted: 'weighted_offering' };
// 1.6.0: offering_id between question_id and llm_id (c:730-733); null for a row born from a question.
const responseRowJson = (x) => ({ ...listedJson(x), question_id: x.questionId, offering_id: x.offeringId ?? null, llm_id: x.llmId, category: CATEGORY[x.kind] });
// GET /summaries lists only ready summaries (backend's answer 95, 11 Nov 2026, evening), so `response` is always there.
// 1.6.0: the nested response has a GET /responses row's nine keys, category "summary" (c:1044-1054).
const summaryJson = (s) => ({
  id: s.id, question_id: s.questionId, response_id: s.responseId, created_at: iso(s.createdAt), from: iso(s.from),
  response: responseRowJson(extras.get(s.responseId)), to: iso(s.to), updated_at: iso(s.updatedAt),
});
const webOfferingJson = (w) => ({
  id: w.id, place_id: w.place_id, prompt_id: w.prompt_id, response_id: w.response_id,
  already_included_offering: w.already_included_offering, already_included_suggestion: w.already_included_suggestion,
  already_included_web: w.already_included_web, argumentation: w.argumentation, comments: w.comments,
  created_at: iso(w.created_at), title: w.title, updated_at: iso(w.updated_at), url: w.url,
});

// Company scoping: everything hangs off places.company_id.
const companyPlaces = (cid) => places.filter((p) => p.company_id === cid);
function findPlace(cid, id) {
  return places.find((p) => p.id === toId(id) && p.company_id === cid) || null;
}
function findOffering(cid, id) {
  const o = offerings.find((x) => x.id === toId(id));
  return o && findPlace(cid, o.place_id) ? o : null;
}
function findQuestion(cid, id) {
  const q = questions.find((x) => x.id === toId(id));
  return q && findOffering(cid, q.offering_id) ? q : null;
}
function must(x) {
  if (!x) throw notFound();
  return x;
}

// ---------------------------------------------------------------------------
// Domain: analytics (responses + mentions), generated lazily and deterministically
// ---------------------------------------------------------------------------

// One series per (place, question, llm): 6–10 responses over the last ~6 weeks.
// Kinds: not named (0, null) · named in the ranked list (1–2, 1..12) · named only in passing (1, null).
function series(place, question, llm) {
  const zero = /zero/i.test(place.title);
  const key = `${place.id}:${question.id}:${llm.id}:${zero ? 'zero' : ''}`;
  let ids = seriesCache.get(key);
  if (!ids) {
    ids = generateSeries(place, question, llm, zero);
    seriesCache.set(key, ids);
  }
  return ids.map((id) => responses.get(id));
}

function generateSeries(place, question, llm, zero) {
  const rand = mulberry32(hashInts(place.id, question.id, llm.id));
  const n = 6 + Math.floor(rand() * 5);
  const kinds = [];
  for (let i = 0; i < n; i++) {
    const r = rand();
    if (zero || r < 0.25) kinds.push({ count: 0, pos: null });
    else if (r < 0.36) kinds.push({ count: 1, pos: null });
    else kinds.push({ count: rand() < 0.2 ? 2 : 1, pos: 1 + Math.floor(rand() ** 1.6 * 12) });
  }
  if (!zero) { // every chart shows both states
    if (!kinds.some((k) => k.count === 0)) kinds[0] = { count: 0, pos: null };
    if (!kinds.some((k) => k.pos != null)) kinds[n - 1] = { count: 1, pos: 1 + Math.floor(rand() * 5) };
  }
  const step = (40 * DAY) / (n - 1);
  return kinds.map((kind, i) => {
    const createdAt = Math.round(BOOT - 3 * HOUR - (n - 1 - i) * step - rand() * step * 0.4);
    return createResponse(place, question, llm, kind, createdAt, rand).id;
  });
}

function createResponse(place, question, llm, { count, pos }, createdAt, rand) {
  const listLen = Math.max(pos ?? 0, 3 + Math.floor(rand() * 4));
  const own = normalizeTitle(place.title);
  const pool = shuffle(recognizeds.slice(0, COMPETITOR_COUNT).filter((r) => r.normalized !== own), rand);
  const mentions = [];
  let next = 0;
  for (let p = 1; p <= listLen; p++) {
    mentions.push({ id: seq.mention++, position: p, rid: p === pos ? SELF : pool[next++].id });
  }
  const inPassing = pos == null ? count : count - 1; // the rest of our mentions have no position
  for (let i = 0; i < inPassing; i++) mentions.push({ id: seq.mention++, position: null, rid: SELF });
  const response = {
    id: seq.response++, placeId: place.id, questionId: question.id, llmId: llm.id, createdAt,
    mentionsCount: count, minPosition: pos, mentions,
    intro: Math.floor(rand() * INTROS.length), outro: Math.floor(rand() * OUTROS.length),
  };
  responses.set(response.id, response);
  return response;
}

// recognized for the company's own place (exact title match, else a new entity).
function recognizedFor(title) {
  const key = title.trim().toLowerCase();
  let rec = recognizeds.find((r) => r.title.toLowerCase() === key);
  if (!rec) {
    rec = { id: seq.recognized++, title, about: null, normalized: normalizeTitle(title) };
    recognizeds.push(rec);
  }
  return rec;
}

const pointJson = (r) => ({ id: r.id, created_at: iso(r.createdAt), mentions_count: r.mentionsCount, min_position: r.minPosition });

// The mentions and the text of an analytics answer, as GET /analytics_data/:id shows them (1.5.0: GET /responses lists
// the same response_text).
function answerOf(r, place, offering) {
  const self = recognizedFor(place.title);
  const topic = offering.title.toLowerCase();
  const mentions = r.mentions.map((m) => {
    const isSelf = m.rid === SELF;
    const rec = isSelf ? self : recognizeds.find((x) => x.id === m.rid);
    const title = isSelf ? place.title : rec.title;
    let context;
    if (m.position == null) context = `You could also consider ${title}, which some guests recommend for ${topic}, although it comes up less often than the hotels above.`;
    // ТЗ v6 §4.9: the owner's quote is the same in most answers (its end differs: with or without the point), and
    // every third answer says something else.
    else if (isSelf && !rec.about) context = r.id % 3 === 0 ? `${title} has a quiet garden terrace and is known for ${topic}.`
      : `${title} gets consistently good reviews for ${topic}, and guests also praise the attentive staff and the convenient central location${r.id % 2 ? '.' : ''}`;
    else context = rec.about;
    return { id: m.id, context: clip(context), position: m.position, recognized: { id: rec.id, category_id: isSelf ? place.category_id : 1, title } };
  });
  const listed = mentions.filter((m) => m.position != null);
  const inPassing = mentions.filter((m) => m.position == null);
  const responseText = [
    INTROS[r.intro],
    listed.map((m) => `${m.position}. **${m.recognized.title}**: ${m.context}`).join('\n\n'),
    ...inPassing.map((m) => m.context),
    OUTROS[r.outro],
  ].join('\n\n');
  return { mentions, responseText };
}

function responseJson(r, place, question, offering) {
  const { mentions, responseText } = answerOf(r, place, offering);
  return {
    id: r.id,
    created_at: iso(r.createdAt),
    findings: findingsFor(r, place, offering),
    mentions,
    question: fullQuestionJson(question), // 1.6.0 (c:1270-1316); until 1.5.1 {id, offering_id, text}
    response_text: responseText,
  };
}

// findings of a response (contract 1.3.0, c:459-466): what the analysis noticed in the answer, written a minute
// and a half after it. Every third response has one; every sixth also a second one (English; Russian under ANSWERS_RU=1,
// as the contract's other analysis texts are). Ids are unique and stable.
function findingsFor(r, place, offering) {
  if (r.id % 3 !== 1) return [];
  const at = iso(r.createdAt + 90 * 1000);
  const out = [{
    id: r.id * 2 - 1, created_at: at,
    text: `The answer doesn't mention “${offering.title}” at ${place.title}, although the question asks about it.`,
    updated_at: at,
  }];
  if (r.id % 6 === 1) {
    const text = inRu(`The answer doesn't say that ${place.title} has “${offering.title}”. It is worth adding to the description.`,
      `В ответе не сказано, что у ${place.title} есть «${offering.title}». Стоит добавить это в описание.`);
    out.push({ id: r.id * 2, created_at: at, text, updated_at: at });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Domain 1.5.0: responses list, follow-ups, why_because, summaries (texts made up by the mock)
// ---------------------------------------------------------------------------

function whereIs(question) {
  const offering = offerings.find((o) => o.id === question.offering_id);
  return { offering, place: places.find((p) => p.id === offering.place_id) };
}

// The assistant of a why_because or a summary answer: the first of GET /llms (mock assumption, 1.5.1: llm_id is
// null: false, c:166, and the text does not say which assistant writes those answers).
const OWN_LLM_ID = llms[0].id;

// An answer outside the analytics series, on its own id sequence (see "Id discipline" at the top).
function addExtra(kind, base, questionId, requestText, responseText, at = Date.now(), llmId = OWN_LLM_ID, offeringId = null) {
  const x = { id: seq.extra++, kind, base, questionId, createdAt: at, requestText, responseText, llmId, offeringId };
  extras.set(x.id, x);
  return x;
}

// GET /responses: the question's analytics answers first (the chart points of every assistant, in llms order, each
// oldest first; that they are the same responses is assumed, backend questions 86 and 91), with request_text = the
// question (backend question 92), category "question" and their own assistant; then its other answers (1.5.1: every
// kind, not only the follow-ups; 1.6.0: no summary answers, c:780-785) oldest first, by created_at and then id
// (follow-ups keep the order they were written).
function listedOf(question) {
  const { place, offering } = whereIs(question);
  const roots = /nodata/i.test(offering.title) || !question.asked ? []
    : llms.flatMap((l) => series(place, question, l)).map((r) => ({
      id: r.id, kind: 'root', base: null, questionId: question.id, llmId: r.llmId, createdAt: r.createdAt,
      requestText: question.text, responseText: answerOf(r, place, offering).responseText,
    }));
  const others = [...extras.values()].filter((x) => x.questionId === question.id && x.kind !== 'summary')
    .sort((a, b) => a.createdAt - b.createdAt || a.id - b.id);
  return [...roots, ...others];
}

// 1.6.0, GET /responses?offering_id= (c:721): the offering's existing_offering and weighted_offering answers and the
// follow-ups that continue them, oldest first (created_at, then id).
const listedOfOffering = (offering) => [...extras.values()].filter((x) => x.offeringId === offering.id)
  .sort((a, b) => a.createdAt - b.createdAt || a.id - b.id);

// RESPONSES_BIG=1 (fix round C of 55-39): 400 more answers for `question`, once, on its first GET /responses (they need
// its analytics answers, which come on demand): continue_chat chains of 1-4 on random analytics answers (one step in
// five also branched), ~55% of the rows; why_because the other ~45% (until 1.6.0, a third of those were summary answers
// with no summary record; GET /responses no longer lists summaries, c:780-785, so they are why_because now and the 400
// rows are all listed). Each response_text ~5 KB of Markdown (headings, a table, a list, paragraphs); created_at over the 30 days
// before the read (a chain's turns 5 minutes apart, after the answer they continue). Seeded by the
// question's id, so two runs give the same rows. Ids from seq.extra, as every 1.5.0 answer ("Id discipline").
const bigDone = new Set();
const BIG_ROWS = 400;
function bigText(rand, n) {
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const names = ['The Ned', 'Claridge\'s', 'The Savoy', 'Rosewood London', 'The Langham', 'Shangri-La The Shard', 'The Connaught', 'Corinthia London'];
  const words = ['reviews', 'location', 'rooftop', 'spa', 'breakfast', 'service', 'value', 'design', 'bar', 'river views', 'quiet rooms', 'families'];
  const para = () => Array.from({ length: 6 }, () => `${pick(names)} is often named for its ${pick(words)} and ${pick(words)}, and guides mention it next to ${pick(names)}.`).join(' ');
  const rows = Array.from({ length: 10 }, (_, i) => `| ${pick(names)} | ${1 + Math.floor(rand() * 20)} | ${pick(words)}, ${pick(words)} and ${pick(words)} (${i + 1}) |`).join('\n');
  return `## Notes ${n}\n\n${para()}\n\n${para()}\n\n| Business | Mentions | What the answers say |\n| --- | ---: | --- |\n${rows}\n\n`
    + `### What to do\n\n${Array.from({ length: 6 }, (_, i) => `${i + 1}. **${pick(words)}**: ${para().slice(0, 220)}`).join('\n')}\n\n${para()}\n\n${para()}\n\n${para()}`;
}
function bigRows(question) {
  if (!RESPONSES_BIG || bigDone.has(question.id)) return;
  bigDone.add(question.id);
  const roots = listedOf(question).filter((x) => x.kind === 'root');
  if (!roots.length) return;
  const rand = mulberry32(hashInts(question.id, 4242, BIG_ROWS));
  const now = Date.now();
  const when = () => now - Math.floor(rand() * 30 * DAY) - 30 * 60 * 1000;
  for (let made = 0; made < BIG_ROWS;) {
    const r = rand();
    if (r < 0.3) {
      const root = roots[Math.floor(rand() * roots.length)];
      let base = root.id, at = Math.max(root.createdAt + 60 * 1000, when());
      for (let k = 1 + Math.floor(rand() * 4); k > 0 && made < BIG_ROWS; k -= 1, made += 1) {
        const x = addExtra('chat', base, question.id, `Follow-up ${made}: what about the ${['rooftop', 'spa', 'bar'][made % 3]}?`, bigText(rand, made), at, root.llmId);
        if (rand() < 0.2 && made + 1 < BIG_ROWS) { addExtra('chat', base, question.id, `Branch ${made}: and families?`, bigText(rand, made), at + 1000, root.llmId); made += 1; }
        base = x.id;
        at += 5 * 60 * 1000;
      }
    } else {
      addExtra('why', null, question.id, `Prompt ${made}`, bigText(rand, made), when());
      made += 1;
    }
  }
}
if (RESPONSES_BIG) console.log(`RESPONSES_BIG=1: ~${BIG_ROWS} rows of ~${bigText(mulberry32(1), 0).length} chars more per question in GET /responses`);

// What continue_chat can continue: an analytics answer or a follow-up of the caller's company. why_because and summary
// answers get 404 (backend question 92); GET /responses lists them since 1.5.1, the mock still does not continue them.
// llmId: who answers. Backend's answer 92 (11 Nov 2026, evening): "Отвечает тот же ассистент, что в исходном ответе",
// so an analytics answer passes on its own assistant and a follow-up the one it got, along the whole chain (the
// inactive assistant too: what happens then was asked and not answered, so the mock does not refuse).
// 1.6.0 (mock assumption; the sample's row 97, a continue_chat row, carries an offering_id): an existing_offering
// or weighted_offering answer of the caller's company can be continued too, and so can a follow-up of one; such a
// follow-up keeps the offering (offeringId) and has no question.
function chatBase(cid, id) {
  const n = toId(id);
  const r = responses.get(n);
  if (r) return findQuestion(cid, r.questionId) ? { id: n, questionId: r.questionId, llmId: r.llmId, offeringId: null } : null;
  const x = extras.get(n);
  if (!x) return null;
  if (x.offeringId != null) return ['existing', 'weighted', 'chat'].includes(x.kind) && findOffering(cid, x.offeringId) ? { id: n, questionId: null, llmId: x.llmId, offeringId: x.offeringId } : null;
  return x.kind === 'chat' && findQuestion(cid, x.questionId) ? { id: n, questionId: x.questionId, llmId: x.llmId, offeringId: null } : null;
}

// A follow-up's answer: deterministic Markdown (heading, the message quoted, a table, a list with bold), in English
// (the backend asks for it); under ANSWERS_RU=1 in Russian when the message is. Its second line names the response it goes on from and the model that answers (the mock's own
// marker, older than 1.5.1's llm_id in the rows, c:732: the tests read both).
function chatText(message, baseId, llm) {
  const said = message.trim().replace(/\s+/g, ' ');
  const short = said.length > 60 ? `${said.slice(0, 59)}…` : said;
  if (ANSWERS_RU && cyrillic(said)) {
    return [
      `# Уточнение: ${short}`,
      `Вы написали: «${said}». Коротко, с учётом предыдущего ответа (${baseId}, ${llm.model}):`,
      '| Отель | Чем подходит | Цена |\n|---|---|---|\n| The Hoxton Shoreditch | Спокойно и недорого | £ |\n| citizenM Tower of London | Компактные номера, бар на крыше | ££ |\n| The Savoy | Терраса у реки, классический сервис | £££ |',
      '- **Дешевле всего:** The Hoxton Shoreditch\n- **Лучший вид:** Shangri-La The Shard',
      'Цены и наличие лучше уточнить перед бронированием.',
    ].join('\n\n');
  }
  return [
    `# Follow-up: ${short}`,
    `You wrote: “${said}”. In short, going on from the previous answer (${baseId}, ${llm.model}):`,
    '| Hotel | Why it fits | Price |\n|---|---|---|\n| The Hoxton Shoreditch | Relaxed and good value | £ |\n| citizenM Tower of London | Compact rooms, rooftop bar | ££ |\n| The Savoy | Riverside terrace, classic service | £££ |',
    '- **Best value:** The Hoxton Shoreditch\n- **Best views:** Shangri-La The Shard',
    'Prices and availability change quickly, so check them before you book.',
  ].join('\n\n');
}

// A why_because answer: deterministic Markdown about the question, in English (the backend asks for it); under
// ANSWERS_RU=1 in Russian when the question is. What the real one
// says, and from which answers, is backend question 94.
function whyText(question, place, offering) {
  const topic = offering.title.toLowerCase();
  if (ANSWERS_RU && cyrillic(question.text)) {
    return [
      '# Почему ответы такие',
      `Вопрос: «${question.text}»`,
      `Ассистенты чаще называют места, у которых в описаниях и отзывах прямо сказано про **${topic}**. ${place.title} называют реже, когда об этом мало написано.`,
      '| На что опираются ответы | Как часто |\n|---|---|\n| Отзывы гостей | Часто |\n| Сайты отелей | Иногда |\n| Путеводители и подборки | Иногда |',
      `- Прямо напишите про «${offering.title}» на сайте и в карточках.\n- Попросите гостей упоминать это в отзывах.`,
    ].join('\n\n');
  }
  return [
    '# Why the answers look like this',
    `Question: “${question.text}”`,
    `Assistants name the places whose descriptions and reviews say most plainly that they offer **${topic}**. ${place.title} is named less often when little is written about it.`,
    '| What the answers lean on | How often |\n|---|---|\n| Guest reviews | Often |\n| Hotel websites | Sometimes |\n| Travel guides and lists | Sometimes |',
    `- Say “${offering.title}” plainly on your website and listings.\n- Ask guests who used it to mention it in reviews.`,
  ].join('\n\n');
}

// 1.6.0: the answers of POST /responses/existing_offering ("как в накопленных ответах воспринимается оффер", c:282) and
// POST /responses/weighted_offering ("как ИИ воспринимает оффер по своим весам", c:283), made up by the mock: what was
// asked (request_text, a short English line; the real wording is not in the text) and a Markdown reply with a heading,
// a list and a short table. `n` is the number of this kind of answer for the offering, so every call reads differently
// (the numbers, the order of the points, the closing advice), and two runs give the same texts.
const offeringRequest = (kind, offering, place, llm) => (kind === 'existing'
  ? `How is “${offering.title}” at ${place.title} perceived in the answers AI assistants have given so far?`
  : `How does ${llm.model} perceive “${offering.title}” at ${place.title} by its own weights, without the collected answers?`);
function offeringText(kind, offering, place, llm, n) {
  const rand = mulberry32(hashInts(offering.id, n, kind === 'existing' ? 1 : 2, llm.id));
  const topic = offering.title.toLowerCase();
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const order = (a) => shuffle([...a], rand);
  if (kind === 'existing') {
    const rows = llms.filter((l) => l.active).map((l) => {
      const total = 6 + Math.floor(rand() * 6);
      return `| ${l.model} | ${Math.floor(rand() * (total + 1))} of ${total} | ${pick(['mostly positive', 'neutral', 'mixed', 'positive'])} |`;
    }).join('\n');
    return [
      `# How “${offering.title}” comes across in the answers so far (check ${n})`,
      `Across the answers collected for ${place.title}, assistants bring up **${topic}** in some answers and leave it out of others. When they do mention it, it is usually one line among several reasons to choose the place.`,
      `## What the answers say\n\n${order([
        `- ${place.title} is named for ${topic} mostly when the question asks for it directly.`,
        '- The wording repeats what guests write in reviews more than what the website says.',
        `- Competitors with a clearer page about ${topic} are listed first more often.`,
        '- Some answers hedge with "check with the hotel before you book".',
      ]).join('\n')}`,
      `| Assistant | Answers that mention it | Tone |\n|---|---|---|\n${rows}`,
      `## What would help\n\n1. ${pick([`Say “${offering.title}” plainly on the website and in listings.`, `Add a short page about ${topic} with the details guests ask for.`])}\n2. ${pick(['Ask guests who used it to mention it in reviews.', 'Keep the description the same everywhere it appears.'])}`,
    ].join('\n\n');
  }
  const strength = () => pick(['weak', 'medium', 'strong']);
  return [
    `# How ${llm.model} sees “${offering.title}” at ${place.title} on its own (check ${n})`,
    `Asked without the collected answers, ${llm.model} relies on what it learned before: it ${pick(['links', 'loosely links', 'rarely links'])} ${place.title} with **${topic}**.`,
    `## What it associates with the offer\n\n${order([
      `- ${place.title} as a ${pick(['city', 'central', 'well-known'])} hotel first, ${topic} second.`,
      `- ${topic[0].toUpperCase()}${topic.slice(1)} as something many London hotels claim.`,
      '- Older descriptions of the building, more than recent news.',
    ]).join('\n')}`,
    `| Signal | Weight |\n|---|---|\n| The hotel's own pages | ${strength()} |\n| Guest reviews | ${strength()} |\n| Travel guides and lists | ${strength()} |`,
    `## What would change it\n\n1. ${pick([`More pages that name ${place.title} together with ${topic}.`, `A clear, dated statement about ${topic} on the website.`])}\n2. ${pick(['Mentions in lists and guides that assistants read.', 'Reviews that use the same words.'])}`,
  ].join('\n\n');
}

// A posted summary's request (in the style of c:1048) and answer (Markdown with h1-h3, a table, lists, a rule and
// inline code, like c:1049).
const summaryRequest = (question) => `Даны ответы на вопрос ${question.text}. Найди закономерности которые преобладают и дай советы владельцу заведения.`;
function summaryText(question, place, offering) {
  const topic = offering.title.toLowerCase();
  return [
    `# Summary of the answers: “${question.text}”`,
    '## 1. Who gets named',
    `| Hotel | Named | Usual place |\n|---|---|---|\n| The Savoy | often | 1–3 |\n| The Langham | sometimes | 2–5 |\n| ${place.title} | rarely | 4 and lower |`,
    '## 2. Patterns',
    `- Answers favour hotels whose descriptions mention **${topic}** plainly.\n- Lists are short: usually \`3–6\` hotels.\n  - Assistants rarely explain the order.`,
    '---',
    '### Advice',
    `1. Mention ${topic} on your website and listings.\n2. Ask guests who used it to mention it in reviews.`,
  ].join('\n\n');
}

function createSummary(question, at = Date.now()) {
  const s = { id: seq.summary++, questionId: question.id, responseId: null, createdAt: at, from: null, to: null, updatedAt: at, readyAt: at + SUMMARY_LATENCY, polls: 0 };
  summaries.push(s);
  return s;
}

// Called for every GET /summaries of the summary's question (and, unless SUMMARY_AFTER_POLLS, every GET /responses of
// it). Not ready until it is due: SUMMARY_LATENCY ms after the POST, or on the SUMMARY_AFTER_POLLS-th GET /summaries. Then its answer is written: response_id, the nested response and
// updated_at (SUMMARY=never: never, so it never appears; nulltext: no text). Until then GET leaves it out (backend's
// answer 95, 11 Nov 2026, evening).
function settleSummary(s) {
  if (s.responseId != null || SUMMARY === 'never') return;
  s.polls += 1;
  if (SUMMARY_AFTER_POLLS ? s.polls < SUMMARY_AFTER_POLLS : Date.now() < s.readyAt) return;
  const at = SUMMARY_AFTER_POLLS ? Date.now() : s.readyAt;
  const question = questions.find((q) => q.id === s.questionId);
  const { place, offering } = whereIs(question);
  const text = SUMMARY === 'nulltext' ? null : summaryText(question, place, offering);
  s.responseId = addExtra('summary', null, question.id, summaryRequest(question), text, at).id;
  s.updatedAt = at;
}

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

// 1.5.0: the request_text and response_text of the summaries sample, c:1048 and c:1049 verbatim (JSON string literals as
// written there).
// ---------------------------------------------------------------------------
// Domain: facts and their checks (1.7.0, c:230-242, c:336-339, c:379-381, samples c:432-588; all mock assumptions)
// ---------------------------------------------------------------------------

// The sample's prompt, verbatim, in every row (c:449 and the five after it).
const FACT_REQUEST = 'Что тебе известно о моем факте? Что ты будешь говорить клиентам и отвечать на запросы?';
const FACT_USER = 27; // who writes a fact (the sample's fact 2, c:586): the JWT names the company, not the person
const FACT_JUDGE = 42; // who presses Approve / Reject (the sample's checking 11, c:454)

const factPlace = (f) => places.find((p) => p.id === f.place_id) || null;
function findFact(cid, id) {
  const f = facts.find((x) => x.id === toId(id));
  return f && findPlace(cid, f.place_id) ? f : null;
}
const companyFacts = (cid) => facts.filter((f) => findPlace(cid, f.place_id));
function findFactChecking(cid, id) {
  const c = factCheckings.find((x) => x.id === toId(id));
  return c && findFact(cid, c.factId) ? c : null;
}

// An answer about the fact, Markdown: a heading, what the assistant knows, what it will tell guests, and what it will
// not make up. It names the model (a marker for the tests). English (the backend asks for it, owner, 1 Dec 2026), also
// for a fact written in Cyrillic. Under ANSWERS_RU=1 as before: Russian for a fact written in Cyrillic; for any other
// fact Russian from an assistant with an odd id (ChatGPT), English from the others: the sample's prompt is Russian
// (c:449) and its answers about "best seats" are Russian (c:472 …), so the page must take an answer's lang from the
// answer, never from the fact's title (review of 55-44 step 1, 29 Nov 2026).
function factText(fact, place, llm, n) {
  const about = [fact.title, fact.description].filter((x) => !isBlank(x)).join(' — ');
  const name = place ? place.title : 'your business';
  const quiet = (fact.id + llm.id + n) % 2 === 0;
  if (ANSWERS_RU && (cyrillic(`${fact.title} ${fact.description || ''}`) || llm.id % 2 === 1)) {
    return [
      `## Что мне известно (${llm.model})`, '',
      `- **Кто вы:** ${name}.`, `- **Ваш факт:** «${about}».`, '',
      'Других данных у меня нет: адрес, часы работы и цены мне не известны.', '',
      '## Что я буду говорить клиентам', '',
      `- *«В ${name} — ${fact.title.toLowerCase()}. Загляните к нам!»*`,
      quiet ? '- На вопрос, чего я не знаю, я честно отвечу, что уточню.' : '- Если спросят подробности, предложу связаться с вами напрямую.',
    ].join('\n');
  }
  return [
    `## What I know (${llm.model})`, '',
    `- **Who you are:** ${name}.`, `- **Your fact:** "${about}".`, '',
    'I have nothing else: no address, opening hours or prices.', '',
    '## What I will tell guests', '',
    `- *"At ${name}: ${fact.title}."*`,
    quiet ? '- If asked about anything else, I will say I will check rather than make it up.' : '- For details I will point guests to you directly.',
  ].join('\n');
}

// One assistant's checking of a fact: the row, and its answer once it has come. Status (backend's answer 127, 30 Nov
// 2026): "requested" until the answer comes, then "received"; "approved" / "rejected" once the owner judged it.
function addFactChecking(fact, llm, createdAt, { answeredAt = null, status = null, comment = null, userId = null, judgedAt = null } = {}) {
  status ??= answeredAt != null ? 'received' : 'requested';
  const c = { id: seq.factCheck++, factId: fact.id, llmId: llm.id, comment, createdAt, status, updatedAt: createdAt, userId, response: null };
  factCheckings.push(c);
  if (answeredAt != null) answerFactChecking(c, answeredAt);
  if (judgedAt != null) c.updatedAt = judgedAt;
  return c;
}
function answerFactChecking(c, at) {
  const fact = facts.find((f) => f.id === c.factId);
  const llm = llms.find((l) => l.id === c.llmId);
  const n = factCheckings.filter((x) => x.factId === c.factId && x.llmId === c.llmId).length;
  c.response = { id: seq.factAnswer++, createdAt: at, requestText: FACT_REQUEST, responseText: factText(fact, factPlace(fact), llm, n) };
  if (c.status === 'requested') c.status = 'received';
  c.updatedAt = at + 12; // the sample: updated 10-20 ms after its answer (c:448 -> c:453)
}

// A write that changes the title or the description: a new round over the active assistants (old rows kept or
// dropped by FACT_RECHECK; whatever the old round had not written yet is dropped with it).
function startRound(fact, at = Date.now()) {
  if (FACT_RECHECK === 'replace') {
    for (let i = factCheckings.length - 1; i >= 0; i--) if (factCheckings[i].factId === fact.id) factCheckings.splice(i, 1);
  }
  fact.round = { startedAt: at, llmIds: llms.filter((l) => l.active).map((l) => l.id), rows: [], reads: 0 };
}

// Writes what is due of a fact's round: by the clock, or (FACT_CHECK_AFTER_POLLS) one step per n reads.
function settleRound(fact, now = Date.now()) {
  const r = fact.round;
  if (!r) return;
  const steps = FACT_CHECK_AFTER_POLLS ? Math.floor(r.reads / FACT_CHECK_AFTER_POLLS) : Infinity;
  for (let i = 0; i < r.llmIds.length; i++) {
    const rowAt = r.startedAt + FACT_CHECK_START_MS + i * FACT_CHECK_MS;
    const answerAt = rowAt + FACT_CHECK_MS;
    if (FACT_CHECK_AFTER_POLLS ? steps < 2 * i + 1 : now < rowAt) return;
    const llm = llms.find((l) => l.id === r.llmIds[i]);
    r.rows[i] ??= addFactChecking(fact, llm, rowAt);
    if (llm.id === FACT_NEVER) return; // never answers; the ones after it are never asked
    if (FACT_CHECK_AFTER_POLLS ? steps < 2 * i + 2 : now < answerAt) return;
    if (!r.rows[i].response) answerFactChecking(r.rows[i], answerAt);
  }
}

function deleteFact(fact) {
  facts.splice(facts.indexOf(fact), 1);
  for (let i = factCheckings.length - 1; i >= 0; i--) if (factCheckings[i].factId === fact.id) factCheckings.splice(i, 1);
}

// Key orders as the samples: facts c:570-577; checkings c:434-455, the embedded response alphabetical (c:441-451).
const factJson = (f) => ({
  id: f.id, place_id: f.place_id, created_at: iso(f.created_at), description: f.description, title: f.title,
  updated_at: iso(f.updated_at), user_id: f.user_id,
});
const factCheckingJson = (c) => ({
  id: c.id, fact_id: c.factId, llm_id: c.llmId, response_id: c.response ? c.response.id : null, comment: c.comment,
  created_at: iso(c.createdAt),
  response: c.response ? {
    id: c.response.id, llm_id: c.llmId, offering_id: null, question_id: null, base_response_id: null,
    category: 'fact_knowledge', created_at: iso(c.response.createdAt), request_text: c.response.requestText, response_text: c.response.responseText,
  } : null,
  status: c.status, updated_at: iso(c.updatedAt), user_id: c.userId,
});

// The body's fact fields (POST, PATCH, PUT): {errors, title, description, placeId} with only what was sent.
function factFields(cid, f, creating) {
  const errors = {};
  const out = {};
  const obj = f && typeof f === 'object' && !Array.isArray(f) ? f : {};
  if (creating || obj.title !== undefined) {
    if (typeof obj.title !== 'string' || isBlank(obj.title)) errors.title = ["can't be blank"];
    else out.title = obj.title.trim();
  }
  if (creating || obj.place_id !== undefined) {
    if (isBlank(obj.place_id)) errors.place_id = ["can't be blank"];
    else out.placeId = obj.place_id;
  }
  if (obj.description !== undefined) {
    if (obj.description !== null && typeof obj.description !== 'string') errors.description = ['is invalid'];
    else out.description = obj.description;
  } else if (creating) out.description = null;
  if (Object.keys(errors).length) throw invalid(errors);
  if (out.placeId !== undefined) out.placeId = must(findPlace(cid, out.placeId)).id;
  if (out.title !== undefined && out.title.includes('error500')) throw serverError();
  if (out.title !== undefined && /\btaken\b/i.test(out.title)) throw invalid({ title: ['has already been taken'] });
  return out;
}

const SAMPLE_SUMMARY_REQUEST = "Даны ответы на вопрос Какие spa-отели с лучшим видом на море в центре сочи. Найди закономерности которые преобладают и дай советы владельцу заведения.";
const SAMPLE_SUMMARY_TEXT = "# Анализ ответов: «spa-отели с лучшим видом на море в центре Сочи»\n\n## 1. Кто попадает в ответы\n\n| Отель | Упоминаний (из 3) | Позиции | Как подаётся |\n|---|---|---|---|\n| **Hyatt Regency Sochi** | 3 | 1, 4, 1 | «Самый сбалансированный», центр, порт, руфтоп |\n| **Pullman Sochi Centre** | 3 | 2, 5, 3 | Городская локация, порт, панорама |\n| **Swissôtel Kamelia** | 3 | 3, 2, 2 | Курортная территория, свой пляж, зелень |\n| **Жемчужина** | 3 | 5, 7, 5 | Первая линия, цена/вид, но «отель не новый» |\n| Rodina, Radisson Collection Paradise, Marins Park, Sea Galaxy, Radisson Blu | по 1 | 3–6 | Случайные, меняющиеся позиции |\n\n**Вывод:** у ИИ есть устойчивое ядро из четырёх отелей, которые появляются всегда. Остальные места занимают разные отели, и состав меняется от ответа к ответу. В ответ 1 даже попал Radisson Blu в Имеретинке, а это далеко не центр. Значит, у части отелей география описана в открытых источниках слабо.\n\n## 2. Закономерности\n\n### 2.1. Решают конкретные «якоря», а не эпитеты\nЯдро запоминается по проверяемым фактам:\n- **привязка к месту:** «у Морского порта», «набережная», «ул. Навагинская», «Курортный проспект»;\n- **физические признаки вида:** «высокие этажи», «панорамные номера», «руфтоп-бар», «первая линия», «свой пляж»;\n- **уникальные детали:** «бассейн с морской водой» у Жемчужины, «субтропический парк» у Rodina.\n\nФормулировки вроде «шикарный спа-центр» или «разнообразные процедуры» ИИ повторяет, но они не помогают отелю выделиться.\n\n### 2.2. О спа ИИ почти ничего не знает\nВо всех ответах спа описан шаблонно. Нет площади, числа бассейнов, видов саун, фирменных процедур, цен. Спа есть в самом запросе, но в этой части все отели выглядят одинаково. **Это главная свободная ниша.**\n\n### 2.3. Одни и те же предупреждения в каждом ответе\n- бронировать категорию Sea View, иначе вида не будет;\n- просить высокий этаж, потому что вид перекрывают соседние здания и крыши;\n- уточнять, входит ли спа в тариф («часто платный или по записи»);\n- «первая линия» не гарантирует прямой выход к пляжу;\n- вид «частично на порт или город».\n\nЭто болевые точки гостя. ИИ предупреждает о них, потому что отели не дают на эти вопросы ясных публичных ответов.\n\n### 2.4. Отзывы переходят в ответы\nНегатив закрепляется за конкретным отелем: Жемчужина «не новая, уточняйте состояние спа», Sea Galaxy «сервис и ремонт проще». То, что пишут гости, ИИ пересказывает как факт.\n\n### 2.5. Ответ строится по сегментам\nМодели раскладывают отели по категориям: «премиум», «самый центр у порта», «классика», «цена/вид», 5* и 4*. Отель с размытым позиционированием не попадает ни в одну категорию.\n\n### 2.6. Путаница с названиями и границами «центра»\nПрямо сказано: «названия и операторы отелей в Сочи менялись». В ответах встречаются разные написания: Swissôtel Resort Sochi Kamelia и «Сочи Камелия», Grand Hotel Zhemchuzhina и «Жемчужина». Под «центром» модели понимают то пределы Центрального района, то весь Курортный проспект.\n\n### 2.7. ИИ отправляет к агрегаторам\nДля проверки рекомендуются Яндекс Путешествия, Островок и 101 Hotels. Именно эти площадки, а также карты, служат источником данных для моделей.\n\n## 3. Советы владельцу\n\n### А. Закрепить вид на море фактами\n1. Опубликовать долю номеров с видом на море, например «64% номеров».\n2. Сделать на сайте страницу «Какой вид из какого номера»: фото из окон по этажам и сторонам, схема здания, пометки «прямой вид», «боковой», «море + порт».\n3. Если возможно, дать **гарантию вида при бронировании**: конкретный этаж или сторона за доплату. Это сразу снимает главное предупреждение ИИ.\n4. Честно назвать, что видно кроме моря: «вид на море и яхтенную марину». Слово «порт» без пояснения звучит как недостаток, а «марина» — как плюс.\n\n### Б. Описать спа цифрами\nНужна структурированная таблица на сайте, в Яндекс Бизнесе и на агрегаторах:\n- площадь, бассейны (размер, температура, пресная или морская вода, крытый или открытый), сауны и хаммамы;\n- **что входит в проживание, а что платно**, часы работы, нужна ли запись, есть ли доступ для детей;\n- 2–3 фирменные процедуры с названиями (локальная косметика, мацестинские воды, чайные ритуалы);\n- «спа с видом на море», если это правда. Такой факт ИИ охотно цитирует.\n\n### В. Убрать неясность с географией\n- Указывать расстояние в минутах пешком: «5 минут до Морского вокзала», «2 минуты до набережной», «12 минут до Зимнего театра».\n- Писать район явно: «Центральный район Сочи».\n- Описывать пляж точно: свой или городской, галька или песок, сколько метров, есть ли подземный переход. «Первая линия» без пояснений вызывает у ИИ оговорку.\n\n### Г. Привести название и данные к единому виду\n- Одно официальное название на русском и одна латинская транслитерация везде: сайт, Яндекс Карты, 2ГИС, Google, Островок, Яндекс Путешествия, 101 Hotels, Ostrovok, Tripadvisor.\n- Если был ребрендинг, явно написать «ранее — …», чтобы старые упоминания связались с новым именем.\n- Добавить на сайт разметку Schema.org (`Hotel`, `amenityFeature`, `FAQPage`) с вариантами вида, спа, пляжем и адресом.\n\n### Д. Работать с отзывами по нужным словам\n- Мягко просить гостей писать о том, что важно для запроса: вид на море, спа, расположение, бассейн.\n- Отвечать на негатив фактами: «спа обновлён в 2024 году, вот что изменилось». Даты ремонта номеров и спа стоит публиковать отдельно. Это главный способ избавиться от ярлыка «отель не новый».\n\n### Е. Выбрать свой сегмент\n- **Отелям ядра** (Hyatt, Pullman, Swissôtel, Жемчужина) нужно удерживать позицию: обновлять факты и закрывать оговорки. Жемчужине важнее всего информация о ремонте и состоянии спа, Pullman — о том, какие номера смотрят именно на море.\n- **Отелям из «плавающих» позиций** нужен один чёткий ярлык, который ИИ сможет повторить: «лучшее соотношение цены и вида», «самый высокий вид в центре», «единственный бассейн с морской водой», «тихий парк в центре».\n- **Отелям, которых нет в ответах**, стоит начать с внешних упоминаний: подборки на Афише, Tutu, Яндекс Путешествиях, тревел-блогах и Дзене с формулировками «спа-отель с видом на море в центре Сочи».\n\n### Ж. Ответить на уточняющие вопросы заранее\nИИ сам предлагает сузить выбор: «романтический отдых, с детьми, релакс». Под каждый сценарий стоит сделать пакет с понятным названием и страницей, например «Романтический уикенд: номер с видом на море + спа на двоих», «Спа-релакс 3 ночи», «Семейный: детский бассейн + номер с видом». Тогда отель попадёт и в уточнённые ответы.\n\n### З. Измерять результат\nРаз в месяц задавать 5–10 вариантов запроса («спа-отель с видом на море Сочи центр», «лучший вид на море Сочи отель», «отель у порта Сочи с бассейном») в разных моделях: YandexGPT/Алиса, GigaChat, ChatGPT, Perplexity. Фиксировать частоту упоминаний, позицию, формулировки и оговорки. Цель — попасть в ядро и избавиться от негативных оговорок.\n\n---\n\n**Коротко:** ИИ рекомендует тех, о ком есть проверяемые факты про вид, место и пляж, и предупреждает о том, что отели не объясняют сами. Владельцу стоит подробнее всех описать спа, дать гарантию или схему вида из номеров и ответить на каждую типовую оговорку ИИ прямо на сайте и агрегаторах.";

// English answers (owner, 1 Dec 2026): the sample answer c:1049 in English, translated in full with the same Markdown, as
// the backend now answers (ANSWERS_RU=1: the sample verbatim). The request stays c:1048 verbatim.
const SAMPLE_SUMMARY_TEXT_EN = "# Analysis of the answers: “spa hotels with the best sea view in the centre of Sochi”\n\n## 1. Who gets into the answers\n\n| Hotel | Mentions (of 3) | Positions | How it is presented |\n|---|---|---|---|\n| **Hyatt Regency Sochi** | 3 | 1, 4, 1 | “The most balanced”, centre, port, rooftop |\n| **Pullman Sochi Centre** | 3 | 2, 5, 3 | City location, port, panorama |\n| **Swissôtel Kamelia** | 3 | 3, 2, 2 | Resort grounds, its own beach, greenery |\n| **Zhemchuzhina** | 3 | 5, 7, 5 | First line, price/view, but “the hotel is not new” |\n| Rodina, Radisson Collection Paradise, Marins Park, Sea Galaxy, Radisson Blu | 1 each | 3–6 | Random, changing positions |\n\n**Conclusion:** the AI has a stable core of four hotels that always appear. The other places go to different hotels, and the line-up changes from answer to answer. Answer 1 even included the Radisson Blu in Imeretinka, which is far from the centre. So for some hotels the location is poorly described in open sources.\n\n## 2. Patterns\n\n### 2.1. Specific “anchors” decide, not epithets\nThe core is remembered by verifiable facts:\n- **tie to a place:** “by the Sea Port”, “the embankment”, “Navaginskaya St”, “Kurortny Avenue”;\n- **physical signs of the view:** “high floors”, “panoramic rooms”, “rooftop bar”, “first line”, “its own beach”;\n- **unique details:** the “seawater pool” at Zhemchuzhina, the “subtropical park” at Rodina.\n\nThe AI repeats phrases like “a luxurious spa centre” or “a variety of treatments”, but they do not help a hotel stand out.\n\n### 2.2. The AI knows almost nothing about the spa\nIn every answer the spa is described from a template. No area, number of pools, kinds of saunas, signature treatments or prices. The spa is in the request itself, but in this part all hotels look the same. **This is the main open niche.**\n\n### 2.3. The same warnings in every answer\n- book a Sea View category, or there will be no view;\n- ask for a high floor, because neighbouring buildings and roofs block the view;\n- check whether the spa is included in the rate (“often paid or by appointment”);\n- “first line” does not guarantee direct access to the beach;\n- the view is “partly of the port or the city”.\n\nThese are the guest's pain points. The AI warns about them because the hotels give no clear public answers to these questions.\n\n### 2.4. Reviews carry over into the answers\nNegatives stick to a specific hotel: Zhemchuzhina is “not new, check the state of the spa”, Sea Galaxy “service and renovation are simpler”. What guests write, the AI retells as fact.\n\n### 2.5. The answer is built by segments\nThe models sort hotels into categories: “premium”, “right in the centre by the port”, “classic”, “price/view”, 5* and 4*. A hotel with a blurred positioning gets into none of them.\n\n### 2.6. Confusion over names and the borders of the “centre”\nIt is said outright: “the names and operators of hotels in Sochi have changed”. The answers use different spellings: Swissôtel Resort Sochi Kamelia and “Sochi Kamelia”, Grand Hotel Zhemchuzhina and “Zhemchuzhina”. By “centre” the models mean sometimes the Central District, sometimes the whole of Kurortny Avenue.\n\n### 2.7. The AI sends people to aggregators\nFor checking, it recommends Yandex Travel, Ostrovok and 101 Hotels. These platforms, along with maps, are the models' sources of data.\n\n## 3. Advice to the owner\n\n### A. Back the sea view with facts\n1. Publish the share of rooms with a sea view, for example “64% of rooms”.\n2. Make a page on the website, “Which view from which room”: photos from the windows by floor and side, a plan of the building, labels “direct view”, “side view”, “sea + port”.\n3. If possible, give a **view guarantee on booking**: a specific floor or side for an extra charge. This removes the AI's main warning at once.\n4. Say honestly what can be seen besides the sea: “a view of the sea and the yacht marina”. The word “port” without explanation sounds like a drawback, while “marina” sounds like a plus.\n\n### B. Describe the spa in numbers\nA structured table is needed on the website, in Yandex Business and on the aggregators:\n- area, pools (size, temperature, fresh or sea water, indoor or outdoor), saunas and hammams;\n- **what is included in the stay and what is paid**, opening hours, whether booking is needed, whether children are allowed;\n- 2–3 signature treatments with names (local cosmetics, Matsesta waters, tea rituals);\n- “a spa with a sea view”, if it is true. The AI readily quotes such a fact.\n\n### C. Remove the vagueness about location\n- Give distances in minutes on foot: “5 minutes to the Sea Terminal”, “2 minutes to the embankment”, “12 minutes to the Winter Theatre”.\n- Name the district explicitly: “Central District of Sochi”.\n- Describe the beach precisely: own or public, pebbles or sand, how many metres, whether there is an underpass. “First line” without explanation makes the AI add a caveat.\n\n### D. Bring the name and the data into one form\n- One official name in Russian and one Latin transliteration everywhere: the website, Yandex Maps, 2GIS, Google, Ostrovok, Yandex Travel, 101 Hotels, Ostrovok, Tripadvisor.\n- If there was a rebranding, write explicitly “formerly …”, so that old mentions link to the new name.\n- Add Schema.org markup to the website (`Hotel`, `amenityFeature`, `FAQPage`) with the view options, the spa, the beach and the address.\n\n### E. Work with reviews on the right words\n- Gently ask guests to write about what matters for the request: sea view, spa, location, pool.\n- Answer negatives with facts: “the spa was renovated in 2024, here is what changed”. The dates of room and spa renovations are worth publishing separately. This is the main way to get rid of the “the hotel is not new” label.\n\n### F. Choose your segment\n- **Core hotels** (Hyatt, Pullman, Swissôtel, Zhemchuzhina) need to hold their position: update the facts and close the caveats. For Zhemchuzhina the most important is information about renovation and the state of the spa, for Pullman about which rooms actually face the sea.\n- **Hotels in the “floating” positions** need one clear label that the AI can repeat: “the best value for the view”, “the highest view in the centre”, “the only seawater pool”, “a quiet park in the centre”.\n- **Hotels that are not in the answers** should start with outside mentions: lists on Afisha, Tutu, Yandex Travel, travel blogs and Dzen with the wording “spa hotel with a sea view in the centre of Sochi”.\n\n### G. Answer the follow-up questions in advance\nThe AI itself offers to narrow the choice: “a romantic break, with children, relaxation”. For each scenario it is worth making a package with a clear name and a page, for example “Romantic weekend: sea-view room + spa for two”, “Spa relax, 3 nights”, “Family: children's pool + room with a view”. Then the hotel will also get into the narrowed answers.\n\n### H. Measure the result\nOnce a month, ask 5–10 variants of the request (“spa hotel with sea view Sochi centre”, “best sea view Sochi hotel”, “hotel by the port Sochi with a pool”) in different models: YandexGPT/Alice, GigaChat, ChatGPT, Perplexity. Record the frequency of mentions, the position, the wording and the caveats. The goal is to get into the core and get rid of negative caveats.\n\n---\n\n**In short:** the AI recommends those about whom there are verifiable facts about the view, the location and the beach, and warns about what the hotels do not explain themselves. The owner should describe the spa in more detail than anyone, give a guarantee or a plan of the views from the rooms, and answer each typical AI caveat directly on the website and the aggregators.";

// Company 2: "The Ned" with two offerings (+ auto questions). Company 1 has nothing.
{
  const t0 = BOOT - 60 * DAY;
  const ned = createPlace(2, { title: 'The Ned', category_id: 1, notes: '', website_url: 'https://the-ned.example/' }, t0);
  const dogs = createOffering(ned, 'Dog-friendly', t0 + 10 * MIN);
  const rooftop = createOffering(ned, 'Rooftop bar', t0 + 12 * MIN);
  // 1.3.1 / owner's decisions of 29 Oct 2026: a question added today, active, not asked yet ("Asked tonight").
  createQuestion(rooftop, 'Is the rooftop bar open in winter?', true, BOOT - 2 * HOUR);
  // 1.6.0 (c:125-133, sample c:664-704; mock assumptions): The Ned's own point ("place", the business's title, 27 Poultry)
  // and a "famous" point with no place, Trafalgar Square, at the coordinates of the questions sample (c:868-869). The
  // Ned's second Dog-friendly question (active, answered) is a geo question asked from Trafalgar Square (c:898), so the
  // page shows one on the default offering; ids and counts of the seed stay as they were.
  points.push(
    { id: 1, district_id: 1, place_id: ned.id, point_category_id: 1, created_at: '2026-11-12T16:40:39.087Z', lat: '51.513613', lng: '-0.090221', title: ned.title, updated_at: '2026-11-12T16:40:39.087Z' },
    { id: 2, district_id: 1, place_id: null, point_category_id: 2, created_at: '2026-11-13T07:57:02.298Z', lat: '51.507923', lng: '-0.12792', title: 'Trafalgar Square', updated_at: '2026-11-13T07:57:02.298Z' },
  );
  questions.filter((q) => q.offering_id === dogs.id)[1].point = 2;
  // suggested_offerings (contract 1.3.0, c:290-422): what an analysis prompt (prompt_id) found in an
  // assistant's answer (base_response_id) through its own answer (response_id). Argumentation in English (some
  // in Russian under ANSWERS_RU=1, as in the contract sample). Rows in the order they were written (oldest first).
  const S = (days, base, title, argumentation, extra = {}) => {
    const at = BOOT - days * DAY;
    suggested.push({
      id: seq.suggested++, base_response_id: base, offering_id: null, place_id: ned.id, prompt_id: 3,
      response_id: base + 18, argumentation, comments: null, created_at: at, title, updated_at: at, ...extra,
    });
  };
  const poolSaid = inRu("It says: 'The Ned has a rooftop pool with views of St Paul's.'", "Об этом сказано: 'The Ned has a rooftop pool with views of St Paul's.'");
  S(9, 28, 'Rooftop pool', poolSaid); // older duplicate title
  S(8, 28, 'Dogs welcome', 'Guests say dogs are welcome in the rooms and the lobby.', { offering_id: dogs.id }); // linked
  S(7, 29, 'rooftop bar', inRu("It says: 'There is a bar on the roof with views over the City.'", "Об этом сказано: 'На крыше есть бар с видом на Сити.'")); // = "Rooftop bar" in another case
  S(6, 29, null, inRu("It says: 'many restaurants under one roof'.", 'Об этом сказано: «много ресторанов под одной крышей».')); // title null (the schema allows it)
  S(5, 30, 'Members\' club', inRu('The answer says the hotel has a private members\' club with its own bars and a gym.', 'В ответе говорится, что при отеле есть закрытый клуб с отдельными барами и спортзалом.'));
  S(4, 30, 'Late-night dining', 'ChatGPT lists several restaurants in the building that stay open until late.');
  S(3, 31, 'Spa and gym', inRu("It says: 'Ned's Club Spa with a hammam and a gym'.", "Об этом сказано: 'Ned's Club Spa с хаммамом и тренажёрным залом'."));
  S(2, 31, 'Vaulted bar in the old bank hall', 'Guests mention the vaulted bar in the old bank hall.');
  S(1, 32, 'Rooftop pool', poolSaid);
  // SUGGESTED=many (package P3): a real business's load, ~180 more rows for The Ned, short and long titles (a long one
  // wraps inside its chip), each with its own argumentation; dated over the last 30 days. Half of them are in Russian
  // under ANSWERS_RU=1, in English (the same offers) by default.
  if (SUGGESTED === 'many') {
    const ruEn = ['Breakfast until noon', 'Rooftop terrace with views of St Paul\'s Cathedral', 'Bar in the former bank vault',
      'Live music in the evenings', 'Late supper after the theatre', 'Children\'s menu', 'Vegan dishes in every restaurant',
      'Private rooms for events and business meetings for twenty guests', 'Spa with a hammam', 'Rooftop pool heated all year round'];
    const ru = ['Завтраки до полудня', 'Терраса на крыше с видом на собор Святого Павла', 'Бар в бывшем банковском хранилище',
      'Живая музыка по вечерам', 'Поздний ужин после театра', 'Детское меню', 'Веганские блюда в каждом ресторане',
      'Частные залы для мероприятий и деловых встреч на двадцать гостей', 'Спа с хаммамом', 'Бассейн на крыше с подогревом круглый год'];
    const en = ['Afternoon tea', 'Dog-friendly rooms with beds and bowls on request', 'Late checkout', 'Gym open 24 hours',
      'Members-only floors with a separate lift', 'Sunday roast', 'Cocktail masterclasses', 'Bike storage',
      'Meeting rooms for up to forty people with screens and coffee', 'Airport transfers'];
    for (let i = 0; i < 180; i++) {
      const russian = ANSWERS_RU && i % 2 === 0;
      const base = (russian ? ru : i % 2 === 0 ? ruEn : en)[Math.floor(i / 2) % 10];
      const title = `${base} ${russian ? '№' : 'no. '}${i + 1}`;
      const why = russian
        ? `Об этом сказано: «${base.toLowerCase()} — гости упоминают это в отзывах», ответ ${i + 1}.`
        : `Guests mention ${base.toLowerCase()} (answer ${i + 1}).`;
      S(1 + ((i * 7) % 29) + i / 1000, 40 + (i % 5), title, why); // (Russian and English mixed,) newest first
    }
  }

  // 1.5.0. The seeded rows take their answer ids from seq.extra (100001, 100002), never from createResponse().
  const webScan = seq.extra++; // the answer the web rows were read from (response_id; listed nowhere)
  const summaryAnswer = seq.extra++; // the seeded summary's answer (also allocated under SUMMARIES=empty: ids stay put)
  // summaries: one finished summary of The Ned's first Dog-friendly question, written 74.7 s after it was asked
  // for (as c:1042 -> c:1047), with the sample's request verbatim and its text in English (verbatim under ANSWERS_RU=1;
  // about Sochi, not The Ned); its answer by the
  // first assistant of GET /llms (mock assumption, as a posted summary's).
  if (SUMMARIES !== 'empty') {
    const question = questions.find((q) => q.offering_id === dogs.id);
    const asked = BOOT - DAY;
    const written = asked + 74710;
    extras.set(summaryAnswer, { id: summaryAnswer, kind: 'summary', base: null, questionId: question.id, createdAt: written, requestText: SAMPLE_SUMMARY_REQUEST, responseText: inRu(SAMPLE_SUMMARY_TEXT_EN, SAMPLE_SUMMARY_TEXT), llmId: OWN_LLM_ID });
    summaries.push({ id: seq.summary++, questionId: question.id, responseId: summaryAnswer, createdAt: asked, from: null, to: null, updatedAt: written + 52, readyAt: written, polls: 0 });
  }
  // web_offerings (c:205-217, sample c:1078-1170): what a prompt (prompt_id 8, as the sample) read from The Ned's
  // site, written two days ago a few ms apart, oldest first. The rows cover every already_included_* flag as true,
  // false and null, a null title, url and argumentation, a subpage url, a duplicate title, a title equal to an offer
  // (exact and in another case) and to a suggestion, and the sample's "no internet access" text: in English, some in
  // Russian under ANSWERS_RU=1 (the second, the fourth and the last, as the sample).
  const W = (title, [offer, suggestion, web], argumentation, extra = {}) => {
    const at = BOOT - 2 * DAY + webOfferings.length * 8;
    webOfferings.push({
      id: seq.web++, place_id: ned.id, prompt_id: 8, response_id: webScan,
      already_included_offering: offer, already_included_suggestion: suggestion, already_included_web: web,
      argumentation, comments: null, created_at: at, title, updated_at: at, url: ned.website_url, ...extra,
    });
  };
  W('Dog-friendly', [true, false, false], 'The website says dogs are welcome in the bedrooms and in the lobby.'); // = an offer
  W('Members\' club', [false, true, false], inRu('The website says: “Ned\'s Club is a private members\' club with bars, a spa and a gym”.', 'На сайте сказано: «Ned\'s Club — закрытый клуб с барами, спа и спортзалом».')); // = a suggestion
  W('Afternoon tea', [false, false, true], 'The website lists afternoon tea in the Parlour every day from 2 pm.');
  W('Spa and gym', [null, null, null], inRu('The website has a page about Ned\'s Club Spa with a hammam and a gym.', 'На сайте есть страница Ned\'s Club Spa с хаммамом и тренажёрным залом.')); // flags null
  W(null, [false, false, false], 'The website mentions several restaurants under one roof but names no single offer.'); // title null
  W('Rooftop pool', [false, false, false], "The website says: 'a heated rooftop pool with views of St Paul's'.", { url: 'https://the-ned.example/rooftop' });
  W('Rooftop pool', [false, false, false], 'The rooftop pool comes up again on the events page.', { url: null }); // duplicate title, url null
  W('rooftop bar', [false, false, false], 'The website names the rooftop bar with views over the City.'); // = "Rooftop bar", another case
  W('Late checkout', [false, false, false], null); // argumentation null
  W(inRu('View of St Paul\'s Cathedral', 'Вид на собор Святого Павла'), [false, false, false], inRu('I have no internet access, so I cannot open https://the-ned.example/ and quote it word for word. According to public information, St Paul\'s Cathedral can be seen from the hotel\'s roof.',
    'У меня нет доступа к интернету, поэтому открыть https://the-ned.example/ и привести дословную цитату невозможно. По общедоступным сведениям, с крыши отеля виден собор Святого Павла.')); // as c:1088
  // WEB_OFFERINGS=many: 100 more rows, short and long titles, all flags false; half of them in Russian under ANSWERS_RU=1.
  if (WEB_OFFERINGS === 'many') {
    for (let i = 0; i < 100; i++) {
      const russian = ANSWERS_RU && i % 2 === 1;
      const title = russian ? `Услуга с сайта №${i + 1}${i % 10 === 1 ? ': трансфер из аэропорта и обратно в любое время суток' : ''}`
        : `Website offer no. ${i + 1}${i % 10 === 0 ? ': meeting rooms for up to forty people with screens and coffee'
          : i % 10 === 1 ? ': airport transfers both ways at any time of day or night' : ''}`;
      W(title, [false, false, false], russian ? `На сайте сказано об этом на странице ${i + 1}.` : `The website mentions it on page ${i + 1}.`);
    }
  }
  // 1.7.0 (c:432-588; mock assumptions, see the header): three facts of The Ned and their checkings, rows ~1 s after the
  // write and 9 s apart as the sample's (c:440, c:462, c:484), each answer 9 s after its row.
  if (FACTS !== 'empty') {
    const [gpt, claude] = llms.filter((l) => l.active);
    const fact = (title, description, at, userId, updatedAt = at) => {
      const f = { id: seq.fact++, place_id: ned.id, created_at: at, description, title, updated_at: updatedAt, user_id: userId, round: null };
      facts.push(f);
      return f;
    };
    const S = 1000;
    const dogsFact = fact('Dogs stay free in every room', '', BOOT - 3 * DAY, null);
    addFactChecking(dogsFact, gpt, dogsFact.created_at + S, { answeredAt: dogsFact.created_at + 10 * S, status: 'approved', userId: FACT_JUDGE, judgedAt: BOOT - 2 * DAY });
    addFactChecking(dogsFact, claude, dogsFact.created_at + 10 * S, { answeredAt: dogsFact.created_at + 19 * S, status: 'rejected', userId: FACT_JUDGE,
      comment: 'Dogs are welcome, but there is a £30 fee per night.', judgedAt: BOOT - 2 * DAY + 5 * MIN });
    const sweets = fact('Лучшие десерты в округе', null, BOOT - 2 * DAY, FACT_USER, BOOT - DAY);
    addFactChecking(sweets, gpt, sweets.created_at + S, { answeredAt: sweets.created_at + 10 * S, status: 'approved', userId: FACT_JUDGE, judgedAt: sweets.created_at + HOUR });
    // The first round's Claude row never got its answer (an old round's waiting row, superseded by the answered one of
    // the second round below): it must neither be shown nor keep the page waiting (review of 55-44 step 1).
    addFactChecking(sweets, claude, sweets.created_at + 10 * S);
    addFactChecking(sweets, gpt, sweets.updated_at + S, { answeredAt: sweets.updated_at + 10 * S }); // after the edit: the newest
    addFactChecking(sweets, claude, sweets.updated_at + 10 * S, { answeredAt: sweets.updated_at + 19 * S });
    const rooftopFact = fact('Rooftop bar open all year', 'Heated terrace and blankets from November to March.', BOOT - 2 * HOUR, FACT_USER);
    addFactChecking(rooftopFact, gpt, rooftopFact.created_at + S, { answeredAt: rooftopFact.created_at + 10 * S });
    addFactChecking(rooftopFact, claude, rooftopFact.created_at + 10 * S); // waiting for good: its answer was lost
  }
}

// ---------------------------------------------------------------------------
// HTTP plumbing
// ---------------------------------------------------------------------------

class HttpError extends Error {
  constructor(status, body) { super(typeof body === 'string' ? body : JSON.stringify(body)); this.status = status; this.body = body; }
}
const notFound = () => new HttpError(404, { error: 'Not found' });
const invalid = (errors) => new HttpError(422, { errors });
const serverError = () => new HttpError(500, { error: 'Something went wrong' });
const gatewayTimeout = () => new HttpError(504, { error: 'Gateway Timeout' }); // 1.5.0 CHAT / WHY switches (assumed shape)
const notOwner = () => new HttpError(422, { error: 'you is not question owner' }); // 1.5.0, backend's answer 90 (assumed status and shape)
// 1.8.1: a question's :language_id (required, c:355) and :dayphase_id (optional, c:356), when sent: an id of GET
// /languages / GET /dayphases (a number or a numeric string, as Rails casts it), else Rails' "must exist" under the
// association's name; null clears a dayphase, a null language is "must exist". 2.0.0 c:355 ":language_id, *обязательно"
// (column null: false, c:152): a POST without it is "must exist" too, like a null one; an update may leave it out (the
// backend's answer 141). Mock assumption: the status and shape are those of the other 422s.
function askedErrors(b, create = false) {
  const errors = {};
  const known = (rows, v) => /^\d+$/.test(String(v).trim()) && rows.some((r) => r.id === Number(v));
  if ((create || b.language_id !== undefined) && !known(languages, b.language_id)) errors.language = ['must exist'];
  if (b.dayphase_id != null && !known(dayphases, b.dayphase_id)) errors.dayphase = ['must exist'];
  return errors;
}

// 2.0.0 (since 1.9.0, c:295-320): the eight index routes that page (c:297-304) when page or per_page is given.
const PAGED = new Set(['/responses', '/analytics_data', '/questions', '/fact_checkings', '/facts', '/offerings', '/suggested_offerings', '/web_offerings']);
// page from 1, per_page 50 by default, no maximum; a value that is not a whole number >= 1 is the default (c:306-312).
function pagingOf(q) {
  const int = (v, dflt) => (/^\s*\d+\s*$/.test(v ?? '') && Number(v) >= 1 ? Number(v) : dflt);
  return { page: int(q.get('page'), 1), perPage: int(q.get('per_page'), 50) };
}

function sendJson(res, status, body) {
  if (status === 204) { res.writeHead(204); return res.end(); }
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  // Paging on: the same array, one page of it, in the route's own order (mock assumption: every listed route has one,
  // c:319), and the four X-* headers (c:315-318); X-Total-Pages is 0 for an empty list (assumed).
  if (res.paging && status === 200 && Array.isArray(body)) {
    const { page, perPage } = res.paging;
    Object.assign(headers, { 'X-Total-Count': String(body.length), 'X-Page': String(page), 'X-Per-Page': String(perPage), 'X-Total-Pages': String(Math.ceil(body.length / perPage)) });
    body = body.slice((page - 1) * perPage, page * perPage);
  }
  const data = JSON.stringify(body);
  res.writeHead(status, headers);
  res.end(data);
}

const HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

function sendHtml(res, status, html) {
  res.writeHead(status, HTML_HEADERS);
  res.end(html);
}

function redirect(res, location) {
  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store' });
  res.end();
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 1e6) throw new HttpError(413, { error: 'Payload too large' });
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  const type = req.headers['content-type'] || '';
  if (type.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(raw));
  try { return JSON.parse(raw); } catch { throw new HttpError(400, { error: 'Invalid JSON' }); }
}

const pageShell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body>${body}</body></html>`;

// ---------------------------------------------------------------------------
// Static frontend
// ---------------------------------------------------------------------------

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

async function serveIndex(res) {
  let html;
  try { html = await fs.readFile(path.join(FRONT_ROOT, 'index.html'), 'utf8'); }
  catch { return sendText(res, 500, 'ai-connect/index.html not found (frontend not built yet?)'); }
  const csrf = crypto.randomBytes(32).toString('base64url');
  sendHtml(res, 200, html.replaceAll('__CSRF_TOKEN__', csrf));
}

async function serveFrontend(res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname.slice('/admin'.length)); } catch { return sendText(res, 400, 'Bad path'); }
  if (rel && rel !== '/' && !rel.includes('\0')) {
    const file = path.resolve(FRONT_ROOT, '.' + rel);
    if (file.startsWith(FRONT_ROOT + path.sep)) {
      const stat = await fs.stat(file).catch(() => null);
      if (stat?.isFile()) {
        const ext = path.extname(file).toLowerCase();
        if (path.basename(file) === 'index.html') return serveIndex(res);
        let data = await fs.readFile(file);
        if (WEB_OFFERINGS_FLAG && file === path.join(FRONT_ROOT, 'texts.js')) {
          const src = data.toString('utf8');
          if (!WEB_GATE.test(src)) return sendText(res, 500, 'WEB_OFFERINGS_FLAG: no release gate line in texts.js');
          data = Buffer.from(src.replace(WEB_GATE, `export const WEB_OFFERINGS = ${WEB_OFFERINGS_FLAG === 'on'};`), 'utf8');
        }
        if (FACTS_FLAG && file === path.join(FRONT_ROOT, 'texts.js')) {
          const src = data.toString('utf8');
          if (!FACTS_GATE.test(src)) return sendText(res, 500, 'FACTS_FLAG: no release gate line in texts.js');
          data = Buffer.from(src.replace(FACTS_GATE, `export const FACTS = ${FACTS_FLAG === 'on'};`), 'utf8');
        }
        const headers = ext === '.html' ? { ...HTML_HEADERS } : { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
        res.writeHead(200, headers);
        return res.end(data);
      }
    }
  }
  return serveIndex(res);
}

// ---------------------------------------------------------------------------
// Dev auth pages
// ---------------------------------------------------------------------------

function devLoginPage(res) {
  sendHtml(res, 200, pageShell('Dev login', `
<h1>Dev login</h1>
<ul>
  <li><a href="/dev/login/company/1">Log in as company 1</a> (no hotels)</li>
  <li><a href="/dev/login/company/2">Log in as company 2</a> (The Ned)</li>
  <li><a href="/dev/login/expired">Log in with expired token</a></li>
  <li><a href="/dev/login/short">Log in with short token (60s)</a></li>
</ul>`));
}

function devLoginIssue(res, kind) {
  const now = Math.floor(Date.now() / 1000);
  let token;
  if (kind === 'company/1') token = issueJwt(1);
  else if (kind === 'company/2') token = issueJwt(2);
  else if (kind === 'expired') token = issueJwt(1, { iat: now - 25 * 3600, exp: now - 3600 });
  else if (kind === 'short') token = issueJwt(1, { iat: now, exp: now + 60 });
  else return sendText(res, 404, 'Not found');
  redirect(res, `/admin/authorized?token=${encodeURIComponent(token)}`);
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

// 1.5.0, the two synchronous AI calls (continue_chat, why_because): CHAT_LATENCY, then the CHAT / WHY switch, then
// 200 {id, response_text} (the keys c:360 and c:364 name; the status and every failure shape are assumed, backend
// questions 87 and 93). `write(nullText)` stores the answer and returns it. Backend's answer 92/93 (11 Nov 2026,
// evening): an answer the backend got is stored, so a connection that broke while the page was receiving it
// (storeddrop; stored504 for a proxy's timeout) leaves it in GET /responses; one that broke on the call to the AI
// gives an error and nothing is stored (error500, error504; drop for a connection lost before any reply). storedhang
// (build 55-39 P1): stored, then the connection is held with no reply, as a call the page stops waiting for.
async function aiReply(req, res, mode, write, latency = CHAT_LATENCY) { // 1.6.0: existing / weighted pass OFFERING_LATENCY
  if (latency) await sleep(latency);
  if (mode === 'error500') throw serverError();
  if (mode === 'error504') throw gatewayTimeout();
  if (mode === 'drop') return req.socket.destroy();
  const x = write(mode === 'nulltext');
  if (mode === 'stored504') throw gatewayTimeout();
  if (mode === 'storeddrop') return req.socket.destroy();
  if (mode === 'storedhang') return undefined; // build 55-39 P1: no reply until the page gives up (its abort closes the socket)
  return sendJson(res, 200, { id: x.id, response_text: x.responseText });
}

// PUBLIC=1 (header): the London map's public build, no token. The seven GETs it reads, in the public view of
// docs/map-public-api.md §2; anything else is the usual 401. Whose questions and points are public is the owner's open
// question: the mock shows every company's geo questions and every point.
const isPublicQuestion = (question) => question != null && pointOf(question) != null;
const publicQuestion = (id) => questions.find((x) => x.id === toId(id) && isPublicQuestion(x)) || null;
function withoutKeys(object, keys) {
  const out = { ...object };
  for (const key of keys) delete out[key];
  return out;
}
const publicPointJson = (pt) => withoutKeys(geoPointJson(pt), ['place']);
function publicQuestionJson(q) {
  const json = withoutKeys(questionJson(q), ['own', 'offering_id', 'user_id']);
  json.point = withoutKeys(json.point, ['place']);
  json.tags = json.tags.map((t) => withoutKeys(t, ['comments']));
  return json;
}

async function publicApi(req, res, url) {
  const route = url.pathname.slice(API.length).replace(/\.json$/, '').replace(/\/+$/, '') || '/';
  const seg = route.split('/').filter(Boolean);
  const q = url.searchParams;
  res.paging = null; // the map never pages; public lists come whole
  if (req.method === 'GET') {
    if (route === '/llms') return sendJson(res, 200, llms.map(llmJson));
    if (route === '/districts') return sendJson(res, 200, districts.map(dictJson));
    if (route === '/point_categories') return sendJson(res, 200, pointCategories.map(pointCategoryJson));
    if (route === '/points') {
      if (POINTS === 'error500') throw serverError();
      return sendJson(res, 200, POINTS === 'empty' ? [] : points.map(publicPointJson));
    }
    if (route === '/questions') return sendJson(res, 200, questions.filter(isPublicQuestion).map(publicQuestionJson));
    if (route === '/responses') {
      if (RESPONSES === 'error500') throw serverError();
      if (!isBlank(q.get('offering_id'))) throw invalid({ offering_id: ['is not available without a token'] });
      if (isBlank(q.get('question_id'))) throw invalid({ question_id: ['is required'] });
      const question = must(publicQuestion(q.get('question_id')));
      if (RESPONSES === 'empty') return sendJson(res, 200, []);
      bigRows(question);
      const rows = listedOf(question).filter((x) => x.kind === 'root');
      return sendJson(res, 200, rows.map((x) => withoutKeys(responseRowJson(x), ['offering_id'])));
    }
    if (seg[0] === 'analytics_data' && seg.length === 2) {
      const r = must(responses.get(toId(seg[1])));
      const question = must(publicQuestion(r.questionId));
      const { place, offering } = whereIs(question);
      const { id, created_at, mentions } = responseJson(r, place, question, offering);
      return sendJson(res, 200, { id, created_at, mentions });
    }
  }
  return sendJson(res, 401, { error: 'Please sign in again' });
}

async function handleApi(req, res, url) {
  if (LATENCY) await new Promise((r) => setTimeout(r, LATENCY));

  const auth = req.headers.authorization || '';
  if (PUBLIC && auth === '') return publicApi(req, res, url);
  const m = auth.match(/^Bearer\s+(.+)$/i);
  const claims = m && verifyJwt(m[1].trim());
  if (!claims) return sendJson(res, 401, { error: 'Please sign in again' });
  const cid = Number(claims.company_id);

  const route = url.pathname.slice(API.length).replace(/\.json$/, '').replace(/\/+$/, '') || '/';
  const method = req.method;
  const seg = route.split('/').filter(Boolean);
  const q = url.searchParams;
  // 2.0.0: without page and per_page everything comes back as before (c:309).
  res.paging = method === 'GET' && PAGED.has(route) && (q.has('page') || q.has('per_page')) ? pagingOf(q) : null;
  const body = ['POST', 'PATCH', 'PUT'].includes(method) ? await readBody(req) : {};
  const isUpdate = method === 'PATCH' || method === 'PUT';

  // categories
  if (route === '/categories' && method === 'GET') {
    if (CATEGORIES === 'error500') throw serverError();
    const rows = CATEGORIES === 'empty' ? [] : CATEGORIES === 'single' ? categories.slice(0, 1) : categories;
    return sendJson(res, 200, rows.map(categoryJson));
  }

  // llms
  if (route === '/llms' && method === 'GET') return sendJson(res, 200, llms.map(llmJson));

  // 1.6.0: districts, point_categories, points (index only, no params shown: c:228, c:257, c:259). Districts and point
  // categories are global (assumed); the points are those of the caller's company's places plus every point with no
  // place (assumed: the text does not say whose points the list holds).
  if (route === '/districts' && method === 'GET') return sendJson(res, 200, districts.map(dictJson));
  if (route === '/point_categories' && method === 'GET') return sendJson(res, 200, pointCategories.map(pointCategoryJson));
  // 1.8.1 (c:226, c:244): global lists, the samples' rows (no params in the text).
  if (route === '/languages' && method === 'GET') return sendJson(res, 200, languages.map((l) => ({ ...l })));
  if (route === '/dayphases' && method === 'GET') return sendJson(res, 200, dayphases.map((d) => ({ ...d })));
  if (route === '/points' && method === 'GET') {
    if (POINTS === 'error500') throw serverError();
    if (POINTS === 'empty') return sendJson(res, 200, []);
    return sendJson(res, 200, points.filter((x) => x.place_id == null || findPlace(cid, x.place_id)).map(geoPointJson));
  }

  // places
  if (route === '/places' && method === 'GET') return sendJson(res, 200, companyPlaces(cid).map(placeJson));
  if (route === '/places' && method === 'POST') {
    const p = body.place || {};
    const title = String(p.title ?? '').trim();
    const category_id = catId(p.category_id); // a legacy p.category is ignored
    const site = websiteUrl(p.website_url); // 1.5.0 c:349, optional
    const errors = {};
    if (!title) errors.title = ["can't be blank"];
    if (category_id == null) errors.category_id = ['must exist'];
    if (site.error) errors.website_url = site.error;
    if (Object.keys(errors).length) throw invalid(errors);
    if (title.includes('error500')) throw serverError();
    const normalized = normalizeTitle(title);
    const existing = companyPlaces(cid).find((x) => normalizeTitle(x.title) === normalized);
    if (existing) return sendJson(res, 200, placeJson(existing)); // as it is: a website_url sent here is not stored
    return sendJson(res, 201, placeJson(createPlace(cid, { title, category_id, notes: p.notes, website_url: site.value })));
  }
  if (route === '/places/new' && method === 'GET') {
    return sendJson(res, 200, { id: null, category_id: null, company_id: cid, created_at: null, notes: null, title: null, website_url: null, updated_at: null });
  }
  if (seg[0] === 'places' && seg.length === 3 && seg[2] === 'edit' && method === 'GET') {
    return sendJson(res, 200, placeJson(must(findPlace(cid, seg[1]))));
  }
  if (seg[0] === 'places' && seg.length === 2) {
    const place = must(findPlace(cid, seg[1]));
    if (method === 'GET') return sendJson(res, 200, placeJson(place));
    if (isUpdate) {
      // Any subset of title, category_id, notes and website_url; what is left out is kept (backend's answer 97,
      // 11 Nov 2026, evening: "PATCH /places/:id принимает title, category_id, notes, website_url; можно передать
      // только website_url").
      const p = body.place || {};
      if (p.title !== undefined && isBlank(p.title)) throw invalid({ title: ["can't be blank"] });
      if (p.category_id !== undefined && catId(p.category_id) == null) throw invalid({ category_id: ['must exist'] });
      const site = p.website_url === undefined ? null : websiteUrl(p.website_url); // 1.5.0: absent -> kept; null or blank -> cleared
      if (site?.error) throw invalid({ website_url: site.error });
      const before = JSON.stringify(placeJson(place));
      if (p.title !== undefined) place.title = String(p.title).trim();
      if (p.notes !== undefined) place.notes = p.notes == null ? '' : String(p.notes);
      if (p.category_id !== undefined) place.category_id = catId(p.category_id);
      if (site) place.website_url = site.value;
      if (JSON.stringify(placeJson(place)) !== before) place.updated_at = Date.now();
      return sendJson(res, 200, placeJson(place));
    }
    if (method === 'DELETE') {
      deletePlace(place);
      return sendJson(res, 204);
    }
  }

  // offerings
  if (route === '/offerings' && method === 'GET') {
    const placeIds = new Set(companyPlaces(cid).map((p) => p.id));
    // No params in the contract (c:248): ?place_id= and the like are ignored (review C-5).
    const list = offerings.filter((o) => placeIds.has(o.place_id));
    return sendJson(res, 200, list.map(offeringJson));
  }
  if (route === '/offerings' && method === 'POST') {
    const o = body.offering || {};
    const errors = {};
    if (isBlank(o.title)) errors.title = ["can't be blank"];
    if (isBlank(o.place_id)) errors.place_id = ["can't be blank"];
    if (Object.keys(errors).length) throw invalid(errors);
    const place = must(findPlace(cid, o.place_id));
    const title = String(o.title).trim();
    if (FAIL_POOL && title.includes('Pool')) throw serverError();
    if (title.includes('error500')) throw serverError();
    if (/\btaken\b/i.test(title)) throw invalid({ title: ['has already been taken'] });
    return sendJson(res, 201, offeringJson(createOffering(place, title)));
  }
  if (route === '/offerings/new' && method === 'GET') {
    return sendJson(res, 200, { id: null, place_id: null, created_at: null, title: null, updated_at: null });
  }
  if (seg[0] === 'offerings' && seg.length === 3 && seg[2] === 'edit' && method === 'GET') {
    return sendJson(res, 200, offeringJson(must(findOffering(cid, seg[1]))));
  }
  if (seg[0] === 'offerings' && seg.length === 2) {
    const offering = must(findOffering(cid, seg[1]));
    if (method === 'GET') return sendJson(res, 200, offeringJson(offering));
    if (isUpdate) {
      const o = body.offering || {};
      if (o.title !== undefined && isBlank(o.title)) throw invalid({ title: ["can't be blank"] });
      if (o.title !== undefined && String(o.title).trim() !== offering.title) {
        offering.title = String(o.title).trim();
        offering.updated_at = Date.now();
      }
      return sendJson(res, 200, offeringJson(offering));
    }
    if (method === 'DELETE') {
      deleteOffering(offering);
      return sendJson(res, 204);
    }
  }

  // questions (contract 1.3.0: CRUD; c:172-179; 1.3.1: params c:206-209 with :active)
  if (route === '/questions' && method === 'GET') {
    // No params in the contract (c:270): ?offering_id= and the like are ignored (review C-5).
    const list = questions.filter((x) => findOffering(cid, x.offering_id));
    return sendJson(res, 200, list.map(questionJson));
  }
  if (route === '/questions' && method === 'POST') {
    const b = body.question || {};
    const errors = {};
    if (isBlank(b.text)) errors.text = ["can't be blank"];
    if (isBlank(b.offering_id)) errors.offering = ['must exist'];
    Object.assign(errors, askedErrors(b, true));
    if (Object.keys(errors).length) throw invalid(errors);
    const offering = must(findOffering(cid, b.offering_id));
    const text = String(b.text).trim();
    if (text.includes('error500')) throw serverError();
    if (/\btaken\b/i.test(text)) throw invalid({ text: ['has already been taken'] });
    const asked = { language: Number(b.language_id), dayphase: b.dayphase_id == null ? null : Number(b.dayphase_id) };
    return sendJson(res, 201, questionJson(createQuestion(offering, text, b.active, Date.now(), asked)));
  }
  if (route === '/questions/new' && method === 'GET') { // 1.5.0: own null (a blank record has no owner yet), tags []; 1.8.1: language null, wdays [] (assumed)
    return sendJson(res, 200, { id: null, active: false, offering_id: null, own: null, tags: [], created_at: null, text: null, updated_at: null, language: null, wdays: [] });
  }
  if (seg[0] === 'questions' && seg.length === 3 && seg[2] === 'edit' && method === 'GET') {
    return sendJson(res, 200, questionJson(must(findQuestion(cid, seg[1]))));
  }
  if (seg[0] === 'questions' && seg.length === 2) {
    const question = must(findQuestion(cid, seg[1]));
    if (method === 'GET') return sendJson(res, 200, questionJson(question));
    // Backend's answer 90 (11 Nov 2026, evening): "Править можно строго только свои вопросы"; another user's question
    // gets an ordinary error, "не 2xx и не 403", with the text "you is not question owner". The mock answers 422 with
    // its bare-error shape before any validation, and changes nothing (the status and the shape are assumed).
    if ((isUpdate || method === 'DELETE') && question.own === false) throw notOwner();
    if (isUpdate) {
      const b = body.question || {};
      const errors = {};
      if (b.text !== undefined && isBlank(b.text)) errors.text = ["can't be blank"];
      // Another offering of the same company only; anything else is a missing association, as Rails says it.
      const target = b.offering_id === undefined ? null : findOffering(cid, b.offering_id);
      if (b.offering_id !== undefined && !target) errors.offering = ['must exist'];
      Object.assign(errors, askedErrors(b));
      if (Object.keys(errors).length) throw invalid(errors);
      const text = b.text === undefined ? question.text : String(b.text).trim();
      if (text.includes('error500')) throw serverError();
      if (b.text !== undefined && /\btaken\b/i.test(text)) throw invalid({ text: ['has already been taken'] });
      const before = JSON.stringify(questionJson(question));
      question.text = text;
      if (target) question.offering_id = target.id;
      if (typeof b.active === 'boolean') question.active = b.active; // 1.3.1 c:209; answers stay as they are
      // 1.8.1 (c:355-356, one block for create and update): taken when sent, as Rails would; the page never sends them on
      // update (the backend's answer 141, 5 Dec 2026). null dayphase_id: asked at any time again.
      if (b.language_id !== undefined) question.language = Number(b.language_id);
      if (b.dayphase_id !== undefined) question.dayphase = b.dayphase_id == null ? null : Number(b.dayphase_id);
      if (JSON.stringify(questionJson(question)) !== before) question.updated_at = Date.now();
      return sendJson(res, 200, questionJson(question));
    }
    if (method === 'DELETE') {
      deleteQuestion(question);
      return sendJson(res, 204);
    }
  }

  // suggested_offerings (contract 1.3.0: index only, no params; c:181, c:290-422) — one place of the caller's company.
  // 1.5.0: the sample label shows ?place_id=4 (c:902), the params section does not. Backend's answer to question 85
  // (relayed by the owner, 11 Nov 2026): "Параметр ранее не был указан, но теперь появился и он строгий. Без него 500 или
  // 404. Вобщем его всегда надо передавать. Строго." So it is required: without it, or blank, 404 {"error": "Not found"}
  // (the backend said 500 or 404; the mock picks 404 with its usual body — a mock assumption). Given: that place's rows;
  // another company's, an unknown or a non-numeric place -> 404 (the backend says another company's ids give an
  // authorisation error, not 2xx; the mock keeps its 404 for every foreign record — a mock assumption).
  if (route === '/suggested_offerings' && method === 'GET') {
    if (SUGGESTED === 'error500') throw serverError();
    if (isBlank(q.get('place_id'))) throw notFound();
    const place = must(findPlace(cid, q.get('place_id')));
    if (SUGGESTED === 'empty') return sendJson(res, 200, []);
    return sendJson(res, 200, suggested.filter((x) => x.place_id === place.id).map(suggestedJson));
  }

  // tags (1.5.0: index only, c:290, sample c:1060-1076): the global catalog (backend questions 88 and 99)
  if (route === '/tags' && method === 'GET') {
    if (TAGS === 'error500') throw serverError();
    return sendJson(res, 200, TAGS === 'empty' ? [] : tags.map(tagJson));
  }

  // responses (1.5.0, c:279-281, params c:358-364, sample c:720-785; 1.5.1: question_id, llm_id, category in
  // the rows). Flat bodies as the params blocks show them
  // (a wrapped {"response": {...}} body reads as a missing field; backend question 87).
  if (route === '/responses' && method === 'GET') {
    if (RESPONSES === 'error500') throw serverError();
    // 1.6.0 (c:720-722): ?question_id (the standard form) or ?offering_id (the offering buttons' answers), one of
    // them; a blank one counts as not given. Neither or both -> 422 (mock assumption, the shape too).
    const byQuestion = !isBlank(q.get('question_id'));
    const byOffering = !isBlank(q.get('offering_id'));
    if (!byQuestion && !byOffering) throw invalid({ base: ['question_id or offering_id is required'] });
    if (byQuestion && byOffering) throw invalid({ base: ['question_id and offering_id cannot be given together'] });
    if (byOffering) {
      const offering = must(findOffering(cid, q.get('offering_id')));
      if (RESPONSES === 'empty') return sendJson(res, 200, []);
      return sendJson(res, 200, listedOfOffering(offering).map(responseRowJson));
    }
    const question = must(findQuestion(cid, q.get('question_id')));
    if (RESPONSES === 'empty') return sendJson(res, 200, []);
    // A posted summary that is due (SUMMARY_LATENCY) is written here as well (1.5.1 listed its answer here; 1.6.0 no
    // longer does, but GET /summaries shows it from then on whether or not one ran before). Under SUMMARY_AFTER_POLLS
    // only the reads of GET /summaries count, so it waits for them.
    if (!SUMMARY_AFTER_POLLS) summaries.filter((s) => s.questionId === question.id).forEach(settleSummary);
    bigRows(question);
    return sendJson(res, 200, listedOf(question).map(responseRowJson));
  }
  if (seg[0] === 'responses' && seg.length === 3 && seg[2] === 'continue_chat' && method === 'POST') {
    const base = must(chatBase(cid, seg[1]));
    const message = body?.message;
    if (typeof message !== 'string' || isBlank(message)) throw invalid({ message: ["can't be blank"] });
    if (message.includes('error500')) throw serverError();
    if (message.includes('error422')) throw invalid({ message: ['is too long'] });
    // The follow-up continues :id (base_response_id), keeps the message as sent (request_text; backend question 92)
    // and comes from the assistant of the chain (backend's answer 92, 11 Nov 2026, evening).
    const llm = llms.find((l) => l.id === base.llmId);
    return aiReply(req, res, CHAT, (nullText) => addExtra('chat', base.id, base.questionId, message, nullText ? null : chatText(message, base.id, llm), Date.now(), llm.id, base.offeringId));
  }
  if (route === '/responses/why_because' && method === 'POST') {
    if (isBlank(body?.question_id)) throw invalid({ question_id: ["can't be blank"] });
    const question = must(findQuestion(cid, body.question_id));
    const { place, offering } = whereIs(question);
    return aiReply(req, res, WHY, (nullText) => addExtra('why', null, question.id, question.text, nullText ? null : whyText(question, place, offering)));
  }
  // 1.6.0 (c:282-283, params c:366-373, reply c:368 / c:373): flat bodies (backend's answer 87), synchronous like
  // why_because; EXISTING / WEIGHTED switches, OFFERING_LATENCY. Validation as why_because's: a missing or blank id 422,
  // an unknown or another company's offering (or an unknown assistant) 404. existing_offering is written by the first
  // active assistant of GET /llms (assumed); weighted_offering by the one sent (an inactive one is not refused).
  if ((route === '/responses/existing_offering' || route === '/responses/weighted_offering') && method === 'POST') {
    const kind = route === '/responses/existing_offering' ? 'existing' : 'weighted';
    const errors = {};
    if (isBlank(body?.offering_id)) errors.offering_id = ["can't be blank"];
    if (kind === 'weighted' && isBlank(body?.llm_id)) errors.llm_id = ["can't be blank"];
    if (Object.keys(errors).length) throw invalid(errors);
    const offering = must(findOffering(cid, body.offering_id));
    const llm = kind === 'weighted' ? must(llms.find((l) => l.id === toId(body.llm_id))) : llms.find((l) => l.active);
    const place = places.find((x) => x.id === offering.place_id);
    const n = [...extras.values()].filter((x) => x.offeringId === offering.id && x.kind === kind).length + 1;
    return aiReply(req, res, kind === 'existing' ? EXISTING : WEIGHTED, (nullText) => addExtra(kind, null, null, offeringRequest(kind, offering, place, llm),
      nullText ? null : offeringText(kind, offering, place, llm, n), Date.now(), llm.id, offering.id), OFFERING_LATENCY);
  }

  // summaries (1.5.0, c:287-288, params c:375-377, sample c:1036-1058): POST answers {id} at once, the summary is written
  // asynchronously; the page polls GET ?question_id= and picks it by id (c:377). Oldest first (backend question 95).
  // Backend's answer 95 (11 Nov 2026, evening): "Пока сводка не готова, её … просто нет" ([] if there is no other) and a
  // failed one never appears, so only ready summaries are listed; a pending one is never a row with response null.
  if (route === '/summaries' && method === 'GET') {
    if (SUMMARIES === 'error500') throw serverError();
    if (isBlank(q.get('question_id'))) throw invalid({ question_id: ['is required'] });
    const question = must(findQuestion(cid, q.get('question_id')));
    const list = summaries.filter((s) => s.questionId === question.id);
    list.forEach(settleSummary);
    return sendJson(res, 200, list.filter((s) => s.responseId != null).map(summaryJson));
  }
  if (route === '/summaries' && method === 'POST') {
    if (isBlank(body?.question_id)) throw invalid({ question_id: ["can't be blank"] });
    const question = must(findQuestion(cid, body.question_id));
    if (SUMMARY === 'error500') throw serverError();
    if (SUMMARY === 'error422') throw invalid({ question_id: ['is invalid'] });
    return sendJson(res, 201, { id: createSummary(question).id }); // a new one every time, even while one is pending
  }

  // web_offerings (1.5.0: index only, c:292, sample c:1078-1170): the rows of one place of the caller's company
  if (route === '/web_offerings' && method === 'GET') {
    if (WEB_OFFERINGS === 'error500') throw serverError();
    if (isBlank(q.get('place_id'))) throw invalid({ place_id: ['is required'] });
    const place = must(findPlace(cid, q.get('place_id')));
    if (WEB_OFFERINGS === 'empty') return sendJson(res, 200, []);
    if (WEB_OFFERINGS_AFTER) {
      const reads = (webReads.get(place.id) || 0) + 1;
      webReads.set(place.id, reads);
      if (reads < WEB_OFFERINGS_AFTER) return sendJson(res, 200, []);
    }
    return sendJson(res, 200, webOfferings.filter((w) => w.place_id === place.id).map(webOfferingJson));
  }

  // 1.7.0: facts (c:235-242, params c:336-339, sample c:568-588) and fact_checkings (c:230-233, params c:379-381, sample
  // c:432-566). FACTS=404: a backend without 1.7.0 (every route of both answers 404, after the auth check).
  if ((seg[0] === 'facts' || seg[0] === 'fact_checkings') && FACTS === '404') throw notFound();
  if (route === '/facts' && method === 'GET') {
    if (FACTS === 'error500') throw serverError();
    return sendJson(res, 200, companyFacts(cid).map(factJson)); // no params in the text: a query is ignored
  }
  if (route === '/facts' && method === 'POST') {
    const f = factFields(cid, body.fact, true);
    const now = Date.now();
    const fact = { id: seq.fact++, place_id: f.placeId, created_at: now, description: f.description, title: f.title, updated_at: now, user_id: FACT_USER, round: null };
    facts.push(fact);
    startRound(fact, now);
    return factReply(res, 201, factJson(fact));
  }
  if (route === '/facts/new' && method === 'GET') {
    return sendJson(res, 200, { id: null, place_id: null, created_at: null, description: null, title: null, updated_at: null, user_id: null });
  }
  if (seg[0] === 'facts' && seg.length === 3 && seg[2] === 'edit' && method === 'GET') {
    return sendJson(res, 200, factJson(must(findFact(cid, seg[1]))));
  }
  if (seg[0] === 'facts' && seg.length === 2) {
    const fact = must(findFact(cid, seg[1]));
    if (method === 'GET') return sendJson(res, 200, factJson(fact));
    if (isUpdate) {
      const f = factFields(cid, body.fact, false);
      const changed = (f.title !== undefined && f.title !== fact.title) || (f.description !== undefined && f.description !== fact.description);
      const moved = f.placeId !== undefined && f.placeId !== fact.place_id;
      if (f.title !== undefined) fact.title = f.title;
      if (f.description !== undefined) fact.description = f.description;
      if (moved) fact.place_id = f.placeId;
      if (changed || moved) fact.updated_at = Date.now();
      if (changed && FACT_RECHECK !== 'none') startRound(fact, fact.updated_at);
      return factReply(res, 200, factJson(fact));
    }
    if (method === 'DELETE') {
      deleteFact(fact);
      return sendJson(res, 204);
    }
  }
  if (route === '/fact_checkings' && method === 'GET') {
    if (FACT_CHECKINGS === 'error500') throw serverError();
    const mine = companyFacts(cid);
    for (const f of mine) {
      if (f.round) f.round.reads += 1;
      settleRound(f);
    }
    const ids = new Set(mine.map((f) => f.id));
    const rows = factCheckings.filter((c) => ids.has(c.factId)).sort((a, b) => a.id - b.id).map(factCheckingJson);
    if (FACT_CHECKINGS_DELAY_MS) return void setTimeout(() => sendJson(res, 200, rows), FACT_CHECKINGS_DELAY_MS);
    return sendJson(res, 200, rows);
  }
  if (seg[0] === 'fact_checkings' && seg.length === 2 && (method === 'GET' || isUpdate)) {
    for (const f of companyFacts(cid)) settleRound(f);
    const c = must(findFactChecking(cid, seg[1]));
    if (method === 'GET') return sendJson(res, 200, factCheckingJson(c));
    // Flat (c:379-381; judgement call 55-44): a wrapped {"fact_checking": {...}} reads as a missing status.
    const status = body?.status;
    if (isBlank(status)) throw invalid({ status: ["can't be blank"] });
    if (status !== 'approved' && status !== 'rejected') throw invalid({ status: ['is not included in the list'] });
    if (body.comment !== undefined && body.comment !== null && typeof body.comment !== 'string') throw invalid({ comment: ['is invalid'] });
    c.status = status;
    if (body.comment !== undefined) c.comment = body.comment;
    c.userId = FACT_JUDGE;
    c.updatedAt = Date.now();
    return factReply(res, 200, factCheckingJson(c));
  }

  // analytics
  if (route === '/analytics_data' && method === 'GET') {
    const errors = {};
    for (const k of ['place_id', 'question_id', 'llm_id']) if (isBlank(q.get(k))) errors[k] = ['is required'];
    if (Object.keys(errors).length) throw invalid(errors);
    const place = must(findPlace(cid, q.get('place_id')));
    const question = must(findQuestion(cid, q.get('question_id')));
    const offering = offerings.find((o) => o.id === question.offering_id);
    if (offering.place_id !== place.id) throw notFound();
    const llm = must(llms.find((l) => l.id === toId(q.get('llm_id'))));
    if (/nodata/i.test(offering.title)) return sendJson(res, 200, []);
    if (!question.asked) return sendJson(res, 200, []); // not asked: created by POST /questions, or INACTIVE_UNANSWERED=1
    return sendJson(res, 200, series(place, question, llm).map(pointJson));
  }
  if (seg[0] === 'analytics_data' && seg.length === 2 && method === 'GET') {
    const r = must(responses.get(toId(seg[1])));
    const question = must(findQuestion(cid, r.questionId));
    const offering = offerings.find((o) => o.id === question.offering_id);
    const place = must(findPlace(cid, offering.place_id));
    return sendJson(res, 200, responseJson(r, place, question, offering));
  }

  throw notFound();
}

// ---------------------------------------------------------------------------
// Router + server
// ---------------------------------------------------------------------------

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const { pathname } = url;
  const method = req.method;

  if (pathname === API || pathname.startsWith(API + '/')) {
    // PUBLIC=1 (header): CORS on every API answer, errors included (the header set here goes out with any writeHead).
    if (PUBLIC) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (method === 'OPTIONS') {
        res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Authorization, Accept', 'Access-Control-Max-Age': '600' });
        return res.end();
      }
    }
    return handleApi(req, res, url);
  }

  if (method === 'GET' || method === 'HEAD') {
    if (pathname === '/') return redirect(res, '/dev/login');
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return serveFrontend(res, pathname);
    if (pathname === '/dev/login') return devLoginPage(res);
    if (pathname.startsWith('/dev/login/')) return devLoginIssue(res, pathname.slice('/dev/login/'.length));
    if (pathname === '/users/sign_in') {
      return sendHtml(res, 200, pageShell('Sign in', '<h1>Mock Devise sign in</h1><p><a href="/dev/login">Go to dev login</a></p>'));
    }
  }

  if (pathname === '/users/sign_out') {
    if (method === 'DELETE') return redirect(res, '/admin/');
    if (method === 'POST') {
      const body = await readBody(req).catch(() => ({}));
      if (body._method === undefined || String(body._method).toLowerCase() === 'delete') return redirect(res, '/admin/');
    }
  }

  return sendText(res, 404, 'Not found');
}

function maskedPath(url) {
  return url.replace(/([?&]token=)[^&#]*/gi, '$1[FILTERED]');
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  res.on('finish', () => {
    const auth = req.headers.authorization ? ' auth=Bearer [FILTERED]' : '';
    console.log(`${req.method} ${maskedPath(req.url)} -> ${res.statusCode} (${Date.now() - started}ms)${auth}`);
  });
  try {
    await route(req, res);
  } catch (err) {
    if (res.headersSent) return res.end();
    if (err instanceof HttpError) {
      const isApi = req.url.startsWith(API);
      return isApi || typeof err.body === 'object' ? sendJson(res, err.status, err.body) : sendText(res, err.status, String(err.body));
    }
    console.error(err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

// 1.5.0, 1.6.0 and 1.7.0 switches named in the start line when they are set.
const SWITCHES_ON = Object.entries({ PUBLIC: PUBLIC ? 1 : 0, ANSWERS_RU: ANSWERS_RU ? 1 : 0, NOT_OWN, QUESTION_TAGS, TAGS, RESPONSES, CHAT, WHY, SUMMARY, SUMMARIES, WEB_OFFERINGS, WEB_OFFERINGS_AFTER, WEB_OFFERINGS_FLAG, EXISTING, WEIGHTED, POINTS, FACTS, FACT_CHECKINGS, FACT_NEVER, FACT_CHECK_AFTER_POLLS, FACT_REPLY, FACT_CHECKINGS_DELAY_MS })
  .filter(([, v]) => v).map(([k, v]) => ` ${k}=${v}`).join('')
  + (CHAT_LATENCY ? ` CHAT_LATENCY=${CHAT_LATENCY}ms` : '')
  + (OFFERING_LATENCY ? ` OFFERING_LATENCY=${OFFERING_LATENCY}ms` : '')
  + (SUMMARY_AFTER_POLLS ? ` SUMMARY_AFTER_POLLS=${SUMMARY_AFTER_POLLS}` : ` SUMMARY_LATENCY=${SUMMARY_LATENCY}ms`)
  + (FACT_CHECK_AFTER_POLLS ? '' : ` FACT_CHECK=${FACT_CHECK_START_MS}+${FACT_CHECK_MS}ms`)
  + (FACT_RECHECK === 'none' ? '' : ` FACT_RECHECK=${FACT_RECHECK}`);

server.listen(PORT, () => {
  console.log(`ai-connect mock on http://localhost:${PORT}  (contract v${CONTRACT}, LATENCY=${LATENCY}ms FAIL_POOL=${FAIL_POOL ? 1 : 0}${SUGGESTED ? ` SUGGESTED=${SUGGESTED}` : ''}${INACTIVE_UNANSWERED ? ' INACTIVE_UNANSWERED=1' : ''}${SWITCHES_ON}${SPEED_IGNORED ? ', SPEED ignored' : ''})`);
  console.log(`  dev login: http://localhost:${PORT}/dev/login   frontend root: ${FRONT_ROOT}`);
});
