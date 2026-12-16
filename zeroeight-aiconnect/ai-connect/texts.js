// All interface copy lives here. No translations in v1.

// RELEASE GATE of "From your website" (GET /web_offerings?place_id=, contract 1.6.0 c:264, c:916; decision 83 and
// the owner's decision 12 of 13 Nov 2026: later, behind a flag, EXPERIMENTAL; the design spec's function
// "webOfferings": out of releases until the backend confirms that the site is really read). The only switch: true draws
// the Insights item, its panel, the "Add your website" link in the analytics header, and sends its GET and its
// 5-minute checks; false is exactly the page without it (no item, no panel, no GET, no timer, no header link). Flipping
// it is this one line; nothing else reads anything to decide it.
export const WEB_OFFERINGS = true;

// RELEASE GATE of the fact checks (contract 1.7.0: GET /facts and /fact_checkings, POST / PATCH / DELETE /facts/:id, PATCH
// /fact_checkings/:id; c:204-216, c:280-283, c:321-323; build 55-44, judgement call 55-44). The only switch: true lets
// the analytics page offer the facts item and send its requests (and the page hides the item, saying nothing, while
// GET /facts answers 404: a backend without 1.7.0); false is exactly the page without it (no item, no request, no
// timer). Build 55-44 step 2: the analytics page's factsBlock (app.js) is built only while it is true. Flipping it is
// this one line; nothing else reads anything to decide it.
export const FACTS = true;

// Build 55-49 (the owner, 30 Nov 2026: facts must be important; reversible): where "Facts about your business" stands.
// 'workspace': the first item of "Your business", its page wide beside the menu from 1024px (the page under it kept as
// it is, unseen). 'panel': the owner's placement of 29 Nov 2026 (the third item, the 360px panel), the same inside.
// Going back is this one line.
export const FACTS_PLACE = 'workspace';

// TEMPORARY, for the owner's staging test (19 Nov 2026, build 55-42): "Map ↗" in the header of every signed-in screen
// opens London Through AI Eyes (the separate map frontend, ~/dev/AICONNECT/london) in a new tab. The map is served
// from its own folder in this release, /admin/london/. true draws the link; false is exactly the page without it.
// Flipping it is this one line; nothing else reads anything to decide it.
export const LONDON_MAP = true;

// 55-67: names joined for a sentence: "A", "A and B", "A, B and C".
const asList = (x) => [].concat(x ?? []).map(String);
const listOr = (x) => { const xs = asList(x); return (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`); };
export const T = {
  // Header
  brand: 'AI check',
  // Owner's decision of 5 Nov 2026: the header always reads "AI check 08 / <MMDD of the latest contract>" (contract
  // ai-connect-api-v2-contract-2.0.0-202612111640.txt → 1211). Change it with every new contract. The tab title
  // stays "AI check".
  brandHead: 'AI check 08 / 1211',
  signOut: 'Sign out',
  backToStart: 'Back to start',
  // LONDON_MAP only: the header link to the London map (the owner asked for a "карта" button); ↗ = a new tab.
  londonMap: 'Map ↗',
  londonMapLabel: 'Open the London map (new tab)',
  // The browser tab: "<screen> · AI check" once a screen has loaded; plain "AI check" while it loads (§9).
  docTitle: (screen) => `${screen} · AI check`,
  // Р7: where the owner is before the chart (start, new business, offers). Step 1 is T.hotel, step 2 T.offerings.
  pathLabel: 'Steps',
  pathAnswers: 'Answers',

  // Sign in
  notSignedIn: 'You are not signed in',
  sessionExpired: 'Your session has expired',
  signInText: 'Your access link is missing or has expired. Please sign in to get a new one.',
  signInAgain: 'Please sign in again to continue.',
  signIn: 'Sign in',
  // 55-70 sign-in card (PROPOSED words, owner may change): where the button goes, and whose service this is.
  signInNote: 'Next: your email and password.',
  signInFoot: 'AI check by zeroeight',

  // Start
  yourHotels: 'Your businesses',
  addAnotherHotel: 'Add another business',
  chooseHotel: 'Choose a business to see how AI assistants name it',
  newHotel: 'New business',

  // New place
  whatChecking: 'What are we checking?',
  category: 'Category',
  nameLabel: 'Name',
  namePlaceholder: (label) => `${label} name`,
  placeHint: "We'll check what AI assistants say about it",
  noCategories: 'No categories available yet',
  continue: 'Continue',
  creating: 'Creating…',
  couldntCreate: "Couldn't create the business",
  // Owner's decision 82 (11 Nov 2026): the business's website (place param :website_url, c:293), optional here.
  // `website` names the field: a 422's bare message goes after it ("Website is invalid"), and it labels the field on
  // the offers screen. The refusal gives an example, not the rule (the server's own check is backend question 97).
  websiteOptional: 'Website (optional)',
  website: 'Website',
  websiteInvalid: 'Enter a website address, like yourbusiness.co.uk',
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website", board Website; owner's question 15:
  // the placeholder and the hint approved as listed): the form's website field gets a placeholder and a hint under it
  // (no icon inside the field). The hint names the scheme the form adds (websiteInput); it is a word, not an address.
  websitePlaceholder: 'e.g. yourbusiness.co.uk',
  websiteHint: 'Your own website, not a booking or review page. We add https:// if you leave it out.',
  // The marker (owner's question 10): a globe and the host next to the business's name on the start list, the analytics
  // header and (the globe only) the offers screen's line; a status, never a link. Screen readers hear "Website:
  // petershamhotel.co.uk" (these words, then the host).
  siteMarkSay: 'Website: ',

  // Offerings
  whatOffer: 'What do you offer?',
  offersTitle: (place) => `${place} — what you offer`,
  // Review UX12 / ТЗ v6 §1 (owner, 23 Oct 2026; review v6 F8): how many, what and in whose words, with kinds of thing
  // that fit any category (a product and a service first: a Company has no dish), and "no repeats" against two names
  // for one thing ("Thames views" and "River views"). Nothing about the area: the backend has not said it is in every
  // question (backend question 29).
  offerHint: "Tick 5–8 things people choose you for, in the words they'd use: a product, a service, a dish, an occasion. One line per idea, no repeats.",
  offerHintEmpty: "Add 5–8 things people choose you for, one at a time, in the words they'd use: a product, a service, a dish, an occasion.",
  // Р6: after a failed save the counter also says how many rows are not saved yet.
  selected: (n, k = 0) => (k ? `${n} selected · ${k} not saved` : `${n} selected`),
  notSaved: 'Not saved yet',
  pickAtLeastOne: 'Tick at least one',
  addAtLeastOne: 'Add at least one',
  save: 'Save and continue',
  saving: (i, n) => `Saving ${i} of ${n}`,
  couldntSave: (t) => `Couldn't save “${t}”. Your ticks are kept; press Save and continue to try again.`,
  couldntRemove: (t) => `Couldn't remove “${t}”. Your ticks are kept; press Save and continue to try again.`,
  nameTaken: (t) => `“${t}” is already in the list`,
  backToAnswers: 'Back to answers',
  ownPlaceholder: 'e.g. Free parking',
  addOption: 'Add your own',
  add: 'Add',
  rename: 'Rename',
  renameLabel: (t) => `Rename ${t}`,
  done: 'Done',
  // Owner's decision 82 (11 Nov 2026): the quiet line under the business's name, the website as the server gave it.
  websiteLine: (url) => `Website: ${url}`,
  websiteChange: 'Change',
  websiteChangeLabel: 'Change website',
  websiteAdd: 'Add your website',
  websiteSave: 'Save',
  websiteSaving: 'Saving…',
  websiteSaved: 'Website saved.',
  websiteCouldntSave: "Couldn't save the website.",

  // Analytics
  analyticsTitle: 'How AI names your business',
  analyticsDocTitle: (place) => `How AI names ${place}`,
  hotel: 'Business',
  offerings: 'What you offer',
  questions: 'Questions',
  // Owner's decision 84 revised (11 Nov 2026, evening, after the backend's answer 99): a quiet line of the tags the
  // offer's questions carry, over step 2's list; each tag a toggle that shows only the questions with it. The line has
  // no visible label: this names its group for screen readers (the tags' titles are shown as the API sent them).
  tagFilter: 'Filter questions by tag',
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "tags", option A, boards Main and Tags; owner's
  // questions 13 and 15): the words above are now the line's visible label (also the group's name); the first chip
  // "All · 4" (every question of the offer, pressed while no tag is), each tag with the number of the offer's
  // questions that carry it ("short · 2": the dot drawn by CSS, ", " for screen readers); while a tag is pressed the
  // status line "Showing 2 of 4 questions" (a polite live region) and, on a phone only, " · Show all"; more than 8 tags:
  // the first 7 and "More tags (5)" / "Show fewer"; step 4 names a chosen question the filter hides with " · not tagged
  // “long”".
  tagAll: 'All',
  tagShowing: (k, n) => `Showing ${k} of ${n} question${n === 1 ? '' : 's'}`,
  tagShowAll: 'Show all',
  tagMore: (n) => `More tags (${n})`,
  tagFewer: 'Show fewer',
  notTagged: (title) => `not tagged “${title}”`,
  assistant: 'AI assistant',
  editOffer: 'Edit what you offer',
  // Under the h1: how to read the chart (ТЗ v5 G 6: the numbered steps already say what to choose). No "below": on a
  // desktop the chart is on the right.
  analyticsIntro: 'Each dot on the chart is one answer: the higher the dot, the higher the AI assistant ranked your business.',
  noOptions: 'Nothing added yet',
  addOptions: 'Add what you offer',
  noQuestions: 'No questions yet',

  // Step 4. Empty states promise nothing (no question creation or schedule in the contract). The question line
  // over the chart shows on a phone only (ТЗ v3 A): on a desktop the question is pressed in step 2, beside it.
  chartTitle: 'Answers over time',
  chartNeedsOption: 'Nothing to show yet. Start by adding what your business offers.',
  noQuestionsFor: (offering) => `No questions for “${offering}” yet`,
  // ТЗ v5 F: what questions are and where they will show (no promise of when: the contract has no schedule).
  // tz-1.3.0 §B.1: step 2 now has "Add a question" (owner's decision B, 28 Oct 2026).
  noQuestionsMore: 'Questions are what people ask AI assistants about it. Add one in step 2.',
  chooseOtherOffer: 'Choose something else you offer.',
  noModels: 'No AI assistants available yet',
  loadingAnswers: 'Loading answers…',
  couldntLoadAnswers: "Couldn't load the answers",
  // ТЗ v5 F → owner's decisions of 29 Oct 2026: the first entry, an active question with no answer from any chosen
  // assistant: "active" means the nightly automation asks AI assistants this question (once a night), so the notice
  // says when (`askedTonight` / `askedTonightBody`). Review UX10: what a dot will mean is said once, by the intro and
  // the key under the notice. Review UX6/L4 (b): another assistant is suggested only when the page already holds its
  // answers to this question (`others`, joined: "Claude", "Claude or Gemini"); the way on is the matrix.
  noDataTry: (others) => `${others} has answers to this question.`,
  noDataTryMany: (others) => `${others} have answers to this question.`,
  seeWhichAnswered: 'See which questions have answers',
  // Review F1 (30 Oct 2026): when another assistant's answers to the question are in memory, the question has been
  // asked, so step 4 doesn't say "Asked tonight" (as step 2 doesn't): the chosen assistants' empty column keeps the
  // ТЗ v5 F words (no time promised). `p`: "Claude"; `list`: "ChatGPT or Claude".
  noDataTitle: (p) => `No answers from ${p} yet`,
  noDataBody: (p) => `AI check asks ${p} this question. Answers appear here as they come in.`,
  noDataTitleMany: (list) => `No answers from ${list} yet`,
  noDataBodyMany: () => 'AI check asks each of them this question. Answers appear here as they come in.',
  // The standfirst over the chart. Each returns pieces: odd indices are bold (<strong>), built as text nodes.
  // ТЗ v5 B: `period` is T.inLast(days) (' in the last 7 days', or '' for all answers), said after "this question".
  chartStandfirstSome: (a, name, k, n, when, res, whenPrev, resPrev, period = '') => [`${a} named ${name} in `, `${k} of its ${n}`,
    ` answers to this question${period}. Latest answer (${when}): `, res, `. Previous answer (${whenPrev}): `, resPrev, '.'],
  chartStandfirstAll: (a, name, n, when, res, whenPrev, resPrev, period = '') => [`${a} named ${name} in `, `all ${n}`,
    ` of its answers to this question${period}. Latest answer (${when}): `, res, `. Previous answer (${whenPrev}): `, resPrev, '.'],
  chartStandfirstNone: (a, name, n, when, period = '') => [`${a} did not name ${name} in any of its `, `${n}`,
    ` answers to this question${period}. Latest answer: ${when}.`],
  chartStandfirstOne: (a, when, res, period = '') => [`${a} has given one answer to this question ${period ? period.trim() : 'so far'} (${when}): `, res,
    '. Each new answer adds a dot.'],
  // The visible finding over the chart (k of n only; the preview under it shows the latest answer). Pieces as above.
  chartFindingSome: (a, name, k, n, period = '') => [`${a} named ${name} in `, `${k} of its ${n}`, ` answers to this question${period}.`],
  chartFindingAll: (a, name, n, period = '') => [`${a} named ${name} in `, `all ${n}`, ` of its answers to this question${period}.`],
  chartFindingNone: (a, name, n, period = '') => [`${a} did not name ${name} in `, `any of its ${n}`, ` answers to this question${period}.`],
  chartFindingOne: (a) => [`${a} has answered this question `, 'once', ' so far.'],
  chartFindingOnePeriod: (a, days) => [`${a} has answered this question `, 'once', ` in the last ${days} days.`],

  // ТЗ v5 A: step 3 chooses one or more assistants; with two or more the chart draws one series each, and one table
  // over it (the key to the shapes too) replaces the finding, the statistics and the preview.
  assistantHint: 'Choose one or more',
  // Review UX8: one press for every assistant (with three or more), and back.
  assistantAll: 'All',
  assistantAllLabel: 'All AI assistants',
  keepOne: 'At least one AI assistant stays selected.',
  compareCaption: (name, period) => `How often each AI assistant named ${name}${period}`,
  compareCols: ['AI assistant', 'Named', 'Place', 'Latest answer'],
  compareAction: 'Action', // the action column's head, for screen readers only
  compareNamed: (k, n) => `${k} of ${n}`,
  compareRead: 'Read',
  // 55-64 (owner): from six assistants on, the table shows four and folds the rest.
  compareShowAll: (n) => `Show all ${n}`,
  compareShowFewer: 'Show fewer',
  compareReadLabel: (p) => `Read ${p}'s latest answer`,
  compareNoAnswers: 'No answers yet',
  compareNoAnswersPeriod: (days) => `No answers in the last ${days} days`,
  compareLoading: 'Loading…',
  compareFailed: "Couldn't load",
  // #chart-summary with two or more assistants: a sentence or two per assistant.
  compareSrNoAnswers: (p) => `${p} hasn't answered this question yet.`,
  compareSrNoAnswersPeriod: (p, days) => `${p} has no answers in the last ${days} days.`,
  compareSrFailed: (p) => `Couldn't load ${p}'s answers.`,
  compareSrLoading: (p) => `Loading ${p}'s answers.`,
  // A point when two or more assistants are drawn: the assistant first, the numbering within its own answers.
  pointLabelOf: (product, i, n, latest, when, zone, status) => `${product}, answer ${i} of ${n}${latest ? ' (latest)' : ''}, ${when} (${zone}): ${status}`,

  // ТЗ v5 B: the period over the chart, filtered in the browser (no request), kept in the address only.
  period: 'Period',
  period7: '7 days',
  period30: '30 days',
  periodAll: 'All',
  inLast: (days) => (days ? ` in the last ${days} days` : ''),
  emptyPeriod: (days) => `No answers in the last ${days} days.`,
  emptyPeriodLatest: (day) => `The latest answer is from ${day}.`,
  // Review L7: with two or more assistants, whose it is.
  emptyPeriodLatestOf: (day, p) => `The latest answer (${p}) is from ${day}.`,
  // Review H1/F1: more answers than the chart can draw at a readable size: it shows the latest ones and says so.
  chartCap: (shown, total) => `The chart shows the latest ${shown} of ${total} answers.`,
  showAll: 'Show all answers',
  popupNoAnswersPeriod: (p, days) => `${p} has no answers in the last ${days} days.`,
  reportPeriodScope: (scope, days) => (days ? `${scope} · last ${days} days` : scope),
  // The line under the chart: the viewer's zone, or plain "local time" when the platform can't name it.
  chartZone: (zone) => (zone ? `Times are in your time zone (${zone}).` : 'Times are your local time.'),
  // Р1/Р2: the latest answer is here, one press away (built from the point only, nothing is fetched).
  latestLabel: 'Latest answer',
  readLatest: 'Read the latest answer',
  // ТЗ v4 2: the note on the chart itself, two lines with a thin leader to a dot. The verb is chosen once per render
  // by matchMedia('(hover: hover) and (pointer: fine)'); one answer says "the dot". guideLines() picks the lines.
  // ТЗ v5 G 7: no name and no bold line: the finding over the chart already says the business wasn't named.
  guideSeeWhich: (verb, one) => [`${verb} ${one ? 'the' : 'a'} dot to see which`, 'businesses were named.'],
  guideOpen: (verb, one) => [`${verb} ${one ? 'the' : 'a'} dot to see the full answer`, 'and who else was named.'],
  guideClick: 'Click',
  guideTap: 'Tap',
  // Read once by screen readers, when they enter the chart (the svg's aria-describedby): no click or tap in it.
  guideSrNone: 'Open an answer to see which businesses were named.',
  guideSrSome: 'Open an answer to read it in full and see who else was named.',
  // ТЗ v4 4: the quiet line under the finding, from the points already loaded. It never repeats the finding's
  // "k of n" (so no "Not named in x answers": review V6/A1).
  statsAlways: (pos) => `Always ${pos}`,
  statsUsually: (pos) => `Usually ${pos}`,
  statsBest: (pos) => `Best ${pos}`,
  statsNoPlace: 'Never given a place',
  // Review UX3: "Answers on 7 days" under "7 days · 30 days · All" read as a period.
  statsDays: (d) => `Answered on ${d} different days`,
  statsOneDay: (day) => `All on ${day}`,
  noPosition: 'Not ranked',
  legendNamed: 'Named',
  legendNotNamed: 'Not named',
  // The one static label, at the latest point, one answer too. ТЗ v5 G 8: no result in it: the preview over the
  // chart says it once.
  latestCallout: () => 'Latest',
  // Point label and its <title>: the result always comes after the last ": " (tests read it from there).
  pointLabel: (i, n, latest, when, zone, status) => `Answer ${i} of ${n}${latest ? ' (latest)' : ''}, ${when} (${zone}): ${status}`,
  localTime: 'your local time',
  statusNamed: 'named, not ranked',
  statusNotNamed: 'not named',

  // Answer popup
  answerFrom: (p) => `Answer from ${p}`,
  // ТЗ v5 G 14: with the assistant tabs the pressed tab names it, so the visible title is "Answer" (its accessible
  // name stays "Answer from ChatGPT": the rest is read by screen readers only).
  answerTitleShort: 'Answer',
  metaOffer: 'You offer',
  metaQuestion: 'Question',
  metaAnswered: 'Answered',
  yourResult: (res) => `Your business was ${res}`,
  notRankedNote: (p) => `${p} mentioned your business but didn't give it a place in a list.`,
  // the left column's title (ТЗ v3 Б.2), with T.count; L-2i: the map's words (owner, 5 Dec 2026)
  hotelsNamed: 'Places AI named in this answer, in the order it named them',
  // tz-1.3.0 §D: what the analysis noticed in this answer (GET /analytics_data/:id "findings"), above the list.
  findingsTitle: 'Findings',
  count: (n) => ` (${n})`,
  noHotelsNamed: 'No businesses named in this answer',
  // L-2g (owner, 4 Dec 2026): one name for one place. Under a merged row, the other spellings the AI actually used;
  // under a list, the mentions of websites and apps (Google, Tripadvisor…) left out of it (unit: mentions).
  alsoWritten: (list) => `also written as: ${list.join(', ')}`, // L-2i (the map's words)
  // L-2i: one place named twice in one answer (e.g. again in a summary table) is one row with this note.
  mentionedAgain: (n) => (n === 2 ? 'mentioned again' : `mentioned again (${n} times in all)`),
  hiddenSites: (n) => (n === 1 ? '1 mention of a website or app not shown' : `${n} mentions of websites and apps not shown`),
  notRankedMention: 'Not ranked. ',
  yourHotel: 'Your business',
  // The right column: the AI's whole answer, shown at once (no "Read the full answer" toggle since ТЗ v3).
  fullAnswerTitle: 'Full answer',
  // В: a business's name in the left column is a button that shows where the AI named it in the full answer.
  showInAnswer: ', show it in the full answer', // read after the name, by screen readers only
  notInAnswer: "Couldn't find this in the full answer.",
  noAnswerText: "The full answer isn't available",
  loadingAnswer: 'Loading the answer…',
  couldntLoadAnswer: "Couldn't load this answer",
  close: 'Close',
  // Г: the strip of this question's answers on top of the popup, walked with ‹ › or ←/→.
  prevAnswer: 'Previous answer',
  nextAnswer: 'Next answer',
  stripLabel: (p) => `${p}'s answers to this question`,
  stripPosition: (i, n, latest, when) => `Answer ${i} of ${n}${latest ? ' (latest)' : ''} · ${when}`,
  // ТЗ v4 3: the position is a button (two or more answers) that opens a small month calendar of this assistant's
  // answers. Read after the position by screen readers only.
  posChoose: ', choose a day',
  calLabel: 'Choose a day',
  calPrev: 'Previous month',
  calNext: 'Next month',
  calWeekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  calWeekdaysLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  calDay: (weekdayDayMonth, k) => `${weekdayDayMonth}: ${k} answer${k === 1 ? '' : 's'}`,
  calTimesTitle: (day, k) => `${day} · ${k} answers`,
  calTime: (time, result) => `${time} · ${result}`,
  // Д: another assistant chosen in the popup that has no answer to this question yet.
  popupNoAnswers: (p) => `${p} hasn't answered this question yet.`,
  // Е: Save as PDF, through the browser's own print dialog. "All n" stands in for "Last 7/14" when there are fewer.
  savePdf: 'Save as PDF',
  pdfThis: 'This answer',
  // Build 55-39 P2, owner's question 4 (accepted on 13 Nov 2026): right after "This answer", only for an answer with
  // follow-ups (the line the popup draws); "Last N" and "All N" stay originals only, and their cover says so when any
  // answer in them has follow-ups (or the question's follow-ups could not be read: unknown is not none).
  pdfThread: 'This answer and its follow-ups',
  reportNoFollowUps: 'Follow-up questions are not included.',
  pdfLast: (n) => `Last ${n} answers`,
  pdfAll: (n) => `All ${n} answers`,
  pdfPreparing: (i, n) => `Preparing ${i} of ${n}…`,
  cancel: 'Cancel',
  pdfFailed: (k, n, whens) => `${k} of ${n} answers couldn't be loaded: ${whens}.`,
  pdfSaveWithout: 'Save without them',
  pdfMissing: "This answer couldn't be loaded.",
  // The print-only report (Е.3).
  reportTitle: (place) => `How AI names ${place}`,
  reportPeriod: 'Period',
  reportAnswers: 'Answers',
  reportGenerated: 'Generated',
  // ТЗ v4 4.3: the cover's summary of the answers in this report: "Named in 4 of 7 · Usually 1st · …"; never
  // "Named in 0 of 7" (review V5/F5).
  reportSummary: 'Summary',
  reportNamedOf: (k, n) => (k === 0 ? `Not named in any of ${n}` : k === n ? `Named in all ${n}` : `Named in ${k} of ${n}`),
  reportAnswered: 'Answered',
  reportResult: 'Result',
  reportAnswer: 'Answer',
  reportRow: (i, n) => `${i} of ${n}`,
  reportScope: (kind, n) => (kind === 'last' ? `Last ${n}` : kind === 'all' ? `All ${n}` : kind === 'thread' ? T.pdfThread : 'This answer'),
  reportAnswerHead: (i, n, when) => `Answer ${i} of ${n} · ${when}`,
  // On the cover, after the result of an answer that couldn't be loaded and was left out (Save without them).
  reportNotIncluded: 'answer not included',
  // The document title while printing: Chrome offers it as the file name, so no / \ : * ? " < > |.
  pdfFileTitle: (place, product, scope, ymd) => `${place} – ${product} – ${scope} – ${ymd}`.replace(/[/\\:*?"<>|]/g, ' '),

  // ТЗ v5 C: "Compare all questions", a dialog with every question of the offer (paused too) against every active
  // assistant. Loaded on the press only, at most two at a time; cells counted, not answers.
  compareAll: 'Compare all questions',
  // Owner's decision (1) of 5 Nov 2026 (replaces tz-1.3.0 §C.5 "Not asked yet"): `active: false` means only "out of
  // the nightly automatic updates", not "never asked". A paused question is loaded and charted like an active one;
  // "Paused" marks it in step 2, the questions editor and the matrix (and across a matrix row with no answers).
  paused: 'Paused',
  // Build 55-68 (owner, 12 Dec 2026; PROPOSED words): step 2 lists the questions AI check is asking first; the paused
  // ones fold under one line. Step 1 says how many of an offer's questions are asked now.
  pausedFold: (n) => `Paused questions (${n})`,
  pausedFoldHide: (n) => `Hide paused questions (${n})`,
  noneAskedNow: 'No question is asked for this offer now.',
  offerAskedNow: (n) => `${n} asked now`,
  // Step 4, no answer from the chosen assistants: the notice's body under the title "Paused".
  pausedNoAnswers: "AI check isn't asking this question now. No answers yet.",
  // Step 4 with answers: one quiet line near the statistics; `day` is the latest answer's ("12 Oct").
  pausedLine: (day) => `Paused: AI check isn't asking this question now. Answers up to ${day}.`,
  // The period hides every answer (the latest day is already said by the line before).
  pausedNow: "Paused: AI check isn't asking this question now.",
  // Owner's decisions of 29 Oct 2026: an active question is asked by the nightly automation (once a night; there is no
  // "run now"), and a new one is created active. While it is known to have no answers: "Asked tonight" in step 2, the
  // editor and the matrix; in step 4 the notice below. The label goes once answers arrive.
  askedTonight: 'Asked tonight',
  askedTonightBody: 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.',
  // Build 55-52 (contract 1.8.1): a question with a time of day or set days is not said to be asked tonight.
  notAskedYet: 'Not asked yet',
  askedWhenBody: (w) => `AI assistants will be asked this question ${w}. Answers will appear on the chart after that.`,
  // Small badges under a question (from data only): its language, its time of day, its days; screen-reader prefixes.
  badgeLanguage: 'Language',
  badgePhase: 'Time of day',
  badgeDays: 'Days',
  // Backend answer of 5 Dec 2026 (question 140): the hours are UTC, so they say so; never converted.
  badgePhaseText: (p) => `${p.title} ${p.from}–${p.to} UTC`,
  // Step 2's filters by language and by time of day (shown when the offer's questions have two or more values).
  langFilter: 'Filter questions by language',
  phaseFilter: 'Filter questions by time of day',
  phaseNone: 'No set time',
  notInFilters: 'hidden by the filters',
  // tz-1.3.0 §B: the questions editor of step 2 (POST / PATCH / DELETE /questions, owner's decision B).
  editQuestions: 'Edit questions',
  // Owner's decision of 5 Nov 2026: the link under step 2 reads "Create a question" (it opens the same editor, whose
  // title stays "Edit questions": it renames and deletes too) and stands above "Compare all questions".
  createQuestion: 'Create a question',
  // Owner's decision of 9 Nov 2026: the left menu of the analytics page (its first block: "Suggested from AI answers").
  sideTitle: 'Insights',
  sideBack: 'Back',
  sideBackLabel: 'Back: close this panel',
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "menuIA", boards Main and Phone; owner's questions
  // 8, 9 and 15): the menu in two groups, each label drawn only while its group has an item; under "This question" the
  // chosen question (quoted by CSS). Middle dots are hidden from screen readers and replaced by words: the card ", 5
  // suggestions", the summary ", being written" / ", ready to read", the rest the shown words after a comma. On a phone,
  // from 3 items, the menu folds into one row that carries the news: "Insights · 3 ▾", or "Insights · Summary ready ▾"
  // while a summary is ready (readers: "Insights, summary ready to read", the board Phone's words for that row; the
  // item's own ", ready to read" is readyToReadSay); open, "Insights ▴".
  sideBusiness: 'Your business',
  sideQuestion: 'This question',
  suggestCountSay: (n) => ` suggestion${n === 1 ? '' : 's'}`,
  summaryWritingSay: ', being written',
  readyToReadSay: ', ready to read',
  sideNewsSummary: 'Summary ready',
  sideNewsSummarySay: ', summary ready to read',
  // Owner's decision 77 (11 Nov 2026): the menu's items after "Suggested from AI answers" ("From your website",
  // decision 83, not in this build, comes before them), for the question chosen in step 2; each opens a wide reading
  // dialog headed by its name. Decision 79 (decided on 12 Nov 2026): "Summary of AI answers", shown whenever a question
  // is chosen; while a summary asked for on this page is being written the item reads "Summary of AI answers ·
  // writing…", once it has come "· ready" (until its dialog is opened).
  insightSummary: 'Summary of AI answers',
  // 55-63 (owner, 6 Dec 2026): each reading window starts with "How this works" — what it is for, what the button does,
  // what comes back — in plain words, only what the contract and the backend's answers make true (no time promised
  // where the backend gives none, nothing said about cost, the assistant not named where the backend does not say).
  readingHowTitle: 'How this works',
  readingHowKept: 'It doesn’t change the chart or your business data. Every reply is kept here. You can close this window while AI writes.',
  howExistingLead: (offer) => `See how “${offer}” comes across in the answers AI assistants have already given. It shows whether AI understands what you offer.`,
  howExistingSteps: (offer) => ['Press Ask AI.', `AI reads the answers collected for “${offer}” so far.`, 'You get a short written reading here. Ask again later to see if it changes.'],
  howExistingOther: 'To hear what one AI thinks on its own, open “How each AI sees this offer”.',
  howWeightedLead: (offer) => `Hear what one AI assistant thinks of “${offer}” from what it already knows, not from the answers we collected. Useful to compare assistants.`,
  howWeightedSteps: ['Choose an assistant.', 'Press Ask with its name.', 'Read its view here. Choose another assistant to compare.'],
  howSummaryLead: 'One short report on all the answers to this question: the patterns AI sees in them and its advice.',
  howSummarySteps: ['Press Make a summary.', 'An AI assistant reads the answers to this question and writes. You can close this window meanwhile.', 'The summary appears here, often with tables. The menu says when it’s ready.'],
  howSummaryNote: 'Its numbers are the AI’s own count and may differ from the chart. It doesn’t change the chart. Earlier summaries stay here.',
  howWhyLead: 'When AI assistants don’t name your business or don’t give it a place in their answers to this question, ask one why. It helps you find what to add or change.',
  howWhySteps: (chart) => [chart ? 'The line at the top shows what the chart says.' : null, 'Press Ask AI why. AI writes its explanation.', 'Read it, then act: edit what you offer or create a question.'].filter(Boolean),
  howWhyNote: 'It’s AI’s explanation, not a measurement. It doesn’t change the chart. Every reply is kept here. You can close this window while AI writes.',
  summaryWritingMark: ' · writing…',
  summaryReadyMark: ' · ready',
  // Its reading dialog (decision 79: existing summaries load when the item is pressed; a summary is made only on "Make
  // a summary", one AI call per press; the latest finished one is shown with the time it was written, "Copy text").
  // The waiting line promises no time (as the why block's); after 30 minutes without it: "Not ready yet" + "Check
  // again" (the owner's words).
  summaryLoading: 'Loading the summary…',
  summaryCouldntLoad: "Couldn't load the summary",
  summaryNone: 'No summary of the AI answers to this question yet.',
  summaryMake: 'Make a summary',
  summaryMakeNew: 'Make a new summary',
  summaryWriting: 'Writing a new summary… This can take a while.',
  summaryNotReady: 'Not ready yet.',
  summaryCheckAgain: 'Check again',
  // "Check again" whose read failed (the page goes on showing what it has).
  summaryCheckFailed: "Couldn't check for the summary.",
  // The new summary came while its dialog was open: the waiting line says so (the focus stays where it is).
  summaryArrived: 'The new summary is ready.',
  // "21 Oct 2026, 22:16 (BST)": when the summary's answer was written (response.created_at; backend 95).
  summaryMade: (when) => `Made ${when}`,
  summaryCopy: 'Copy text',
  // Build 55-39 P3: the summary's reading window as the design spec accepted on 13 Nov 2026 draws it (function
  // "summary", boards Summary and Phone; owner's questions 5, 7 and 15: every word below approved as listed). The rail:
  // "MADE" (a .col-title: the capitals are CSS's) over the date, Make, the provenance note, the earlier summaries folded
  // (newest first, from the same GET /summaries). While a new one is written the band adds the close-window sentence and
  // "Started 14:20" (the browser's clock at the press), and the summary before it stays under "Previous summary · Made
  // …". None yet: the explanation under the line. Make reads "Starting…" while its POST is on its way. 30 minutes
  // without it: "It may still come…" under "Not ready yet." and the item reads "· not ready yet". The menu's status line
  // says "Summary of AI answers is ready." once. On a phone a table cut at the edge says "Scroll sideways →".
  summaryMadeTitle: 'Made',
  summaryNote: "Written by AI from the answers to this question. Its numbers are the AI's own count and may differ from the chart.",
  summaryEarlier: (n) => `Earlier summaries (${n})`,
  summaryPrevious: 'Previous summary',
  summaryNoneMore: 'An AI assistant reads the answers to this question and writes one summary, often with tables. It takes a few minutes; you can close this window and keep working.',
  summaryStarting: 'Starting…',
  summaryCloseNote: "You can close this window; the menu will say when it's ready.",
  summaryStarted: (time) => `Started ${time}`,
  summaryReadySay: 'Summary of AI answers is ready.',
  summaryNotReadyMore: "It may still come. If it doesn't, please email us at hello@zeroeight.app.",
  summaryNotReadyMark: ' · not ready yet',
  scrollSideways: 'Scroll sideways →',
  // Decision 81 revised (evening, on backend 94: the prompt asks roughly "why am I not in the results"): the owner's
  // words.
  insightWhy: 'Why am I not in AI answers?',
  // Its reading dialog (decision 81: nothing is sent on opening; "Ask AI why" sends one call, "Ask again" a new one).
  // The waiting line promises no time (the backend gives none, question 93).
  whyAsk: 'Ask AI why',
  whyAskAgain: 'Ask again',
  whyWaiting: 'Asking AI… This can take a while.',
  // The answer came while the focus was elsewhere (Close): the waiting line tells it (review of P9, 12 Nov 2026).
  whyAnswered: 'AI answered. The answer is below.',
  // Build 55-39 P3: the why dialog as the design spec accepted on 13 Nov 2026 draws it (function "why", boards Why and
  // Phone; owner's questions 5, 6 and 15: every word below approved as listed). The chart line under the context line
  // states what step 4 showed when the dialog opened: `who` one assistant or several (andList), `their` "its" / "their",
  // `period` the period's button ("All", "30 days", "7 days"); n = 1 reads "its 1 answer" (not in the spec: open for the
  // owner). The intro before asking follows it (never named / named but never given a place). Each reply: "Reply 2 ·
  // today, 14:22 (this session) · newest" (its created_at once a read lists it; "newest" from two replies), the earlier
  // ones folded under "Earlier replies (1)", newest on top. The footer and the two links after the newest reply; the
  // note under "Ask again". The menu item reads "· asking…" while its call is on its way, "· ready" once it came while
  // no dialog of the question was open (until one is opened).
  whyChartNone: (who, name, n, their, period) => `On the chart: ${who} gave ${name} no position in ${n === 1 ? `${their} 1 answer` : `any of ${their} ${n} answers`} (${period}).`,
  whyChartNamed: (who, name, k, n, their, period) => `On the chart: ${who} named ${name} in ${n === 1 ? `${their} 1 answer` : `${k} of ${their} ${n} answers`} but never gave it a place in a list (${period}).`,
  whyIntroNone: (name) => `Ask an AI assistant why ${name} isn't named in answers to this question.`,
  whyIntroUnranked: (name) => `Ask an AI assistant why ${name} doesn't get a place in answers to this question.`,
  whyNote: "AI's own reasoning about the answers. Check it before you act.",
  whyReply: (n) => `Reply ${n}`,
  whyNewest: 'newest',
  whyEarlier: (n) => `Earlier replies (${n})`,
  // Fix round C of 55-39: the why dialog when the question's GET /responses failed (a direct variant of the approved
  // "Couldn't load …", with the spec's "Earlier replies"), followed by "Try again".
  whyListFailed: "Couldn't load earlier replies.",
  whyFooter: "This is AI's explanation, not a measurement. The chart shows what AI assistants actually answer.",
  whyCopied: 'Text copied.',
  // Not in the spec's word list (open for the owner): Copy text without a clipboard, in the words of the summary's.
  copyFailText: "Couldn't copy. The text is selected below, so you can copy it yourself.",
  whyAskingMark: ' · asking…',
  whyReadyMark: ' · ready',
  // One AI call at a time for the whole page: another one is on its way (the why of another question, or a follow-up
  // question of decision 80, build 55-37 P8).
  aiWaitOther: 'Waiting for another AI answer…',
  // Any non-2xx of the new AI calls (chat, why, summary), word for word (owner, 11 Nov 2026, on the backend's answer:
  // "happy path first"); plain text, not a link.
  aiFailed: 'Something went wrong. Please email us at hello@zeroeight.app, describe what you did step by step and attach a screenshot.',
  // Build 55-41 (contract 1.6.0: the buttons of c:254 "как в накопленных ответах воспринимается оффер" and c:255 "как ИИ
  // воспринимает оффер по своим весам"; judgement calls 55-41, the owner can change every word): the menu's third group,
  // between "Your business" and "This question", for the offer chosen in step 1 (its title under the label, unquoted),
  // with two reading items. Their dialogs reuse the why block's words for the rest: " · asking…" / " · ready", the
  // waiting lines, "Reply n · … · newest", "Earlier replies (n)", "Copy text", "Couldn't load earlier replies." + "Try
  // again", "Ask again" and the owner's words (aiFailed). "How each AI sees this offer" asks one assistant at a time,
  // chosen under "Assistant": "Ask Claude", after a reply of Claude "Ask Claude again".
  sideOffer: 'This offer',
  insightOfferExisting: 'How AI answers see this offer',
  offerExistingIntro: 'AI reads the answers collected for this offer so far and tells you how the offer comes across in them.',
  offerExistingAsk: 'Ask AI',
  insightOfferWeighted: 'How each AI sees this offer',
  offerWeightedIntro: 'Each AI assistant tells you how it sees this offer from what it already knows, not from the collected answers.',
  offerAssistant: 'Assistant',
  offerWeightedAsk: (name) => `Ask ${name}`,
  offerWeightedAskAgain: (name) => `Ask ${name} again`,
  offerNoAssistant: 'No AI assistant is switched on.',
  // Build 55-41, step 3 (contract 1.6.0: "*если присутствует point - тип запроса был "гео" (задан из этой точки)",
  // c:737, again c:1044; GET /points, c:231; the summaries' nested response with llm_id, c:890; judgement calls
  // 55-41, the owner can change every word): a geo question says where it was asked from, a quiet line under it wherever
  // the page names it (step 2, the questions editor, the menu's caption, the reading windows of why and summary, the
  // answer popup with "Map ↗", its PDF and "Copy list"); the offers screen shows the business's own map point(s) of GET
  // /points with "Map ↗" (mapLink / mapLabel's words); the summary's dateline names the assistant that wrote it when GET
  // /llms knows it ("Made 10 Nov 2026, 10:55 (GMT) · by ChatGPT").
  askedFrom: (title) => `Asked from ${title}`,
  mapPoint: (title) => `Map point: ${title}`,
  summaryBy: (name) => ` · by ${name}`,
  // The follow-up chat in the answer popup: owner's decision 80 (11 Nov 2026), reshaped by the design spec the owner
  // accepted on 13 Nov 2026 (docs/design-1.5.0/result.json, function "chat", boards ChatCase1, ChatCase2, ChatStates,
  // Phone; owner's questions 0, 1, 2 and 15: every word below approved as listed). The rows carry no author, so a turn
  // is numbered ("Follow-up 1", never "You asked"); its reply is labelled with its assistant (backend 92: the same
  // assistant as the original answer; contract 1.5.1's llm_id when the row names a known one). No time is promised
  // for a reply (backend 93: limits unknown). Upper case comes from CSS (.col-title / .mentions-title), never from here.
  chatAsk: 'Ask a follow-up',
  chatAskAnother: 'Ask another follow-up',
  // The 44px link under / at the end of the verdict, only while the field is in the flow (a short column, the
  // one-column popup, a phone); on a phone it counts the follow-ups instead, once there are some.
  chatJumpAsk: 'Ask a follow-up ↓',
  chatJumpAskAnother: 'Ask another follow-up ↓',
  chatJumpCount: (n) => `${n} follow-up${n === 1 ? '' : 's'} ↓`,
  // The composer's note: the original answer's assistant as the tabs name it ("ChatGPT · gpt-4o").
  chatNote: (who) => `${who} replies with this answer in mind. Follow-ups don't change the chart.`,
  chatNoteThread: (who) => `${who} replies with the whole conversation in mind. Follow-ups don't change the chart.`,
  chatPlaceholder: 'e.g. Which of these are open late on Fridays?',
  chatSend: 'Send',
  // Owner's question 2: Enter is a new line; ⌘+Enter / Ctrl+Enter sends (the hint inside Send, a fine pointer only;
  // its name stays "Send").
  chatKeysMac: '⌘↵',
  chatKeysOther: 'Ctrl ↵',
  chatTypeQuestion: 'Type a question.',
  // The column's head: "Full answer" (built) with no follow-up, "Answer and 1 follow-up" / "… 2 follow-ups" with them.
  chatColTitle: (n) => `Answer and ${n} follow-up${n === 1 ? '' : 's'}`,
  chatJumpFirst: 'Follow-up 1 ↓',
  // From 2 follow-ups the head line is the jump links: "Original answer · Follow-up 1 · Follow-up 2 (newest)"; from 4
  // "Original answer · Follow-ups 1 2 3 4 (newest)".
  chatNavLabel: (n) => `Conversation: answer and ${n} follow-up${n === 1 ? '' : 's'}`,
  chatNavOriginal: 'Original answer',
  chatNavTurn: (n, newest) => `Follow-up ${n}${newest ? ' (newest)' : ''}`,
  chatNavMany: 'Follow-ups',
  chatNavNumber: (n, newest) => `${n}${newest ? ' (newest)' : ''}`,
  findLabelThread: 'Search the answer and follow-ups',
  // "Original answer · 7 Nov, 23:12 · on the chart" over the original; the section line under the ink rule.
  chatOriginal: 'Original answer',
  chatOnChart: 'on the chart',
  chatSection: 'Follow-ups',
  chatSectionNote: 'Not checked for businesses · not on the chart',
  // A turn's heading: "Follow-up 2 · 10 Nov, 11:16 · newest"; a turn made on this page shows the browser's clock at the
  // press until a list read brings its created_at ("today, 14:22 (this session)").
  chatTurn: (n) => `Follow-up ${n}`,
  chatNewest: 'newest',
  chatSessionTime: (time) => `today, ${time} (this session)`,
  chatReplyFrom: (who) => `Reply from ${who}`,
  // The left column while the answer has follow-ups: it and the verdict describe the original only.
  chatKicker: 'From the original answer',
  chatKickerNote: "Follow-up replies aren't checked for businesses and don't change the chart.",
  // The list of follow-ups (GET /responses?question_id=, read once per question when the popup first opens).
  chatListLoading: 'Looking for follow-ups…',
  chatListChecking: 'Checking for earlier follow-ups…',
  chatListFailed: "Couldn't load follow-ups.",
  // Waiting for a reply: the pending turn and the composer's note.
  chatWaitingTurn: 'waiting for the reply',
  chatAsking: (who) => `Asking ${who}… This can take a while.`,
  chatWaitingNote: (who) => `Waiting for ${who}'s reply…`,
  chatStop: 'Stop waiting',
  // "Stop waiting" pressed, or the connection lost (status 0, 502, 504): backend 92/93, a reply the backend got is
  // stored and GET /responses lists it, so the page checks before sending again (and looks for it by itself every 2
  // minutes for up to 30 while the popup is open: owner's decision of 14 Nov 2026).
  chatStoppedTurn: 'stopped waiting',
  chatStoppedLine: 'Stopped waiting. The reply may still come.',
  chatCheck: 'Check for the reply',
  chatChecking: 'Checking for the reply…',
  chatCheckFirst: 'Check for the reply first.',
  chatNoReplyYet: (who) => `No reply has come yet. Sending again asks ${who} once more.`,
  chatNoReplyTurn: 'no reply yet',
  chatCheckFailed: "Couldn't check for the reply.",
  // The reply came: read out once; with the focus elsewhere, the note row offers the way to it.
  chatReplied: (who) => `${who} replied.`,
  chatNewestLink: 'Newest follow-up ↓',
  // Any other non-2xx (backend 93: the AI call failed, nothing stored): the owner's words under the question.
  chatNotAnswered: 'not answered',
  // An answer or a reply continued more than once (branches, c:610-664 has none): the newest chain is shown. Fix round A
  // of 55-39: the spec's state "Branches in old data" in place of build 55-37's line: one line per other thread under
  // the section line, "This answer has another follow-up thread (1 question, 9 Nov). Show it" (its first question's
  // day; none when the time can't be read); "Show it" opens that thread there, read-only.
  chatOtherThread: (n, day) => `This answer has another follow-up thread (${n} question${n === 1 ? '' : 's'}${day ? `, ${day}` : ''}).`,
  chatShowIt: 'Show it',
  // Polish of 55-39 (album shot 25: an opened thread could not be closed again): "Show it" is a disclosure
  // (aria-expanded); opened it reads "Hide it" and closes the thread again. "Hide it" is the direct variant of the
  // approved "Show it" (the spec lists no closing word), listed as such for the owner.
  chatHideIt: 'Hide it',
  // A listed follow-up whose reply has no text (backend 92/93: a stored reply has one; defensive).
  chatNoReply: "The reply isn't available.",
  // The strip dot of an answer whose follow-up is waited for (read after its label).
  dotWaiting: ', waiting for a reply',
  // Build 55-39 P2, owner's question 3 (option A, accepted on 13 Nov 2026; board ChartFollowups): an answer the page knows
  // has follow-ups (its question's GET /responses read) gets a short ink dash under its dot in the popup's strip, and
  // the position (the answer select) counts them: "Answer 5 of 7 · 7 Nov, 23:12 · 2 follow-ups". The dot's name adds
  // ", 2 follow-up questions" (before ", waiting for a reply"); the key under the select reads "Has follow-ups" while a
  // dash is drawn in the strip. Never on the main chart (no count per point from the backend yet).
  posFollowUps: (n) => ` · ${n} follow-up${n === 1 ? '' : 's'}`,
  // Read by screen readers after the position's zone (the visible count above is hidden from them).
  posFollowUpsSr: (n) => `, ${n} follow-up${n === 1 ? '' : 's'}`,
  dotFollowUps: (n) => `, ${n} follow-up question${n === 1 ? '' : 's'}`,
  followUpKey: 'Has follow-ups',
  // Owner's question 14 (accepted on 13 Nov 2026; board ChatCase1): a quiet line at the bottom of the popup's left column,
  // on every answer, plain text (not a link), for cases such as a business in bold that the backend says was not named.
  answerWrong: 'Something looks wrong in this answer? Tell us at hello@zeroeight.app.',
  addQuestion: 'Add a question',
  // Build 55-52 (contract 1.8.1): a question may be asked in a time of day, or on some days only.
  qeIntro: (offer) => `The questions AI check asks AI assistants about “${offer}”. A new question is asked from tonight, or in the time of day you choose; answers appear on the chart after it is asked.`,
  // Build 55-52 (contract 1.8.1, owner's decision of 4 Dec 2026): the Add form's language (GET /languages, required)
  // and time of day (GET /dayphases, optional: "Any time" sends none). An existing question's are shown, not changed.
  qeLanguageLabel: 'Language',
  qeLanguageChoose: 'Choose a language',
  qeLanguageHint: 'The language the question is written in.',
  qeLanguageMissing: 'Choose the language of the question.',
  qeLanguagesLoading: 'Loading languages…',
  qeLanguagesFailed: 'Couldn’t load the languages, so the question can’t be added yet.',
  qePhaseLabel: 'Time of day',
  qePhaseAny: 'Any time',
  qePhaseOption: (p) => `${p.title}, ${p.from}–${p.to} UTC`,
  qePhasesFailed: 'Couldn’t load the times of day; the question can still be added for any time.',
  qeAddedWhen: (w) => `Question added. AI assistants will be asked it ${w}.`,
  qeNone: 'No questions yet.',
  qeAddLabel: 'Add a question',
  qeAddHint: 'As a customer would ask it.',
  qeAdd: 'Add',
  qeAdding: 'Adding…',
  qeEdit: 'Edit',
  qeEditLabel: (t) => `Edit “${t}”`,
  qeDelete: 'Delete',
  qeDeleteLabel: (t) => `Delete “${t}”`,
  qeField: 'Question',
  qeSave: 'Save',
  qeSaving: 'Saving…',
  // Review C3 L1: hedged until the backend answers question 36.
  qeEditHint: 'Answers already collected may stay with this question, though they were given to the earlier wording.',
  // Backend answers of 5 Dec 2026 (questions 141, 145-7): a saved question's language and time of day stay as set.
  qeFixedSettings: 'Language and time of day can’t be changed after a question is added.',
  qeDeleteTitle: 'Delete this question?',
  qeDeleteMore: 'Answers already collected for it may no longer be shown.',
  qeDeleting: 'Deleting…',
  qeKeep: 'Keep it',
  qeBlank: 'Type a question.',
  qeOfferGone: 'This offer is no longer there. Close this and reload the page.',
  qeCheck: 'Please check the question.',
  // Review C3 UX-F8: Rails' "has already been taken" on the question's text, in the words of the duplicate check.
  qeTaken: 'This question is already in the list',
  // Review C3 F4: a write for another offer's questions is on its way (one write at a time for the page).
  qeWaitOther: "Saving a change to another offer's questions…",
  qeGone: 'This question was removed elsewhere.',
  qeCouldntAdd: "Couldn't add the question.",
  qeCouldntSave: "Couldn't save the question.",
  qeCouldntDelete: "Couldn't delete the question.",
  qeAdded: 'Question added. AI assistants will be asked it tonight.',
  // The created question came back inactive (a backend that drops `active`): the status stays true.
  qeAddedIdle: 'Question added. It is marked “Paused” for now.',
  qeAddedLater: 'Question added. It will show when you reload the page.',
  qeSaved: 'Question saved.',
  qeDeleted: 'Question deleted.',
  // Owner's decision 76 (11 Nov 2026): a question that reads "own": false (c:697; what it means is backend question 90)
  // has no Edit and no Delete in the editor, only this quiet line under its text. Step 2 and the matrix do not say it.
  qeReadOnly: "Can't be changed here",
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "own", board OwnQuestions; owner's question 15):
  // one sentence after the intro while any read-only row is listed (backend 90: only the author, the current user, can
  // edit), and the backend's refusal "you is not question owner" in these words (the raw string is never shown).
  qeOthers: 'Questions marked “Can\'t be changed here” were added by someone else. Their answers still show on the chart.',
  qeNotOwner: "This question was added by someone else, so it can't be changed.",
  matrixCaption: (name) => `How often each AI assistant named ${name}, by question`,
  matrixQuestion: 'Question',
  matrixScopeAll: 'All answers',
  matrixScopeLast: (days) => `Last ${days} days`,
  loadingOf: (i, n) => `Loading ${i} of ${n}…`,
  loadedOf: (i, n) => `Loaded ${i} of ${n}.`,
  loadRest: 'Load the rest',
  couldntLoadSome: (k, n) => `${k} of ${n} couldn't be loaded.`,
  cellNamed: (k, n) => (n === 1 ? (k ? 'Named in its only answer' : 'Not named in its only answer') : T.reportNamedOf(k, n)),
  cellNoPlace: 'Not ranked',
  cellNoAnswers: 'No answers yet',
  cellNoAnswersPeriod: 'No answers in this period',
  cellLoading: 'Loading…',
  cellFailed: "Couldn't load",
  cellNotLoaded: 'Not loaded',
  cellLabel: (q, product, words) => `“${q}”, ${product}: ${words}. Show on the chart`,
  matrixNote: "No answers yet: this AI assistant hasn't answered this question so far. Answers appear here as they come in.",
  // Review UX5: the cells the page shows now are shaded.
  matrixCurrentNote: 'Shaded: shown on the page now.',
  // Review UX9: the weakest pair, from the cells loaded (the lowest share; a tie: more answers).
  matrixLeast: (q, p, k, n) => `Named least: “${q}” with ${p}, ${k} of ${n}.`,
  // Owner's decision of 9 Nov 2026 (insights without the backend): totals in "Compare all questions" and, under a
  // question in step 2, how many AI assistants named the business (at least once in the period, of those that answered).
  namedByAssistants: (k, n) => `Named by ${k} of ${n} AI assistants`,
  namedInQuestions: (k, n) => `Named in ${k} of ${n} questions`,
  matrixTotalAll: (k, n) => `${k} of ${n} pairs`,
  matrixAllLlms: 'All assistants',
  matrixAllQuestions: 'All questions',
  matrixTotalsNote: 'Totals: named at least once in this period, out of those that answered.',
  // ТЗ v5 D: "Who else gets named", from the details of the latest answers (up to 14 per assistant), one at a time.
  whoElse: 'Who else gets named',
  rivalsFrom: (parts, period) => `From ${parts}${period}`, // parts: "all 10 ChatGPT answers and all 5 Claude answers"
  // Review M4: `got` of the k answers planned could be read (some failed or were stopped): the line says what the table
  // is built from.
  rivalsPart: (k, total, product, got = k) => (got < k ? (k < total ? `${got} of the latest ${k} ${product} answers` : `${got} of ${k} ${product} answers`)
    : k < total ? `the latest ${k} of ${total} ${product} answers` : k === 1 ? `1 ${product} answer` : `all ${k} ${product} answers`),
  rivalsLoading: (i, n) => `Loading ${i} of ${n} answers…`,
  rivalsLoaded: (i, n) => `Loaded ${i} of ${n} answers.`,
  rivalsFailed: (k, n, whens) => `${k} of ${n} answers couldn't be loaded: ${whens}.`,
  rivalsCols: ['Business', 'Named in', 'Usually', 'Best'],
  rivalsOf: (x, n) => `${x} of ${n}`,
  rivalsPhone: (x, n) => `In ${x} of ${n} answers`,
  rivalsByLlm: (product, x, n) => `${product} ${x} of ${n}`,
  rivalsNoPlace: 'Not ranked',
  dash: '—',
  rivalsShowAll: (n) => `Show all ${n}`,
  rivalsNone: 'No businesses named in these answers.',
  rivalsUsualNote: '“Usually” appears when a business was ranked in more than half of these answers, and in at least three.',
  // Review UX7: no business qualifies: the column goes, this line says why.
  rivalsUsualNone: 'No business was ranked in more than half of these answers.',
  rivalsAnswers: 'Named in these answers',
  // Review L5: a heading per assistant ("ChatGPT · 10"), then date and place only.
  rivalsGroup: (product, n) => `${product} · ${n}`,
  rivalsAnswer: (when, place) => `${when} · ${place}`, // place: "2nd" | "not ranked"
  rivalsAnswerNoPlace: 'not ranked',
  // ТЗ v6 §3: a Google Maps search for a named business, opened by the person in a new tab (the page asks nothing).
  mapLink: 'Map',
  mapLabel: (t) => `Open ${t} in Google Maps (new tab)`,
  // ТЗ v6 §4.3: the owner's business in the AI's own words, from the answers the dialog read.
  aboutTitle: 'What AI says about you',
  aboutIntro: "In the AI's own words, from these answers.",
  aboutSaidIn: (k) => (k === 1 ? 'Said in 1 answer: ' : `Said in ${k} answers: `),
  aboutAnswer: (who, when) => (who ? `${who}, ${when}` : when),
  aboutAnswerLabel: (who, when) => `Open ${who}'s answer of ${when}`,
  aboutMore: (k) => `${k} more`,
  aboutNone: (name) => `AI didn't name ${name} in these answers.`,
  aboutNoQuotes: (name, x, n) => `AI named ${name} in ${x} of ${n} answers but said nothing more about it.`,
  // tz-1.3.0 §A.6: "Suggested from AI answers" (GET /suggested_offerings), on the offers screen and (owner's decision
  // (2) of 5 Nov 2026; chips in their own scroll since package P3) as a card under step 1 of the analytics page; each
  // can be added as an offering (POST /offerings). The AI's titles and argumentation are shown as they come (never
  // translated). Nothing to suggest: no section, so no words for it.
  suggestTitle: 'Suggested from AI answers',
  suggestIntro: (name) => `Found in AI answers about ${name}. Add the ones that are true.`,
  suggestLoading: 'Loading suggestions…',
  suggestCouldntLoad: "Couldn't load suggestions.",
  // Review of 9 Nov 2026: the left menu's item where the count goes when the load failed.
  suggestCountFailed: "couldn't load",
  // The offers screen only (P3: the card shows every suggestion as a chip, in its own scroll).
  suggestShowAll: (n) => `Show all ${n}`,
  // P3: the name of the card's box that scrolls on its own (it takes the focus, so a keyboard scrolls it).
  suggestScrollLabel: 'Suggestions to add',
  suggestAdd: 'Add',
  suggestAdding: 'Adding…',
  suggestAdded: 'Added',
  suggestAddLabel: (t) => `Add “${t}” to what you offer`,
  suggestAddedNote: (t) => `“${t}” is now in What you offer (step\u00a01).`,
  suggestAddedHere: (t) => `“${t}” is now in your list.`,
  suggestAddedLater: (t) => `“${t}” was added. It will show in your list when you reload the page.`,
  suggestCouldntAdd: (t) => `Couldn't add “${t}”.`,
  // Review v6 F5: a 422 without a message: no field to check here.
  suggestRefused: (t) => `Couldn't add “${t}”. It may already be in What you offer.`,
  // A Rails hash 422 comes without its subject ("has already been taken"): the field is put in front.
  suggestTitleField: 'Title',
  // "From your website" (GET /web_offerings; behind WEB_OFFERINGS above): the design spec accepted on 13 Nov 2026,
  // function "webOfferings", boards WebOfferings, Main and Phone; every word approved by the owner's question 15 ("From
  // your website (all, gated)"). The item of the Insights menu reads "From your website · <status>" (the dot drawn by
  // CSS and silent, a comma for screen readers); its panel: the "EXPERIMENTAL" tag (capitals by CSS), the intro with
  // the website's host, the count line, "Listed on" (the newest created_at), the chips (the title as sent) and their
  // detail (the argumentation as sent, clamped to 3 lines with More / Less; "Source: <url as sent>" only when the url
  // is not the business's website). Add, Adding…, Added, the line after an Add and Couldn't add are the suggestions'
  // words above.
  webTitle: 'From your website',
  webExperimental: 'Experimental',
  webIntro: (host) => `What AI found on ${host}. Add the ones that are true.`,
  webFound: (n) => `Found ${n}`,
  webAlready: (n) => `${n} already in What you offer`,
  webReview: (n) => `${n} to review`,
  webListed: (day) => `Listed on ${day}`,
  webSource: (url) => `Source: ${url}`,
  webMore: 'More',
  webLess: 'Less',
  webNoSite: 'Add your website so AI check can read what you offer there.',
  webNothing: "Nothing from your website yet. It's checked by hand for now, so it can take a while.",
  webCheckAgain: 'Check again',
  webAllAdded: 'Everything AI found on your website is already in What you offer.',
  webCouldntLoad: "Couldn't load what AI found on your website.",
  // The panel opened while a business's first GET is on its way: the card's loading line in the page's approved word
  // (cellLoading, compareLoading); the spec's list has no loading word of its own.
  webLoading: 'Loading…',
  // The item's statuses (after "From your website · "): the count to review, or one of these.
  webMarkNoSite: 'add your website',
  webMarkNothing: 'nothing yet',
  webMarkFailed: "couldn't load",
  webMarkAllAdded: 'all added',
  // Screen readers: the count reads ", 4 to review" (boards Main and WebOfferings); the chips' box is named "From your
  // website, to review" (board WebOfferings); new rows from a check are said once by the menu's polite status line.
  webReviewSay: ' to review',
  webScrollLabel: 'From your website, to review',
  webNewSay: (n) => `New from your website: ${n}.`,

  // PROPOSED 55-49, owner may change. "Facts about your business" (contract 1.7.0: GET/POST/PATCH/DELETE /facts, GET
  // /fact_checkings, PATCH /fact_checkings/:id; behind FACTS above; docs/design-facts-55-49/spec.md). One line of
  // thought: a check — one fact, each assistant's answer, the owner's mark, one next step. The owner's decisions of 29
  // Nov 2026 kept: "Correct" / "Wrong" under each answer, the note only after "Wrong", no follow-up chat. Every word is
  // true for a backend that gives the fact to the assistant with the question and for one that does not (unanswered):
  // nothing here says that AI keeps, uses or changes anything. Plain words (B1). unit/facts-55-49.test.js holds the ban
  // list over every facts* word.
  factsTitle: 'Facts about your business',
  // The panel's head: " · The Ned" after the title (the dot drawn by app.js).
  // The item's statuses (after "Facts about your business", the dot drawn by CSS and silent): the words shown, and what
  // readers hear after a comma.
  factsMarkStart: 'start here',
  factsMarkToCheck: (n) => `${n} to check`,
  factsMarkToCheckSay: (n) => `${n} ${n === 1 ? 'answer' : 'answers'} to check`,
  factsMarkWaiting: 'waiting',
  factsMarkWaitingSay: 'waiting for answers',
  factsMarkCount: (n) => `${n} ${n === 1 ? 'fact' : 'facts'}`,
  factsMarkDone: 'done',
  factsMarkDoneSay: 'done for now',
  factsMarkFailed: "couldn't load",
  // The folded phone menu: "Insights · 2 to check".
  factsFoldSay: (n) => `, ${n} fact ${n === 1 ? 'answer' : 'answers'} to check`,
  // The introduction: the first visit, and "How this works" later.
  factsHowTitle: 'How AI repeats your facts',
  // 55-56 (owner, 6 Dec 2026): three short lines — what and how much, how, and the honest line. No time is promised.
  // 55-60: ten cards at a time, from AI answers and from your website.
  factsLead: 'Ten small checks at a time: is what AI and your website say about you right?',
  factsHowLine: 'Write a fact. Each AI assistant is asked once. Then mark its answer: “AI says it right” or “AI got it wrong”.',
  factsHonest: 'The assistants answer our question, not a real customer. Your marks are not sent to AI.',
  factsHow: 'How this works',
  // The made-up example (words only, never data).
  factsExampleShow: 'See a made-up example',
  factsExampleTag: 'Made-up example',
  factsExampleNote: 'Not your business. Nothing here is saved or counted.',
  factsExampleFactLabel: 'Fact:',
  factsExampleFact: 'Open on Sundays, 9:00 to 14:00',
  factsExampleAnswers: [
    { who: 'Example answer 1:', text: 'It is open on Sundays from 9:00 to 14:00.', mark: 'Marked: AI says it right. It says the same.' },
    { who: 'Example answer 2:', text: 'It is open on Sundays from 9:00 to 14:00. Please book a table first.', mark: 'Marked: AI got it wrong. It added booking. The fact does not say that.' },
  ],
  // The add form.
  factsAddFirst: 'Add your first fact',
  factsAddOpen: 'Add a fact',
  factsFactLabel: 'Your fact',
  factsFactHint: 'One true thing, in one clear sentence. Days, times, prices and numbers make it easier to check.',
  factsFactPlaceholder: 'e.g. We are open until midnight on Fridays',
  factsClear: 'Clear: “Dogs are welcome inside.” Too vague: “Best seats.”',
  factsIdeasTitle: 'Need an idea? Press one and finish the sentence.',
  // Each idea: its button, the start of a sentence it puts in an empty field (no one's data), the example it shows.
  factsIdeas: [
    { name: 'Opening hours', start: 'We are open ', example: 'We are open until midnight on Fridays.' },
    { name: 'Holiday hours', start: 'On bank holidays we are ', example: 'On bank holidays we are open from 9:00 to 17:00.' },
    { name: 'Prices', start: 'The price of ', example: 'The price of a set lunch is £14.' },
    { name: 'Booking', start: 'To book, ', example: 'To book, call us or use our website.' },
    { name: 'Dogs', start: 'Dogs are ', example: 'Dogs are welcome inside.' },
    { name: 'Access', start: 'The entrance ', example: 'The entrance has no steps.' },
  ],
  factsIdeaExample: (x) => `Example: “${x}”`,
  factsDetailsLabel: 'More details (optional)',
  factsDetailsHint: 'For example: days, limits, exceptions.',
  factsAdd: 'Add and ask AI',
  factsAdding: 'Adding…',
  factsAddNote: 'Each AI assistant is asked once.',
  factsBlank: 'Write a fact first.',
  factsUnfinished: 'Finish the sentence first.',
  // After a write.
  factsAdded: (t) => `Added “${t}”. Each AI assistant will be asked automatically.`,
  factsSaved: (t) => `Saved “${t}”. AI was not asked again.`,
  factsDeleted: (t) => `Deleted “${t}”.`,
  factsCouldntAdd: "Couldn't add the fact. Your text is still here.",
  factsCouldntSave: "Couldn't save the fact.",
  factsCouldntDelete: "Couldn't delete the fact.",
  factsCouldntLoad: "Couldn't load your facts.",
  factsCouldntSend: "Couldn't save. Try again.",
  factsLoading: 'Loading…',
  // The overview over the list: what to do now.
  factsToCheck: (n) => `${n} ${n === 1 ? 'answer' : 'answers'} to check`,
  factsGoTo: 'Go to the next answer',
  factsMoreWait: (n) => `Waiting for ${n} more ${n === 1 ? 'answer' : 'answers'}.`,
  factsWaitingAll: 'Waiting for answers',
  factsWaitingNote: 'Nothing more to do now. We do not know how long it takes. You can close this page and come back.',
  factsDone: ({ correct = 0, wrong = 0 } = {}) => `Done for now. Every answer here is marked: ${[correct ? `${correct} right` : '', wrong ? `${wrong} wrong` : ''].filter(Boolean).join(', ')}.`,
  factsDoneNote: 'Something new or changed? Add a fact.',
  factsNone: 'No answers have come yet.',
  factsLost: (n) => (n === 1 ? '1 answer has not come.' : `${n} answers have not come.`),
  // A fact's status in the list, after its title.
  factsItemWaiting: 'waiting for answers',
  factsItemMarked: ({ correct = 0, wrong = 0 } = {}) => `marked: ${[correct ? `${correct} right` : '', wrong ? `${wrong} wrong` : ''].filter(Boolean).join(', ')}`,
  factsItemNone: 'no answer yet',
  // Inside a fact.
  factsEdit: 'Edit',
  factsEditLabel: (t) => `Edit “${t}”`,
  factsDelete: 'Delete',
  factsDeleteLabel: (t) => `Delete “${t}”`,
  factsDeleteAsk: 'Delete this fact? Its answers and marks will be gone from this page. You cannot undo this here.',
  factsDeleting: 'Deleting…',
  factsKeep: 'Keep',
  factsEditNote: 'Saving does not ask AI again. The answers below stay as they are.',
  factsSave: 'Save',
  factsSaving: 'Saving…',
  factsEarlierNote: 'An answer from before the last edit is about your old words. To ask about the new words, add a new fact.',
  factsLookFor: '“AI says it right” means it says what your fact says. “AI got it wrong” means it changed your fact or added something untrue. Your marks are not sent to AI.',
  factsReadAll: 'Read all',
  factsShowLess: 'Show less',
  factsInRussian: 'This answer is in Russian.',
  // While it has no mark.
  factsInRussianHelp: 'You can use a translator, or leave it for later.',
  factsMatch: (who) => `Is ${who}'s answer right about your fact?`,
  factsCorrect: 'AI says it right',
  factsWrong: 'AI got it wrong',
  factsCorrectLabel: (who) => `AI says it right: ${who}'s answer`,
  factsWrongLabel: (who) => `AI got it wrong: ${who}'s answer`,
  factsMarkedCorrect: 'Marked: AI says it right',
  factsMarkedWrong: 'Marked: AI got it wrong',
  // While a mark is being changed: the one that stands.
  factsNowCorrect: 'Now marked: AI says it right.',
  factsNowWrong: 'Now marked: AI got it wrong.',
  factsChange: 'Change',
  factsChangeLabel: (who) => `Change your mark on ${who}'s answer`,
  factsCommentLabel: 'What is wrong? (optional)',
  factsCommentHint: 'Saved with this answer. Not sent to the AI assistant.',
  factsCommentOld: "You can replace this note. It can't be removed here.",
  factsSend: 'Save as wrong',
  factsSending: 'Saving…',
  factsWaiting: 'waiting for the answer',
  factsNoAnswer: 'no answer yet',
  // Beside the assistant's name, on an answer given before the fact was last edited.
  factsEarlier: 'answered before the last edit',
  factsFactDone: 'Every answer to this fact is marked.',
  factsNext: (t) => `Next fact: “${t}”`,
  factsWrongTitle: 'What you can do about a wrong answer',
  factsWrongSay: 'Say this fact clearly on your own website and profiles. We cannot change what AI says.',
  factsWrongWords: 'To try other words, add a new fact. An edit does not ask AI again.',
  // PROPOSED 55-67 (owner, 6 Dec 2026: front only for now). "The assistants disagree": a fact whose answers the owner
  // marked both ways (factsDisagree) — said in the overview and inside the fact; its answers to check come first in the
  // weekly check. "Prices in this answer": the £ prices an answer names next to the prices of the owner's fact (priceCheck).
  factsDisagreeNote: (list) => { const titles = asList(list); return (titles.length === 1
    ? `The assistants disagree about “${titles[0]}”: you marked one answer right and one wrong. Start there: something about it online may be unclear.`
    : `The assistants disagree about ${titles.length} facts: ${titles.slice(0, 3).map((t) => `“${t}”`).join(', ')}${titles.length > 3 ? '…' : ''}. Start there: something about them online may be unclear.`); },
  factsDisagreeHere: (right, wrong) => `The assistants disagree: you marked ${listOr(right)} right and ${listOr(wrong)} wrong. Check what your website and Google profile say about this first.`,
  factsPriceAi: (ai) => `Prices in this answer: ${asList(ai).join(', ')}`,
  factsPriceMine: (mine) => `your fact: ${asList(mine).join(', ')}`,
  factsPriceSame: 'same price',
  factsPriceDiffer: 'different price',
  factsQuestion: 'See the question we asked',
  factsQuestionWas: 'The question, as written:',
  factsQuestionRussian: 'It is in Russian.',
  // PROPOSED 55-55 (passport hackathon of 5 Dec 2026; the owner's "++" that night). "This week: 5 to check" replaces the
  // overview's "N answers to check": a batch of 5 answers (FACT_TOPICS order, then newest), "Show 5 more" (never more
  // than 10 shown), "2 of 5 done". A mark is held a few seconds with Undo, then saved by PATCH /fact_checkings/:id
  // (contract 1.8.1 takes only approved / rejected: a saved mark can be changed, never taken back to "not marked", so
  // Undo works only before saving). No "Not sure – ask me later": the contract has no such status.
  factsWeekTitle: (n) => `This week: ${n} small ${n === 1 ? 'check' : 'checks'}`,
  factsWeekProgress: (k, n) => `${k} of ${n} done`,
  factsWeekMore: 'Show 5 more',
  factsWeekOrder: 'AI answers first: facts the assistants disagree on, then opening hours, address, phone and booking, then the rest. Then what your website says.',
  factsWeekRuleTitle: 'How the 10 are chosen',
  // 55-56: the published order as one small line under the intro (same rule as FACT_TOPICS).
  factsWeekRule: 'Which come first: AI answers about opening hours, then address, phone and booking, then the rest, newest first; then what your website says. We go by words in your fact: open, hours, closed or a time; address, street, road or a postcode; phone, call or a number; book, reserve or walk-in.',
  factsWeekFact: 'Your fact:',
  factsWeekRead: 'Read the whole answer',
  // 55-60 (owner, 6 Dec 2026): nothing is sent until Send; a mark waits, "Change" takes it back.
  factsWeekHeld: (right) => (right ? '\u2713 Right. Not sent yet.' : '\u2717 Wrong. Not sent yet.'),
  factsWeekSaved: (right) => (right ? 'Saved: AI says it right.' : 'Saved: AI got it wrong.'),
  factsWeekSaving: 'Saving…',
  factsUndo: 'Change',
  factsUndoLabel: (who) => `Change your mark on ${who}'s answer`,
  factsUndone: 'Mark taken back. Nothing was sent.',
  // 55-60: the batch of 10, two kinds of card (a quiet label on each), Skip, the correction, the owner's box and Send.
  factsKindAi: 'AI says',
  factsKindSite: 'Your website says',
  factsKindSystem: 'System question', // for the questions the backend will send per business (not built yet)
  factsSiteCardSays: 'Your website says:',
  factsSiteRight: 'Right',
  factsSiteWrong: 'Wrong',
  factsSiteRightLabel: (t) => `Right: your website's "${t}"`,
  factsSiteWrongLabel: (t) => `Wrong: your website's "${t}"`,
  factsSiteHeld: (right) => (right ? 'Marked: right. It becomes your fact when you send.' : 'Marked: wrong. Not sent yet.'),
  factsRightIs: 'What\u2019s right? (optional)',
  factsSiteRightIs: 'What\u2019s right?',
  factsSiteRightHint: 'We save this line only if you write what\u2019s right.',
  factsWeekSkip: 'Skip',
  factsWeekSkipped: 'Skipped. It will come back later.',
  factsWeekNotSent: 'Nothing is sent until you press Send.',
  factsVouch: "I'm the owner or a manager here",
  factsVouchDay: (day) => `\u00B7 ${day}`,
  factsWeekSend: 'Send',
  factsWeekNothing: 'Nothing marked yet',
  factsWeekTick: (k) => `${k === 1 ? '1 mark is' : `${k} marks are`} ready. Tick the box to send.`,
  factsWeekReady: (k) => `${k === 1 ? '1 mark' : `${k} marks`} will be sent.`,
  factsWeekSent: (k) => `Sent: ${k === 1 ? '1 mark' : `${k} marks`}. Thank you.`,
  factsWeekSkippedAll: 'Skipped cards come back later.',
  factsWeekNote: 'Add a note',
  // 55-56: the batch all marked (some may still be saving) — a small finish in place of "This week: 5 small checks".
  factsWeekAllDone: (n) => (n === 1 ? "Done. That's this week." : `All ${n} done. That's this week.`),
  // A fact, an answer's fact or a website offer that names vegan, vegetarian, gluten-free, halal or allergens (dietWords).
  factsNotAllergen: 'This is not allergen information.',
  // "Your confirmed facts": a draft of a future page, read-only, from what the page holds; nothing is sent or published.
  factsConfirmedTitle: 'Your confirmed facts',
  factsAllTitle: 'All your facts',
  factsAllHint: 'Edit or delete a fact, see answers that are still on their way, or change an earlier Right or Wrong.',
  // 55-64 (owner, 6 Dec 2026): who sees the facts is not in the contract (backend question 175).
  factsConfirmedNote: 'Not published yet.',
  factsConfirmedLead: 'Facts where you marked an AI answer as right.',
  // 55-64 (owner): who marked it is not in the contract (B-5) — the mark and its day only.
  factsConfirmedWhen: (day) => `Marked right on ${day} \u00B7 from a check`,
  // 55-60 (owner): what the owner confirms ranks first among the sources.
  // 55-64 (owner): Google and Tripadvisor are not sources in the contract.
  factsConfirmedRank: 'What you confirm comes first: before your website and AI.',
  // 55-61 (owner's design v4, 6 Dec 2026): the check's head, the steps, the groups, the cards, Send and its places.
  factsCheckTitle: (n) => `This check: ${n} small ${n === 1 ? 'check' : 'checks'}`,
  factsCheckLead: 'We regularly ask AI assistants what they say about you and compare it with your facts and website.',
  factsStillComing: (n) => (n === 1 ? '1 AI answer is still coming. It will be in your next check.' : `${n} AI answers are still coming. They will be in your next check.`),
  factsStepTap: 'Tap',
  factsStepOr: 'or',
  factsStepEach: 'on each card',
  factsStepIf: 'If it’s wrong,',
  factsStepWrite: 'write',
  factsStepWhat: 'what’s right',
  factsStepDone: 'when you’re done',
  factsStepSkip: 'Not sure? Skip it: it will come back later. You can change any answer before you send.',
  factsGroupAi: 'AI says',
  factsGroupAiN: (n) => `${n} ${n === 1 ? 'answer' : 'answers'}`,
  factsGroupSite: 'Your website says',
  factsGroupSiteN: (n) => `${n} ${n === 1 ? 'line' : 'lines'}`,
  factsSays: (who) => `${who} says:`,
  factsAskAi: (who) => `Is ${who} right?`,
  factsAskSite: 'Is this right?',
  factsRightIsEg: 'e.g. how it really is',
  factsRightHint: 'Leave empty if your fact is correct.',
  factsSiteFixToo: 'Also fix it on your website.',
  factsEditLink: 'My fact has changed',
  factsNowLabel: 'Your fact now',
  factsEditHint: 'Saved when you press Send. The AI answer is not marked as wrong.',
  factsEditSave: 'Save change',
  factsEditCancel: 'Cancel',
  factsEdited: 'Fact changed. It’s saved when you press Send.',
  factsEditUndo: 'Undo',
  factsWas: (t) => `(was: ${t})`,
  factsSendTitle: 'Send your answers',
  factsCounts: (r, w, s, c) => `${r} right · ${w} wrong · ${s} skipped · ${c} ${c === 1 ? 'fact' : 'facts'} changed`,
  factsSendN: (n, k = 0) => `Send ${n} ${n === 1 ? 'answer' : 'answers'}${k ? ` and ${k} fact ${k === 1 ? 'change' : 'changes'}` : ''}`,
  factsSendFacts: (k) => `Send ${k} fact ${k === 1 ? 'change' : 'changes'}`,
  factsCloseCheck: 'Close this check',
  factsTickFirst: 'Tick the box first.',
  factsAllSkipped: 'You skipped everything. Skipped cards come back in a later check.',
  factsToSendNote: (label) => `${String(label).replace(/^Send /, '')} to send`,
  factsSheetTitle: (label) => `${label}?`,
  factsSheetBack: 'Back to the cards',
  factsLeaveTitle: (n, k) => {
    const a = n ? `${n} ${n === 1 ? 'answer' : 'answers'}` : '';
    const f = k ? `${k} fact ${k === 1 ? 'change' : 'changes'}` : '';
    const both = [a, f].filter(Boolean).join(' and ');
    return `${both} ${n + k === 1 ? 'isn’t' : 'aren’t'} sent yet`;
  },
  factsLeaveNote: 'If you close now, they’ll be lost.',
  factsLeaveStay: 'Stay and send',
  factsLeaveGo: 'Close anyway',
  factsSentLine: (n, k, skips, wrongs) => ['Sent. Thank you!',
    [n ? `${n} ${n === 1 ? 'answer' : 'answers'}` : '', k ? `${k} ${k === 1 ? 'fact' : 'facts'} changed` : ''].filter(Boolean).join(', ') + (n || k ? '.' : ''),
    skips ? `${skips} skipped will come back later.` : '',
    wrongs ? 'We’ve noted the wrong ones.' : ''].filter(Boolean).join(' '),
  factsSentPartial: (n, failed) => `Sent: ${n} ${n === 1 ? 'answer' : 'answers'}. ${failed} didn’t go through: try again.`,
  factsCheckClosed: 'Check closed. Skipped cards will come back later.',
  factsConfirmedN: (n) => `${n} ${n === 1 ? 'fact' : 'facts'}`,
  // Website ↔ facts (siteChecks): only plain differences on hours, address, phone, booking, dogs and children.
  factsSiteTitle: 'Your website and your facts',
  factsSiteSays: (q) => `Check this: your website says “${q}”.`,
  factsSiteFact: (q) => `Your fact says “${q}”.`,
  factsSiteNoFact: 'You have no fact about this yet.',
  factsSiteNote: 'Only opening hours, address, phone, booking, dogs and children are compared. When it is not clear, nothing is shown.',
  // The foot, while something is still awaited after the 5-minute window.
  factsStillWaiting: 'Some answers have not come.',
  factsCheckAgain: 'Look for new answers',
  factsCheckNote: 'This does not ask AI again.',
  factsNoneNew: 'No new answers yet.',
  // Screen readers: the answers a check brought are said once by the menu's polite status line.
  factsNewSay: (n) => `Facts: ${n} new ${n === 1 ? 'answer' : 'answers'} to check.`,

  // ТЗ v5 E.1: copying from the answer popup, a link on the right of each column's title; the label turns into
  // "Copied" for 2 s and #answer-status says what was copied. Without a clipboard the text is selected instead.
  // Build 55-39 P2 (owner's questions 4 and 15/16, accepted on 13 Nov 2026): the left column's "Copy summary" is now
  // "Copy list" ("summary" means only "Summary of AI answers"); the answer's link reads "Copy original answer" once the
  // answer has follow-ups, and each reply has its own "Copy reply".
  copyList: 'Copy list',
  copyAnswer: 'Copy answer',
  copyOriginal: 'Copy original answer',
  copyReply: 'Copy reply',
  copied: 'Copied',
  copiedAnswer: 'Answer copied.',
  // "Summary of AI answers"' Copy text (summaryBlock, build 55-37 P7); the popup's list says copiedList.
  copiedSummary: 'Summary copied.',
  copiedList: 'List copied.',
  copiedReply: 'Reply copied.',
  copyFailAnswer: "Couldn't copy. The answer is selected, so you can copy it yourself.",
  // Not in the spec's word list (open for the owner): Copy reply without a clipboard, in the words of Copy answer's.
  copyFailReply: "Couldn't copy. The reply is selected, so you can copy it yourself.",
  copyFailSummary: "Couldn't copy. The summary is selected below, so you can copy it yourself.",
  summaryOurs: ' (your business)',
  summaryNotRanked: ' (not ranked)',
  // ТЗ v5 E.2: searching the full answer.
  findLabel: 'Search the full answer',
  findPlaceholder: 'Search', // review L1: "Search the answer" was cut on a phone; the label says the rest
  findCount: (i, n) => `${i} of ${n}`,
  findTotal: (n) => `${n} match${n === 1 ? '' : 'es'}`, // found, none shown yet: Enter shows the first
  findShort: 'Type 2 or more letters',
  findNone: 'No matches',
  findPrev: 'Previous match',
  findNext: 'Next match',

  // Owner's decision 78 (11 Nov 2026): a table in an AI text sits in its own box that scrolls sideways (mdView in
  // app.js); the box is a named region in the Tab order. Several tables in one text are numbered, so each name differs.
  mdTable: (i, n) => (n > 1 ? `Table ${i} of ${n}` : 'Table'),

  // Common
  couldntLoad: "Couldn't load this page",
  tryAgain: 'Try again',
  checkConnection: 'Check your internet connection.',
  hotelNotFound: 'Business not found',
  hotelNotFoundHint: 'It may have been removed, or the link is wrong.',
  checkField: 'Please check the field', // only for a 422 that comes without a message
};

// Product names for providers from GET /llms; unknown providers show as they come.
// 55-64 (owner's staging, 6 Dec 2026): deepseek_web and grok_web came too — their product names.
export const PROVIDERS = { openai: 'ChatGPT', anthropic: 'Claude', google: 'Gemini', deepseek: 'DeepSeek', grok: 'Grok', xai: 'Grok' };

// ---------------------------------------------------------------- result words and names
// Pure helpers (no DOM): app.js and the node unit tests import them, so every screen says it the same way.

// 1st 2nd 3rd 4th … 11th 12th 13th … 21st 101st 111th.
export const ord = (n) => {
  const t = n % 100;
  const suffix = t >= 11 && t <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th';
  return `${n}${suffix}`;
};

// One rule for the chart, the popup and the summary: ranked = min_position >= 1; named = ranked or mentioned.
const isRanked = (p) => Number.isFinite(p?.min_position) && p.min_position >= 1;
export const isNamed = (p) => isRanked(p) || (p?.mentions_count || 0) > 0;
// Owner's decision 81 revised (11 Nov 2026, evening; backend 94: "все точки на нуле (позиций нет)"): the answers step 4
// shows are there and none of them gives the business a position (unranked: drawn on the chart's bottom lane, named
// without a place or not named). false for no answers or anything that is not a list.
export const noneRanked = (points) => Array.isArray(points) && points.length > 0 && !points.some(isRanked);

// The result of one answer in three words: "named 3rd", "named, not ranked" or "not named".
export const resultShort = (p) => {
  if (isRanked(p)) return `named ${ord(p.min_position)}`;
  return isNamed(p) ? T.statusNamed : T.statusNotNamed;
};

// The assistant's product name: known providers by name, others as they come with a capital first letter (review L3:
// "perplexity" in the tabs, "PERPLEXITY" in the matrix's small caps), else "AI assistant".
export const productName = (llm) => {
  const provider = String(llm?.provider ?? '').trim();
  if (Object.hasOwn(PROVIDERS, provider)) return PROVIDERS[provider];
  // 55-64 (owner, 6 Dec 2026): "anthropic_web" is Claude, "openai_web" is ChatGPT — the product name and "(web)", so
  // people know who it is and it still differs from the plain one. The contract does not say what "_web" does, so
  // nothing more is claimed.
  const web = /^(.+)_web$/i.exec(provider);
  if (web && Object.hasOwn(PROVIDERS, web[1].toLowerCase())) return `${PROVIDERS[web[1].toLowerCase()]} (web)`;
  return provider ? provider.charAt(0).toLocaleUpperCase('en') + provider.slice(1) : T.assistant;
};
export const assistantText = (llm) => {
  const model = String(llm?.model ?? '').trim();
  const name = productName(llm);
  if (!model) return name;
  return name.endsWith(' (web)') ? `${name.slice(0, -6)} (web, ${model})` : `${name} (${model})`;
};

// "20 Oct, 15:57" in the viewer's time zone; the year only when asked for or when it isn't this year.
// Month names come from the platform (en-GB gives "Sept"), never hand-made.
export const fmtWhen = (iso, { year } = {}) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const opts = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  if (year === true || (year === undefined && d.getFullYear() !== new Date().getFullYear())) opts.year = 'numeric';
  return d.toLocaleString('en-GB', opts);
};

// The viewer's zone name at that moment ("GMT+3", "BST"), or null when the platform can't say.
export const zoneName = (iso) => {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(new Date(iso))
      .find((p) => p.type === 'timeZoneName')?.value || null;
  } catch {
    return null;
  }
};

// Review V2 (30 Oct 2026): the zone names of several times, each once, in time order ("BST/GMT" for answers on both
// sides of a clock change), so one line never puts a time under a zone it isn't in; null when one can't be told.
export const zonesOf = (isos) => {
  const names = [];
  for (const iso of [...isos].sort((a, b) => Date.parse(a) - Date.parse(b))) {
    const z = zoneName(iso);
    if (!z) return null;
    if (!names.includes(z)) names.push(z);
  }
  return names.length ? names.join('/') : null;
};

// Local calendar days, in the viewer's time zone. dayKey compares days with their year ("2026-10-20": 20 Oct 2025 and
// 20 Oct 2026 are two days); dayOf says one ("20 Oct", "20 Oct 2025" with the year).
export const dayKey = (d) => d.toLocaleDateString('en-CA');
export const dayOf = (d, year) => d.toLocaleString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });

// "A", "A or B", "A, B or C".
export const orList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items.at(-1)}` : items[0] || '');

// What the "no answers" notice suggests instead: the other active assistants by product name, each once. Another
// model of the same product goes by its full name ("ChatGPT (gpt-4o-mini)"), so the hint never says "Try ChatGPT"
// to someone already looking at ChatGPT.
export const otherAssistants = (current, active) => {
  const own = productName(current);
  const names = active.filter((l) => l !== current && l?.id !== current?.id)
    .map((l) => (productName(l) === own ? assistantText(l) : productName(l)));
  return [...new Set(names)].filter((name) => name !== assistantText(current));
};

// The full sentence for points in time order (created_at, then id): pieces, odd indices bold. It now feeds
// #chart-summary only (read by screen readers); the visible standfirst is findingPieces().
// k = answers that named the business; the latest and the one before it give the result and the time.
// `days` (ТЗ v5 B): the period the points were filtered to (7, 30), said after "this question"; null for all answers.
// `a`: the assistant's name as the page says it (productName, or assistantText where two share a product).
export const standfirstPieces = (points, llm, name, days = null, a = productName(llm)) => {
  const n = points.length;
  const latest = points[n - 1], prev = points[n - 2];
  const when = fmtWhen(latest.created_at);
  const period = T.inLast(days);
  if (n === 1) return T.chartStandfirstOne(a, when, resultShort(latest), period);
  const k = points.filter(isNamed).length;
  if (k === 0) return T.chartStandfirstNone(a, name, n, when, period);
  const rest = [when, resultShort(latest), fmtWhen(prev.created_at), resultShort(prev), period];
  return k === n ? T.chartStandfirstAll(a, name, n, ...rest) : T.chartStandfirstSome(a, name, k, n, ...rest);
};

// The visible finding over the chart (k of n only): pieces, odd indices bold. The latest answer is in the preview.
export const findingPieces = (points, llm, name, days = null) => {
  const n = points.length, a = productName(llm);
  if (n === 1) return days ? T.chartFindingOnePeriod(a, days) : T.chartFindingOne(a);
  const k = points.filter(isNamed).length;
  const period = T.inLast(days);
  return k === 0 ? T.chartFindingNone(a, name, n, period) : k === n ? T.chartFindingAll(a, name, n, period) : T.chartFindingSome(a, name, k, n, period);
};

// ТЗ v5 B, review F5: "the last 7 days" are local calendar days in the viewer's zone, today and the 6 before it: from
// the start of the local day `days − 1` days before `now` (ms), the edge included, so the statistics' "days" (dayKey)
// never count more days than the period has, and a DST change moves nothing. The order is kept. No `days` (null,
// "All"): every point.
export const periodStart = (days, now) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (days - 1)).getTime();
};
export const inPeriod = (points, days, now) => {
  const list = Array.isArray(points) ? points : [];
  if (!days) return list.slice();
  const from = periodStart(days, now);
  return list.filter((p) => Date.parse(p?.created_at) >= from);
};
// The address's `period`: "7" or "30"; anything else (or none) is "All" (null).
export const periodFromUrl = (v) => (v === '7' ? 7 : v === '30' ? 30 : null);

// ---------------------------------------------------------------- the note on the chart and the statistics (ТЗ v4)

// The two lines of the note on the chart: [{ text, strong }] (never bold since ТЗ v5 G 7). k = answers that named the
// business, n = all answers; `touch` says Tap instead of Click. The business is not named: the finding says it.
export const guideLines = (k, n, touch) => {
  const verb = touch ? T.guideTap : T.guideClick;
  return (k === 0 ? T.guideSeeWhich(verb, n === 1) : T.guideOpen(verb, n === 1)).map((text) => ({ text, strong: false }));
};
// The same note in one sentence for screen readers.
export const guideSr = (k) => (k === 0 ? T.guideSrNone : T.guideSrSome);

// What the loaded points add up to (points in time order, as the chart draws them), or null for none:
//   n         all answers;
//   named     answers that named the business (the chart's rule: a place ≥ 1, or mentions_count > 0);
//   notNamed  n − named;
//   ranked    the places given (min_position ≥ 1, finite), best first; m = ranked.length;
//   best      ranked[0] (m ≥ 1), else null;
//   always    the one place of every answer, when all n answers were given the same place (n ≥ 2), else null;
//   usual     the median place, only when the business was given a place in more than half of all answers and in
//             at least 3 (m ≥ 3, m > n / 2), and only when it is one place: with an even m whose two middle places
//             differ there is no usual place (review F3: [1, 1, 9, 9] is neither "Usually 1st" nor "Usually 9th"),
//             else null;
//   days      distinct local dates (dayKey in the viewer's time zone);
//   onlyDay   with days = 1, that day ("22 Oct"; with its year when it isn't this year), else null.
export const answerStats = (points) => {
  const list = Array.isArray(points) ? points.filter((p) => Number.isFinite(Date.parse(p?.created_at))) : [];
  const n = list.length;
  if (!n) return null;
  const named = list.filter(isNamed).length;
  const ranked = list.filter(isRanked).map((p) => p.min_position).sort((a, b) => a - b);
  const m = ranked.length;
  const dates = list.map((p) => new Date(p.created_at));
  const days = new Set(dates.map(dayKey)).size;
  return {
    n, named, notNamed: n - named, ranked, m,
    best: m ? ranked[0] : null,
    always: n >= 2 && m === n && ranked[0] === ranked[m - 1] ? ranked[0] : null,
    usual: m >= 3 && m > n / 2 && ranked[(m - 1) >> 1] === ranked[m >> 1] ? ranked[m >> 1] : null,
    days,
    onlyDay: days === 1 ? dayOf(dates[0], dates[0].getFullYear() !== new Date().getFullYear()) : null,
  };
};

// The statistics line as pieces, joined by " · " on screen and by ". " for screen readers. Each only when it says
// something the finding doesn't: no "n answers", no "named k" and no "not named x" (the finding has k of n). One
// answer: none at all. "Always 1st" when every answer had that place; else "Usually 2nd" (see `usual`), and "Best 1st"
// whenever it differs from it (or there is no usual place).
export const statsPieces = (s) => {
  if (!s || s.n < 2) return [];
  const out = [];
  if (s.always != null) out.push(T.statsAlways(ord(s.always)));
  else {
    if (s.usual != null) out.push(T.statsUsually(ord(s.usual)));
    if (s.m >= 1 && s.best !== s.usual) out.push(T.statsBest(ord(s.best)));
    if (s.named > 0 && s.m === 0) out.push(T.statsNoPlace);
  }
  out.push(s.days === 1 ? T.statsOneDay(s.onlyDay) : T.statsDays(s.days));
  return out;
};

// ---------------------------------------------------------------- where the AI named a business (ТЗ v3 В.2)

// One spelling for comparing the AI's words: no Markdown marks, typographic quotes and dashes made plain, spaces
// collapsed, lower case. Applied to each line of the full answer and to the mention's context and title alike.
export const normMention = (s) => String(s ?? '')
  .replace(/\*\*|__/g, '')
  .replace(/^\s*(?:(?:#{1,6}|[-*+•]|\d+\.)\s+)+/, '')
  .replace(/[‘’‚‛′]/g, "'")
  .replace(/[“”„‟″«»]/g, '"')
  .replace(/[–—−]/g, '-')
  .replace(/…/g, '...')
  .replace(/\s+/g, ' ') // NBSP included
  .trim()
  .toLocaleLowerCase('en');

const isWordChar = (c) => !!c && /[\p{L}\p{N}]/u.test(c);

// Every place `needle` occurs in `hay`; with `whole`, only where it stands as a whole word.
const occurrences = (hay, needle, whole = false) => {
  const out = [];
  if (!needle) return out;
  for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + 1)) {
    if (!whole || (!isWordChar(hay[at - 1]) && !isWordChar(hay[at + needle.length]))) out.push(at);
  }
  return out;
};
// A context shorter than this ("Great cheesecake.") may well be said of several businesses, or in the intro: it
// counts only next to the business's name, or as the last resort.
const SHORT_CONTEXT = 20;

// The lines of the full answer that hold a mention: [first, last] (line indices), or null. `lines` are the texts of
// the answer's lines as shown (a string, or { text, strong: [the bold pieces of that line] }).
// 1. The context (whole; for one over 80 characters also its first 80 cut at a word, as the end may be shortened
//    or rewritten). Where it occurs more than once, or is short, the place that is this business's wins: the one
//    whose lines hold the title as a whole word, else the nearest after the title; a long context found only
//    elsewhere still counts (the first).
// 2. The title as a whole word: a line whose bold piece is exactly the title (as the AI marks its picks), else one
//    whose bold piece holds it as a whole word ("Pullman" in "Pullman Sochi Centre"), else the first one.
// 3. A short context found only away from the title, the first of it.
export function findMention(lines, mention) {
  const segs = [];
  let joined = '';
  (Array.isArray(lines) ? lines : []).forEach((line, idx) => {
    const t = normMention(typeof line === 'string' ? line : line?.text);
    if (!t) return;
    if (joined) joined += ' ';
    const strong = (typeof line === 'string' ? [] : Array.isArray(line?.strong) ? line.strong : []).map(normMention).filter(Boolean);
    const mark = str(typeof line === 'string' ? line : line?.text).match(/^\s*(?:(\d+)[.)]|[-*+•])\s/);
    segs.push({ idx, start: joined.length, end: joined.length + t.length, strong, item: !!mark, num: mark?.[1] ? Number(mark[1]) : null });
    joined += t;
  });
  const touched = (at, len) => segs.filter((g) => g.start < at + len && at < g.end);
  const span = (at, len) => {
    const hit = touched(at, len);
    return hit.length ? [hit[0].idx, hit.at(-1).idx] : null;
  };

  const title = normMention(mention?.recognized?.title);
  const titleAt = occurrences(joined, title, true);
  // The lines this piece of text touches name the business.
  const named = (at, len) => {
    const hit = touched(at, len);
    return hit.length > 0 && titleAt.some((t) => t >= hit[0].start && t + title.length <= hit.at(-1).end);
  };
  // Where a piece of the context belongs to this business (see 1 above); `lone`: any place will do after that.
  const place = (piece, lone) => {
    const at = occurrences(joined, piece);
    if (!at.length) return null;
    const own = at.find((a) => named(a, piece.length));
    if (own !== undefined) return span(own, piece.length);
    let best = -1, gap = Infinity;
    for (const a of at) {
      const before = titleAt.filter((t) => t + title.length <= a).at(-1);
      if (before !== undefined && a - before < gap) { gap = a - before; best = a; }
    }
    if (best >= 0) return span(best, piece.length);
    return lone ? span(at[0], piece.length) : null;
  };

  const context = normMention(mention?.context);
  const long = context.length >= SHORT_CONTEXT;
  if (context) {
    const found = place(context, long);
    if (found) return found;
    if (context.length > 80) {
      let head = context.slice(0, 80);
      if (context[80] !== ' ' && head.lastIndexOf(' ') > 0) head = head.slice(0, head.lastIndexOf(' '));
      head = head.trim();
      const found2 = head ? place(head, true) : null;
      if (found2) return found2;
    }
  }

  if (titleAt.length) {
    const lineOf = titleAt.map((at) => segs.find((g) => g.start <= at && at < g.end)).filter(Boolean);
    // Final review F11 (v2): within a tier, its own list item first: the one numbered as its position ("3." for
    // position 3), else any list item, else the first line ("Unlike **X** in Barnes, …" in the intro comes last).
    const n = Number.isInteger(mention?.position) && mention.position >= 1 ? mention.position : null;
    const best = (list) => (n && list.find((s) => s.num === n)) || list.find((s) => s.item) || list[0];
    const tier = (ok) => { const l = lineOf.filter(ok); return l.length ? best(l) : null; };
    const g = tier((s) => s.strong.includes(title))
      || tier((s) => s.strong.some((b) => occurrences(b, title, true).length > 0))
      || best(lineOf);
    if (g) return [g.idx, g.idx];
  }

  if (context && !long) {
    const at = occurrences(joined, context);
    if (at.length) return span(at[0], context.length);
  }
  return null;
}

// ---------------------------------------------------------------- who else gets named (ТЗ v5 D) and the matrix (C)

// "A", "A and B", "A, B and C".
export const andList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0] || '');

const str = (v) => (v == null ? '' : String(v));
// The businesses an answer named, by place (unranked ones last).
export const rankedMentions = (r) => (Array.isArray(r?.mentions) ? r.mentions.filter((m) => m && typeof m === 'object') : [])
  .slice().sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
// Which of them is the owner's business, for the popup, the printed report and the competitors alike. Same rule as
// the chart: ranked = min_position >= 1; named = ranked or mentions_count > 0. Several mentions at the best position:
// the one with the business's title wins; if none has it, nobody is marked.
export function oursOf(p, mentions, place) {
  const ranked = Number.isFinite(p?.min_position) && p.min_position >= 1;
  const named = ranked || (p?.mentions_count || 0) > 0;
  const sameTitle = (m) => str(m.recognized?.title).trim() !== ''
    && str(m.recognized?.title).trim().toLowerCase() === str(place?.title).trim().toLowerCase();
  const tied = ranked ? mentions.filter((m) => m.position === p.min_position) : [];
  const atBest = tied.length === 1 ? tied[0] : tied.find(sameTitle) || null;
  const bestId = atBest?.recognized?.id;
  return (m) => named && (ranked ? !!atBest && (m === atBest || (bestId != null && m.recognized?.id === bestId)) : sameTitle(m));
}

// ---------------------------------------------------------------- one name for one place (L-2g, owner 4 Dec 2026)

// L-2g (spec: london/docs/L-2g-names-spec.md): one rule for the map and AI check, so their numbers agree. The SOURCE is
// the map's file london/src/lib/placeNames.data.json; this is an exact copy (AI check ships no new file), checked by
// london/scripts/unit/placeNames.test.mjs. Change the JSON first, then copy it here.
export const PLACE_NAMES = {
  version: "L-2j.1 2026-12-06",
  about: "One open list for the map and AI check (L-2g spec, docs/L-2g-names-spec.md). Forms are compared after cleanPlaceName(); a form matches only the whole cleaned name, never a part of it. AI check keeps an exact copy in texts.js (PLACE_NAMES); scripts/unit/placeNames.test.mjs checks they are equal. L-2i (level 2, spec section \"Level 2\"): typeWords, genericWords, connectors and notAreas here; the area names are in placeAreas.data.json (written by scripts/names/areas.mjs from the shipped geo files, loaded lazily); AI check copies it as PLACE_AREAS.",
  typeWords: ["café", "cafe", "kiosk", "bakery", "tea room", "tea rooms", "tearoom", "tearooms", "coffee", "coffee shop", "coffee house", "restaurant", "bar", "deli", "canteen"],
  genericWords: ["the", "and", "of", "at", "in", "on", "by", "near", "a", "an", "hotel", "pub", "inn", "queen", "queens", "king", "kings", "prince", "princess", "duke", "lord", "lady", "royal", "st", "saint"],
  connectors: ["at", "in", "on", "by", "near"],
  joiners: ["of", "and", "the", "a", "an"],
  notAreas: ["angel", "arena", "arsenal", "bank", "borough", "centrale", "city", "cyprus", "grays", "lee", "monument", "oval", "temple"],
  guardAreas: ["soho", "mayfair", "kew", "sheen", "fitzrovia", "bloomsbury", "clerkenwell", "belgravia", "notting hill", "petersham", "ham", "marylebone village", "primrose hill"],
  chains: [
    { id: "pret", display: "Pret A Manger", forms: ["Pret A Manger", "Pret"] },
    { id: "costa", display: "Costa Coffee", forms: ["Costa Coffee", "Costa"] },
    { id: "gails", display: "GAIL's Bakery", forms: ["GAIL's Bakery", "GAIL's", "Gails Bakery", "Gails"] },
    { id: "nero", display: "Caffè Nero", forms: ["Caffè Nero", "Cafe Nero", "Café Nero"] },
    { id: "starbucks", display: "Starbucks", forms: ["Starbucks", "Starbucks Coffee"] },
    { id: "nandos", display: "Nando's", forms: ["Nando's"] },
    { id: "wagamama", display: "wagamama", forms: ["wagamama"] },
    { id: "honest", display: "Honest Burgers", forms: ["Honest Burgers", "Honest Burger"] },
    { id: "francomanca", display: "Franco Manca", forms: ["Franco Manca"] },
    { id: "leon", display: "LEON", forms: ["LEON"] },
    { id: "itsu", display: "itsu", forms: ["itsu"] },
    { id: "wasabi", display: "Wasabi", forms: ["Wasabi", "Wasabi Sushi & Bento"] },
    { id: "greggs", display: "Greggs", forms: ["Greggs"] },
    { id: "dishoom", display: "Dishoom", forms: ["Dishoom"] },
    { id: "flatiron", display: "Flat Iron", forms: ["Flat Iron", "Flat Iron Steak"] },
    { id: "cote", display: "Côte", forms: ["Côte", "Côte Brasserie"] },
    { id: "fiveguys", display: "Five Guys", forms: ["Five Guys", "Five Guys Burgers and Fries"] },
    { id: "pizzaexpress", display: "PizzaExpress", forms: ["PizzaExpress", "Pizza Express"] },
    { id: "mcdonalds", display: "McDonald's", forms: ["McDonald's"] },
    { id: "kfc", display: "KFC", forms: ["KFC", "Kentucky Fried Chicken"] },
    { id: "burgerking", display: "Burger King", forms: ["Burger King"] },
    { id: "prezzo", display: "Prezzo", forms: ["Prezzo"] },
    { id: "zizzi", display: "Zizzi", forms: ["Zizzi"] },
    { id: "ask", display: "ASK Italian", forms: ["ASK Italian"] },
    { id: "wahaca", display: "Wahaca", forms: ["Wahaca"] },
    { id: "pattyandbun", display: "Patty & Bun", forms: ["Patty & Bun"] },
    { id: "blacksheep", display: "Black Sheep Coffee", forms: ["Black Sheep Coffee"] },
    { id: "joeandthejuice", display: "Joe & The Juice", forms: ["Joe & The Juice"] },
    { id: "benugo", display: "Benugo", forms: ["Benugo"] },
    { id: "hawksmoor", display: "Hawksmoor", forms: ["Hawksmoor"] },
  ],
  stopList: [
    { id: "google", display: "Google", forms: ["Google", "Google Maps", "Google Search", "Google Reviews"] },
    { id: "tripadvisor", display: "Tripadvisor", forms: ["Tripadvisor", "Trip Advisor"] },
    { id: "opentable", display: "OpenTable", forms: ["OpenTable", "Open Table"] },
    { id: "deliveroo", display: "Deliveroo", forms: ["Deliveroo"] },
    { id: "ubereats", display: "Uber Eats", forms: ["Uber Eats", "UberEats"] },
    { id: "justeat", display: "Just Eat", forms: ["Just Eat", "JustEat"] },
    { id: "timeout", display: "Time Out", forms: ["Time Out", "TimeOut", "Time Out London"] },
    { id: "yelp", display: "Yelp", forms: ["Yelp"] },
    { id: "instagram", display: "Instagram", forms: ["Instagram"] },
    { id: "tiktok", display: "TikTok", forms: ["TikTok"] },
    { id: "resy", display: "Resy", forms: ["Resy"] },
    { id: "thefork", display: "TheFork", forms: ["TheFork"] },
    { id: "booking", display: "Booking.com", forms: ["Booking.com"] },
    { id: "airbnb", display: "Airbnb", forms: ["Airbnb"] },
  ],
};
// L-2i: the area names of level 2, an exact copy of london/src/lib/placeAreas.data.json (written there by
// london/scripts/names/areas.mjs from the geo files the map ships). The map fetches its file; AI check carries it here.
export const PLACE_AREAS = {
  version: "L-2i 2026-12-05",
  about: "Area names for level 2 of the name rule (docs/L-2g-names-spec.md \"Level 2\"): London borough names, station names and town centre names from the geo files the map ships, cleaned by cleanPlaceName. Written by scripts/names/areas.mjs; placeNames.data.json notAreas lists the ones not used. AI check keeps an exact copy in texts.js (PLACE_AREAS).",
  areas: [
    "abbey road", "abbey wood", "abbey wood village", "acton", "acton central", "acton main line", "acton town",
    "addington village", "addiscombe", "addlestone", "albany park", "aldgate", "aldgate east", "alexandra palace",
    "all saints", "alperton", "ampere way", "anerley", "angel", "angel edmonton", "apsley", "archway", "arena",
    "arnos grove", "arsenal", "ashford", "ashtead", "avenue road", "baker street", "baker street part", "bakers arms",
    "balham", "bank", "bankside and the borough", "banstead", "barbican", "barking", "barking and dagenham",
    "barking riverside", "barkingside", "barnehurst", "barnes", "barnes bridge", "barnet", "barons court",
    "bat and ball", "battersea park", "battersea power station", "bayswater", "beckenham", "beckenham hill",
    "beckenham junction", "beckenham road", "beckton", "beckton park", "becontree", "beddington lane",
    "belgrave walk", "bellingham", "belmont", "belsize park", "belvedere", "bermondsey", "berrylands", "betchworth",
    "bethnal green", "bexley", "bexley village", "bexleyheath", "bexleyheath station", "bickley", "birkbeck",
    "blackfen", "blackfriars", "blackheath", "blackhorse lane", "blackhorse road", "blackwall", "bond street",
    "bookham", "borough", "borough green and wrotham", "boston manor", "bounds green", "bow church", "bow road",
    "bowes park", "box hill and westhumble", "brent", "brent cross", "brent cross west", "brent street", "brentford",
    "brentwood", "brick lane", "bricket wood", "brimsdown", "brixton", "brockley", "bromley", "bromley by bow",
    "bromley north", "bromley south", "brompton cross", "brondesbury", "brondesbury park", "brookmans park",
    "bruce grove", "bruce grove district centre", "buckhurst hill", "burnt oak", "burnt oak broadway",
    "bush hill park", "bushey", "byfleet and new haw", "caledonian road", "caledonian road and barnsbury",
    "camberwell", "cambridge heath", "camden", "camden road", "camden town", "canada water", "canary wharf",
    "canning town", "cannon street", "canonbury", "canons park", "carpenders park", "carshalton",
    "carshalton beeches", "carshalton village", "castle bar park", "caterham", "catford", "catford bridge",
    "centrale", "chadwell heath", "chafford hundred", "chalfont and latimer", "chalk farm", "chancery lane",
    "charing cross", "charlton", "cheam", "cheam village", "cheapside", "chelsea", "chelsfield", "chertsey",
    "cheshunt", "chessington north", "chessington south", "chigwell", "chingford", "chipping barnet", "chipstead",
    "chislehurst", "chiswick", "chiswick park", "chorleywood", "chrisp street", "church end finchley",
    "church street", "city of london", "city thameslink", "clandon", "clapham common", "clapham high street",
    "clapham junction", "clapham north", "clapham south", "clapton", "claygate", "clock house",
    "cobham and stoke dabernon", "cockfosters", "colindale", "colindale the hyde", "collier row", "colliers wood",
    "coombe lane", "coulsdon", "coulsdon south", "coulsdon town", "covent garden", "covent garden strand", "crayford",
    "crews hill", "cricklewood", "crofton park", "crossharbour", "crouch end", "crouch hill", "croxley", "croydon",
    "crystal palace", "cuffley", "custom house for excel", "cutty sark for maritime greenwich", "cyprus", "dagenham",
    "dagenham dock", "dagenham east", "dagenham heathway", "dalston", "dalston junction", "dalston kingsland",
    "dartford", "datchet", "debden", "denham", "denham golf club", "denmark hill", "deptford", "deptford bridge",
    "devons road", "dollis hill", "downham", "drayton green", "drayton park", "dulwich lordship lane",
    "dundonald road", "dunton green", "ealing", "ealing broadway", "ealing common", "ealing road", "earls court",
    "earls court road", "earlsfield", "east acton", "east beckton", "east croydon", "east dulwich", "east finchley",
    "east greenwich", "east ham", "east india", "east putney", "east sheen", "eastcote", "ebbsfleet international",
    "eden park", "edgware", "edgware road", "edgware road bakerloo line", "edgware road church street",
    "edgware road circle line", "edgware road south", "edmonton green", "effingham junction", "egham",
    "elephant and castle", "elephant and castle walworth road", "elm park", "elmers end", "elmstead woods",
    "elstree and borehamwood", "eltham", "elverson road", "embankment", "emerson park", "enfield", "enfield chase",
    "enfield lock", "enfield town", "epping", "epsom", "epsom downs", "erith", "esher", "essex road", "euston",
    "euston square", "ewell east", "ewell west", "eynsford", "fairlop", "falconwood", "farningham road", "farringdon",
    "feltham", "feltham high street", "fenchurch street", "fieldway", "finchley central", "finchley road",
    "finchley road and frognal", "finchley road town centre", "finsbury park", "fleet street", "forest gate",
    "forest hill", "fulham", "fulham broadway", "fulham road", "fulham town centre", "fulwell", "gallions reach",
    "gants hill", "garston", "george street", "gerrards cross", "gidea park", "gipsy hill", "gloucester road",
    "golders green", "goldhawk road", "goodge street", "goodmayes", "gordon hill", "gospel oak", "grange hill",
    "grange park", "gravel hill", "gravesend", "grays", "great portland street", "green lane", "green lanes",
    "green park", "green street", "greenford", "greenhithe", "greenwich", "greenwich west", "grove park",
    "gunnersbury", "hackbridge", "hackney", "hackney central", "hackney downs", "hackney wick", "hadley wood",
    "haggerston", "hainault", "hammersmith", "hammersmith and fulham", "hammersmith town centre", "hampstead",
    "hampstead heath", "hampton", "hampton court", "hampton wick", "hanger lane", "hanwell", "haringey", "harlesden",
    "harold hill", "harold wood", "harringay", "harringay green lanes", "harrington road", "harrow",
    "harrow and wealdstone", "harrow on the hill", "harrow road", "hatch end", "hatton cross", "havering",
    "haydons road", "hayes", "hayes and harlington", "headstone lane", "heathrow central terminals 2 and 3",
    "heathrow terminal 4", "heathrow terminal 5", "hendon", "hendon central", "herne hill", "heron quays", "hersham",
    "high barnet", "high street kensington", "highams park", "highbury and islington", "highgate", "hillingdon",
    "hinchley wood", "hither green", "holborn", "holland park", "holloway road", "homerton", "honor oak park",
    "hornchurch", "hornsey", "horsley", "hounslow", "hounslow central", "hounslow east", "hounslow west", "how wood",
    "hoxton", "hurst green", "hyde park corner", "ickenham", "ilford", "imperial wharf", "ingatestone",
    "island gardens", "isleworth", "islington", "iver", "kempton park", "kemsing", "kenley", "kennington",
    "kensal green", "kensal rise", "kensington", "kensington and chelsea", "kensington high street",
    "kensington olympia", "kent house", "kentish town", "kentish town west", "kenton", "kew bridge", "kew gardens",
    "kidbrooke", "kilburn", "kilburn high road", "kilburn park", "king george v", "king henrys drive", "kings cross",
    "kings cross st pancras", "kings langley", "kings road east", "kings road west", "kingsbury", "kingston",
    "kingston upon thames", "kingswood", "knightsbridge", "knockholt", "ladbroke grove", "ladywell", "lambeth",
    "lambeth north", "lancaster gate", "langdon park", "langley", "latimer road", "lavender hill queenstown road",
    "lea bridge", "leadenhall market", "leatherhead", "lebanon road", "lee", "lee green", "leicester square",
    "lewisham", "leyton", "leyton midland road", "leytonstone", "leytonstone high road", "limehouse",
    "liverpool street", "lloyd park", "london bridge", "london city airport", "london fields", "london marylebone",
    "longfield", "loughborough junction", "loughton", "lower sydenham", "maida vale", "malden manor", "manor house",
    "manor park", "mansion house", "marble arch", "maryland", "marylebone", "marylebone high street",
    "marylebone road", "maze hill", "meopham", "meridian water", "merstham", "merton", "merton park", "mile end",
    "mill hill", "mill hill broadway", "mill hill east", "mitcham", "mitcham eastfields", "mitcham junction",
    "monument", "moor park", "moorgate", "morden", "morden road", "morden south", "mornington crescent", "mortlake",
    "motspur park", "mottingham", "mudchute", "muswell hill", "nags head", "neasden", "new addington", "new barnet",
    "new beckenham", "new cross", "new cross and new cross gate", "new cross gate", "new eltham", "new malden",
    "new oxford street", "new southgate", "newbury park", "newham", "nine elms", "norbiton", "norbury", "north acton",
    "north cheam", "north chingford", "north dulwich", "north ealing", "north finchley", "north greenwich",
    "north harrow", "north sheen", "north weald", "north wembley", "northfields", "northfleet", "northolt",
    "northolt park", "northumberland heath", "northumberland park", "northwick park", "northwood", "northwood hills",
    "norwood junction", "notting hill gate", "nunhead", "oakleigh park", "oakwood", "ockendon", "old street", "ongar",
    "orpington", "osterley", "otford", "oval", "oxford circus", "oxshott", "oxted", "paddington", "palmers green",
    "park royal", "park street", "parsons green", "peckham", "peckham rye", "penge", "penge east", "penge west",
    "perivale", "petts wood", "phipps bridge", "piccadilly circus", "pimlico", "pinner", "plaistow", "plumstead",
    "ponders end", "pontoon dock", "poplar", "portobello", "potters bar", "praed street paddington", "preston road",
    "prince regent", "pudding mill lane", "purfleet", "purley", "purley oaks", "putney", "putney bridge",
    "queens park", "queens road peckham", "queensbury", "queenstown road", "queensway", "queensway westbourne grove",
    "radlett", "rainham", "ravensbourne", "ravenscourt park", "rayners lane", "raynes park", "rectory road",
    "redbridge", "reedham", "reeves corner", "regents park", "richmond", "richmond upon thames", "rickmansworth",
    "riddlesdown", "roding valley", "roman road east", "roman road west", "romford", "rosehill", "rotherhithe",
    "royal albert", "royal oak", "royal victoria", "ruislip", "ruislip gardens", "ruislip manor", "russell square",
    "sanderstead", "sandilands", "selhurst", "selsdon", "seven kings", "seven sisters", "sevenoaks", "shadwell",
    "shenfield", "shepherds bush", "shepherds bush market", "shepherds bush town centre", "shepperton", "shoreditch",
    "shoreditch high street", "shoreham", "shortlands", "sidcup", "sidcup station", "silver street", "slade green",
    "sloane square", "snaresbrook", "sole street", "south acton", "south bermondsey", "south chingford",
    "south croydon", "south ealing", "south greenford", "south hampstead", "south harrow", "south kensington",
    "south kenton", "south merton", "south norwood", "south quay", "south ruislip", "south tottenham",
    "south wimbledon", "south woodford", "southall", "southbank", "southbury", "southfields", "southgate",
    "southwark", "st helier", "st james street", "st jamess park", "st johns", "st johns wood", "st margarets",
    "st mary cray", "st pancras international", "st pauls", "staines", "stamford brook", "stamford hill", "stanmore",
    "star lane", "stepney green", "stockwell", "stoke newington", "stone crossing", "stonebridge park", "stoneleigh",
    "stratford", "stratford high street", "stratford international", "strawberry hill", "streatham",
    "streatham common", "streatham hill", "sudbury and harrow road", "sudbury hill", "sudbury hill harrow",
    "sudbury town", "sunbury", "sundridge park", "sunnymeads", "surbiton", "surrey quays", "sutton", "sutton common",
    "swanley", "swanscombe", "swiss cottage", "sydenham", "sydenham hill", "syon lane", "tadworth",
    "tattenham corner", "teddington", "temple", "temple fortune", "thames ditton", "thamesmead", "theobalds grove",
    "therapia lane", "theydon bois", "thornton heath", "tilbury town", "tolworth", "tooting", "tooting bec",
    "tooting broadway", "tottenham court road", "tottenham court road part", "tottenham hale",
    "totteridge and whetstone", "tower gateway", "tower hamlets", "tower hill", "tufnell park", "tulse hill",
    "turkey street", "turnham green", "turnpike lane", "twickenham", "upminster", "upminster bridge", "upney",
    "upper belvedere", "upper halliford", "upper holloway", "upper norwood crystal palace", "upper warlingham",
    "upton park", "uxbridge", "vauxhall", "victoria", "victoria street", "virginia water", "waddon", "waddon marsh",
    "wallington", "waltham cross", "waltham forest", "walthamstow", "walthamstow central", "walthamstow queens road",
    "walton on thames", "wandle park", "wandsworth", "wandsworth common", "wandsworth road", "wandsworth town",
    "wanstead", "wanstead park", "wapping", "warren street", "warwick avenue", "warwick way tachbrook street",
    "waterloo", "waterloo east", "watford", "watford high street", "watford junction", "watford north",
    "watney market", "wealdstone", "welham green", "wellesley road", "welling", "wembley", "wembley central",
    "wembley park", "wembley stadium", "wentworth street", "west acton", "west brompton", "west byfleet",
    "west croydon", "west drayton", "west dulwich", "west ealing", "west end", "west finchley",
    "west green road seven sisters", "west ham", "west hampstead", "west hampstead thameslink", "west harrow",
    "west horndon", "west india quay", "west kensington", "west norwood", "west norwood tulse hill", "west ruislip",
    "west silvertown", "west sutton", "west wickham", "westbourne park", "westcombe park", "westferry", "westminster",
    "weybridge", "whetstone", "white city", "white hart lane", "whitechapel", "whitton", "whyteleafe",
    "whyteleafe south", "willesden green", "willesden junction", "wimbledon", "wimbledon chase", "wimbledon park",
    "winchmore hill", "woking", "woldingham", "wood green", "wood lane", "wood street", "woodford", "woodgrange park",
    "woodmansterne", "woodside", "woodside park", "woolwich", "woolwich arsenal", "woolwich dockyard",
    "worcester park", "worplesdon", "wraysbury", "yiewsley west drayton",
  ],
};
// A name for comparing only (never shown): accents gone (Caffè = Caffe), lower case, every apostrophe kind deleted
// (Gail's = Gail’s = Gails), "&" = "and", other marks and runs of spaces one space, a leading "The" and a trailing
// "Ltd" / "Limited" dropped (each only if something remains). Nothing fuzzy: Monmouth and Monmouth Coffee Company
// stay two. The map's src/lib/placeNames.ts does exactly the same.
export const cleanPlaceName = (s) => {
  let t = String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’‘`´ʼ′]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  if (t.startsWith('the ') && t.length > 4) t = t.slice(4);
  t = t.replace(/ (?:ltd|limited)$/, '');
  return t;
};
const formsMap = (list) => {
  const out = new Map();
  for (const e of list) for (const f of [e.display, ...e.forms]) out.set(cleanPlaceName(f), e);
  return out;
};
// L-2i: a cleaned name joined without spaces (Tea Rooms = Tearooms; chains too: Pizza Express = PizzaExpress).
const noSpace = (s) => s.replace(/ /g, '');
const CHAIN_FORMS = new Map([...formsMap(PLACE_NAMES.chains)].map(([f, e]) => [noSpace(f), e]));
// 55-57 (review, 6 Dec 2026): the stop list is compared without spaces too, as the map does (Tik Tok = TikTok).
const STOP_FORMS = new Map([...formsMap(PLACE_NAMES.stopList)].map(([f, e]) => [noSpace(f), e]));
const CHAIN_BY_ID = new Map(PLACE_NAMES.chains.map((e) => [e.id, e]));
// L-2i level 2 (owner 5 Dec 2026; spec london/docs/L-2g-names-spec.md "Level 2"; the map's src/lib/placeNames.ts does
// exactly the same): type words (Café, Tea Rooms…), area names from our geo lists (Richmond, East Sheen…) and a linking
// word are taken off the END while a real name remains. TYPES and AREAS without spaces; GENERIC: words never a name alone.
const TYPES = new Set(PLACE_NAMES.typeWords.map((w) => noSpace(cleanPlaceName(w))));
const GENERIC = new Set([...PLACE_NAMES.genericWords, ...PLACE_NAMES.typeWords.flatMap((w) => cleanPlaceName(w).split(' '))]);
const CONNECTORS = new Set(PLACE_NAMES.connectors);
const JOINERS = new Set(PLACE_NAMES.joiners); // a name never ends on these after a cut (Museum of Richmond stays)
// District words not in our geo files (Soho, Kew…): used ONLY by the guard, never cut off (Soho Café stays whole).
const GUARD_AREAS = new Set(PLACE_NAMES.guardAreas.map((a) => noSpace(cleanPlaceName(a))));
const NOT_AREAS = new Set(PLACE_NAMES.notAreas.map((a) => noSpace(cleanPlaceName(a))));
const AREAS = new Set(PLACE_AREAS.areas.map(noSpace).filter((a) => !NOT_AREAS.has(a)));
const MAX_TAIL = 6; // the longest area name has 6 words; a type word 2
// rooms → room: only a word of 4+ letters, not one ending in "ss" (Express stays).
const singular = (w) => (w.length >= 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const isType = (tail) => TYPES.has(tail) || TYPES.has(singular(tail));
// The guard: what remains keeps a word that is not generic, and those words are not an area (Richmond Café stays).
const keepsName = (words) => {
  if (JOINERS.has(words[words.length - 1] ?? '')) return false;
  const named = words.filter((w) => !GENERIC.has(w)).join('');
  return named !== '' && !AREAS.has(named) && !GUARD_AREAS.has(named);
};
// One step: the words without an area / type / linking-word end (that order, the longest first), else null.
const TAIL_TESTS = [(tail) => AREAS.has(tail), (tail) => isType(tail), (tail, n) => n === 1 && CONNECTORS.has(tail)];
const shorter = (words) => {
  for (const test of TAIL_TESTS) {
    for (let n = Math.min(MAX_TAIL, words.length - 1); n >= 1; n--) {
      const rest = words.slice(0, words.length - n);
      if (test(words.slice(words.length - n).join(''), n) && keepsName(rest)) return rest;
    }
  }
  return null;
};
// The key of a place: a chain form (also after taking ends off) → c:<chain id>; else n:<core without spaces, its last
// word singular>; a blank title → id:<recognized id> (never merged); nothing at all → null.
export const placeKey = (title, id) => {
  const t = cleanPlaceName(title);
  if (!t) return id != null && String(id) !== '' ? `id:${id}` : null;
  let words = t.split(' ');
  for (;;) {
    const chain = CHAIN_FORMS.get(words.join(''));
    if (chain) return `c:${chain.id}`;
    const next = shorter(words);
    if (!next) break;
    words = next;
  }
  const last = words.length - 1;
  return `n:${[...words.slice(0, last), singular(words[last] ?? '')].join('')}`;
};
// A website or app (Google, Tripadvisor…), not a place: its stop entry id, else null. Exact after cleaning only
// (compared without spaces, the whole name: Time Out Market is a place).
export const stopEntryOf = (title) => {
  const t = noSpace(cleanPlaceName(title));
  return (t && STOP_FORMS.get(t)?.id) || null;
};
// The chain's display name for a c: key, else ''.
export const chainTitle = (key) => (String(key ?? '').startsWith('c:') ? CHAIN_BY_ID.get(key.slice(2))?.display || '' : '');
// The row's name and its other spellings, from the spellings seen (a Map spelling → count, in the order met): the
// chain's display name, else the most frequent spelling (a tie: the first met); alsoWritten: the others as written
// (those that differ from the name), most frequent first.
export const placeTitles = (key, spell, fallback = '') => {
  let title = chainTitle(key), most = 0;
  if (!title) for (const [t, c] of spell) if (c > most) { title = t; most = c; }
  if (!title) title = fallback;
  const shown = new Set([looksAs(title)]); // differing only in the kind of apostrophe or in capitals: shown once
  const alsoWritten = [...spell].sort((a, b) => b[1] - a[1]).map(([t]) => t)
    .filter((t) => !shown.has(looksAs(t)) && shown.add(looksAs(t)));
  return { title, alsoWritten };
};
// A spelling as a person reads it: every kind of apostrophe as a straight one, capitals ignored (L-2i).
const looksAs = (t) => String(t ?? '').replace(/['’‘`´ʼ′]/g, "'").toLowerCase();

// L-2i: a quote as plain words (the map's lib/answerPlaces.cleanQuote): table rule lines dropped, table pipes out
// (cells joined by a comma), Markdown emphasis (** __ * _word_) and a line's leading # > or list mark removed, spaces collapsed.
const RULE_LINE = /^[\s|:-]*-[\s|:-]*$/;
export const cleanQuote = (text) => str(text).split('\n')
  .filter((line) => !RULE_LINE.test(line))
  .map((line) => line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').replace(/\s*\|\s*/g, ', ').replace(/^\s*(#{1,6}|>)\s+/, '')
    .replace(/^\s*([-+*]|\d+[.)])\s+/, '')) // a list mark (- + * 1. 2)) at a line's start
  .join(' ')
  .replace(/\*+(?!\s)|(?<!\s)\*+/g, '') // stars touching a word; a lone " * " (times sign) stays
  .replace(/__/g, '')
  .replace(/(^|[^\p{L}\p{N}])_([^_]+)_(?=[^\p{L}\p{N}]|$)/gu, '$1$2')
  .replace(/\s+/g, ' ')
  .trim();
// The best quote of one place in one answer (the map's bestQuote): prose before a table row, then the longest sentence
// that contains one of its names (cleaned, without spaces), then length; no quote → null. Each mention's context is
// cleaned; one whose raw text had a "|" came from a table.
export const bestQuote = (all) => {
  const names = [...new Set(all.map((m) => noSpace(cleanPlaceName(m?.recognized?.title))))].filter(Boolean);
  let best = null;
  const offer = (text, score) => { if (!best || score > best.score) best = { text, score }; };
  for (const m of all) {
    const raw = str(m?.context);
    const quote = cleanQuote(raw);
    if (!quote) continue;
    const prose = raw.includes('|') ? 0 : 1;
    offer(quote, prose * 2e6 + quote.length);
    for (const s of quote.split(/(?<=[.!?…])\s+/u).map((x) => x.trim()).filter(Boolean)) {
      const named = names.some((n) => noSpace(cleanPlaceName(s)).includes(n));
      offer(s, prose * 2e6 + (named ? 1e6 : 0) + s.length);
    }
  }
  return best ? best.text : null;
};
// One answer's list without websites and apps, one row per place (L-2g/L-2i): `mentions` as rankedMentions() gives
// them, `isOurs` as oursOf() marks them (the owner's mention is never hidden). A row: { m, all, ours, title,
// alsoWritten, quote }: m its first mention in that order (its position is the AI's own), all its mentions in order
// (all.length > 1: "mentioned again"), title the most frequent spelling in this answer (never a chain's display name),
// quote bestQuote(all). hidden: the websites and apps that answer named (one per entry, however often).
export function answerPlaces(mentions, isOurs = () => false) {
  const rows = new Map();
  const hidden = new Set();
  for (const m of Array.isArray(mentions) ? mentions : []) {
    const title = str(m?.recognized?.title).trim();
    const mine = isOurs(m);
    const stop = mine ? null : stopEntryOf(title);
    if (stop) { hidden.add(stop); continue; }
    const key = placeKey(title, m?.recognized?.id) ?? `m:${rows.size}`;
    const row = rows.get(key) || { m, all: [], ours: false, spell: new Map() };
    row.all.push(m);
    row.ours ||= mine;
    if (title) row.spell.set(title, (row.spell.get(title) || 0) + 1);
    rows.set(key, row);
  }
  return {
    rows: [...rows.values()].map(({ spell, ...row }) => ({
      ...row, ...placeTitles('', spell, str(row.m?.recognized?.title).trim()), quote: bestQuote(row.all),
    })),
    hidden: hidden.size,
  };
}

// ТЗ v5 D.3: who was named in these answers, one row per business. `answers`: [{ p, r, llm }] — the point (time and
// the chart's result), its detail (GET /analytics_data/:id.json) and the assistant's key — each read once. A business
// is its recognized.id when that is an integer, else its title as normMention() spells it; it shows its most frequent
// spelling (a tie: the first met). The owner's business is what oursOf() marks in each answer; a group with the same
// key joins it; it has a row even when it was never named. For each row, over the N answers:
//   x       answers that named it (one mention or more);
//   places  its best place in each of them that ranked it; usual and best by the rule of answerStats (usual only when
//           m ≥ 3, m > N / 2 and the median is one place);
//   byLlm   assistant key → { x, n } (n: that assistant's answers among the N);
//   hits    [{ p, llm, pos }] the answers that named it, newest first (pos: its best place there, or null).
// Sorted by x (most first), then the best place (none last), then the title.
// ТЗ v6 §4.2: also, per row,
//   quotes    [{ p, llm, text }] every non-empty context of its mentions (trimmed, as written), newest answer first;
//   postcode  the UK postcode its quotes give most often (a tie: the newest answer's), else '';
// owner, 24 Oct 2026, per row:
//   map       where to look for it on the map: commonMap() of its mentions' mentionMap() ({ query, basis, extra }, the
//             query in its own spelling of the title; mapsUrl() puts the row's title before `extra`), or null.
//   `question` (the dialog's) stands in for an answer without its own question text.
// L-2g: the key is placeKey() (the map's too), by the title: chains joined, spellings after cleanPlaceName() joined.
const mentionKey = (m) => placeKey(m?.recognized?.title, m?.recognized?.id);
const newestFirst = (u, v) => Date.parse(v.p.created_at) - Date.parse(u.p.created_at) || (v.p.id ?? 0) - (u.p.id ?? 0);
// The answers read ([{ p, r, llm }]), each with its mentions and the owner's mark; `ours(m, isOurs)`: the owner's
// business (marked in that answer, or with a key marked in another).
function markAnswers(answers, place) {
  const list = (Array.isArray(answers) ? answers : []).filter((a) => a && a.p && a.r);
  const marked = list.map((a) => {
    const mentions = rankedMentions(a.r);
    return { a, mentions, isOurs: oursOf(a.p, mentions, place) };
  });
  // The owner's row also keeps its recognized ids (L-2g: a key by title; the owner's business named under another
  // spelling with the same id still joins it).
  const oursKeys = new Set();
  const idKey = (m) => (Number.isInteger(m?.recognized?.id) ? `rid:${m.recognized.id}` : null);
  const keysOf = (m) => [mentionKey(m), idKey(m)].filter(Boolean);
  for (const { mentions, isOurs } of marked) for (const m of mentions) if (isOurs(m)) for (const k of keysOf(m)) oursKeys.add(k);
  return { marked, ours: (m, isOurs) => isOurs(m) || keysOf(m).some((k) => oursKeys.has(k)) };
}

export function rivalRows(answers, place, question = '') {
  const { marked, ours } = markAnswers(answers, place);
  const N = marked.length;
  const keyOf = mentionKey;
  const groups = new Map();
  const group = (key) => {
    if (!groups.has(key)) groups.set(key, { key, ours: key === 'ours', spell: new Map(), per: new Map(), quotes: [], maps: [] });
    return groups.get(key);
  };
  group('ours');
  const llmN = new Map();
  const hidden = new Map(); // L-2g: stop entry id → the answers that named it
  marked.forEach(({ a, mentions, isOurs }, ai) => {
    llmN.set(a.llm, (llmN.get(a.llm) || 0) + 1);
    const lines = answerLines(a.r.response_text);
    // 55-57 (review, 6 Dec 2026): a spelling counts once per answer, as on the map (summary.namedPlaces), so a place
    // written three times in one answer does not outvote two answers when the row's name is chosen.
    const spelt = new Set();
    for (const m of mentions) {
      const k = keyOf(m);
      const mine = ours(m, isOurs);
      const stop = mine ? null : stopEntryOf(m.recognized?.title);
      if (stop) { if (!hidden.has(stop)) hidden.set(stop, new Set()); hidden.get(stop).add(ai); continue; }
      const g = mine ? group('ours') : k ? group(k) : null;
      if (!g) continue;
      const title = str(m.recognized?.title).trim();
      if (title && !spelt.has(`${g.key}\n${title}`)) {
        spelt.add(`${g.key}\n${title}`);
        g.spell.set(title, (g.spell.get(title) || 0) + 1);
      }
      const pos = Number.isFinite(m.position) && m.position >= 1 ? m.position : null;
      const said = str(m.context).trim();
      if (said) g.quotes.push({ p: a.p, llm: a.llm, text: said });
      if (title) g.maps.push({ p: a.p, ...mentionMap(m, a.r, question, lines) });
      const was = g.per.get(ai);
      g.per.set(ai, was === undefined ? pos : was == null ? pos : pos == null ? was : Math.min(was, pos));
    }
  });
  const rows = [...groups.values()].map((g) => {
    const { title, alsoWritten } = placeTitles(g.ours ? '' : g.key, g.spell, g.ours ? str(place?.title).trim() : '');
    const places = [...g.per.values()].filter((v) => v != null).sort((a, b) => a - b);
    const m = places.length;
    const byLlm = new Map([...llmN.keys()].map((l) => [l, { x: 0, n: llmN.get(l) }]));
    const hits = [];
    for (const [ai, pos] of g.per) {
      const { a } = marked[ai];
      byLlm.get(a.llm).x += 1;
      hits.push({ p: a.p, llm: a.llm, pos });
    }
    hits.sort(newestFirst);
    const quotes = g.quotes.slice().sort(newestFirst);
    return {
      key: g.key, title, alsoWritten, ours: g.ours, x: g.per.size, n: N, m,
      usual: m >= 3 && m > N / 2 && places[(m - 1) >> 1] === places[m >> 1] ? places[m >> 1] : null,
      best: m ? places[0] : null,
      byLlm, hits, quotes, postcode: commonPostcode(quotes, title), map: commonMap(g.maps.slice().sort(newestFirst)),
    };
  });
  rows.sort((a, b) => b.x - a.x || (a.best ?? Infinity) - (b.best ?? Infinity)
    || a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }) || (a.ours ? -1 : b.ours ? 1 : 0));
  // L-2g: the websites and apps left out, in mentions (per entry the answers that named it, summed).
  return { n: N, rows, hidden: [...hidden.values()].reduce((s, v) => s + v.size, 0) };
}

// ---------------------------------------------------------------- map links (ТЗ v6 §3)

// The postcode areas of the UK (the letters before the first digit), so "PS5 2AA" or a part number is not taken.
const UK_AREAS = new Set(`AB AL B BA BB BD BF BH BL BN BR BS BT BX CA CB CF CH CM CO CR CT CV CW DA DD DE DG DH DL DN DT
DY E EC EH EN EX FK FY G GL GU GY HA HD HG HP HR HS HU HX IG IM IP IV JE KA KT KW KY L LA LD LE LL LN LS LU M ME MK
ML N NE NG NN NP NR NW OL OX PA PE PH PL PO PR RG RH RM S SA SE SG SK SL SM SN SO SP SR SS ST SW SY TA TD TF TN TQ TR
TS TW UB W WA WC WD WF WN WR WS WV YO ZE`.trim().split(/\s+/));
// A UK postcode as AI assistants write it: upper case, the space optional (a no-break, thin or narrow no-break space
// too). Not a full validator: it stops "Kew TW9 3PS" and "24 Hill Street, TW9 1TW" from being lost; lower case is never
// taken; ukPostcode() also checks the area.
export const UK_POSTCODE = /(?<![\p{L}\p{N}])(GIR[    ]?0AA|[A-PR-UWYZ](?:[0-9][0-9A-HJKPSTUW]?|[A-HK-Y][0-9][0-9ABEHMNPRV-Y]?)[    ]?[0-9][ABD-HJLNP-UW-Z]{2})(?![\p{L}\p{N}])/u;
const UK_POSTCODES = new RegExp(UK_POSTCODE.source, 'gu');

// Every postcode in a text, in its order, each written "TW9 3PS" (one plain space before the last three characters):
// [{ pc, at }] (at: where it starts).
function postcodesIn(s) {
  const out = [];
  for (const m of str(s).matchAll(UK_POSTCODES)) {
    const pc = m[1].replace(/[    ]/g, '');
    if (pc !== 'GIR0AA' && !UK_AREAS.has(pc.match(/^[A-Z]+/)[0])) continue;
    out.push({ pc: `${pc.slice(0, -3)} ${pc.slice(-3)}`, at: m.index });
  }
  return out;
}

// The first postcode in a text, or ''.
export const ukPostcode = (s) => postcodesIn(s)[0]?.pc ?? '';

// Review v6 F11: the postcode of the business `title` in its quote. One postcode (said once or more) is its; with two
// different ones, the first after the title's own words ("Unlike B (TW10 6UZ), A is at TW9 1AA" → TW9 1AA for A);
// the title not in the quote, or nothing after it → '' (no guess).
// Final review F1 (shared quotes, "Café Tarte or The Tea Box …"): `others`, the titles of the answer's other
// mentions. A postcode is not this business's when another business is named between its name and the postcode
// (either way round), or when the quote names only others: "Try Cafe A, Kew, or Cafe B in Barnes (SW13 9AA)" → ''.
export function mentionPostcode(quote, title, others = []) {
  const all = postcodesIn(quote);
  if (!all.length) return '';
  const hay = str(quote).toLocaleLowerCase('en');
  const spansOf = (name) => {
    const t = str(name).replace(/\s+/g, ' ').trim().toLocaleLowerCase('en');
    const out = [];
    if (!t) return out;
    for (let at = hay.indexOf(t); at >= 0; at = hay.indexOf(t, at + 1)) {
      if (!isWordChar(hay[at - 1]) && !isWordChar(hay[at + t.length])) out.push({ start: at, end: at + t.length });
    }
    return out;
  };
  const own = spansOf(title);
  const overlaps = (s) => own.some((o) => s.start < o.end && o.start < s.end);
  const theirs = (Array.isArray(others) ? others : []).flatMap(spansOf).filter((s) => !overlaps(s));
  // Whose is the postcode at `at`: this business's unless another name stands between it and this one's.
  const ours = (at) => {
    if (!theirs.length) return true;
    if (!own.length) return false;
    const before = own.filter((o) => o.end <= at).at(-1);
    if (before) return !theirs.some((s) => s.start >= before.end && s.end <= at);
    const after = own.find((o) => o.start >= at);
    return !theirs.some((s) => s.start >= at && s.end <= after.start);
  };
  let pick = null;
  if (all.every((x) => x.pc === all[0].pc)) pick = all.find((x) => ours(x.at)) ?? null;
  else {
    const t = str(title).replace(/\s+/g, ' ').trim();
    if (!t || !own.length) return '';
    pick = all.find((x) => x.at >= own[0].end) ?? null;
    if (pick && !ours(pick.at)) pick = null;
  }
  return pick?.pc ?? '';
}

// The postcode a business's quotes (newest first) give most often (each quote's own, mentionPostcode); a tie: the
// newest one's; none: ''.
function commonPostcode(quotes, title) {
  const seen = new Map();
  for (const q of quotes) {
    const pc = mentionPostcode(q.text, title);
    if (pc) seen.set(pc, (seen.get(pc) || 0) + 1);
  }
  let best = '', most = 0;
  for (const [pc, c] of seen) if (c > most) { best = pc; most = c; }
  return best;
}

// Review v6 F7: a text as pieces for the DOM, each postcode on its own ({ pc }) so it never breaks across lines
// ("W1F" / "0SD"); the words around it as strings. The text itself is unchanged (copy and the PDF read it as is).
export function postcodePieces(s) {
  const text = str(s);
  const out = [];
  let last = 0;
  for (const m of text.matchAll(UK_POSTCODES)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ pc: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Google Maps search for a named business (owner's decisions of 23 and 24 Oct 2026). `where`: what mapQuery() found
// ({ extra }: the words after the title), or, as before, a postcode (added unless the title holds it already). The
// title is cut at 200. '' when there is no title.
// Final review F9: the title is cut by characters, never inside an emoji, and a lone surrogate (from the API) becomes
// U+FFFD, so encodeURIComponent never throws while the popup or the dialog is drawn.
const wellFormed = (s) => s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '�');
const mapTitle = (title) => wellFormed(Array.from(str(title).replace(/\s+/g, ' ').trim()).slice(0, 200).join('')).trim();
export const mapsUrl = (title, where = '') => {
  const t = mapTitle(title);
  if (!t) return '';
  let q = t;
  if (where && typeof where === 'object') {
    // Final review F7: the row's spelling of the title may differ from the one `extra` was made against
    // ("Antipodea Richmond" + "Richmond Soho"): a word the title already says is not repeated.
    const said = new Set(wordsOf(t).map(placeWordKey));
    const extra = wellFormed(str(where.extra)).replace(/\s+/g, ' ').trim().split(' ')
      .filter((w) => w && !(wordsOf(w).length && wordsOf(w).every((x) => said.has(placeWordKey(x))))).join(' ');
    if (extra && t.length + 1 + extra.length <= MAP_QUERY_MAX) q = `${t} ${extra}`;
  } else {
    const pc = str(where).trim();
    if (pc && !t.toUpperCase().replace(/\s/g, '').includes(pc.replace(/\s/g, ''))) q = `${t} ${pc}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
};

// ---------------------------------------------------------------- where to look on the map (owner, 24 Oct 2026)

// The owner's screenshot of 24 Oct 2026: "The Bolt Hole" alone opened another place of that name. The search now
// carries the most precise place the answer gives for the business, from the AI's own words and the question only
// (no request, nothing guessed from outside the answer):
//   1 'postcode'       a full UK postcode in the mention's quote (mentionPostcode);
//   2 'line-postcode'  a full UK postcode after its name on the answer's line (and the sub-lines under it) that names
//                      it, up to the next business in bold;
//   3 'place'          a place said of it there: "in Terrace Gardens", "near Kew Green", "on Hill Street",
//                      "at 24 Hill Street", "24 Hill Street", ", Kew —" or "(Kew)" right after its name; capitalised
//                      words only, up to a punctuation mark, a dash or a lower-case word;
//   4 'intro'          the answer's opening lines (before the first list item or bold name): a postcode district
//                      ("(TW9)") and a place ("Assuming you mean Richmond town centre" → "Richmond");
//   5 'question'       the place in the question: "in Richmond, London", "in Soho", "in the center of Sochi" → "Sochi"
//                      (a question typed in lower case: its lower-case words too);
//   6 'title'          none of these: the title alone.
// A postcode is enough on its own. Otherwise up to two places (the first two that add a word: words already in the
// title or in an earlier place are not repeated; a district code of the intro or question only when no place name is
// added — final review F1), and before them a kind of business said
// right after the name ("X café", "X is a small bakery") or passed as `kind`, when the title doesn't say it already.
// `basis` is the level of the first thing added. Nothing is added past MAP_QUERY_MAX characters.
export const MAP_BASES = ['postcode', 'line-postcode', 'place', 'intro', 'question', 'title'];
const MAP_QUERY_MAX = 120;

// The AI's words as read here: NFC, Markdown marks off, typographic quotes plain, spaces single, a line break a stop.
const mapText = (s) => str(s).normalize('NFC')
  .replace(/\*\*|__|`/g, ' ')
  .replace(/[‘’‚‛′]/g, "'")
  .replace(/[“”„‟″«»]/g, '"')
  .replace(/\s*\n\s*/g, ' ¶ ')
  .replace(/\s+/g, ' ')
  .trim();
// One character for one: lower case, accents off ("Café" = "cafe"), so offsets in it are offsets in the text.
const mapKey = (s) => s.split('').map((c) => {
  const f = c.normalize('NFD').replace(/\p{M}+/gu, '').toLocaleLowerCase('en');
  if (f.length === 1) return f;
  const l = c.toLocaleLowerCase('en');
  return l.length === 1 ? l : c;
}).join('');
// Where the title stands in a text (mapText) as whole words: [{ start, end }].
const titleSpans = (text, title) => {
  const t = mapKey(mapText(title));
  if (!t) return [];
  const hay = mapKey(text);
  return occurrences(hay, t, true).map((at) => ({ start: at, end: at + t.length }));
};
// A word's key for "already said": accents off, lower case, a possessive "'s" off.
const placeWordKey = (w) => mapKey(w).replace(/'s$/, '');
const wordsOf = (s) => mapText(s).split(/[^\p{L}\p{N}']+/u).filter(Boolean);

// Words and punctuation, each { w } (a word: letters, digits, inner ' - &) or { p } (anything else; "¶" a line break).
const TOKEN = /([\p{L}\p{N}](?:[\p{L}\p{N}'&-]*[\p{L}\p{N}])?)|([^\s\p{L}\p{N}]+)/gu;
const tokens = (text) => [...text.matchAll(TOKEN)].map((m) => (m[1] ? { w: m[1] } : { p: m[2] }));
const isCap = (w) => /^\p{Lu}/u.test(w);
const keyIn = (set, w) => !!w && set.has(placeWordKey(w));

// Before a place: "in Kew", "near Kew Green"; "on" and "at" only before a street or a house number ("on Hill
// Street", "at 24 Hill Street", not "on Sundays", "at The Ivy").
const PLACE_BEFORE = new Set('in near off opposite beside around outside'.split(' '));
const STREET_BEFORE = new Set(['on', 'at']);
// The intro also says "Assuming you mean Richmond".
const INTRO_BEFORE = new Set([...PLACE_BEFORE, 'mean', 'across']);
// Final review F9: Russian questions too ("Лучшие кафе в Москве?"); "на" only before a capital (see questionPlace).
const QUESTION_BEFORE = new Set(['in', 'near', 'around', 'at', 'в', 'во', 'около', 'возле']);
// Final review F5 (v1), F6 (v1): a place the AI denies ("not in Richmond", "rather than in Soho") or a medium it
// names ("featured in the Evening Standard") is no place of the business.
const NOT_BEFORE = new Set('not than unlike instead featured praised seen mentioned listed reviewed rated named included voted written covered'.split(' '));
// Lower-case words skipped before a place's name: "in the heart of Soho", "in central London", "in the center of Sochi".
const PLACE_LEAD = new Set('the of heart middle center centre central city town downtown old historic part very area'.split(' '));
// Small words inside a place's name, only between two capitalised ones: "Kingston upon Thames", "Isle of Dogs".
const PLACE_JOIN = new Set('upon on of de la le du del sur am'.split(' '));
const STREET_WORDS = new Set(`street st road rd lane avenue ave parade square sq place row walk way terrace gardens garden
hill green mews yard court crescent close drive grove passage arcade market quay wharf embankment broadway circus gate
rise bridge strand park boulevard blvd`.trim().split(/\s+/));
// Final review F3 (v2): abbreviations written with a dot ("St. John's Wood", "St. Ives"); alone they are no place.
const PLACE_ABBR = new Set('st mt rd ft'.split(' '));
// Final review F7: a street word left alone ("Park" of "Richmond Park" after "The Richmond Hill Hotel", "the Green")
// says nothing; these few name a place on their own.
const STREET_ALONE = new Set(['strand', 'broadway']);
// A place's name has none of these: the first word, or any word.
const NON_PLACE = new Set(`
the a an my our your his her its their this that these those it we you they he she there here what which who also
if while when as best top great good nice all some many most every each both any no not one
monday tuesday wednesday thursday friday saturday sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays
january february march april may june july august september october november december
christmas xmas easter halloween valentine valentine's ramadan diwali
english british french italian spanish australian american japanese chinese indian thai greek turkish basque mexican
korean vietnamese lebanese portuguese german european asian mediterranean middle nordic scandinavian
michelin guardian telegraph standard tatler time timeout google tripadvisor instagram tiktok facebook deliveroo uber
ubereats opentable yelp airbnb booking reddit chatgpt
spring summer autumn fall winter morning afternoon evening night zone
addition fact particular general short summary total style terms
vogue eater conde condé nast infatuation hot squaremeal observer independent financial
georgian victorian edwardian regency tudor elizabethan art gothic baroque palladian
pret starbucks costa greggs wagamama nando's nandos mcdonald's mcdonalds itsu wasabi
`.trim().split(/\s+/).map(placeWordKey));
// Words that make a name a business's, not a place's ("near Gail's Bakery"); and the kinds said of a business.
const MAP_BUSINESS = new Set(`bakery bakeries cafe cafes coffeehouse restaurant restaurants hotel hotels pub pubs bar bars
shop shops store stores bistro brasserie eatery patisserie deli diner inn tavern salon clinic studio kitchen grill
canteen cafeteria hostel guesthouse b&b spa gym gallery boutique chain branch`.trim().split(/\s+/).map(placeWordKey));
const MAP_KINDS = new Set(`bakery cafe café coffeehouse restaurant hotel pub bar bistro brasserie patisserie deli diner inn
tavern salon clinic studio hostel guesthouse spa gym gallery boutique`.trim().split(/\s+/).map(placeWordKey));
// A place that names nothing on its own ("the City", "Town Centre").
const GENERIC_PLACE = new Set(`city town centre center area village district neighbourhood neighborhood region county
borough downtown uptown old new north south east west central upper lower greater inner outer the heart middle side
end high`.trim().split(/\s+/));
// In a question typed in lower case, words that end a place ("in soho with kids", "in richmond for brunch").
// (Built on first use: STOP_WORDS is declared further down.)
let questionStop = null;
const isQuestionStop = (w) => {
  questionStop ??= new Set([...STOP_WORDS].filter((x) => !/^(?:london|england|uk|british|city|town|centre|center|central|north|south|east|west|greater)$/.test(x))
    .concat('tonight today tomorrow now weekend weekends breakfast brunch lunch dinner food eat drink drinks coffee kids family families dogs dog'.split(' ')));
  return questionStop.has(w);
};

const POSTCODE_DISTRICT = /(?<![\p{L}\p{N}])([A-Z]{1,2}[0-9][0-9A-Z]?)(?![\p{L}\p{N}])/gu;
const isDistrict = (s) => /^[A-Z]{1,2}[0-9][0-9A-Z]?(?: [0-9][A-Z]{2})?$/.test(s);

// A place's name from token j on: { words, end } (end: the token after it), or null. `lower`: lower-case words count
// (a question typed in lower case). `street`: only a street ("Hill Street") or what follows a house number.
function placeAt(toks, j, { lower = false, street = false, max = 4, join = true } = {}) {
  let k = j;
  if (toks[k]?.p === '"' || toks[k]?.p === "'") k += 1;
  while (toks[k]?.w && !isCap(toks[k].w) && PLACE_LEAD.has(toks[k].w.toLocaleLowerCase('en')) && toks[k + 1]?.w) k += 1;
  let num = false;
  if (toks[k]?.w && /^\d+[a-zA-Z]?(?:-\d+[a-zA-Z]?)?$/.test(toks[k].w)) { num = true; k += 1; }
  const words = [];
  const fits = (w) => (isCap(w) || (lower && !isQuestionStop(w.toLocaleLowerCase('en')) && !keyIn(MAP_KINDS, w))) && !/\d/.test(w);
  while (k < toks.length && words.length < max) {
    const w = toks[k].w;
    if (!w) break;
    if (words.length && keyIn(NON_PLACE, w)) break;
    if (fits(w)) {
      words.push(w); k += 1;
      // "St. John's Wood": the dot of an abbreviation doesn't end the place.
      if (PLACE_ABBR.has(w.toLocaleLowerCase('en')) && toks[k]?.p === '.' && toks[k + 1]?.w && isCap(toks[k + 1].w)) k += 1;
      continue;
    }
    if (join && words.length && PLACE_JOIN.has(w) && toks[k + 1]?.w && isCap(toks[k + 1].w) && !keyIn(NON_PLACE, toks[k + 1].w)) { words.push(w); k += 1; continue; }
    break;
  }
  while (words.length && PLACE_JOIN.has(words.at(-1))) { words.pop(); k -= 1; }
  if (!words.length) return null;
  if (street && !num && !keyIn(STREET_WORDS, words.at(-1))) return null;
  if (num && !keyIn(STREET_WORDS, words.at(-1))) return null;
  // "near Gail's bakery", "near Ole & Steen": a business, not a place.
  const after = toks[k];
  if (after?.w && keyIn(MAP_BUSINESS, after.w)) return null;
  if (after?.p === '&') return null;
  return placeOk(words) ? { words, end: k } : null;
}
function placeOk(words) {
  if (keyIn(NON_PLACE, words[0])) return false;
  // An abbreviation alone ("St"), a currency or an acronym ("GBP", "COVID") is no place.
  if (words.length === 1 && PLACE_ABBR.has(words[0].toLocaleLowerCase('en'))) return false;
  if (words.every((w) => /^\p{Lu}{2,5}$/u.test(w))) return false;
  if (words.some((w) => keyIn(MAP_BUSINESS, w))) return false;
  if (words.every((w) => GENERIC_PLACE.has(placeWordKey(w)) || PLACE_JOIN.has(w))) return false;
  // A possessive at the end is a business ("near Megan's"), not "St James's".
  const last = words.at(-1);
  if (/'s$/i.test(last) && !(words.length > 1 && /^(?:st|saint)$/i.test(words.at(-2)))) return false;
  return true;
}

// The text after the business's name: the quote (the whole of it when the name isn't in it), or the line up to the
// next business in bold (a bold label such as "**Address:**" doesn't end it); '' when the line doesn't name it.
// Final review F1 (v2): it ends where another business of the answer (`others`) is named ("Try Cafe A, Kew, or Cafe B
// in Barnes": Barnes is Cafe B's).
function quoteAfter(context, title, others = []) {
  const text = mapText(context);
  const at = titleSpans(text, title)[0];
  let rest = at ? text.slice(at.end) : text;
  for (const o of others) { const sp = titleSpans(rest, o)[0]; if (sp) rest = rest.slice(0, sp.start); }
  return { text: rest, named: !!at };
}
// Final review F2 (v2): the line also ends where another business of the answer is named in plain text (`others`).
function lineAfter(line, title, others = []) {
  const cut = (s) => {
    let end = s.length;
    for (const o of others) { const sp = titleSpans(s, o)[0]; if (sp && sp.start < end) end = sp.start; }
    return s.slice(0, end).trim();
  };
  const segs = str(line).split('**');
  const label = (s) => s.trim().length <= 30 && /:\s*$/.test(s);
  for (let i = 0; i < segs.length; i++) {
    const seg = mapText(segs[i]);
    const at = titleSpans(seg, title)[0];
    if (!at) continue;
    let rest = seg.slice(at.end);
    const more = [];
    for (let j = i + 1; j < segs.length; j++) {
      // A bold place right after "in" ("in **Terrace Gardens**") is read; any other bold name ends the line here.
      const before = (more.length ? more.at(-1) : rest).trimEnd();
      if (j % 2 && !label(segs[j]) && !/(?:^|\s)in$/.test(before)) break;
      more.push(segs[j]);
    }
    if (more.length) rest = `${rest} ${mapText(more.join(' '))}`;
    return cut(rest);
  }
  const whole = mapText(line);
  const at = titleSpans(whole, title)[0];
  return at ? cut(whole.slice(at.end)) : '';
}

// The first place said of the business in a piece of text that follows its name (or a quote without it).
function placeIn(text, rightAfterName) {
  const toks = tokens(text);
  // Final review F4 (v1): a street that opens the quote, or that follows the name after a dash or a colon, up to
  // punctuation: "**Asha's** — Newhall Street.", "Hilton Street, big plates".
  const s0 = rightAfterName && toks[0]?.p && /^(?:[—–:]|-)$/.test(toks[0].p) ? 1 : 0;
  const w0 = (toks[s0]?.w || '').toLocaleLowerCase('en');
  if ((s0 || !rightAfterName) && w0 && !PLACE_BEFORE.has(w0) && !STREET_BEFORE.has(w0) && !keyIn(NON_PLACE, w0)) {
    const got = placeAt(toks, s0, { street: true, max: 4, join: false });
    if (got && (!toks[got.end] || toks[got.end].p)) return got.words.join(' ');
  }
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (i === 0 && rightAfterName && (t.p === ',' || t.p === '(')) {
      // "The Cheesecake Shop, Kew — 1 Station Parade", "Antipodea (Richmond)".
      const got = placeAt(toks, 1, { max: 3 });
      if (got) {
        const nx = toks[got.end];
        const closes = t.p === '(' ? !!nx?.p && nx.p.startsWith(')')
          : !nx || (!!nx.p && (/^[—–:(¶]/.test(nx.p) || nx.p === '-' || (/^[.,]$/.test(nx.p) && got.end + 1 === toks.length))) || /^\d/.test(nx.w || '');
        if (closes && !/^\d/.test(toks[1].w || '')) return got.words.join(' ');
      }
      continue;
    }
    if (!t.w) continue;
    const lw = t.w.toLocaleLowerCase('en');
    if (NOT_BEFORE.has((toks[i - 1]?.w || '').toLocaleLowerCase('en'))) continue;
    if (PLACE_BEFORE.has(lw)) {
      const got = placeAt(toks, i + 1);
      if (got) return got.words.join(' ');
    } else if (STREET_BEFORE.has(lw)) {
      const got = placeAt(toks, i + 1, { street: true });
      if (got) return got.words.join(' ');
    } else if (/^\d+[a-zA-Z]?$/.test(t.w) && toks[i + 1]?.w && isCap(toks[i + 1].w)) {
      const got = placeAt(toks, i, { street: true });
      if (got) return got.words.join(' ');
    }
  }
  return '';
}

// A kind of business said right after its name: "X café", "X is a small bakery" (at most two words between).
function kindIn(text) {
  const toks = tokens(text);
  if (toks[0]?.w && keyIn(MAP_KINDS, toks[0].w)) return toks[0].w.toLocaleLowerCase('en');
  if (toks[0]?.w === 'is' && /^(?:a|an)$/.test(toks[1]?.w || '')) {
    for (let k = 2; k <= 4 && toks[k]?.w; k++) if (keyIn(MAP_KINDS, toks[k].w)) return toks[k].w.toLocaleLowerCase('en');
  }
  return '';
}

// The answer's opening lines: those before the first heading, list item or bold name (at most two).
function introOf(lines) {
  const out = [];
  for (const l of lines) {
    if (out.length === 2 || l.head || l.parts.length > 1 || /^\s*(?:•|\d+[.)])\s/.test(l.text)) break;
    out.push(l.text);
  }
  return out.join('\n');
}
export const answerIntro = (responseText) => introOf(answerLines(responseText));

// The postcode district of a text: of a full postcode, or a code alone ("(TW9)"; one-letter areas such as "E1" only in
// brackets, so "M25" or "A1" in a sentence is none); ''.
function districtIn(s) {
  const full = postcodesIn(s)[0];
  if (full) return full.pc.split(' ')[0];
  for (const m of str(s).matchAll(POSTCODE_DISTRICT)) {
    const code = m[1];
    const area = code.match(/^[A-Z]+/)[0];
    if (!UK_AREAS.has(area) || code === 'CO2') continue;
    const s0 = str(s);
    const bracketed = s0[m.index - 1] === '(' || s0[m.index + code.length] === ')';
    if (area.length === 1 && !bracketed) continue;
    // Final review F10 (v2): outside brackets only where a place is meant ("in SE1", "Borough, SE1"), so "Rated IP68
    // and HD1 ready" gives none.
    if (!bracketed) {
      const before = s0.slice(0, m.index);
      const said = /(?:^|[^\p{L}\p{N}])(?:in|near|around|across|within|of|from|at|postcode|district|area)\s+$/iu.test(before)
        || /\p{Lu}[\p{L}'’-]*,\s+$/u.test(before);
      if (!said) continue;
    }
    return code;
  }
  return '';
}

// The intro's places: [district, place] (either may be missing).
function introPlaces(intro) {
  const out = [];
  const d = districtIn(intro);
  if (d) out.push(d);
  const toks = tokens(mapText(intro));
  for (let i = 0; i < toks.length; i++) {
    const w = toks[i].w;
    if (!w || !INTRO_BEFORE.has(w.toLocaleLowerCase('en'))) continue;
    const got = placeAt(toks, i + 1);
    if (!got) continue;
    // Final review F2 (v1): one ", <place>" after it, which tells same-named towns apart ("Richmond, North
    // Yorkshire, here are …"); only when it ends there, so "In Richmond, Antipodea is …" adds no business.
    const words = got.words.slice();
    if (toks[got.end]?.p === ',' && words.length < 3) {
      const more = placeAt(toks, got.end + 1, { max: 3 - words.length });
      if (more && (!toks[more.end] || toks[more.end].p)) words.push(...more.words);
    }
    out.push(words.join(' '));
    break;
  }
  return out;
}

// The question's place: its full postcode; else the first "in/near/around/at <place>", with one ", <place>" after
// it ("in Richmond, London"; a question with no capital after its first letter reads lower-case words too); else its
// district; ''.
function questionPlace(q) {
  const text = mapText(q);
  const pc = postcodesIn(text)[0]?.pc;
  if (pc) return pc;
  const lower = !/\p{Lu}/u.test(text.slice(1));
  const toks = tokens(text);
  for (let i = 0; i < toks.length; i++) {
    const w = toks[i].w;
    const lw = (w || '').toLocaleLowerCase('en');
    // Final review F3 (v1): "on Brick Lane" (a street only), F9: "на Арбате" (a capital only).
    const street = lw === 'on';
    if (!w || !(QUESTION_BEFORE.has(lw) || street || (lw === 'на' && !lower))) continue;
    const got = placeAt(toks, i + 1, { lower: lower && !street, max: lower ? 2 : 3, street });
    if (!got) continue;
    const words = got.words.slice();
    if (toks[got.end]?.p === ',' && words.length < 3) {
      const more = placeAt(toks, got.end + 1, { lower, max: 3 - words.length });
      if (more) words.push(...more.words);
    }
    return words.join(' ');
  }
  const d = districtIn(text);
  if (d) return d;
  // Final review F3 (v1): no preposition, the capitalised words that end the question after a lower-case word ("Best
  // brunch spots Shoreditch", "Best Indian restaurant Birmingham"); not in a question typed in lower case, nor in one
  // written in Title Case.
  if (lower) return '';
  let j = toks.length - 1;
  while (j >= 0 && toks[j].p) j -= 1;
  let k = j;
  while (k >= 0 && toks[k].w && isCap(toks[k].w) && !/\d/.test(toks[k].w)) k -= 1;
  // Other capitals only at the start, "I", or a word that is no place ("Indian"): "Best Fish and Chips" gives none.
  const plain = toks.slice(1, k).every((x) => !x.w || !isCap(x.w) || x.w === 'I' || keyIn(NON_PLACE, x.w));
  if (plain && k < j && k >= 0 && toks[k].w && !isCap(toks[k].w)) {
    const got = placeAt(toks, k + 1, { max: 3 });
    if (got && got.end === j + 1) return got.words.join(' ');
  }
  return '';
}

// The query for one mention. `title` the business's; `context` its quote; `line` the answer's line(s) naming it
// (mentionLine); `intro` the answer's opening (answerIntro); `question` the question asked; `kind` a kind of business
// when one is known for sure (none on the analytics page: it doesn't load the categories). → { query, basis, extra }
// (extra: the words after the title).
export function mapQuery({ title, context = '', line = '', intro = '', question = '', kind = '', others = [] } = {}) {
  const t = mapTitle(title);
  if (!t) return { query: '', basis: 'title', extra: '' };
  const done = (extra, basis) => ({ query: extra ? `${t} ${extra}` : t, basis: extra ? basis : 'title', extra });
  const fits = (extra) => t.length + 1 + extra.length <= MAP_QUERY_MAX;
  const hasPc = (pc) => t.toUpperCase().replace(/\s/g, '').includes(pc.replace(/\s/g, ''));
  // Final review F1, F2 (v2): the answer's other businesses (`others`, their titles) never lend this one a postcode.
  const rivals = (Array.isArray(others) ? others : []).map((o) => str(o).replace(/\s+/g, ' ').trim())
    .filter((o) => o && mapKey(o) !== mapKey(t));

  const pc1 = mentionPostcode(context, t, rivals);
  if (pc1) return hasPc(pc1) ? done('', 'title') : fits(pc1) ? done(pc1, 'postcode') : done('', 'title');
  const lineRest = line ? lineAfter(line, t, rivals) : '';
  const pc2 = postcodesIn(lineRest)[0]?.pc;
  if (pc2) return hasPc(pc2) ? done('', 'title') : fits(pc2) ? done(pc2, 'line-postcode') : done('', 'title');

  const quote = quoteAfter(context, t, rivals);
  const cands = [];
  const place = placeIn(quote.text, quote.named) || (lineRest ? placeIn(lineRest, true) : '');
  if (place) cands.push({ text: place, basis: 'place' });
  // The intro speaks for the whole answer only until it names another business ("… or Cafe B in Barnes" is Cafe B's).
  let introText = mapText(intro);
  for (const o of rivals) { const sp = titleSpans(introText, o)[0]; if (sp) introText = introText.slice(0, sp.start); }
  for (const p of introPlaces(introText)) cands.push({ text: p, basis: 'intro' });
  const qp = questionPlace(question);
  if (qp) cands.push({ text: qp, basis: 'question' });

  // Final review F5 (v1): what its own words deny ("not Soho", "rather than in Richmond") is not taken from the intro
  // or the question.
  const own = mapKey(`${quote.text} ${lineRest}`);
  const denied = (w) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:not|than|unlike|instead of)\\s+(?:(?:in|on|near|at)\\s+)?(?:the\\s+)?${mapKey(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(own);
  // A word's key for "already said": "St" and "Saint" are one; a hyphenated name by its parts too ("Stoke-on-Trent").
  const wkey = (w) => { const x = placeWordKey(w); return x === 'saint' ? 'st' : x; };
  const used = new Set(wordsOf(t).map(wkey));
  const said = (w) => used.has(wkey(w)) || (w.includes('-') && w.split('-').filter(Boolean).every((x) => used.has(wkey(x))));
  let k = str(kind).replace(/\s+/g, ' ').trim() || kindIn(quote.named ? quote.text : '') || kindIn(lineRest);
  if (k && wordsOf(k).every((w) => used.has(wkey(w)))) k = '';
  if (k) for (const w of wordsOf(k)) used.add(wkey(w));
  // Final review F7 (v1), F8 (v2): what is left of a place once the title's words are off must still name one: a
  // street word, a generic word or an abbreviation alone ("Park" of "Richmond Park", "Green" of "Kew Green", "the
  // Green") is none; a whole "Terrace Gardens", "Park Row" or "Strand" is.
  const weak = (w) => (keyIn(STREET_WORDS, w) && !STREET_ALONE.has(placeWordKey(w))) || GENERIC_PLACE.has(placeWordKey(w))
    || PLACE_ABBR.has(w.toLocaleLowerCase('en')) || PLACE_JOIN.has(w);
  const parts = [];
  const take = (c) => {
    if (parts.length === 2) return false;
    const whole = c.text.split(' ');
    const kept = whole.filter((w) => !said(w));
    while (kept.length && PLACE_JOIN.has(kept[0])) kept.shift();
    while (kept.length && PLACE_JOIN.has(kept.at(-1))) kept.pop();
    if (!kept.length || kept.every((w) => GENERIC_PLACE.has(placeWordKey(w)) || PLACE_JOIN.has(w))) return true;
    if (kept.every(weak) && (kept.length === 1 || kept.length < whole.length)) return true;
    if (c.basis !== 'place' && denied(kept[0])) return true;
    const text = kept.join(' ');
    if (!fits([k, ...parts.map((p) => p.text), text].filter(Boolean).join(' '))) return false;
    parts.push({ text, basis: c.basis });
    for (const w of kept) { used.add(wkey(w)); for (const x of w.split('-')) if (x) used.add(wkey(x)); }
    return true;
  };
  // Final review F1 (v1): a district or postcode from the intro or the question is the AI's guess for the whole
  // answer (Richmond is TW9 and TW10): it is added only when no place name is.
  for (const c of cands) if (!isDistrict(c.text) && !take(c)) break;
  if (!parts.length) for (const c of cands) if (isDistrict(c.text) && !take(c)) break;
  const extra = [k && fits(k) ? k : '', ...parts.map((p) => p.text)].filter(Boolean).join(' ');
  return { query: extra ? `${t} ${extra}` : t, basis: parts[0]?.basis || 'title', extra };
}

// The answer's line naming a mention (findMention), with the sub-lines that go with it until a blank line, as written
// ("**" kept); '' when not found. Final review F2 (v2): a sub-line is indented, or starts with an address label
// ("Address: …", "**Location:** …"), and never names another business of the answer (`others`, titles): a plain
// "Cafe B, Kew — TW9 3PS" under Cafe A is Cafe B's.
const ADDRESS_LABEL = /^\s*(?:•\s+)?(?:address|location|where|postcode|post code|find it|find us|directions|area|neighbou?rhood|nearest station|station|tube|map)\s*:/i;
function lineOfMention(lines, mention, others = []) {
  const shown = lines.map((l) => ({ text: l.text, strong: l.parts.filter((_, i) => i % 2) }));
  const at = findMention(shown, mention);
  if (!at) return '';
  let [a, b] = at;
  const raw = (l) => l.parts.map((p, i) => (i % 2 ? `**${p}**` : p)).join('');
  const own = mapKey(mapText(mention?.recognized?.title));
  const rivals = (Array.isArray(others) ? others : []).filter((o) => o && mapKey(mapText(o)) !== own);
  const sub = (l) => !l.head && (/^\s+\S/.test(l.text) || ADDRESS_LABEL.test(l.text))
    && l.parts.every((p, i) => !(i % 2) || /:\s*$/.test(p))
    && !rivals.some((o) => titleSpans(mapText(l.text), o).length);
  for (let extra = 0; extra < 4 && b + 1 < lines.length && lines[b].gap === 0 && sub(lines[b + 1]); extra++) b += 1;
  return lines.slice(a, b + 1).map(raw).join('\n');
}
export const mentionLine = (responseText, mention, others = []) => lineOfMention(answerLines(responseText), mention, others);

// The map query of a mention in an answer (GET /analytics_data/:id.json); the question: the answer's own, else the
// one given; the answer's other businesses (r.mentions) lend it nothing.
export function mentionMap(mention, r, question = '', lines = answerLines(r?.response_text)) {
  const own = normMention(mention?.recognized?.title);
  const others = [...new Set(rankedMentions(r).map((x) => str(x.recognized?.title).trim())
    .filter((x) => x && normMention(x) !== own))];
  return mapQuery({
    title: mention?.recognized?.title,
    context: mention?.context,
    line: lineOfMention(lines, mention, others),
    intro: introOf(lines),
    question: str(r?.question?.text).trim() || str(question).trim(),
    others,
  });
}

// "Who else gets named": one query for a business from its mentions' (newest first). A postcode wins (the most
// frequent one, a tie: the newest); else the most common basis (a tie: the more precise), and in it the most frequent
// place (a tie: the newest). null without any.
function commonMap(maps) {
  if (!maps.length) return null;
  const rank = (b) => MAP_BASES.indexOf(b);
  // Final review F4 (v2): any place beats none; the title alone counts only when no answer says where it is.
  if (maps.some((m) => m.basis !== 'title')) maps = maps.filter((m) => m.basis !== 'title');
  let pool = maps.filter((m) => rank(m.basis) <= 1);
  if (!pool.length) {
    const count = new Map();
    for (const m of maps) count.set(m.basis, (count.get(m.basis) || 0) + 1);
    const [basis] = [...count].sort((x, y) => y[1] - x[1] || rank(x[0]) - rank(y[0]))[0];
    pool = maps.filter((m) => m.basis === basis);
  }
  const seen = new Map();
  for (const m of pool) seen.set(m.extra, (seen.get(m.extra) || 0) + 1);
  let best = null, most = 0;
  for (const m of pool) if (seen.get(m.extra) > most) { best = m; most = seen.get(m.extra); }
  return { query: best.query, basis: best.basis, extra: best.extra };
}

// ---------------------------------------------------------------- what AI says about you (ТЗ v6 §4.3)

// Quotes compared without case, punctuation and Markdown: letters and digits, single spaces.
const quoteKey = (s) => normMention(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The same quote: equal keys, or the shorter wholly inside the longer and at least 90% of its length.
const sameQuote = (a, b) => {
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  return s.length >= 0.9 * l.length && l.includes(s);
};

// The owner's row's quotes (newest first) in groups of the same words: [{ text, hits: [{ p, llm }] }]. A group's text
// is its newest wording; hits are its answers, each once, newest first. Most answers first, then the newest, then
// the text. Every group is kept.
export function aboutQuotes(row) {
  const groups = [];
  for (const q of Array.isArray(row?.quotes) ? row.quotes : []) {
    const key = quoteKey(q?.text);
    if (!key) continue;
    const g = groups.find((x) => sameQuote(x.key, key));
    const hit = { p: q.p, llm: q.llm };
    if (!g) groups.push({ key, text: str(q.text).trim(), hits: [hit] });
    else if (!g.hits.some((x) => x.p === q.p || (x.p?.id === q.p?.id && x.llm === q.llm))) g.hits.push(hit);
  }
  const newest = (g) => Math.max(...g.hits.map((x) => Date.parse(x.p?.created_at) || 0));
  return groups.sort((a, b) => b.hits.length - a.hits.length || newest(b) - newest(a) || a.text.localeCompare(b.text, 'en'))
    .map(({ text, hits }) => ({ text, hits }));
}

// ---------------------------------------------------------------- stop words (ТЗ v6; the map query uses them)

// Words that say nothing about a place: English function words (with contractions and spelled numbers), the words
// every recommendation uses, praise and other bare adjectives, and the words of an address. Used by isQuestionStop
// (mapQuery). tz-1.3.0 §A.1: the word-count ideas that also used them are gone.
export const STOP_WORDS = new Set(`
a about above across after again against ahead all almost along alongside already also although always am among
amongst an and another any anyone anything apart are around as at away back be because been before behind being
below beneath beside besides best better between beyond both but by can could despite did do does doing done down
during each either else enough etc even ever every few for from further get gets getting go goes good great had has
have having he her here hers him his how however i if in inside instead into is it its itself just keep kind least
less like likely little lot lots made make makes many may me might more most much must my near nearby neither never
new next nice no nor not now of off often on once one only onto opposite or other others otherwise our out outside
over own per perhaps plus quite rather really right same see seen several she should since so some something
sometimes still such sure than that the their them then there these they thing things this those though through
throughout thus till to too toward towards under underneath unless unlike until up upon us usually versus very via
was way we well were what whatever when where whereas whether which while whilst who whom whose why will with within
without would yet you your yours
i'm i've i'd i'll you're you've you'd you'll we're we've we'd we'll they're they've they'd they'll it's it'll that's
there's here's what's who's let's don't doesn't didn't isn't aren't wasn't weren't won't wouldn't can't cannot
couldn't shouldn't haven't hasn't hadn't
two three four five six seven eight nine ten eleven twelve twenty thirty fifty hundred thousand first second third
fourth fifth last half dozen couple
able absolutely available area areas big choice choices close closest consider dedicated definitely especially
excellent experience famous favourite favorite fine highly ideal include includes including known large local
located location lovely main menu offer offered offering offers option options overall particularly place places
plenty popular range recommend recommended recommendation recommendations reliable serve served serves serving small
solid special spot spots style top try typically various visit visitors worth feature features featured featuring
perfect perfectly rated rating ratings review reviews reviewed book booking bookings booked reserve reservation
reservations open opens opened opening hours floor night nights price prices priced pricing value quality selection
variety alternative alternatives destination stop stops miss late early later earlier sister rival rivals competitor competitors neighbour neighbor
cheaper pricier busier quieter nicer bigger smaller larger closer easier faster newer older
classic traditional modern contemporary cosy cozy friendly authentic fresh freshly delicious rich creamy light airy
quick handy gooey seasonal relaxed relaxing elegant charming stylish lively welcoming warm stunning beautiful
gorgeous amazing wonderful fantastic incredible superb outstanding exceptional impressive generous tasty decent
affordable cheap expensive pricey reasonable reasonably luxury luxurious premium upscale casual simple quiet busy calm
peaceful vibrant iconic historic unique hidden gem gems independent proper real genuine trendy fancy smart buzzy
street road lane parade hill square avenue station borough high town city centre center district minutes minute
walk walking side end north south east west central greater uk england british london
`.trim().split(/\s+/));

// ---------------------------------------------------------------- suggested from AI answers (tz-1.3.0 §A.2)

// Titles compared: one Unicode form (NFC: "café" typed as e + accent is "café"; review F-NFD), trimmed, spaces
// collapsed, lower case (en).
export const titleKey = (s) => str(s).normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en');

// GET /suggested_offerings → what to show for `place`, newest first: [{ id, key, title, argumentation, lang, titleLang }].
//   Only objects with an integer id and place_id === place.id (an integer, never a string); a title that is a
//   string not blank after trim (the schema lets it be null); offering_id null or absent (any other value: it is
//   already linked to an offering); a title not equal (titleKey) to one of `titles` (the offerings, or the screen's
//   rows). The same title twice: the newest one. Order: created_at newest first, then the higher id; a date that does
//   not parse goes last. `argumentation` a string or '' (then no quote). Texts exactly as they come (trimmed title).
//   `comments`, prompt_id, response_id and base_response_id are not read (§A.2 7, §A.7).
export function suggestionsFor(data, place, titles = []) {
  const placeId = place?.id;
  if (!Number.isInteger(placeId)) return [];
  const taken = new Set([...titles].map(titleKey).filter(Boolean));
  const time = (x) => { const t = Date.parse(x.created_at); return Number.isFinite(t) ? t : -Infinity; };
  const rows = (Array.isArray(data) ? data : [])
    .filter((x) => x !== null && typeof x === 'object' && !Array.isArray(x) && Number.isInteger(x.id) && x.place_id === placeId
      && typeof x.title === 'string' && x.title.trim() !== '' && x.offering_id == null && !taken.has(titleKey(x.title)))
    .sort((a, b) => time(b) - time(a) || b.id - a.id);
  const seen = new Set();
  const out = [];
  for (const x of rows) {
    const key = titleKey(x.title);
    if (seen.has(key)) continue;
    seen.add(key);
    const argumentation = typeof x.argumentation === 'string' ? x.argumentation : '';
    out.push({ id: x.id, key, title: x.title.trim(), argumentation, lang: langOf(argumentation), titleLang: langOf(x.title) });
  }
  return out;
}

// ---------------------------------------------------------------- from your website (GET /web_offerings)

// GET /web_offerings for one business: c:916 shows "?place_id=4" (the params section has no block for it); owner's
// decision 75 with the backend's answer 85 (11 Nov 2026): the sample addresses' params are sent, always.
export const webOfferingsPath = (placeId) => `/web_offerings?place_id=${placeId}`;

// GET /web_offerings → what "From your website" shows for `place`, against the titles of the business's offerings
// (`titles`, GET /offerings): { found, already, rows, newest }.
//   Only objects with an integer id and place_id === place.id (an integer, never a string) and a title that is a
//   string not blank after trim. One per title (titleKey, the key of the Add map the suggestions share, so a title is
//   never added twice): the newest (created_at, then the higher id; a date that does not parse is the oldest).
//   found: the titles; already: those equal (titleKey: trimmed, any case) to one of `titles`; rows: the others, to
//   review, newest first, as suggestionsFor gives them, plus the url ({ id, key, title (trimmed), argumentation (''
//   when it is not a string), lang, titleLang, url (a non-blank string as sent, else null) }); newest: the newest
//   parseable created_at of the titles found (the string as sent), or null.
//   Decision 83: the three already_included_* flags are not read (their meaning waits for backend 98); comments,
//   prompt_id and response_id neither.
export function webOfferingsFor(data, place, titles = []) {
  const placeId = place?.id;
  const out = { found: 0, already: 0, rows: [], newest: null };
  if (!Number.isInteger(placeId)) return out;
  const taken = new Set([...titles].map(titleKey).filter(Boolean));
  const time = (x) => { const t = Date.parse(x.created_at); return Number.isFinite(t) ? t : -Infinity; };
  const all = (Array.isArray(data) ? data : [])
    .filter((x) => x !== null && typeof x === 'object' && !Array.isArray(x) && Number.isInteger(x.id) && x.place_id === placeId
      && typeof x.title === 'string' && x.title.trim() !== '')
    .sort((a, b) => time(b) - time(a) || b.id - a.id);
  const seen = new Set();
  for (const x of all) {
    const key = titleKey(x.title);
    if (seen.has(key)) continue;
    seen.add(key);
    out.found += 1;
    if (out.newest === null && Number.isFinite(time(x))) out.newest = x.created_at;
    if (taken.has(key)) { out.already += 1; continue; }
    const argumentation = typeof x.argumentation === 'string' ? x.argumentation : '';
    const url = typeof x.url === 'string' && x.url.trim() ? x.url : null;
    out.rows.push({ id: x.id, key, title: x.title.trim(), argumentation, lang: langOf(argumentation), titleLang: langOf(x.title), url });
  }
  return out;
}

// The count line, "Found 6 · 2 already in What you offer · 4 to review", as its three pieces (the dots between them are
// drawn apart: hidden from screen readers, a comma read instead).
export const webCountPieces = (found, already) => [T.webFound(found), T.webAlready(already), T.webReview(found - already)];

// "Listed on 10 Nov 2026": the day of the newest created_at, in the viewer's time zone, with its year (dayOf, as the
// page writes days). '' for anything that is not a date.
export function webListedLine(iso) {
  if (typeof iso !== 'string') return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : T.webListed(dayOf(d, true));
}

// The spec's source rule: "Source: <url as sent>" shows only when the row's url is not the business's website, the two
// compared ignoring the scheme's case, "www." and one trailing "/" (plain string steps, never URL: the url is shown,
// never parsed or opened). No url (null, blank, not a string): no line. No website: any url shows.
const siteKey = (s) => s.trim().replace(/^[a-z][a-z\d+.-]*:/i, (m) => m.toLowerCase())
  .replace(/^([a-z][a-z\d+.-]*:\/\/)?www\./i, '$1').replace(/\/$/, '');
export function webSourceShown(url, website) {
  if (typeof url !== 'string' || !url.trim()) return false;
  if (typeof website !== 'string' || !website.trim()) return true;
  return siteKey(url) !== siteKey(website);
}

// ТЗ v5 C.2: one cell of the matrix, from that assistant's points of the period: the first line ("Named in 3 of 5")
// and the second (its place: "Best 1st", "Always 1st", "Usually 2nd · Best 1st", "Not ranked"; none when never named).
export function cellPieces(points) {
  const s = answerStats(points);
  if (!s) return null;
  const named = T.cellNamed(s.named, s.n);
  if (!s.named) return { k: 0, n: s.n, named, place: null };
  const place = s.m === 0 ? T.cellNoPlace : s.n === 1 ? T.statsBest(ord(s.best)) : statsPieces(s).slice(0, -1).join(' · ');
  return { k: s.named, n: s.n, named, place };
}

// ---------------------------------------------------------------- the full answer as text (ТЗ v5 E)

// The AI's light Markdown, line by line: blank lines are dropped and counted on the line before them (`gap`), heading
// marks are dropped (`head`), list bullets become "•", and **bold** splits the line into `parts` (odd ones bold).
// `text` is the line as written. The line model of the maps and the rivals (mentionLine, mentionMap, answerIntro,
// rivalRows); since build 55-37 (owner's decision 78, second step) the popup draws its full answer with mdView instead
// and "Copy answer" writes plainAnswer() below.
export function answerLines(raw) {
  const lines = [];
  for (const line of str(raw).split('\n')) {
    if (line.trim() === '') { if (lines.length) lines.at(-1).gap += 1; continue; }
    lines.push({ line, gap: 0 });
  }
  return lines.map(({ line, gap }) => {
    const head = /^\s{0,3}#{1,6}\s+/.test(line);
    const clean = line.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^(\s*)[-*+]\s+/, '$1• ');
    const parts = clean.split(/\*\*(.+?)\*\*/g);
    return { parts, text: parts.join(''), head, gap };
  });
}

// E.1 "Copy answer", on the Markdown view since build 55-37 (owner's decision 78, second step; c:626, c:637): the
// answer as the popup draws it (mdView's line mode, answerText() in app.js), a line per drawn line, from the same tree
// (mdBlocks): each heading, paragraph line and table row on a line of its own, the header row too, a row's cells
// joined by " · " (no delimiter row; the empty cells after a row's last word, as a short row is filled, left out);
// a list item's first line after its marker as drawn ("4." its own number, "•" a bullet), its other lines and nested
// lists under its text; the top-level blocks parted by one blank line; no #, **, backticks or rules. Nothing after the
// last line.
export const plainAnswer = (raw) => answerPlainOf(mdBlocks(raw), '\n\n');
const answerPlainOf = (blocks, sep) => blocks.map((b) => {
  if (b.type === 'heading') return mdText(b.runs).trim();
  if (b.type === 'paragraph') return b.lines.map((l) => mdText(l.runs)).join('\n');
  if (b.type === 'list') {
    return b.items.map((it) => {
      const body = answerPlainOf(it.blocks, '\n');
      const mark = b.ordered ? `${it.number}. ` : '• ';
      return body && body.split('\n').map((line, i) => (i ? ' '.repeat(mark.length) : mark) + line).join('\n');
    }).filter(Boolean).join('\n');
  }
  if (b.type === 'table') return [b.head, ...b.rows].map(plainRow).join('\n');
  return '';
}).filter(Boolean).join(sep);
const plainRow = (cells) => {
  const words = cells.map(mdText);
  while (words.length > 1 && words.at(-1) === '') words.pop();
  return words.join(' · ');
};

// tz-1.3.0 §D.1: the answer's findings, as the API gives them (its order): the items that are objects with a `text`
// string not blank after trim. Not an array, or nothing left: []. The texts are kept exactly as they are.
export function findingsOf(r) {
  const list = Array.isArray(r?.findings) ? r.findings : [];
  return list.filter((f) => f !== null && typeof f === 'object' && !Array.isArray(f) && typeof f.text === 'string' && f.text.trim() !== '')
    .map((f) => f.text);
}

// tz-1.3.0 §B.3: two question texts are the same question when this key is equal: one Unicode form (NFC, review
// F-NFD), trimmed, spaces collapsed, lower case (en), trailing ? . ! dropped ("Is it quiet?" = "is it  quiet"). Only
// for comparing: the text sent is the trimmed text as typed.
export function questionKey(s) {
  return str(s).normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en').replace(/[?.!\s]+$/u, '');
}

// tz-1.3.0 §A.2/§D.1: the language of a text the API wrote, for a `lang` attribute (a screen reader then reads it with
// the right voice): 'ru' when it has more Cyrillic letters than Latin ones, else null (the page's own English).
export function langOf(s) {
  let cyr = 0, lat = 0;
  for (const c of str(s)) {
    if (/\p{Script=Cyrillic}/u.test(c)) cyr += 1;
    else if (/\p{Script=Latin}/u.test(c)) lat += 1;
  }
  return cyr > lat ? 'ru' : null;
}

// E.1 "Copy summary": what the popup's head and left column say, as plain text.
//   WOLK · cheesecake
//   “Where can I get the best cheesecake in London?”
//   ChatGPT (gpt-4o) · 22 Oct 2026, 01:01 (BST)
//   Your business was named 1st
//   (blank)
//   Findings                      (tz-1.3.0 §D.3: only when the answer has some; a finding's
//   – The answer doesn't …         further lines are indented by two spaces)
//   (blank)
//   Businesses named (5)
//   1. WOLK (your business)
//      “Creamy Basque cheesecake …”
//   – Pret (not ranked)
// The question and the time are the answer's own when it has them (as the popup's head). "Named, not ranked" adds
// the popup's note under the result. No mentions: "No businesses named in this answer" instead of the list.
// Build 55-41, step 3 (contract 1.6.0, c:1044; judgement call 55-41): a geo question's line "Asked from Trafalgar Square"
// under the question (askedPoint: the answer's own question, else the page's; as the popup's head, without its map link).
export function summaryText({ place, offering, question, llm, p, r }) {
  const q = str(r?.question?.text).trim() || str(question?.text).trim();
  const iso = fmtWhen(r?.created_at, { year: true }) ? r.created_at : p?.created_at;
  const when = fmtWhen(iso, { year: true });
  const result = resultShort(p);
  const out = [
    [str(place?.title).trim(), str(offering?.title).trim()].filter(Boolean).join(' · '),
    q && `“${q}”`,
    askedFromText(askedPoint(r?.question, question)),
    [assistantText(llm), when && `${when} (${zoneName(iso) || T.localTime})`].filter(Boolean).join(' · '),
    T.yourResult(result),
    result === T.statusNamed ? T.notRankedNote(productName(llm)) : '',
  ].filter(Boolean);
  const findings = findingsOf(r);
  if (findings.length) {
    out.push('', T.findingsTitle);
    for (const f of findings) {
      const lines = f.trim().split(/\r?\n/).map((l) => l.trimEnd());
      out.push(lines.map((l, i) => (i === 0 ? `– ${l}` : l && `  ${l}`)).join('\n'));
    }
  }
  const mentions = rankedMentions(r);
  const isOurs = oursOf(p, mentions, place);
  // L-2g/L-2i: one row per place (the same place under two spellings once, one clean quote), no websites and apps.
  const { rows, hidden } = answerPlaces(mentions, isOurs);
  out.push('');
  if (!rows.length) out.push(T.noHotelsNamed);
  else {
    out.push(`${T.hotelsNamed}${T.count(rows.length)}`);
    for (const { m, all, ours, title, alsoWritten, quote } of rows) {
      const ranked = m.position != null;
      out.push(`${ranked ? `${m.position}.` : '–'} ${title}${ours ? T.summaryOurs : ''}${ranked ? '' : T.summaryNotRanked}`);
      if (alsoWritten.length) out.push(`   (${T.alsoWritten(alsoWritten)})`);
      if (all.length > 1) out.push(`   (${T.mentionedAgain(all.length)})`);
      if (quote) out.push(`   “${quote}”`);
    }
  }
  if (hidden) out.push(T.hiddenSites(hidden));
  return out.join('\n');
}

// E.2: the search's spelling, one character for one (so offsets in it are offsets in the line): lower case where that
// keeps the length, typographic quotes and dashes as plain ones.
const FIND_FOLD = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '−': '-' };
export const foldFind = (s) => [...str(s)].map((c) => {
  if (FIND_FOLD[c]) return FIND_FOLD[c];
  const l = c.toLowerCase();
  return l.length === c.length ? l : c;
}).join('');

// E.2: where `query` occurs in the lines of the full answer, [{ line, start, end }] in reading order: from two
// characters (spaces around it ignored), any case, quotes and dashes as plain ones, within one line, not overlapping.
export function findMatches(lineTexts, query) {
  const q = foldFind(str(query).trim());
  if (q.length < 2) return [];
  const out = [];
  lineTexts.forEach((t, line) => {
    const hay = foldFind(t);
    for (let at = hay.indexOf(q); at >= 0; at = hay.indexOf(q, at + q.length)) out.push({ line, start: at, end: at + q.length });
  });
  return out;
}

// ---------------------------------------------------------------- contract 1.5.0: helpers not wired to any screen yet

// Groundwork for contract 1.5.0 (package P3-lite): pure data helpers, unit-tested in tests/unit/helpers-1.5.0.test.js
// and used by no screen yet. Nothing here draws, sends a request or decides what a screen shows: how the Markdown tree
// is drawn waits for owner question 78; the GET paths with a query (?question_id=, given only in the samples c:606
// and c:874 and in c:319) wait for question 75; how a conversation is ordered or branches are shown is the owner's too.

// Markdown in AI texts (response_text; the 1.5.0 samples have GFM tables, # to ### headings, nested lists, a --- rule
// and `code`: c:626, c:637, c:887) as a plain data tree, no DOM and no HTML. mdBlocks(text) → blocks:
//   { type: 'heading', level, runs }             "#" to "######" and a space; a closing "##" is dropped
//   { type: 'paragraph', lines: [{ runs, hard }] }  every source line stays a line (never joined to the next); `hard`:
//                                                it ended in two spaces, Markdown's hard break (the spaces dropped)
//   { type: 'list', ordered, items: [{ number, blocks }] }  "-", "*", "+" or "1." / "1)" items; `number` is the item's
//                                                own number as written (null in a bullet list); the lines indented to
//                                                an item's text are its blocks (a nested list, a second paragraph…)
//   { type: 'table', align, head, rows }         GFM: a row with "|", then a delimiter row ("|---|:-:|") with as many
//                                                cells; `align` per column 'left' | 'center' | 'right' | null; `head`
//                                                and each row are cells (runs); a short row gets empty cells, a long
//                                                one keeps its extra cells (GFM drops them: no text of the AI is lost);
//                                                "\|" is a "|" in a cell; the rows run to a blank line or another block
//   { type: 'rule' }                             "---", "***" or "___" (spaces between allowed)
// CommonMark otherwise: up to 3 spaces before a block mark (tabs to stops of 4); a blank line ends a paragraph or a
// table; items stay one list across blank lines while the marker kind stays ("-" then "*" is two lists); a line not
// indented to the item's text continues its paragraph (lazy); inside a paragraph a list starts only with a bullet or
// "1." and some text ("…\n2. x" stays text). Not read as Markdown, so they stay text: "Title\n===" headings (and
// "Title\n---" is a paragraph and a rule), > quotes, ``` fences, 4-space code, links, images, URLs, HTML, "__x__" and
// any single "*" or "_". Lists nest at most MD_DEPTH deep (a guard: deeper markers stay text). null or undefined: [].
export const mdBlocks = (text) => mdParse(str(text).replace(/\r\n?/g, '\n').split('\n').map(mdTabs), 0);

// mdInline(text) → runs, in order: { text } plain, { text, strong: true } for **…**, { text, code: true } for `…`
// (both when a code span is inside bold). ** pairs lazily with the next ** that follows a non-space, so
// "**Hyatt Regency Sochi 5***" is bold "Hyatt Regency Sochi 5" and a plain "*" (c:626); one followed by a space or
// never closed stays text. A single * is never italics ("5* и 4*", c:887). A code span is a run of backticks closed by
// as many (CommonMark: one space trimmed from each end); a backslash before ASCII punctuation makes it plain ("\*" is
// "*"). Links, bare URLs, HTML tags and images stay text as written. null or undefined: [].
export function mdInline(text) {
  const s = str(text);
  const runs = [];
  const push = (t, strong, code) => {
    if (t === '') return;
    const last = runs.at(-1);
    if (last && !last.strong === !strong && !last.code === !code) last.text += t;
    else runs.push({ text: t, ...(strong ? { strong: true } : {}), ...(code ? { code: true } : {}) });
  };
  // How many backticks run from i; the code span they open within [i, to): { text, end }, or null when no run of as
  // many closes it. The search looks at every later run before `to`; once one from p finds no run of n, none from p on
  // can (it looks at fewer runs), so those get null at once: a text costs one search per length, not one per run.
  const ticksAt = (i, to) => { let n = 0; while (i + n < to && s[i + n] === '`') n += 1; return n; };
  const unclosed = new Map();
  const codeAt = (i, to) => {
    const n = ticksAt(i, to);
    const key = `${n} ${to}`;
    if (i + n >= (unclosed.get(key) ?? Infinity)) return null;
    for (let k = s.indexOf('`', i + n); k >= 0 && k < to; k = s.indexOf('`', k + ticksAt(k, to))) {
      if (ticksAt(k, to) !== n) continue;
      const t = s.slice(i + n, k).replace(/\n/g, ' ');
      return { text: /^ .*[^ ].* $/s.test(t) ? t.slice(1, -1) : t, end: k + n };
    }
    unclosed.set(key, i + n);
    return null;
  };
  // Where the ** opened at i closes: the first ** after some text that follows a non-space, past code spans and
  // escapes; -1 when none (or when a space follows the opener). Once a walk to `to` finds no closer, no later ** of the
  // same scan can find one (its walk is the tail of this one and accepts less), so it gets -1 at once: a text costs
  // one walk, not one per unclosed **.
  let noCloser = -1;
  const strongEnd = (i, to) => {
    if (i + 2 >= to || /\s/.test(s[i + 2]) || to === noCloser) return -1;
    for (let j = i + 2; j < to;) {
      if (s[j] === '\\' && j + 1 < to && mdPunct(s[j + 1])) j += 2;
      else if (s[j] === '`') j = codeAt(j, to)?.end ?? j + ticksAt(j, to);
      else if (j > i + 2 && j + 1 < to && s[j] === '*' && s[j + 1] === '*' && !/\s/.test(s[j - 1])) return j;
      else j += 1;
    }
    noCloser = to;
    return -1;
  };
  const scan = (from, to, strong) => {
    for (let i = from; i < to;) {
      const pair = !strong && i + 1 < to && s[i] === '*' && s[i + 1] === '*';
      const end = pair ? strongEnd(i, to) : -1;
      if (s[i] === '\\' && i + 1 < to && mdPunct(s[i + 1])) { push(s[i + 1], strong); i += 2; }
      else if (s[i] === '`') {
        const code = codeAt(i, to);
        const n = ticksAt(i, to);
        if (code) { push(code.text, strong, true); i = code.end; } else { push(s.slice(i, i + n), strong); i += n; }
      } else if (end >= 0) { scan(i + 2, end, true); i = end + 2; }
      else if (pair) { push('**', false); i += 2; }
      else { push(s[i], strong); i += 1; }
    }
  };
  scan(0, s.length, false);
  return runs;
}

// mdPlain(text): the text without its Markdown marks, for copying and searching (how a "Copy" button will write it is
// still the owner's): each heading, paragraph line, item line and table row on a line of its own, a table's cells
// joined by a tab, top-level blocks parted by a blank line; no #, **, backticks, bullets, item numbers, delimiter rows
// or rules.
export const mdPlain = (text) => mdPlainOf(mdBlocks(text), '\n\n');

const MD_DEPTH = 32;
const MD_HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/s;
const MD_RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const MD_ITEM = /^( {0,3})([-*+]|(\d{1,9})([.)]))( +|$)/;
const mdPunct = (c) => /[!-\/:-@[-\x60{-~]/.test(c);
const mdBlank = (line) => /^[ \t]*$/.test(line);
const mdTrim = (s) => s.replace(/^[ \t]+|[ \t]+$/g, '');
const mdIndent = (line) => /^ */.exec(line)[0].length;
const mdTabs = (line) => line.replace(/^[ \t]+/, (ws) => {
  let col = 0;
  for (const c of ws) col = c === '\t' ? col + 4 - (col % 4) : col + 1;
  return ' '.repeat(col);
});
// A heading's text: a closing run of # dropped when a space comes before it (or it is all there is).
const mdHeadText = (s = '') => {
  const t = mdTrim(s);
  return /^#+$/.test(t) ? '' : mdTrim(t.replace(/[ \t]+#+$/, ''));
};
const mdLine = (raw) => ({ runs: mdInline(mdTrim(raw)), hard: / {2,}$/.test(raw) });

// A list item's first line: { ordered, delim, number, indent (where its text starts), first (its text), empty }.
function mdItem(line) {
  const m = MD_ITEM.exec(line);
  if (!m) return null;
  const empty = line.length === m[0].length;
  const indent = m[1].length + m[2].length + (empty || m[5].length > 4 ? 1 : m[5].length);
  return { ordered: m[3] !== undefined, delim: m[4] ?? m[2], number: m[3] !== undefined ? Number(m[3]) : null, indent, first: line.slice(indent), empty };
}

// A table row's cells: outer pipes dropped, split on the pipes not escaped, each trimmed; "\|" is a "|".
function mdCells(line) {
  let s = mdTrim(line);
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [''];
  for (let k = 0; k < s.length; k += 1) {
    if (s[k] === '\\' && s[k + 1] === '|') { cells[cells.length - 1] += '|'; k += 1; }
    else if (s[k] === '|') cells.push('');
    else cells[cells.length - 1] += s[k];
  }
  return cells.map(mdTrim);
}

// A table starts at line i: a row with a pipe, then a delimiter row with a pipe and as many cells. { head, align }.
function mdTableAt(lines, i) {
  const pipe = /(?:^|[^\\])\|/;
  if (i + 1 >= lines.length || !pipe.test(lines[i]) || !pipe.test(lines[i + 1])) return null;
  const head = mdCells(lines[i]);
  const delim = mdCells(lines[i + 1]);
  if (head.length !== delim.length || !delim.every((c) => /^:?-+:?$/.test(c))) return null;
  const align = delim.map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : null));
  return { head, align };
}

const mdStarts = (lines, i, depth) => MD_HEADING.test(lines[i]) || MD_RULE.test(lines[i]) || (depth < MD_DEPTH && !!mdItem(lines[i]))
  || !!mdTableAt(lines, i);
// Whether line i ends the paragraph above it: a heading, a rule, a table, or a list that may break into a paragraph.
const mdInterrupts = (lines, i, depth) => {
  const it = depth < MD_DEPTH ? mdItem(lines[i]) : null;
  return MD_HEADING.test(lines[i]) || MD_RULE.test(lines[i]) || !!mdTableAt(lines, i) || (!!it && !it.empty && (!it.ordered || it.number === 1));
};

function mdParse(lines, depth) {
  const out = [];
  let m;
  for (let i = 0; i < lines.length;) {
    if (mdBlank(lines[i])) i += 1;
    else if ((m = MD_HEADING.exec(lines[i]))) { out.push({ type: 'heading', level: m[1].length, runs: mdInline(mdHeadText(m[2])) }); i += 1; }
    else if (MD_RULE.test(lines[i])) { out.push({ type: 'rule' }); i += 1; }
    else if (depth < MD_DEPTH && mdItem(lines[i])) i = mdList(lines, i, depth, out);
    else if (mdTableAt(lines, i)) i = mdTable(lines, i, depth, out);
    else {
      const para = [];
      do { para.push(mdLine(lines[i])); i += 1; } while (i < lines.length && !mdBlank(lines[i]) && !mdInterrupts(lines, i, depth));
      out.push({ type: 'paragraph', lines: para });
    }
  }
  return out;
}

// One list from line i (its items' blocks parsed one level deeper); returns the line after it.
function mdList(lines, i, depth, out) {
  const first = mdItem(lines[i]);
  const list = { type: 'list', ordered: first.ordered, items: [] };
  for (let item = first; item;) {
    const body = [item.first];
    let j = i + 1;
    for (; j < lines.length; j += 1) {
      const line = lines[j];
      const last = body.at(-1);
      if (mdBlank(line)) body.push('');
      else if (mdIndent(line) >= item.indent) body.push(line.slice(item.indent));
      else if (!mdBlank(last) && !MD_HEADING.test(last) && !MD_RULE.test(last) && !mdStarts(lines, j, depth)) body.push(line);
      else break;
    }
    while (body.length && mdBlank(body.at(-1))) body.pop();
    list.items.push({ number: item.number, blocks: mdParse(body, depth + 1) });
    i = j;
    const next = j < lines.length ? mdItem(lines[j]) : null;
    item = next && next.ordered === first.ordered && next.delim === first.delim ? next : null;
  }
  out.push(list);
  return i;
}

// One table from line i (its header and delimiter rows, then its rows); returns the line after it.
function mdTable(lines, i, depth, out) {
  const { head, align } = mdTableAt(lines, i);
  const rows = [];
  let j = i + 2;
  for (; j < lines.length && !mdBlank(lines[j]) && !MD_HEADING.test(lines[j]) && !MD_RULE.test(lines[j])
    && !(depth < MD_DEPTH && mdItem(lines[j])); j += 1) {
    const cells = mdCells(lines[j]);
    while (cells.length < head.length) cells.push('');
    rows.push(cells.map((c) => mdInline(c)));
  }
  out.push({ type: 'table', align, head: head.map((c) => mdInline(c)), rows });
  return j;
}

const mdText = (runs) => runs.map((r) => r.text).join('');
const mdPlainOf = (blocks, sep) => blocks.map((b) => {
  if (b.type === 'heading') return mdText(b.runs);
  if (b.type === 'paragraph') return b.lines.map((l) => mdText(l.runs)).join('\n');
  if (b.type === 'list') return b.items.map((it) => mdPlainOf(it.blocks, '\n')).filter(Boolean).join('\n');
  if (b.type === 'table') return [b.head, ...b.rows].map((row) => row.map(mdText).join('\t')).join('\n');
  return '';
}).filter(Boolean).join(sep);

// GET /responses (c:251; sample c:606-665): the rows of the right shape, in API order, others dropped. A row is an
// object with an integer id, base_response_id an integer or null, created_at a string, request_text and
// response_text each a string or null (columns c:138-152). The rows are returned as they are, never changed.
const isRecord = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const textOrNull = (v) => v === null || typeof v === 'string';
const isResponseRow = (x) => isRecord(x) && Number.isInteger(x.id) && (x.base_response_id === null || Number.isInteger(x.base_response_id))
  && typeof x.created_at === 'string' && textOrNull(x.request_text) && textOrNull(x.response_text);
export const responseRows = (data) => (Array.isArray(data) ? data.filter(isResponseRow) : []);

// The reply of POST /responses/:id/continue_chat and POST /responses/why_because: "{:id, :response_text} полученного
// ответа" (c:302, c:306). { id, response_text } (only these two keys) when id is an integer and response_text a string
// or null; anything else: null.
export const replyOf = (data) => (isRecord(data) && Number.isInteger(data.id) && textOrNull(data.response_text)
  ? { id: data.id, response_text: data.response_text } : null);
// A reply with something to show (owner's decision 81, the why block; decision 80's follow-ups too, build 55-37 P8):
// replyOf's { id, response_text } when response_text is a string with a letter or a sign in it; null otherwise. The
// contract has no failure shape (backend question 87 asked: "5xx или 200 с response_text: null"); a null or blank text
// is shown as a failure, the owner's words for any non-2xx (11 Nov 2026), never as an empty answer.
export const answeredReply = (data) => {
  const r = replyOf(data);
  return r && typeof r.response_text === 'string' && r.response_text.trim() ? r : null;
};

// GET /summaries (c:259; sample c:874-896), "выбирать там по :id" (c:319): the first row with that id among the rows
// of the right shape for the question: an object with an integer id, question_id === questionId and `response`
// null or a row like those of GET /responses (above). The row as it is; none, or a non-integer id or question: null.
const isSummaryRow = (x, questionId) => isRecord(x) && Number.isInteger(x.id) && x.question_id === questionId
  && (x.response === null || isResponseRow(x.response));
export function summaryById(data, questionId, id) {
  if (!Number.isInteger(questionId) || !Number.isInteger(id) || !Array.isArray(data)) return null;
  return data.find((x) => x?.id === id && isSummaryRow(x, questionId)) ?? null;
}
// The rows of GET /summaries of the right shape for the question (summaryById's rule), in API order, the rows as they
// are; a row of another question is left out (the server is asked for one question, c:319 / c:874). Not an array or
// not an integer question: [].
export const summaryRows = (data, questionId) => (Number.isInteger(questionId) && Array.isArray(data)
  ? data.filter((x) => isSummaryRow(x, questionId)) : []);
// A summary with something to show: its nested response has a response_text with a letter or a sign in it. Backend's
// answer 95 (11 Nov 2026, evening): a summary not ready is absent from the list and a failed one never appears, so a
// listed row without a text has nothing to show (the page reads it as a failure, never as an empty summary).
export const finishedSummary = (row) => isRecord(row) && isRecord(row.response)
  && typeof row.response.response_text === 'string' && row.response.response_text.trim() !== '';
// Owner's decision 79 ("the latest finished summary is shown with its date"; backend 95: a summary's created_at is when
// it was asked for, response.created_at when it was written, "можно показывать … только последнюю запрошенную из
// готовых"): of the question's finished rows, the one asked for last — the newest created_at; a created_at that does
// not parse counts as the oldest, and on a tie the larger id (the later one). null when none is finished.
export function latestSummary(data, questionId) {
  const at = (row) => { const t = Date.parse(row.created_at); return Number.isFinite(t) ? t : -Infinity; };
  return summaryRows(data, questionId).filter(finishedSummary)
    .reduce((best, row) => (!best || at(row) > at(best) || (at(row) === at(best) && row.id > best.id) ? row : best), null);
}
// Build 55-39 P3, owner's question 7 (accepted on 13 Nov 2026: earlier summaries folded, newest first, from the same
// GET /summaries): the question's finished rows (finishedSummary), newest first in latestSummary's order — the newest
// created_at first, one that does not parse as the oldest, on a tie the larger id first —, so [0] is latestSummary's.
export function finishedSummaries(data, questionId) {
  const at = (row) => { const t = Date.parse(row.created_at); return Number.isFinite(t) ? t : -Infinity; };
  return summaryRows(data, questionId).filter(finishedSummary)
    .map((row, i) => ({ row, i }))
    .sort((a, b) => (at(a.row) === at(b.row) ? b.row.id - a.row.id || a.i - b.i : at(b.row) > at(a.row) ? 1 : -1))
    .map((x) => x.row);
}

// Build 55-39 P3, owner's question 6 and contract 1.5.1's category (owner's decisions of 13 Nov 2026: earlier why replies
// come from GET /responses rows with category "why_because", so they survive a reload with no new AI call; "Ask again"
// keeps them): the why replies of question `questionId`, oldest first (numbered "Reply 1…n" in this order). First the
// rows of its GET /responses (`rows`) whose category is "why_because" (c:666-671; a row naming another question_id
// is left out) and whose response_text has something to show, by created_at (one that does not parse as the oldest),
// then id; then the replies received on this page that no read has listed (`got`: { id, response_text, at: the
// browser's clock at the press }, in the order they came). A row is taken once (its first copy); a reply received here
// that a read lists is that row, keeping its `at`. A row with no category is never a why reply (an older backend lists
// none). Fix round A of 55-39: a reply received here is a why reply of this question whatever its listed copy says (the
// page knows its kind from the call it made; a list may label an id otherwise, as the sample's row 97, backend
// question 100): that copy gives it its created_at (and its text, when it has some), never takes it away. Each item:
// { id, response_text, created_at: the row's, or null, at: the press's, or null }.
export function whyReplies(rows, questionId, got = []) {
  const at = (r) => { const t = Date.parse(r.created_at); return Number.isFinite(t) ? t : -Infinity; };
  const here = new Map((Array.isArray(got) ? got : []).filter((x) => isRecord(x) && Number.isInteger(x.id)).map((x) => [x.id, x]));
  const seen = new Set();
  const listed = [];
  const shows = (t) => typeof t === 'string' && !!t.trim();
  for (const x of responseRows(rows)) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    const mine = here.get(x.id);
    if (!mine && (x.category !== 'why_because' || (Number.isInteger(x.question_id) && x.question_id !== questionId))) continue;
    const text = shows(x.response_text) ? x.response_text : mine?.response_text;
    if (!shows(text)) continue;
    listed.push({ id: x.id, response_text: text, created_at: x.created_at, at: mine?.at ?? null });
  }
  listed.sort((a, b) => (at(a) === at(b) ? a.id - b.id : at(a) < at(b) ? -1 : 1));
  const fresh = [...here.values()].filter((x) => !seen.has(x.id) && typeof x.response_text === 'string' && x.response_text.trim())
    .map((x) => ({ id: x.id, response_text: x.response_text, created_at: null, at: Number.isFinite(x.at) ? x.at : null }));
  return [...listed, ...fresh];
}

// The reply of POST /summaries, "{:id} для созданной и запрошенной summary" (c:319): the id when it is a safe integer
// above 0, else null (nothing to recognise the summary by).
export const createdSummaryId = (data) => (isRecord(data) && Number.isSafeInteger(data.id) && data.id > 0 ? data.id : null);

// Rows of GET /responses → Map parent id → its children's ids in API order, from base_response_id (in the sample
// 89 → [96] and 96 → [97], c:645, c:656). Only rows of the right shape (responseRows); an id given twice: its first
// row. Left out: a base that is not among the rows, and every link of a cycle (a row that is its own ancestor), so a
// walk down from any key ends. Rows with no children have no key. It neither orders nor flattens a conversation (that
// is the owner's to decide).
export function chainChildren(rows) {
  const parent = new Map();
  for (const x of responseRows(rows)) if (!parent.has(x.id)) parent.set(x.id, x.base_response_id);
  const onCycle = (id) => {
    const seen = new Set();
    for (let at = parent.get(id); at !== null && parent.has(at) && !seen.has(at); at = parent.get(at)) {
      if (at === id) return true;
      seen.add(at);
    }
    return false;
  };
  const out = new Map();
  for (const [id, base] of parent) {
    if (base === null || !parent.has(base) || onCycle(id)) continue;
    if (!out.has(base)) out.set(base, []);
    out.get(base).push(id);
  }
  return out;
}

// Paths under /api/v2 for the new POSTs (routes c:252, c:253, c:260), in the style of app.js's local pointsPath
// (the chart's GET /analytics_data.json; not the pointsPath below). The id of continue_chat is a response id: a safe
// integer above 0, else null (nothing to send).
const isIdNumber = (n) => Number.isSafeInteger(n) && n > 0;
export const continueChatPath = (id) => (isIdNumber(id) ? `/responses/${id}/continue_chat` : null);
export const whyBecausePath = () => '/responses/why_because';
export const summariesPath = () => '/summaries';
// Contract 1.6.0 (build 55-41; sent since its step 2 by askOffer of app.js). POST /responses/existing_offering (c:254, the button
// "как в накопленных ответах воспринимается оффер"; body {"offering_id"}, c:308-310) and POST
// /responses/weighted_offering (c:255, "как ИИ воспринимает оффер по своим весам"; body {"offering_id",
// "llm_id"}, c:312-315): flat bodies (the backend's answer 87). Both answer {:id, :response_text} like why_because
// (c:310, c:315), so replyOf / answeredReply above read their replies as they are.
export const existingOfferingPath = () => '/responses/existing_offering';
export const weightedOfferingPath = () => '/responses/weighted_offering';
// GET /points (c:231; no params shown, sample c:555-590). Its name is the contract's; app.js has a local pointsPath of its
// own for the chart's points (GET /analytics_data.json), so app.js imports this one under another name.
export const pointsPath = () => '/points';
// GET /summaries for one question, as the samples write it (contract 2.0.0 c:377 "опрашивать  /api/v2/summaries?question_id=<5>",
// c:874): sent since owner's decision 75 / the backend's answer 85 (11 Nov 2026: the params of the sample addresses
// are sent, always). A safe integer above 0, else null (nothing to send).
export const summaryListPath = (questionId) => (isIdNumber(questionId) ? `/summaries?question_id=${questionId}` : null);
// GET /responses for one question, as the sample writes it (contract 2.0.0 c:720 "/api/v2/responses?question_id=5 (стандарт)"): sent
// since build 55-37 P8 (owner's decision 80), by owner's decision 75 / the backend's answer 85 (11 Nov 2026). A safe
// integer above 0, else null (nothing to send).
export const responseListPath = (questionId) => (isIdNumber(questionId) ? `/responses?question_id=${questionId}` : null);
// Contract 1.6.0: GET /responses for one offering, the second form of the sample (contract 2.0.0 c:721 "или
// /api/v2/responses?offering_id=42 (для получения списка ответов на запросы по existing_offering,
// weighted_offering)"); one of the two params, never both (2.0.0 c:722). A safe integer above 0, else null (nothing to send).
export const offeringResponseListPath = (offeringId) => (isIdNumber(offeringId) ? `/responses?offering_id=${offeringId}` : null);

// Contract 1.7.0 (build 55-44, step 1: groundwork; nothing calls these yet). The fact checks, as the route table writes
// them (c:204-216):
// - GET /facts (c:209, sample c:490-510) and POST /facts (c:210): no query (none in the text; judgement call 55-44, the
//   page keeps the facts whose place_id is the business on screen and never sends another company's ids);
// - PATCH / DELETE /facts/:id (c:214, c:216): a safe integer id above 0, else null (nothing to send);
// - GET /fact_checkings (c:204, sample c:354-488): no query, the same way (judgement call 55-44: the page keeps the rows
//   whose fact_id is one of the business's facts);
// - PATCH /fact_checkings/:id (c:206): the update route of the table. Its params block is headed PATCH since 1.7.1
//   (c:321; 1.7.0 said POST, a typo: backend answers 123 and 126, 30 Nov 2026).
// GET /facts/new, /facts/:id/edit, /facts/:id and /fact_checkings/:id (c:205, c:211-213) are not needed by the page
// (the two lists carry everything), so they have no helper.
export const factsPath = () => '/facts';
export const factPath = (id) => (isIdNumber(id) ? `/facts/${id}` : null);
export const factCheckingsPath = () => '/fact_checkings';
export const factCheckingPath = (id) => (isIdNumber(id) ? `/fact_checkings/${id}` : null);
// The bodies (55-44; confirmed by the backend's answers 123, 124 and 126, 30 Nov 2026):
// - a fact (POST /facts, PATCH /facts/:id): NESTED like offering / place / question, {"fact": {title, description,
//   place_id}} (c:280-283; the block is headed "facts:", plural, where the others are singular). The title is
//   trimmed (required: a blank one gives null, nothing to send), the description goes as typed ("" allowed; anything
//   but a string counts as ""), the place must be a safe integer id above 0 (else null);
// - a checking's verdict (PATCH /fact_checkings/:id): FLAT, status required, comment optional (backend's answers 123
//   and 126, 30 Nov 2026; the backend stores the verdict and gives it back, nothing more for now — answer 129), {"status": "approved"} or {"status": "rejected", "comment": "…"} — the comment only with "rejected" and
//   only when it is not blank after trimming, sent trimmed. Any other status gives null (c:322 names the two).
// `arg ?? {}` rather than a default parameter: factBody(null) gives null (nothing to send) instead of throwing.
export function factBody(arg) {
  const { title, description, placeId } = arg ?? {};
  const t = typeof title === 'string' ? title.trim() : '';
  if (!t || !isIdNumber(placeId)) return null;
  return { fact: { title: t, description: typeof description === 'string' ? description : '', place_id: placeId } };
}
export function factVerdictBody(status, comment) {
  if (status === 'approved') return { status };
  if (status !== 'rejected') return null;
  const c = typeof comment === 'string' ? comment.trim() : '';
  return c ? { status, comment: c } : { status };
}

// Build 55-44, after the review of step 1 (29 Nov 2026): the state the facts panel and its menu mark are drawn from.
// Judgement calls 55-44, amended — the first defaults ("the newest checking per fact and assistant by id"; "poll while
// a checking is waiting or a fact has fewer checkings than active assistants") broke after an edit: a re-check's first
// row comes seconds after the PATCH (8 s in the sample, c:498 -> c:362), so the first read after it holds only the old,
// answered rows — nothing waiting, as many rows as assistants — no poll started, and the old verdict stood as current.
// - Expected assistants: the rows of GET /llms with active true, in their order. Checkings from any other assistant
//   (the sample has llm_id 3, 4 and 5 where GET /llms lists 1 and 2, c:406-485) are left out of the panel and of
//   every count. Counts are per assistant (distinct llm_id), never per row.
// - For each (fact, expected assistant) the newest checking by id. Build 55-47, backend's answer 128 (30 Nov 2026): an
//   edit does NOT ask the assistants again (a new round is started by hand on the backend's side), so the newest row is
//   always the one shown. An answered row made before the fact's updated_at (less FACT_ROUND_SLACK_MS, a small margin
//   for rounding and clocks) is about the earlier wording: `earlier` true, said beside the assistant's name. A time
//   that does not parse cannot be judged: not `earlier`. (55-44 hid such a row and waited for a new round.)
// - state: 'answered' (a current row whose response_text has something to show and whose status is not "requested"),
//   'waiting' (a current row without one: status "requested", the response null or its text blank), 'missing' (no
//   current row). Backend's answer 127 (30 Nov 2026): a checking is "requested" until its answer comes (and stays so if
//   the assistant fails), then "received"; no Correct / Wrong buttons before "received".
// - verdict: 'approved' or 'rejected' of an answered row, else null (status "received", or any other value, with text:
//   still to check). comment: only with 'rejected' and only when not blank, as written — a "Correct" after a "Wrong"
//   leaves the old comment on the server (factVerdictBody sends none until the backend answers question 129), and it
//   must never be quoted under "Marked correct". The same for a "Wrong" sent with an empty field: the page
//   passes the ids of the checkings it judged so without a comment (`noComment`), and their old comment is not quoted
//   either (after a reload only the backend can tell; question 129).
export const FACT_ROUND_SLACK_MS = 100;
// Build 55-47: how long after a fact was MADE an assistant with no checking of it yet is still awaited (backend's answer
// 126: how long the answers take is not defined; judgement call 55-47: a day).
export const FACT_FRESH_MS = 24 * 60 * 60 * 1000;
const factAt = (s) => (typeof s === 'string' ? Date.parse(s) : NaN);
const activeLlms = (llms) => (Array.isArray(llms) ? llms : []).filter((l) => isRecord(l) && l.active === true && isIdNumber(l.id));
export function factAssistants(fact, checkings, llms, { noComment = new Set() } = {}) {
  if (!isRecord(fact) || !isIdNumber(fact.id)) return [];
  const rows = (Array.isArray(checkings) ? checkings : []).filter((c) => isRecord(c) && isIdNumber(c.id) && c.fact_id === fact.id);
  const since = factAt(fact.updated_at);
  return activeLlms(llms).map((llm) => {
    const newest = rows.filter((c) => c.llm_id === llm.id).reduce((a, c) => (!a || c.id > a.id ? c : a), null);
    const made = newest ? factAt(newest.created_at) : NaN;
    if (!newest) return { llm, checking: null, state: 'missing', verdict: null, comment: null, earlier: false };
    const before = Number.isFinite(since) && Number.isFinite(made) && made < since - FACT_ROUND_SLACK_MS;
    const text = isRecord(newest.response) ? newest.response.response_text : null;
    const answered = newest.status !== 'requested' && typeof text === 'string' && text.trim() !== '';
    const verdict = answered && (newest.status === 'approved' || newest.status === 'rejected') ? newest.status : null;
    const comment = verdict === 'rejected' && !noComment.has(newest.id) && typeof newest.comment === 'string' && newest.comment.trim() !== ''
      ? newest.comment : null;
    return { llm, checking: newest, state: answered ? 'answered' : 'waiting', verdict, comment, earlier: answered && before };
  });
}

// Build 55-49: "made in the last `freshMs`", the one rule factsAwaiting and factRowWaiting share (a time that does not
// parse is never fresh here; each caller says what it means for it).
const factFresh = (at, now, freshMs) => Number.isFinite(at) && now - at < freshMs;

// Whether the page has something to wait for (55-44, amended 55-47): a checking without its answer, or an assistant
// with no checking of a fact MADE in the last `freshMs` (by its created_at against `now`, or because the page itself
// just POSTed it: its id is in `wrote`). An edit is never waited for (backend's answer 128). `facts`: this business's.
export function factsAwaiting(facts, checkings, llms, { now = Date.now(), wrote = new Set(), freshMs = FACT_FRESH_MS } = {}) {
  return (Array.isArray(facts) ? facts : []).some((f) => {
    const states = factAssistants(f, checkings, llms).map((a) => a.state);
    if (states.includes('waiting')) return true;
    if (!states.includes('missing')) return false;
    return wrote.has(f?.id) || factFresh(factAt(f?.created_at), now, freshMs);
  });
}

// Build 55-49 (docs/design-facts-55-49/spec.md §3): what the page SAYS is awaited (the checks go on by factsAwaiting).
// One row of factAssistants: a checking without its answer whose created_at is younger than `freshMs` or does not parse
// (backend's answer 127: one that failed stays "requested" for good, so after a day it reads "no answer yet"); or an
// assistant with no checking of a fact made in the last `freshMs` or by this page (`wrote`).
export function factRowWaiting(a, fact, { now = Date.now(), wrote = new Set(), freshMs = FACT_FRESH_MS } = {}) {
  if (a?.state === 'waiting') {
    const at = factAt(a.checking?.created_at);
    return !Number.isFinite(at) || factFresh(at, now, freshMs);
  }
  if (a?.state !== 'missing') return false;
  return wrote.has(fact?.id) || factFresh(factAt(fact?.created_at), now, freshMs);
}
const factList = (facts) => (Array.isArray(facts) ? facts : []).filter((f) => isRecord(f) && isIdNumber(f.id));
// The counts of the overview and of a fact's status: `answers` answered rows, `toCheck` those without a verdict,
// `waiting` the rows factRowWaiting says, `lost` checkings without an answer that are not waited for any more. An
// assistant with no checking of an old fact takes part in no count.
export function factsTally(facts, checkings, llms, opts = {}) {
  const out = { facts: 0, answers: 0, toCheck: 0, correct: 0, wrong: 0, waiting: 0, lost: 0 };
  for (const f of factList(facts)) {
    out.facts += 1;
    for (const a of factAssistants(f, checkings, llms)) {
      if (a.state === 'answered') {
        out.answers += 1;
        out[a.verdict === 'approved' ? 'correct' : a.verdict === 'rejected' ? 'wrong' : 'toCheck'] += 1;
      } else if (factRowWaiting(a, f, opts)) out.waiting += 1;
      else if (a.state === 'waiting') out.lost += 1;
    }
  }
  return out;
}
// The facts item's mark (55-49: work first): no fact — 'start'; answers to check — 'toCheck' n; answers waited for —
// 'waiting'; every answer marked — 'done'; no answer at all — 'count' n facts.
export function factsMark(facts, checkings, llms, opts = {}) {
  const t = factsTally(facts, checkings, llms, opts);
  if (!t.facts) return { kind: 'start', n: 0 };
  if (t.toCheck) return { kind: 'toCheck', n: t.toCheck };
  if (t.waiting) return { kind: 'waiting', n: t.waiting };
  return { kind: t.answers ? 'done' : 'count', n: t.facts };
}
// ---------------------------------------------------------------- 55-55: "This week: 5 to check" and its neighbours
// Build 55-55 (passport hackathon of 5 Dec 2026, owner's "++" the same night). Pure helpers, nothing beyond contract
// 1.8.1: they read only GET /facts, GET /fact_checkings and GET /web_offerings rows the page already holds.
// FACT_TOPICS: the short published keyword rule (said in "How this works": T.factsWeekRule). A topic is found in a text
// when one of its words stands as a whole word (any case), or, for hours, a clock time (9:00, 9.30, 5pm, midnight),
// for phone a run of 9 or more digits, for address a UK postcode. English only: a text in another language has no
// topic (it goes with "the rest", and is never compared with the website). Order = importance (hours first).
// Review 55-55: a price is never a time — no number right after £ $ € (or a digit, dot, comma), and H.MM only with am/pm
// ("£3.50", "£12.50" and "3.50" are not times; "9:30", "9.30pm", "5pm" are).
const RX_TIME = /(?<![£$€\d.,])\b(?:(?:[01]?\d|2[0-3]):[0-5]\d|(?:1[0-2]|0?[1-9])\.[0-5]\d\s?(?:am|pm)|(?:1[0-2]|0?[1-9])\s?(?:am|pm))\b|\bmidnight\b|\bnoon\b/i;
const RX_POSTCODE = /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i;
const RX_PHONE = /(?:\+?\d[\d\s()-]{7,}\d)/;
export const FACT_TOPICS = [
  { key: 'hours', words: ['open', 'opens', 'opening', 'hours', 'closed', 'closes', 'closing'], also: RX_TIME },
  { key: 'address', words: ['address', 'street', 'road', 'postcode'], also: RX_POSTCODE },
  { key: 'phone', words: ['phone', 'telephone', 'call'], also: { test: (s) => !!phoneIn(s) } },
  { key: 'booking', words: ['book', 'booking', 'bookings', 'reserve', 'reservation', 'reservations', 'walk-in', 'walk-ins'] },
  { key: 'dogs', words: ['dog', 'dogs', 'pet', 'pets'] },
  { key: 'kids', words: ['kid', 'kids', 'child', 'children', 'family', 'families', 'baby', 'babies', 'high chair', 'high chairs'] },
];
// The first 4 topics rank (0-3); everything else is "the rest" (4).
export const FACT_RANKED = 4;
const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const topicRx = new Map(FACT_TOPICS.map((t) => [t.key, new RegExp(`(?:^|[^\\p{L}\\d-])(?:${t.words.map(escRx).join('|')})(?![\\p{L}\\d])`, 'iu')]));
export function factTopics(s) {
  const t = typeof s === 'string' ? s : '';
  if (!t.trim()) return [];
  return FACT_TOPICS.filter((x) => topicRx.get(x.key).test(t) || (x.also && x.also.test(t))).map((x) => x.key);
}
export function factRank(s) {
  const i = FACT_TOPICS.findIndex((x) => factTopics(s).includes(x.key));
  return i >= 0 && i < FACT_RANKED ? i : FACT_RANKED;
}
const factText = (f) => [f?.title, f?.description].filter((x) => typeof x === 'string').join(' ');
// The answers to check of a business, in the batch's order: { id (checking), fid, llm, text, at } — rank of the fact's
// text (title + details) first (55-67: a row with `first: true` — a fact the assistants disagree on — before all), then the answer's date (response.created_at, else the checking's) newest first, a date
// that does not parse last, then the higher id. `rows`: [{ id, fid, text, at }].
export function weekOrder(rows) {
  const t = (x) => { const v = Date.parse(x?.at); return Number.isFinite(v) ? v : -Infinity; };
  return (Array.isArray(rows) ? rows : []).filter((x) => isRecord(x) && isIdNumber(x.id))
    .map((x) => ({ ...x, rank: factRank(x.text) }))
    .sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0) || a.rank - b.rank || t(b) - t(a) || b.id - a.id);
}
// The batch on screen (`shown`: checking ids, page memory) after a press of "Show 5 more" (`more`) or with none yet:
// the first `size` of `queue` (ids of answers still to check, in weekOrder) when nothing is shown; "more" appends up to
// `size` new ones while that keeps at most `max`, else (everything shown done) starts a new batch of the next `size`.
// Never more than `max` ids. `done(id)`: whether a shown answer has its mark (saved or held for Undo).
export const WEEK_SIZE = 5;
export const WEEK_MAX = 10;
export function weekBatch(shown, queue, { more = false, done = () => false, size = WEEK_SIZE, max = WEEK_MAX } = {}) {
  const have = (Array.isArray(shown) ? shown : []).filter(isIdNumber);
  const rest = (Array.isArray(queue) ? queue : []).filter((id) => isIdNumber(id) && !have.includes(id));
  if (!have.length) return rest.slice(0, size);
  if (!more || !rest.length) return have.slice(0, max);
  if (have.length + size <= max) return [...have, ...rest.slice(0, size)];
  return have.every(done) ? rest.slice(0, size) : have.slice(0, max);
}
// Whether "Show 5 more" is offered: answers still to check outside the batch, and room (or a batch all done).
export function weekCanMore(shown, queue, { done = () => false, size = WEEK_SIZE, max = WEEK_MAX } = {}) {
  const have = (Array.isArray(shown) ? shown : []).filter(isIdNumber);
  const rest = (Array.isArray(queue) ? queue : []).filter((id) => isIdNumber(id) && !have.includes(id));
  return rest.length > 0 && (have.length + size <= max || have.every(done));
}

// "This is not allergen information." under a fact, an answer's fact or a website offer that names one of these.
// 55-56 (review): also peanuts, nuts, dairy, lactose, shellfish, sesame and plant-based.
const RX_DIET = /\b(?:vegan|vegans|vegetarian|vegetarians|veggie|plant[\s-]based|gluten[\s-]?free|gluten|halal|kosher|allergen|allergens|allergy|allergies|coeliac|celiac|dairy[\s-]?free|dairy|lactose[\s-]?free|lactose|nut[\s-]?free|nuts|peanut|peanuts|shellfish|sesame)\b/i;
export const dietWords = (s) => typeof s === 'string' && RX_DIET.test(s);

// ---------------------------------------------------------------- 55-67: "the assistants disagree" and "prices the AI names"
// Front only, nothing beyond contract 1.8.1 (owner, 6 Dec 2026). factsDisagree: the business's facts whose current
// answers (factAssistants; an answer to the fact's old words left out) the OWNER marked both ways — at least one
// Correct and one Wrong. Built from the owner's own marks, never from reading the answers. Order: factRank of the
// fact's words (hours first), then the higher id. [{ fact, right: [llm], wrong: [llm] }].
export function factsDisagree(facts, checkings, llms) {
  const out = [];
  for (const f of factList(facts)) {
    const as = factAssistants(f, checkings, llms).filter((a) => a.verdict && !a.earlier);
    const right = as.filter((a) => a.verdict === 'approved').map((a) => a.llm);
    const wrong = as.filter((a) => a.verdict === 'rejected').map((a) => a.llm);
    if (right.length && wrong.length) out.push({ fact: f, right, wrong });
  }
  return out.sort((a, b) => factRank(factText(a.fact)) - factRank(factText(b.fact)) || b.fact.id - a.fact.id);
}
// pricesIn: the £ prices a text names, as written: "£19.50", "£25–30", "£25 - £30", "£25 to £30", "£1,200". A range
// is one price from its low to its high end. Not a price: "£5m", "£2bn", "£10k" (money talk, not a menu).
const PRICE_NUM = '((?:\\d{1,3}(?:,\\d{3})+|\\d{1,5})(?:\\.\\d{1,2})?)';
const RX_PRICE = new RegExp(`£\\s?${PRICE_NUM}(?:\\s?(?:–|—|-|to)\\s?£?\\s?${PRICE_NUM})?(?!\\d|[.,]\\d|\\s?(?:k|m|bn|million|billion)\\b)`, 'gi');
const priceNum = (x) => Number(String(x).replace(/,/g, ''));
export function pricesIn(s) {
  const out = [];
  for (const m of (typeof s === 'string' ? s : '').matchAll(RX_PRICE)) {
    const a = priceNum(m[1]);
    const b = m[2] ? priceNum(m[2]) : a;
    if (Number.isFinite(a) && Number.isFinite(b)) out.push({ text: m[0].trim(), min: Math.min(a, b), max: Math.max(a, b) });
  }
  return out;
}
// priceCheck: the prices an answer names next to those of the owner's fact (title + details); null when either side
// names none. `same`: one of the fact's prices lies within one the answer names. At most 4 of the answer's, as written.
export function priceCheck(factWordsText, answer) {
  const mine = pricesIn(factWordsText);
  const ai = mine.length ? pricesIn(answer) : [];
  if (!ai.length) return null;
  const same = mine.some((p) => ai.some((q) => p.min >= q.min - 0.005 && p.max <= q.max + 0.005));
  return { mine: [...new Set(mine.map((x) => x.text))], ai: [...new Set(ai.map((x) => x.text))].slice(0, 4), same };
}

// A short plain excerpt of an answer for the batch row (markdown marks dropped, spaces folded, cut at a word).
export function shortText(s, n = 220) {
  const t = (typeof s === 'string' ? s : '').replace(/[#*_>`|]+/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.–-]+$/u, '')}…`;
}

// "Your confirmed facts" (draft only, never sent): the business's facts with at least one current answer (factAssistants)
// marked approved, each with the newest updated_at of those marks (the time the mark was saved; one that does not parse
// leaves `at` null). Newest mark first, then the higher id.
export function confirmedFacts(facts, checkings, llms) {
  const out = [];
  for (const f of factList(facts)) {
    const ok = factAssistants(f, checkings, llms).filter((a) => a.verdict === 'approved');
    if (!ok.length) continue;
    const times = ok.map((a) => factAt(a.checking.updated_at)).filter(Number.isFinite);
    out.push({ fact: f, at: times.length ? new Date(Math.max(...times)).toISOString() : null, n: ok.length });
  }
  const t = (x) => (x.at ? Date.parse(x.at) : -Infinity);
  return out.sort((a, b) => t(b) - t(a) || b.fact.id - a.fact.id);
}

// Website ↔ facts (conservative). For the topics hours, address, phone, booking, dogs and kids: a title of GET
// /web_offerings (the business's, as webOfferingsFor keeps them) on a topic is compared with the owner's facts on that
// topic. 'missing': no fact on that topic. 'differ': only on plain evidence — hours: both name an hours word and clock times, the same
// days (or none), and no time in common; address: both name a UK postcode, different; phone: both name a number of 9+
// digits, different; booking / dogs / kids: one side says no next to the topic word (saysNo) and the
// other does not. Every fact on the topic must differ; anything else (agreement, doubt, two topics) shows nothing.
// A website title on more than one of these topics is skipped (unsure). Result: [{ topic, site, fact, kind }], one per
// topic (the newest website title), in FACT_TOPICS order. The website's argumentation is AI-written prose, not read.
const SITE_TOPICS = ['hours', 'address', 'phone', 'booking', 'dogs', 'kids'];
// Review 55-55: a website title counts for a topic only on narrow evidence — hours: a clock time and an hours word
// (open, hours, closed…; "Happy hour 6pm" is not opening hours); address: a UK
// postcode; phone: a number of 9+ digits; booking / dogs / kids: a set phrase (never "family", never a bare "book":
// "Family-run bakery" and "Book club" are no topic). The facts keep the wider FACT_TOPICS words (that only finds more
// facts on a topic, so fewer hints).
const SITE_RX = {
  hours: { test: (s) => RX_TIME.test(s) && topicRx.get('hours').test(s) },
  address: RX_POSTCODE,
  phone: { test: (s) => !!phoneIn(s) },
  booking: /\b(?:book(?:ing)? a table|bookings?|reservations?|reserve a table|walk-?ins?)\b/i,
  dogs: /\b(?:dog-friendly|pet-friendly|dogs?|pets?)\s+(?:are\s+|is\s+)?(?:welcome|allowed|permitted|not allowed|not permitted)\b|\bdog-friendly\b|\bpet-friendly\b|\bno (?:dogs|pets)\b/i,
  kids: /\b(?:kids|children|child|families)\s+(?:are\s+)?(?:welcome|allowed|not allowed|not admitted)\b|\b(?:kid|child)-friendly\b|\bhigh ?chairs?\b|\b(?:kids'?|children's) menu\b|\bno (?:kids|children)\b|\badults only\b/i,
};
const siteTopics = (s) => SITE_TOPICS.filter((k) => SITE_RX[k].test(s));
// A yes/no difference counts only when the "no" word sits next to the topic word: at most 2 words apart, no comma or
// full stop between ("no dogs", "dogs are not allowed", "No booking needed", "walk-ins only"). "Dog bowls, no charge"
// is not a no.
const NEG = "(?:no|not|don't|dont|do not|doesn't|does not|isn't|aren't|cannot|can't|never|without)";
const NEAR = "(?:\\s+[\\p{L}'-]+){0,2}\\s+";
const NOUNS = {
  booking: '(?:book|booking|bookings|reserve|reservation|reservations|walk-?ins?)',
  dogs: '(?:dog|dogs|pet|pets)',
  kids: '(?:kid|kids|child|children|baby|babies)',
};
const NO_ALSO = { booking: '|walk-?ins? only|only walk-?ins?', dogs: '', kids: '|adults only' };
const negRx = new Map(Object.entries(NOUNS).map(([k, w]) => [k,
  new RegExp(`(?:^|[^\\p{L}])${NEG}${NEAR}${w}(?![\\p{L}])|(?:^|[^\\p{L}])${w}${NEAR}${NEG}(?![\\p{L}])${NO_ALSO[k]}`, 'iu')]));
const saysNo = (topic, s) => negRx.get(topic).test(s);
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const daysIn = (s) => DAYS.filter((d) => new RegExp(`\\b${d}(?:day|s|days|\\.)?\\b|\\b${d}(?:nesday|rsday|urday|sday)s?\\b`, 'i').test(s)).join(',');
function timesIn(s) {
  const out = new Set();
  // Same rule as RX_TIME (review 55-55): no price, H.MM only with am/pm.
  const rx = /(?<![£$€\d.,])\b(?:([01]?\d|2[0-3]):([0-5]\d)\s?(am|pm)?|(1[0-2]|0?[1-9])\.([0-5]\d)\s?(am|pm)|(1[0-2]|0?[1-9])\s?(am|pm))\b|\b(midnight)\b|\b(noon)\b/gi;
  for (const m of s.matchAll(rx)) {
    if (m[9]) { out.add(0); continue; }
    if (m[10]) { out.add(720); continue; }
    let hh = Number(m[1] ?? m[4] ?? m[7]);
    const mm = Number(m[2] ?? m[5] ?? 0);
    const ap = (m[3] ?? m[6] ?? m[8] ?? '').toLowerCase();
    if (ap === 'pm' && hh < 12) hh += 12;
    if (ap === 'am' && hh === 12) hh = 0;
    out.add((hh % 24) * 60 + mm);
  }
  return out;
}
const phoneIn = (s) => { const m = s.match(RX_PHONE); if (!m) return ''; const d = m[0].replace(/\D/g, ''); return d.length >= 9 ? d.replace(/^44/, '0') : ''; };
const postcodeIn = (s) => { const m = s.match(RX_POSTCODE); return m ? m[0].replace(/\s/g, '').toUpperCase() : ''; };
function clearlyDiffer(topic, site, fact) {
  if (topic === 'hours') {
    const a = timesIn(site);
    const b = timesIn(fact);
    const hw = topicRx.get('hours');
    if (!hw.test(site) || !hw.test(fact) || !a.size || !b.size || daysIn(site) !== daysIn(fact)) return false;
    return ![...a].some((x) => b.has(x));
  }
  if (topic === 'address') { const a = postcodeIn(site); const b = postcodeIn(fact); return !!a && !!b && a !== b; }
  if (topic === 'phone') { const a = phoneIn(site); const b = phoneIn(fact); return !!a && !!b && a !== b; }
  return saysNo(topic, site) !== saysNo(topic, fact);
}
export function siteChecks(facts, webRows) {
  const fs = factList(facts).map((f) => ({ f, text: factText(f), topics: factTopics(factText(f)) }));
  const site = (Array.isArray(webRows) ? webRows : []).filter((x) => isRecord(x) && typeof x.title === 'string' && x.title.trim());
  const out = [];
  for (const topic of SITE_TOPICS) {
    const s = site.find((x) => { const t = siteTopics(x.title); return t.length === 1 && t[0] === topic; });
    if (!s) continue;
    const quote = s.title.trim().replace(/\s+/g, ' ');
    const mine = fs.filter((x) => x.topics.includes(topic));
    if (!mine.length) { out.push({ topic, site: quote, fact: null, kind: 'missing' }); continue; }
    if (mine.every((x) => clearlyDiffer(topic, quote, x.text))) out.push({ topic, site: quote, fact: String(mine[0].f.title ?? '').trim(), kind: 'differ' });
  }
  return out;
}

// Build 55-49: the idea whose start of a sentence is all the field holds ("We are open", "Dogs are…"), else null: a
// start is not a fact. Exact match only (questionKey, the trailing "…" and "," dropped), so no real title is refused.
export function factIdea(title) {
  const key = (s) => questionKey(s).replace(/[…,?.!\s]+$/u, '');
  const k = key(title);
  return k ? T.factsIdeas.find((x) => key(x.start) === k) ?? null : null;
}
export const factUnfinished = (title) => factIdea(title) !== null;

// Judgement call 55-44, amended: Save in the fact editor sends nothing when the trimmed title and the description are
// the stored ones, a stored null and "" counting as equal (the sample's descriptions are both, c:497, c:505). Sending
// {description: ""} over a null would be a change for the backend (Rails dirty tracking; the mock likewise): its
// updated_at would move and every answer would read "answered before the last edit" for nothing.
export function factUnchanged(fact, { title, description } = {}) {
  if (!isRecord(fact)) return false;
  const words = (v) => (typeof v === 'string' ? v : '');
  return words(title).trim() === words(fact.title).trim() && words(description) === words(fact.description);
}

// Build 55-44, review of step 2 (29 Nov 2026), judgement calls 55-44: what the page keeps after its own write, whatever
// the reply. The text documents no reply for POST / PATCH /facts or PATCH /fact_checkings/:id; the only create reply it
// does document is an id alone ("в ответе отдается {:id}", summaries), and Rails' update may answer 204 (no body).
// - factRowUsable(row, id): a reply that can stand for the fact as it is now — a record with the id (`id`, when given),
//   an integer place_id, a string title and an updated_at that parses (the current-round rule needs it). Else null.
// - factAfterWrite(base, sent, reply, checkings): { row, sure } — the page's copy of the fact after the write.
//   `base`: the fact before (null for an add), `sent`: the body's fact ({title, description, place_id}), `reply`:
//   the reply's data. A usable reply: { row: {...base, ...reply}, sure: true }. A record with the id but no usable
//   fact (an id alone, say): { row, sure: false } — what was sent laid over it (`{...base, ...reply, ...sent}`), and
//   its updated_at the reply's when that parses, else a provisional one: just after every checking of this fact the
//   page holds, FACT_ROUND_SLACK_MS included (by the server's own times — created_at — never this browser's clock),
//   so the old round never shows against the new wording while the page reads both lists again (`sure` false: the
//   page must). With no record with an id (204, an empty or a wrapped body): { row: null, sure: false } for an add;
//   for an edit, `base` with what was sent and the provisional time, as above.
// - checkingAfterVerdict(base, reply, verdict, comment): the page's copy of a checking after its PATCH: the reply laid
//   over `base` when it is a record with the id, but its status the reply's only when it is 'approved' or 'rejected'
//   (else the verdict sent: an id alone or a 'received' left over must not bring the buttons back), and the comment
//   the one sent when the reply has none.
export function factRowUsable(row, id = null) {
  if (!isRecord(row) || !isIdNumber(row.id) || (id != null && row.id !== id)) return null;
  return isIdNumber(row.place_id) && typeof row.title === 'string' && Number.isFinite(factAt(row.updated_at)) ? row : null;
}
function factProvisionalAt(fact, checkings) {
  const times = (Array.isArray(checkings) ? checkings : []).filter((c) => isRecord(c) && c.fact_id === fact?.id)
    .map((c) => factAt(c.created_at)).filter(Number.isFinite);
  const own = factAt(fact?.updated_at);
  const after = times.length ? Math.max(...times) + FACT_ROUND_SLACK_MS + 1 : NaN;
  const t = [own, after].filter(Number.isFinite);
  return t.length ? new Date(Math.max(...t)).toISOString() : (fact?.updated_at ?? null);
}
export function factAfterWrite(base, sent, reply, checkings = []) {
  const id = isRecord(base) ? base.id : null;
  const full = factRowUsable(reply, id);
  if (full) return { row: { ...(isRecord(base) ? base : {}), ...full }, sure: true };
  const rec = isRecord(reply) && isIdNumber(reply.id) && (id == null || reply.id === id) ? reply : null;
  if (!rec && !isRecord(base)) return { row: null, sure: false };
  const row = { ...(isRecord(base) ? base : {}), ...(rec || {}), ...(isRecord(sent) ? sent : {}) };
  row.updated_at = rec && Number.isFinite(factAt(rec.updated_at)) ? rec.updated_at : factProvisionalAt(row, checkings);
  if (row.updated_at == null) delete row.updated_at;
  return { row, sure: false };
}
export function checkingAfterVerdict(base, reply, verdict, comment) {
  const rec = isRecord(reply) && isIdNumber(reply.id) && (!isRecord(base) || reply.id === base.id) ? reply : {};
  const row = { ...(isRecord(base) ? base : {}), ...rec };
  row.status = rec.status === 'approved' || rec.status === 'rejected' ? rec.status : verdict;
  if (!('comment' in rec) && typeof comment === 'string' && comment) row.comment = comment;
  return row;
}

// Contract 1.6.0: the replies of one offering button, from the rows of GET /responses?offering_id= (`rows`): the rows
// of the right shape (responseRows) whose category is `category` ("existing_offering" or "weighted_offering", c:670-671)
// and whose offering_id is `offeringId` (a row naming another offering is left out; one without the key is kept,
// the server was asked for this offering), with a response_text that has something to show; oldest first by created_at
// (one that does not parse as the oldest), then id, as whyReplies numbers "Reply 1…n". An id given twice: its first
// row. The rows as they are. Anything else (not an array, not an integer offering, another category): [].
export function offeringReplies(rows, offeringId, category) {
  if (!Number.isInteger(offeringId) || !['existing_offering', 'weighted_offering'].includes(category)) return [];
  const at = (r) => { const t = Date.parse(r.created_at); return Number.isFinite(t) ? t : -Infinity; };
  const seen = new Set();
  return responseRows(rows).filter((x) => {
    if (seen.has(x.id)) return false;
    seen.add(x.id);
    return x.category === category && !(Number.isInteger(x.offering_id) && x.offering_id !== offeringId)
      && typeof x.response_text === 'string' && x.response_text.trim() !== '';
  }).sort((a, b) => (at(a) === at(b) ? a.id - b.id : at(a) < at(b) ? -1 : 1));
}

// Build 55-41, step 2 (judgement call 55-41, modelled on whyReplies): the replies one offer dialog draws, oldest first
// (numbered "Reply 1…n" in this order). First the rows of the offering's GET /responses?offering_id= (`rows`) whose
// category is `category` ("existing_offering" or "weighted_offering", c:670-671), that name no other offering
// (offeringReplies' rule: a row without the key is kept, the server was asked for this one) and, when `llmId` is an
// integer (the assistant chosen under "Assistant"), whose llm_id is that assistant (c:618; a row naming none
// cannot be drawn under one), with a response_text that has something to show, by created_at (one that does not parse
// as the oldest), then id; then the replies received on this page that no read has listed (`got`: { id, response_text,
// at: the browser's clock at the press, llmId: the assistant asked, null for existing_offering }), in the order they
// came. With `llmId`, a reply received here counts only under the assistant it was asked of. A row is taken once (its
// first copy); a reply received here keeps whatever its listed copy says (the page knows its kind from the call it
// made, as whyReplies): that copy gives it its created_at (and its text, when it has some). Each item: { id,
// response_text, created_at: the row's, or null, at: the press's, or null, llmId: the assistant asked, else the row's
// integer llm_id, else null }. Anything else (not an integer offering, another category): [].
export function offerReplies(rows, offeringId, category, got = [], llmId = null) {
  if (!Number.isInteger(offeringId) || !['existing_offering', 'weighted_offering'].includes(category)) return [];
  const byLlm = Number.isInteger(llmId);
  const at = (r) => { const t = Date.parse(r.created_at); return Number.isFinite(t) ? t : -Infinity; };
  const here = new Map((Array.isArray(got) ? got : []).filter((x) => isRecord(x) && Number.isInteger(x.id)).map((x) => [x.id, x]));
  const ours = (x) => !byLlm || x.llmId === llmId;
  const shows = (t) => typeof t === 'string' && !!t.trim();
  const seen = new Set();
  const listed = [];
  for (const x of responseRows(rows)) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    const mine = here.get(x.id);
    if (mine ? !ours(mine) : x.category !== category || (Number.isInteger(x.offering_id) && x.offering_id !== offeringId)
      || (byLlm && x.llm_id !== llmId)) continue;
    const text = shows(x.response_text) ? x.response_text : mine?.response_text;
    if (!shows(text)) continue;
    const who = mine ? (Number.isInteger(mine.llmId) ? mine.llmId : null) : Number.isInteger(x.llm_id) ? x.llm_id : null;
    listed.push({ id: x.id, response_text: text, created_at: x.created_at, at: mine?.at ?? null, llmId: who });
  }
  listed.sort((a, b) => (at(a) === at(b) ? a.id - b.id : at(a) < at(b) ? -1 : 1));
  const fresh = [...here.values()].filter((x) => !seen.has(x.id) && ours(x) && shows(x.response_text))
    .map((x) => ({ id: x.id, response_text: x.response_text, created_at: null, at: Number.isFinite(x.at) ? x.at : null, llmId: Number.isInteger(x.llmId) ? x.llmId : null }));
  return [...listed, ...fresh];
}

// Contract 1.6.0: the point a geo question was asked from. "*если присутствует point - тип запроса был "гео" (задан
// из этой точки)" (c:737, again c:1044): a question (a GET /questions row, or the question of GET /analytics_data/:id)
// whose `point` is a record. The point as GET /points shows one (c:556-590): { id: its integer id, else null — the
// embedded record's own, as the popup sample has point_id 1 but point 2 (c:1112, c:1115); title: the string as sent
// when it has something in it, else null (the column is nullable, c:104); lat, lng: numbers, from the decimal strings the
// samples show ("51.507923", "-0.12792", c:721-722; t.decimal, c:108-109) or from JSON numbers, finite and in range (lat
// −90…90, lng −180…180), else null each; placeId: place_id when an integer (the business's own point), else null;
// district, category: the titles of the embedded district and point_category ("city"; "place" or "famous") when they
// have something in them, else null }. null when there is no point record, or when it has neither a title nor both
// coordinates (nothing to show for it).
const shownText = (v) => (typeof v === 'string' && v.trim() ? v : null);
const DECIMAL = /^[+-]?\d+(\.\d+)?$/;
function coordinate(v, max) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && DECIMAL.test(v.trim()) ? Number(v.trim()) : NaN;
  return Number.isFinite(n) && Math.abs(n) <= max ? n : null;
}
export function questionPoint(q) {
  const p = isRecord(q) && isRecord(q.point) ? q.point : null;
  if (!p) return null;
  const title = shownText(p.title);
  const lat = coordinate(p.lat, 90);
  const lng = coordinate(p.lng, 180);
  if (title === null && (lat === null || lng === null)) return null;
  return {
    id: Number.isInteger(p.id) ? p.id : null,
    title,
    lat,
    lng,
    placeId: Number.isInteger(p.place_id) ? p.place_id : null,
    district: isRecord(p.district) ? shownText(p.district.title) : null,
    category: isRecord(p.point_category) ? shownText(p.point_category.title) : null,
  };
}
// What to look a point up by on a map (for a later link, as mapsUrl builds one): "lat,lng" when both coordinates are
// valid by questionPoint's rule (numbers, or decimal strings as a GET /points row has them), written as JavaScript prints
// the numbers ("51.507923,-0.12792"); else its title when it has something in it; else null.
export const pointMapQuery = (point) => {
  if (!isRecord(point)) return null;
  const lat = coordinate(point.lat, 90);
  const lng = coordinate(point.lng, 180);
  if (lat !== null && lng !== null) return `${lat},${lng}`;
  return shownText(point.title);
};

// Build 55-41, step 3 (judgement calls 55-41): the point a question on screen was asked from. `own`: the question the
// answer's own record carries (GET /analytics_data/:id, since 1.6.0 the full object with point_id and point,
// c:1108-1140, "если в questions присутствует point - тип запроса был "гео"", c:1044), preferred whenever it is a record
// with a `point` key (point null there: not a geo question, whatever the page's copy says); else `page`, the question of
// GET /questions the page has chosen (c:703-737). questionPoint's result, or null. (The popup sample's question 5 has
// question 1's text and point_id 1 with point 2, c:1109-1115: open for the backend; the page reads the record as sent.)
export const askedPoint = (own, page = null) => questionPoint(isRecord(own) && Object.hasOwn(own, 'point') ? own : page);
// The words of a geo question's quiet line: "Asked from Trafalgar Square" (the point's title as sent, its runs of white
// space one space, trimmed), or '' when there is no point or it has no title (a point with coordinates only names
// nothing; the map link goes with the line, so it has none either).
export const askedFromText = (point) => {
  const title = isRecord(point) && typeof point.title === 'string' ? point.title.replace(/\s+/g, ' ').trim() : '';
  return title ? T.askedFrom(title) : '';
};
// "Map ↗" of a point (owner's decision of 23 Oct 2026: Google Maps links, the page itself requesting nothing): a Google
// Maps search (mapsUrl) for pointMapQuery's "lat,lng" (query=51.507923%2C-0.12792), else its title; '' when neither.
export const pointMapsUrl = (point) => {
  const q = pointMapQuery(point);
  return q ? mapsUrl(q) : '';
};
// The business's own map points from the rows of GET /points (c:231, rows as c:556-590): the rows whose place_id
// is `placeId` (c:107; a point with no place, such as a "famous" one, is never the business's), each through
// questionPoint, those with a title only (the line says "Map point: <title>"); an id given twice: its first row; in
// the order of the list. Anything else (not an array, not an integer business): [].
export function placePoints(rows, placeId) {
  if (!Array.isArray(rows) || !Number.isInteger(placeId)) return [];
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    if (!isRecord(row) || row.place_id !== placeId) continue;
    const p = questionPoint({ point: row });
    if (!p || p.title === null) continue;
    if (p.id !== null) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
    }
    out.push(p);
  }
  return out;
}
// The assistant that wrote a summary (contract 1.6.0: its nested response carries llm_id, c:890): that record of
// GET /llms (`llms`, active or not) when the id is an integer GET /llms lists, else null (the dateline names none).
export const summaryLlm = (response, llms) => (isRecord(response) && Number.isInteger(response.llm_id) && Array.isArray(llms)
  ? llms.find((l) => isRecord(l) && l.id === response.llm_id) ?? null : null);

// Owner's decision 80 (11 Nov 2026; c:606-671, base_response_id c:151): the follow-ups that continue response
// `rootId` (the answer open in the popup), as one line: from the root, the reply whose base_response_id is the one
// before, step by step (the 1.5.0 sample: 89 → 96 → 97, c:645, c:656). Where one has several (branches: backend
// question 92 asked, not answered), the newest is followed and `branched` says a choice was made: the newest
// created_at, null counting as the newest (a reply this page has just received: continue_chat's reply carries no time,
// c:302), one that does not parse as the oldest; on a tie the larger id. Rows: objects with an integer id,
// base_response_id an integer or null, created_at a string or null, request_text and response_text each a string
// or null (the others are left out; an id given twice: its first row). A row already on the line is never taken again
// (no cycle). Contract 1.5.1 (owner's decisions of 13 Nov 2026): a row's `category` (c:619, values c:666-671) says what
// it is, and the line takes only "continue_chat" rows; a row without one (an older backend, or a reply received here)
// keeps the rule above. So a why_because or summary row never joins a line, and the sample's row 97, which says
// "summary" although it continues 96 (backend question 100, open), is left out too. Fix round A of 55-39: a reply this
// page received from continue_chat (it carries no category, and comes after the list's rows) stays a follow-up when a
// later read lists its id with another category: that row only gives it its created_at (chatKids). Returns { items:
// the rows as they are (such a reply: its copy with the row's created_at), in order, branched }.
const isLineRow = (x) => isRecord(x) && Number.isInteger(x.id) && (x.base_response_id === null || Number.isInteger(x.base_response_id))
  && (x.created_at === null || typeof x.created_at === 'string') && textOrNull(x.request_text) && textOrNull(x.response_text);
// A follow-up by its category (1.5.1): "continue_chat", or no category at all (the key absent or null: today's rule).
export const isChatRow = (x) => isRecord(x) && (x.category === undefined || x.category === null || x.category === 'continue_chat');
const rowTime = (r) => { if (r.created_at === null) return Infinity; const t = Date.parse(r.created_at); return Number.isFinite(t) ? t : -Infinity; };
const newerRow = (a, b) => (rowTime(b) > rowTime(a) || (rowTime(b) === rowTime(a) && b.id > a.id) ? b : a);
// The follow-up rows of `rows` by the id they continue (Map base id → its rows, in the order given): one row per id,
// its first copy, except that a later copy which is a follow-up (isChatRow) stands for a first copy which is not, with
// the first copy's created_at (a reply received here, listed by a later read under another category).
function chatKids(rows) {
  const byId = new Map();
  for (const x of Array.isArray(rows) ? rows : []) {
    if (!isLineRow(x)) continue;
    const had = byId.get(x.id);
    if (!had) byId.set(x.id, x);
    else if (!isChatRow(had) && isChatRow(x)) byId.set(x.id, { ...x, created_at: had.created_at });
  }
  const kids = new Map();
  for (const x of byId.values()) {
    if (!isChatRow(x) || x.base_response_id === null) continue;
    kids.set(x.base_response_id, [...(kids.get(x.base_response_id) || []), x]);
  }
  return kids;
}
// From id `from`, the newest follow-up at each step (rows already in `on` are never taken again; `on` grows). Each step:
// { row, rest: the others that continue the same id }.
function newestLine(kids, from, on) {
  const steps = [];
  for (let at = from; ;) {
    const next = (kids.get(at) || []).filter((x) => !on.has(x.id));
    if (!next.length) break;
    const row = next.reduce(newerRow);
    steps.push({ row, rest: next.filter((x) => x !== row) });
    on.add(row.id);
    at = row.id;
  }
  return steps;
}
export function followUps(rows, rootId) {
  if (!Number.isInteger(rootId)) return { items: [], branched: false };
  const steps = newestLine(chatKids(rows), rootId, new Set([rootId]));
  return { items: steps.map((x) => x.row), branched: steps.some((x) => x.rest.length > 0) };
}
// Fix round A of 55-39 (the design spec accepted on 13 Nov 2026, function "chat", state "Branches in old data": "the
// newest chain is shown, plus ‘This answer has another follow-up thread (1 question, 9 Nov). Show it’"): the threads
// followUps did not follow, from the same rows. At each step of the shown line (the answer first), each other row
// that continues the same id, newest first, starts a thread: that row and, from it, the newest at each step (as
// followUps). Each: { from: the number its first turn has in its own conversation (the step's: 1 when it continues the
// answer itself), items: the rows, in order }. [] when nothing branches.
export function otherThreads(rows, rootId) {
  if (!Number.isInteger(rootId)) return [];
  return threadsOf(chatKids(rows), rootId).others;
}
// The shown line's steps and the other threads of `rootId` (otherThreads), from chatKids' map.
function threadsOf(kids, rootId) {
  const on = new Set([rootId]);
  const steps = newestLine(kids, rootId, on);
  const others = [];
  steps.forEach(({ rest }, i) => {
    for (const first of [...rest].sort((a, b) => (newerRow(a, b) === b ? 1 : -1))) {
      if (on.has(first.id)) continue;
      on.add(first.id);
      others.push({ from: i + 1, items: [first, ...newestLine(kids, first.id, on).map((x) => x.row)] });
    }
  });
  return { steps, others };
}
// Build 55-39 P2, owner's question 3 (option A): how many follow-ups each answer of `ids` has, from `rows`: the
// question's GET /responses rows (every row of the question, so the count is complete) and the replies received on
// this page. Fix round C of 55-39: the turns of all its threads, not only the line followUps shows (two threads read
// "1 follow-up"); second fix of round C: exactly the turns the popup lists for the answer — the shown line and every
// thread otherThreads lists — so a count never claims a turn the owner cannot find there (a branch inside one of the
// other threads, which the spec's "Branches in old data" does not list, is not counted). null when the rows have not
// been read (unknown is not none: no dash, no count, no key). An id that is not an integer counts 0.
export function followUpCounts(rows, ids) {
  if (!Array.isArray(rows)) return null;
  const kids = chatKids(rows);
  const listed = (rootId) => {
    if (!Number.isInteger(rootId)) return 0;
    const { steps, others } = threadsOf(kids, rootId);
    return others.reduce((n, t) => n + t.items.length, steps.length);
  };
  return new Map((Array.isArray(ids) ? ids : []).map((id) => [id, listed(id)]));
}
// "Check for the reply" and the late-reply checks (after "Stop waiting" or a lost connection; backend 92/93: a reply
// the backend got is stored and a later GET /responses lists it): among the follow-up rows of GET /responses
// (responseRows, isChatRow), the newest that continues `targetId` and whose request_text is exactly the message sent
// (assumed: the sample's follow-ups keep the message as typed, typo included, c:647, c:658; backend question 92
// asked). Rows whose id is in `known` (replies the page already has) are left out. null when there is none.
export function followUpReply(rows, targetId, message, known = new Set()) {
  if (!Number.isInteger(targetId) || typeof message !== 'string') return null;
  return responseRows(rows).filter((x) => isChatRow(x) && x.base_response_id === targetId && x.request_text === message && !known.has(x.id))
    .reduce((best, x) => (best ? newerRow(best, x) : x), null);
}

// Owner's decision 76 (11 Nov 2026): a question is read-only in the editor only when its "own" is the JSON value false
// (c:697; c:679 has true). Missing, null, true or anything else (the string "false", 0): editable, as before 1.5.0.
// What "own" means is backend question 90; this only keeps the page from offering a write the server may refuse (a
// 403 would sign the user out, api.js).
export const readOnlyQuestion = (q) => isRecord(q) && q.own === false;

// Owner's decision 82 (11 Nov 2026): what a website field sends as website_url (place param, c:293; no column in
// places, c:90-96; the sample's "https://hyatt.com", c:601). Trimmed; '' when nothing is typed (nothing is sent).
// No scheme: "https://" goes in front ("hyatt.com" → "https://hyatt.com"; a colon before a digit is a port when what
// comes before it is a host, one with a dot or "localhost", so "hyatt.com:8080" too; review of P10: "tel:112" and
// "sms:12345" are schemes, refused). null for anything that is not an http or https address with a host
// ("javascript:…", "mailto:…", "ftp://…", "https:hyatt.com", "https://", a space inside): refused under the field,
// nothing sent. Review of P10: refused too with a user name or password before the host (an "@" before the first "/",
// "\", "?" or "#"; the contract shows none, c:601): an e-mail typed here ("info@hyatt.com") would go as
// "https://info@hyatt.com", and "https://admin:secret@site.com" would send and show the password. Otherwise the text
// as typed: never rewritten by the URL parser (no "/" added, the case and the Unicode kept). The server's own check
// and its length limit are backend question 97. Fix round C of 55-39: refused too when the host has no dot between two
// labels ("zerobakery", "https://zerobakery", "localhost", "example."): a business's website is a domain name, and
// "zerobakery" was saved as "https://zerobakery" and shown by the globe; an IDN host ("пример.рф", its punycode) keeps
// its dot and stays valid, as an IP address does. Second fix of round C: the dot is looked for in the host as typed
// (what is sent) as well as in the parsed one, since the URL parser turns a host of digits or hex into a dotted IPv4
// address ("12345" → "0.0.48.57", "2130706433" → "127.0.0.1", "0x7f" → "0.0.0.127"): a postcode, a house number or a
// phone number typed here is refused too ("192.168.0.1" and "1.2" keep their typed dot).
export function websiteInput(s) {
  const v = str(s).trim();
  if (!v) return '';
  if (/\s/.test(v)) return null;
  const scheme = /^([a-z][a-z\d+.-]*):(\d)?/i.exec(v);
  const port = scheme?.[2] != null && (scheme[1].includes('.') || scheme[1].toLowerCase() === 'localhost');
  const url = scheme && !port ? v : `https://${v}`;
  if (!/^https?:\/\/[^/?#]/i.test(url) || /^https?:\/\/[^/\\?#]*@/i.test(url)) return null;
  const typed = url.replace(/^https?:\/\//i, '').split(/[/\\?#]/)[0].replace(/:\d*$/, '');
  if (!/[^.]\.[^.]/.test(typed)) return null;
  try {
    const u = new URL(url);
    return (u.protocol === 'http:' || u.protocol === 'https:') && /[^.]\.[^.]/.test(u.hostname) ? url : null;
  } catch {
    return null;
  }
}

// Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website"; owner's question 10): the host the
// website marker shows, cut with plain string steps, never URL.hostname (so an .рф host stays readable): trimmed, the
// scheme ("https://", or the "http://" the form sends as typed) taken off, then "www.", then one trailing "/". What is
// left is shown as it is (a path stays). '' for no website (null, '', a blank string, no key, anything not a string, or
// a bare scheme): the marker is then not drawn at all.
export function siteHost(url) {
  if (typeof url !== 'string') return '';
  return url.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
}

// Build 55-39 P4 (function "menuIA", the status grammar): an Insights item's mark (" · writing…", " · ready", …: the
// strings summaryMark / whyMark give) as the menu draws it: `word`, the status shown after a dot that screen readers
// skip; `say`, what they hear instead (", being written", ", ready to read", else the shown words after a comma);
// `ready`, drawn in 600 (only "ready" is). null for no mark.
export function markParts(mark) {
  const m = /^ · (.+)$/.exec(str(mark));
  if (!m) return null;
  const word = m[1];
  const ready = mark === T.summaryReadyMark || mark === T.whyReadyMark;
  return { word, ready, say: ready ? T.readyToReadSay : mark === T.summaryWritingMark ? T.summaryWritingSay : `, ${word}` };
}

// Build 55-39 P4 (function "own"): whether a refused question write is the backend's "you is not question owner"
// (backend 90; the mock's 422 {"error": …}, status and shape assumed): its {"error"} string or any string in its
// "errors" (a list, or a hash of lists). The page shows T.qeNotOwner instead; the raw words are never shown.
export function notOwnerRefusal(body) {
  const strings = [];
  const take = (v) => {
    if (typeof v === 'string') strings.push(v);
    else if (Array.isArray(v)) v.forEach(take);
    else if (isRecord(v)) Object.values(v).forEach(take);
  };
  if (isRecord(body)) { take(body.error); take(body.errors); }
  return strings.some((x) => /\bnot\s+(?:the\s+)?question\s+owner\b/i.test(x));
}

// Owner's decision 84 revised (11 Nov 2026, evening, after the backend's answer 99: tags are set by the product owner,
// their set and meaning not defined yet; meant for a "tag cloud" where a press shows only the questions with that tag):
// the tags a list of questions carries (embedded in the GET /questions rows, c:680-688; tags c:175-179), for step
// 2's tag line: { id, title } per tag, one per id, in the order they first appear (question by question, each one's
// tags in API order). Left out: a tag that is not a record, has no integer id, or whose title is not a string with a
// letter or a sign in it (a blank copy is skipped, so a later copy of that id with a title still shows). The title as
// sent (only the test for blank trims). GET /tags is never called: the tags come with the questions.
// Fix round A of 55-39 (the design spec accepted on 13 Nov 2026, function "tags": "If the product owner fills in a tag's
// comments, the comment shows under that line while the tag is pressed"; c:175-179, c:683): a tag whose `comments`
// (any copy of its id, the first that has one) is a string with something in it also carries it as `comment`, as sent;
// a blank, null or absent one adds no key.
export function questionTags(questions) {
  const out = [];
  const seen = new Set();
  const notes = new Map();
  for (const q of Array.isArray(questions) ? questions : []) {
    for (const t of isRecord(q) && Array.isArray(q.tags) ? q.tags : []) {
      if (!isRecord(t) || !Number.isInteger(t.id)) continue;
      if (!notes.has(t.id) && typeof t.comments === 'string' && t.comments.trim()) notes.set(t.id, t.comments);
      if (seen.has(t.id) || typeof t.title !== 'string' || !t.title.trim()) continue;
      seen.add(t.id);
      out.push({ id: t.id, title: t.title });
    }
  }
  for (const t of out) if (notes.has(t.id)) t.comment = notes.get(t.id);
  return out;
}
// Whether question `q` carries the tag with this id: by id, whatever title its own copy of the tag has.
export const hasTag = (q, id) => Number.isInteger(id) && isRecord(q) && Array.isArray(q.tags) && q.tags.some((t) => isRecord(t) && t.id === id);
// Build 55-39 P4 (function "tags", option A): how many of `questions` carry the tag with this id (the chip's count);
// a question that lists the tag twice counts once.
export const tagCount = (questions, id) => (Array.isArray(questions) ? questions : []).filter((q) => hasTag(q, id)).length;

// ---- Build 55-52 (contract zeroeight-api-air-v1-contract-1.8.1-202612032100.txt; owner's decisions of 4 Dec 2026).
// A question's language (`language`, c:768: "the language the question was written in"), its time of day (`dayphase`,
// optional: "the question is dayphased", c:862) and its days of the week (`wdays`, set in the owner's admin only;
// may be []). Read from the GET /questions rows only, never guessed from the text (langOf only sets a `lang`
// attribute). `point_category.image` (/uploads/…) is never read.
const posInt = (v) => Number.isSafeInteger(v) && v > 0;
// { id, code, title } of a question's language, or null when the row has none in that shape.
export function questionLanguage(q) {
  const l = isRecord(q) ? q.language : null;
  return isRecord(l) && posInt(l.id) && typeof l.code === 'string' && typeof l.title === 'string' && l.title.trim()
    ? { id: l.id, code: l.code, title: l.title } : null;
}
// { id, title, from, to } of a question's time of day, or null (absent: asked at any time).
export function questionDayphase(q) {
  const p = isRecord(q) ? q.dayphase : null;
  return dayphaseOf(p);
}
// A row of GET /dayphases (or a question's dayphase) as { id, title, from, to }, or null.
export function dayphaseOf(p) {
  return isRecord(p) && posInt(p.id) && typeof p.title === 'string' && p.title.trim() && Number.isInteger(p.from) && Number.isInteger(p.to)
    ? { id: p.id, title: p.title, from: p.from, to: p.to } : null;
}
// The `lang` attribute of a question's text: 'fr' for a question whose language code is "french" (codes are stable,
// backend answer of 5 Dec 2026, question 143), else langOf of its text. Only for the attribute; answers are in English.
export const questionTextLang = (q) => (questionLanguage(q)?.code === 'french' ? 'fr' : langOf(isRecord(q) ? q.text : ''));
// A row of GET /languages as { id, code, title }, or null.
export const languageOf = (l) => questionLanguage({ language: l });
export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
// The days a question is asked on: the known titles (lower case), once each, Monday → Sunday; unknown ones dropped.
// Ids are not read (backend question 144).
export function questionWdays(q) {
  const got = new Set((isRecord(q) && Array.isArray(q.wdays) ? q.wdays : [])
    .map((d) => (isRecord(d) && typeof d.title === 'string' ? d.title.trim().toLowerCase() : '')));
  return WEEKDAYS.filter((d) => got.has(d));
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// The hours as the contract gives them, in UTC (backend answer of 5 Dec 2026, question 140): "8–10 UTC"; a phase never
// crosses midnight. Not converted to London time.
export const hoursText = (p) => `${p.from}–${p.to} UTC`;
export const dayShort = (d) => cap(d.slice(0, 3));
export const dayPlural = (d) => `${cap(d)}s`;
// When a question is asked, our phrase (lower case, without "Asked"), or null when it has neither a time of day nor
// days: "on Fridays and Sundays, in the morning, 8–10 UTC" / "on Fridays and Sundays" / "every day in the morning,
// 8–10 UTC". An empty wdays means every day (backend answer of 5 Dec 2026, question 139).
export function whenAsked(q) {
  const p = questionDayphase(q);
  const days = questionWdays(q);
  const phase = p ? `in the ${p.title.toLowerCase()}, ${hoursText(p)}` : '';
  if (days.length) return `on ${andList(days.map(dayPlural))}${phase ? `, ${phase}` : ''}`;
  return phase ? `every day ${phase}` : null;
}
// The languages and times of day a list of questions carries, in the order first seen, with how many questions have
// each: { languages: [{ key, title, n }], phases: [{ key, title, from, to, n }] }; a question with no time of day
// counts under the key 'none' (title ''); one with no language is left out of `languages`.
export function questionFacets(questions) {
  const languages = new Map();
  const phases = new Map();
  for (const q of Array.isArray(questions) ? questions : []) {
    const l = questionLanguage(q);
    if (l) { const v = languages.get(l.id) || { key: l.id, title: l.title, n: 0 }; v.n += 1; languages.set(l.id, v); }
    const p = questionDayphase(q);
    const k = p ? p.id : 'none';
    const v = phases.get(k) || (p ? { key: p.id, title: p.title, from: p.from, to: p.to, n: 0 } : { key: 'none', title: '', n: 0 });
    v.n += 1;
    phases.set(k, v);
  }
  return { languages: [...languages.values()], phases: [...phases.values()] };
}
// Whether question `q` passes step 2's filters (all of them): a tag id, a language id, a time-of-day key (id or 'none');
// null / undefined: that filter is off.
export function passesQuestionFilters(q, { tag = null, lang = null, phase = null } = {}) {
  if (tag != null && !hasTag(q, tag)) return false;
  if (lang != null && questionLanguage(q)?.id !== lang) return false;
  if (phase != null && (questionDayphase(q)?.id ?? 'none') !== phase) return false;
  return true;
}
// The body of POST /questions (contract 1.8.1 c:315-319: text*, offering_id*, active, language_id
// "*обязательно", dayphase_id optional). null without a language id: the page never sends without it. "Any time"
// (dayphaseId null) leaves dayphase_id out.
export function questionCreateBody({ text, offeringId, languageId, dayphaseId = null }) {
  if (!posInt(languageId)) return null;
  return { question: { text, offering_id: offeringId, active: true, language_id: languageId,
    ...(posInt(dayphaseId) ? { dayphase_id: dayphaseId } : {}) } };
}
