// Every visible string and aria-label of the app, in British English with no Oxford comma (t:13, t:873). Templates
// are functions and counts go through plural(); the rules that choose between wordings live in pure modules. Strings
// the TZ lacks are short proposals marked `PROPOSED (needs owner)`, listed below. Spec §2.4, §3, §9.3.

/*
 * PROPOSED (needs owner) — mirrors spec §2.4 and §11, and L-2 spec §5 and §11 (marked L-2). Each line below is also
 * marked where it is defined.
 *
 *   search.placeholder         'Search a station or landmark' (also a11y.openPanel)             O-19, L-2 §2.7
 *   search.noResults(query)    'No landmark or neighbourhood matches “{query}”.'                O-19, L-2 §2.7
 *   plural.landmark            '1 landmark' (the singular; '{n} landmarks' is t:381)            L-2 §2.5.2
 *   hood.noLandmarks           'No landmarks yet' (a district with no /points row)              O-38b, L-2 R-8
 *   hood.noneOnMap             'None on the map' (its landmarks all outside the map)            L-2 R-8
 *                              (both also after a chosen district's title above the map, R-9)
 *   hood.noMatches             'No neighbourhoods found.'                                       L-2 §2.5.2
 *   hood.untitled              'Untitled neighbourhood'                                         L-2 §2.5.2
 *   filters.appliesNote        'Applies to the answers of the landmark you open.'               L-2 §2.4
 *   places.allQuestions(k)     its second sentence, 'Pick a question to compare like with like.' O-42, L-2 §2.1
 *   questions.label            'Question' (the dropdown's label and its list's name)            L-2 §2.2
 *   questions.noMatches        'No questions found.'                                            L-2 §2.2
 *   drawer.showOneDay(date)    'Show {date} only'                                               L-2 §2.3
 *   map.notAskedTitle(title)   the join '{title} · Not asked yet' (tooltip, focus-list name)    O-51, L-2 §2.10
 *   empty.nearestLabel         'Nearest landmarks with questions:' (t:467's words need №3)      O-43, L-2 §2.10
 *   empty.addModel(model)      'Add {model}' (an empty intersection's way out under option B)   L-2 §2.4
 *   display.explain.*          the line under each Display row (t:253 asks for one), R-11:      O-41, L-2 §2.8
 *     walkingDistance          'Rings around the landmark you open, when zoomed in. Straight line, 80 m a minute.'
 *     landmarks                'The stations and places we ask AI about, and those not asked yet.'
 *     streets                  'Roads, with names when you zoom in.'
 *     rail / railSimple        'Rail and Tube lines, with station names when you zoom in.' / 'Rail and Tube lines.'
 *     boroughs                 'Borough borders, with names when zoomed out.'
 *   models.unknown             'Unknown model'                                                  O-3
 *   landmark.untitled          'Untitled landmark'                                              §5.2
 *   places.notAnalysed         '{k} of {n} answers aren't analysed yet and are left out here.'   O-32
 *   answer.notFound            'This answer isn't available.'                                   §3
 *   empty.questionCut          one question by its own text, cut to 40 characters, then '…'     §3
 *                              (several questions: plural.question, '{n} questions')
 *   signedOut.* / expired.*    AI check's approved strings (ai-connect/texts.js:27-31)         O-6
 *   a11y.zoomIn / zoomOut      'Zoom in' / 'Zoom out' (MapLibre's own defaults)                 O-29
 *   a11y.close                 'Close'                                                          O-29
 *   a11y.map                   'Map' (the map canvas's name; MapLibre's own default)            O-29
 *   period.groupLabel          'Period' (the segmented control's name for screen readers)       ours
 *   period.upToInput           'Up to' (the date picker's name, from the button's own words)    ours
 *
 * PROPOSED (needs owner) — L-2c spec §6.2, the map look (marked L-2c where defined):
 *   display.walks / sights      'Walks' / 'Places to know'                                      L-2c §2.3, §2.4
 *   display.explain.walks       'The Thames Path National Trail and streets Ordnance Survey marks as shared with,
 *                               or mainly for, people on foot. Where you can walk, not how many people do.' (Q-6)
 *   display.explain.sights      'Museums, theatres, bridges, parks and markets from public registers …'  L-2c §2.4
 *   display.explain.boroughs    'Borough borders and names, with area names from Ordnance Survey when you zoom in.'
 *   display.explain.rail        'Rail and Tube lines and stations. Bigger marks: London terminals, …'    L-2c §2.2
 *   display.legend.*            'Rail', 'Tube', 'DLR', 'Tram', 'More than one kind of train', 'Thames Path (National
 *                               Trail)', 'Shared-use street' (spec §2.2 had one item 'DLR & tram'; the build splits
 *                               them, as NaPTAN does; 'More than one kind of train' names the stacked mark)
 *   display.legendName          'Key' (the legend list's name for screen readers)               ours
 *   display.sightKind.*         'Museums', 'Theatres', 'Bridges', 'Parks', 'Markets' (the chips) L-2c §2.4
 *   display.ringLabel           '3 min walk' … '25 min walk' (the owner's words of 30 Nov)      L-2c §4.1, L2c-1
 *   map.sightTitle(name, type)  '{name} · {type}', types 'Museum', 'Theatre or concert hall', 'Bridge',
 *                               'Park or garden', 'Market' (the pictogram's tooltip)              L-2c §2.4
 *   map.extraCredits.*          '© Historic England 2026', '© Natural England copyright', 'Contains ORR data
 *                               and DfT NaPTAN data' (only while their layer is drawn, Q-1)      L-2c §5.4
 *   map.moreSources(n)          '+ {n} sources' (the extra credits, collapsed on a narrow map)    L-2c §5.4
 *   map.moreSourcesLabel(n)     '+ {n} sources: map data sources and licences (opens in a new tab)' (its name)
 *
 * PROPOSED (needs owner) — L-2c spec §6.2, the features (marked L-2c where defined):
 *   header.howWeCount           'How we count' (t:787's name; the header link, the drawer's, the facts')  L-2c §4.7
 *   header.backToAiCheck        '← AI check' (the way back to AI check, signed in)  L-2l
 *   facts.*                     the Neighbourhood lines: 'About {n} people live here (ONS estimate, {period}).',
 *                               'Rail journeys to or from its stations: about {m} million a year, roughly {d} a day
 *                               on average (ORR, {period}; Tube not included).', 'Visits to national museums here:
 *                               about {v} in {month} (DCMS).', 'No current open data on tourists by borough.'  §3
 *   service.*                   the service panel: 'Service', 'Service · {n}', About, Build, Data, Problems   §4.2
 *   tour.*                      'Take a 2-minute tour', 'Stop {i} of {n}', 'Back', 'Next', 'Exit', the stop
 *                               sentences and 'Not enough answers yet for a tour.'                          §4.3
 *   places.agreement.*          'Where models disagree', 'Only {model}', 'Both', 'How often the models agree here:
 *                               {s} of the {t} places named by either were named by both.', 'Not enough answers yet',
 *                               'The Model choice above doesn't apply here.', the picker labels, 'No models
 *                               found.' (a picker's filter text that matches no model)                         §4.4
 *   places.alsoNamed            'Also named in these answers:'                                              §4.5
 *   places.namedWithout(place)  'In answers here that didn't name {place}, AI most often named:'            §4.5
 *   places.concentration        '3 places were named in {k} of {N} answers here.' (or 'answers to “{q}”')   §4.6
 *   places.emptyLeftOut(k)      '· {k} empty answers left out' (the yellow lines' place, L2c-2)            §4.2
 *   methodology.*               the `How we count` sheet: five short sections in the owner's words           §4.7
 *
 * PROPOSED L-2d — L-2d spec §6 (marked `PROPOSED L-2d` where defined):
 *   display.townCentres         'Town centres' (the source's name; "high streets" in the explanation)      Q-1, §3.5
 *   display.explain.townCentres 'London's high streets and town centres: boundaries the boroughs draw …'    §3.5
 *   display.legend.townCentre   'Town centre boundary (indicative)'                                       §3.5
 *   map.extraCredits.townCentres 'Contains GLA data, OS data © Crown copyright and database rights 2019, and
 *                               FSA data (Open Government Licence v3.0)' (only while the layer is drawn)   §3.10
 *   map.townCentreTitle(n, k)   '{name} · {kind words}' (the hover tooltip), 'Barbican' alone when unclassified §3.7
 *   townCentre.*                the card: kind words, the indicative line, the food lines, 'none found', the
 *                               source line, the landmarks heading and none line, 'Also here:', the not-a-ranking
 *                               line, the focus-list name, the opened announcement                         §3.8, §3.9
 *   methodology.townCentres     the `Town centres` section of How we count                                §3.11
 *   methodology.access          'We do not show AI answers to questions about access, …', and the removed
 *                               sentences of other answers                                                 §4
 *   service.data.accessHidden(n) 'Access questions not shown: {n}'                                        §4
 *   answer.accessRemoved        '[access detail removed]', in place of an answer's sentence about access   §4
 *   empty.askedOnlyAboutAccess  'We have asked AI only about access at {landmark}, and we do not show …'    §4
 */

/*
 * PROPOSED L-2e — L-2e spec §7, part 1 (the drawer features; marked `PROPOSED L-2e` where defined):
 *   tabs.words                  'Words' (the fourth drawer tab; `tab=sources` opens it at Links)          Q-3, §4.2
 *   replay.*                    'Replay', 'Show whole answer', 'Replay again', 'Close replay', '{n} places named',
 *                               'Replay of the answer of {date} by {model}. Not live.', the not-found and thin-data
 *                               lines, the live-region lines                                              §4.1
 *   signals.*                   what the Words tab read: '{n} answers read', other languages, the legal-check line,
 *                               'The sources the model used are not passed to this map yet.'             §3, §0.1
 *   words.*                     'In AI's words', 'AI said “{spelling}” in {k} of {n} answers here' (only the spellings AI
 *                               wrote, joined by 'or'), the gates and empty                                §4.2
 *   gems.*                      'Hidden gems', 'AI said “{phrase}” about {place} in {k} of {M} answers here' (the phrases
 *                               found, joined by 'or') …                                                     §4.3
 *   streets.*                   'Streets AI names here', the map caption, the Words section, the Display row     §4.9
 *   links.*                     'Links in these answers', '{page link} · in {k} of {n} answers here', the caption      §4.4
 *   weekChange.*                'What changed in 7 days', the windows, the gate, both lists, the chance line       §4.5
 *   magnets.*                   'Across landmarks', 'Read all {T} landmarks', progress, Stop, groups, the always-line §4.13
 *   places.agreement.onlyNone   'Only {model}: none' (an empty column folded into one line)                 §5
 *   methodology.l2e.*           the How we count sections of the part-1 features                         §5
 *   display.aiStreets           'Streets AI names' and its explanation                                    §4.9
 *
 * PROPOSED L-2e — L-2e spec §7, part 2 (the map and open-data features; marked `PROPOSED L-2e` where defined):
 *   languages.*                 'Main language of residents aged 3 and over (Census 2021)', 'English: {n} of {base}',
 *                               '{language}: {n}', 'All other main languages: {n}', the note and the ONS credit   §4.6
 *   compare.*                   'Compare two boroughs', 'Borough A', 'Borough B', 'Choose a borough', the four rows
 *                               with their sources, 'different periods', the footer lines                       §4.7
 *   night.*                     'View', 'Night view', 'A darker base map. Same data; not about nightlife.'       §4.8
 *   share.*                     'Share', 'Postcard (PNG)…', 'Print / PDF…', 'Open a landmark first', the map line §4.10
 *   postcard.*                  the card's lines, 'Drawing the postcard…', 'Download PNG', 'Copy alt text', the
 *                               places option and its 24-answer line, the alt text; review fixes: the exports'
 *                               concentration line 'The 3 places named most often here appear in {k} of {N}
 *                               answers.', 'Only {k} place lines fit on this card.'                           §4.11
 *   print.*                     the sheet's brand line, filter line, '+{n} more in the Places table online',
 *                               'Printed {date} · {url}', 'No analysed answers here …, so there is nothing to print.'
 *                                                                                                               §4.12
 *   replay.orderSome            the end line when a place was named outside the AI's numbered list           §4.1
 *   methodology.l2e.night / exports / languages / compare   the How we count additions of part 2             §5
 */

/*
 * PROPOSED L-2h — L-2h spec (contract 1.8.1 and Europe; marked `PROPOSED L-2h` where defined):
 *   questionFilters.*           'Language', 'Any language', 'Time of day', 'Any time of day', the chips
 *                               '{title} {n}' and '{title} {from}–{to} {n}', the empty line and its buttons
 *                               'Show all languages', 'Show all times of day'
 *   questions.meta / askedOn    a question's language, time of day and days under its text; 'Asked on Fridays
 *                               and Sundays' (screen readers)
 *   weekChange.someDays         'Some questions are asked on selected days only.'
 *   area.*                      the switch 'London' | 'Europe' (group 'Map'), the announcements
 *   outside.onEurope            '{title} · on the Europe map'
 *   methodology.l2h.*           the How we count section: the Europe rule, Natural Earth, language, times, days,
 *                               'asked from'
 * The Europe view's own words are in features/europe/europeText.ts (its lazy chunk).
 */

import { formatInt, plural as choose } from '../lib/numbers';

// ---------------------------------------------------------------- shared words

/** The middle dot between the parts of a line (t:455, t:1757, t:1761). */
const SEPARATOR = '·';
/** The dot with its spaces, for parts joined into one string: meta lines, the phrase line, service lines. */
const SEP = ` ${SEPARATOR} `;

/** Each dot of SEP in a joined string: a separator with a space on either side. */
const AT_SEP = new RegExp(`(?<= )${SEPARATOR}(?= )`, 'u');

/** A string joined with SEP, cut at its dots, the spaces kept with the parts: ui/SeparatedText draws the dots. */
export function separatedParts(line: string): string[] {
  return line.split(AT_SEP);
}

/** 'A', 'A and B', 'A, B and C': no Oxford comma (t:873). */
export function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.slice(-1).join('')}`;
}

/** '“buzzy”', '“cosy” or “cozy”': exact words AI wrote, each in its own quotation marks. PROPOSED L-2e. */
function quotedOr(items: readonly string[]): string {
  return items.map((item) => `“${item}”`).join(' or ');
}

/** Counts with their noun, in words: `48 answers`, never `n=` (t:451). */
const plural = {
  answer: (n: number) => choose(n, '1 answer', `${formatInt(n)} answers`),
  place: (n: number) => choose(n, '1 place', `${formatInt(n)} places`),
  question: (n: number) => choose(n, '1 question', `${formatInt(n)} questions`), // t:1384 "6 questions"
  day: (n: number) => choose(n, '1 day', `${formatInt(n)} days`), // t:281-282 "last 1 day", "last 7 days"
  // t:381 '{n} landmarks'; the singular is PROPOSED (needs owner), L-2 spec §2.5.2.
  landmark: (n: number) => choose(n, '1 landmark', `${formatInt(n)} landmarks`),
};

/** Words used under more than one key. */
const APP_TITLE = 'London Through AI Eyes'; // t:236, t:1719
// PROPOSED (needs owner), O-19, L-2 spec §2.7: was t:261 'Search a station or business', which needs №1/№3.
const SEARCH_LABEL = 'Search a station or landmark';
const WHOLE_LONDON = 'Whole London'; // t:254: the map's button and the Neighbourhood dropdown's first row
const NOT_ASKED = 'Not asked yet'; // t:376, t:1752, t:1807: a landmark with no geo question (L-2 spec §2.10)
/** L-2d §4: in place of an AI answer's sentence about access. PROPOSED L-2d. */
const ACCESS_REMOVED = '[access detail removed]';
/** Before a unit: '350 m', '2.7 km' (t:1528). */
const NBSP = '\u00A0';

/**
 * The dates after `Asked on` and after the Places caption's `asked on`, in the two forms of t:1843 rule 5 and t:1806;
 * features/landmark/model/labels.ts picks the form (spec §5.5.6).
 */
const askedOnDates = {
  /** One to three dates: '9 Nov 2026', '3 Nov and 17 Nov 2026', '20 Oct, 3 Nov and 17 Nov 2026'. */
  listed: (dates: readonly string[]) => joinAnd(dates),
  /** More than three: '5 days in this period, last on 17 Nov 2026'. */
  counted: (n: number, lastDate: string) =>
    `${formatInt(n)} days in this period, last on ${lastDate}`,
};

// ---------------------------------------------------------------- copy

export const copy = {
  /** The dot where it stands between two elements rather than inside one string (ui/Separator). */
  separator: SEPARATOR,

  // ------------------------------------------------ app and header (t:236)
  app: {
    title: APP_TITLE, // t:236; also <title> in index.html
    brand: '08 zeroeight', // t:236
    metaDescription:
      'What does AI recommend near London stations and landmarks? See who it names, how often and in which language.', // t:11; also index.html
  },

  auth: {
    signIn: 'Sign in', // c:18-19
    signOut: 'Sign out', // c:24, verbatim from the contract's form
  },

  header: {
    howWeCount: 'How we count', // t:787's name; the link to the sheet (L-2c §4.7)
    backToAiCheck: 'AI check', // L-2l: the header link back to AI check, after an arrow drawn aria-hidden
    backToAiCheckLabel: 'Back to AI check',
  },

  // ------------------------------------------------ left panel: intro, About, footer (t:1715-1719, t:758, t:1389)
  intro: {
    h1: 'Which places does AI recommend in London?', // t:1715
    noAds: 'No ads, no paid placements. Nobody can pay to appear here or to rank higher.', // t:1717
    collapsedTitle: APP_TITLE, // t:1719, while a landmark is open
    about: 'About', // t:1719
  },

  about: {
    // t:1389 "в подвале и в листе About": the footer and the About sheet say the same.
    madeBy:
      'Made by zeroeight, London. We help independent businesses get found by AI. Nobody can pay to appear on this map; our clients are asked the same questions as everyone else.',
  },

  footer: {
    notAffiliated: 'Not affiliated with or endorsed by OpenAI, Anthropic, Google or DeepSeek.', // t:758
  },

  // ------------------------------------------------ left panel: filters (t:260-264)
  filters: {
    label: 'Filters', // t:260; capitals come from CSS
    reset: (n: number) => `Reset (${formatInt(n)})`, // t:260
    // t:1761 '· Reset filters', at the end of the line above the map. Its dot is copy.separator, a ui/Separator
    // beside the button, so the button's label and accessible name are the action alone.
    resetInline: 'Reset filters',
    // PROPOSED (needs owner), L-2 spec §2.4: one line under Period. On 1.6.0 neither Period nor Model changes the map.
    appliesNote: 'Applies to the answers of the landmark you open.',
  },

  search: {
    placeholder: SEARCH_LABEL, // PROPOSED (needs owner), O-19; also the input's aria-label
    typeNeighbourhood: 'Neighbourhood', // t:1812, grey type of a neighbourhood result
    /**
     * PROPOSED (needs owner), O-19, L-2 spec §2.7: the trimmed query in typographic quotes. The TZ text (t:1660)
     * needs city totals (№3).
     */
    noResults: (query: string) => `No landmark or neighbourhood matches “${query}”.`,
  },

  period: {
    groupLabel: 'Period', // PROPOSED (needs owner): screen-reader name of the segmented control
    d1: '1 day', // t:262
    d7: '7 days', // t:262
    d30: '30 days', // t:262
    upTo: (date: string) => `Up to: ${date}`, // t:262, e.g. 'Up to: 17 Nov 2026'
    upToInput: 'Up to', // PROPOSED (needs owner): the native date picker's name
    /** The line above the map: 'last 30 days (19 Oct–17 Nov 2026)'; one day: 'last 1 day (17 Nov 2026)' (t:1759, t:282). */
    phrase: (days: number, range: string) => `last ${plural.day(days)} (${range})`,
  },

  // The Neighbourhood dropdown (L-2 spec §2.5.2).
  // L-2m (owner, 6 Dec 2026): the map seen by one business. PROPOSED L-2m (needs owner): every string below.
  seenBy: {
    label: 'Seen by', // also the list's accessible name
    all: 'All landmarks',
    /** A business row: the landmarks its questions are asked from. */
    landmarkCount: (n: number) => plural.landmark(n),
    noMatches: 'No businesses found.',
    untitled: 'Untitled business',
    /** Under the field while a business is chosen. */
    hint: (business: string) =>
      `Dark landmarks: where we ask AI for ${business}. Quiet ones: none of its questions there.`,
    /** A quiet landmark's words while a business is chosen, instead of `Not asked yet`. */
    notAsked: (business: string) => `Not asked for ${business}`,
    /** The drawer of a quiet landmark while a business is chosen. */
    notAskedLine: (landmark: string, business: string) =>
      `We haven't asked AI about ${landmark} for ${business} yet.`,
  },

  hood: {
    label: 'Neighbourhood', // t:1812; also the list's accessible name
    wholeLondon: WHOLE_LONDON, // t:254
    /** A district row's count of its landmarks on the map: '1 landmark', '14 landmarks' (t:381). */
    landmarkCount: (n: number) => plural.landmark(n),
    noLandmarks: 'No landmarks yet', // PROPOSED (needs owner), O-38b: a district with no /points row (L-2 R-8)
    noneOnMap: 'None on the map', // PROPOSED (needs owner): it has landmarks, all under `Outside the map` (L-2 R-8)
    noMatches: 'No neighbourhoods found.', // PROPOSED (needs owner), mirrors search.noResults
    untitled: 'Untitled neighbourhood', // PROPOSED (needs owner): a linked district whose title is null
  },

  outside: {
    title: (n: number) => `Outside the map (${formatInt(n)})`, // t:1254
    /** L-2h: a row of a point drawn on the Europe view. PROPOSED L-2h. */
    onEurope: 'on the Europe map',
    /** L-2h: the drawer of a point outside London with a position. PROPOSED L-2h. */
    farNote: (title: string) =>
      `Asked from ${title}, outside London. The places AI named have no position on our map, so they are listed here.`,
  },

  // ------------------------------------------------ L-2h: London | Europe (the switch over the map)
  area: {
    group: 'Where questions are asked from', // PROPOSED L-2i (was 'Map', L-2h)
    london: 'Questions from the UK', // PROPOSED L-2i (owner, 5 Dec 2026; was 'London')
    europe: 'Questions from other countries', // PROPOSED L-2i (owner, 5 Dec 2026; was 'Europe')
    announceLondon: 'Questions from the UK: London map.', // PROPOSED L-2i
    announceEurope: 'Questions from other countries: Europe map.', // PROPOSED L-2i
    loading: 'Loading Europe…', // PROPOSED L-2i: at once on the click, before the chunk arrives
  },

  // ------------------------------------------------ L-2h: a question's language and time of day (contract 1.8.1)
  questionFilters: {
    language: 'Language', // PROPOSED L-2h
    anyLanguage: 'Any language', // PROPOSED L-2h
    phase: 'Time of day', // PROPOSED L-2h
    anyPhase: 'Any time of day', // PROPOSED L-2h
    /** 'Morning 8–10 UTC': the title and the UTC hours (hoursText adds UTC; backend answer 140). PROPOSED L-2h. */
    phaseName: (title: string, hours: string) => `${title} ${hours}`,
    /** A language chip: 'French 3'. PROPOSED L-2h. */
    chip: (name: string, n: number) => `${name} ${formatInt(n)}`,
    /** A time-of-day chip: 'Morning 8–10 UTC · 5', the dot keeping the count apart from the hours. PROPOSED L-2h. */
    phaseChip: (name: string, n: number) => `${name}${SEP}${formatInt(n)}`,
    /** The empty slice when only `lang` and/or `phase` empty it. PROPOSED L-2h. */
    empty: (language: string | undefined, phase: string | undefined) =>
      `No answers to questions${language === undefined ? '' : ` in ${language}`}${
        phase === undefined ? '' : ` asked in the ${phase.toLowerCase()}`
      } here in this period.`,
    showAllLanguages: 'Show all languages', // PROPOSED L-2h
    showAllPhases: 'Show all times of day', // PROPOSED L-2h
  },

  // ------------------------------------------------ line above the map (t:1757-1761, t:280; L-2 spec §2.6)
  phrase: {
    /** Its parts joined by the middle dot: 'last 30 days (19 Oct–17 Nov 2026) · Loading answers…' (t:1759). */
    line: (parts: readonly string[]) => parts.join(SEP),
    /** Signed in, no landmark open: t:1658's own words, shortened (L-2 R-10, so not a proposal of ours). */
    lead: 'Pick a landmark to see who AI names there',
    /** The models in `llm`: 'gpt-4o and claude-opus-5-5', 'A, B and C' (no Oxford comma, t:873). */
    models: (labels: readonly string[]) => joinAnd(labels),
    /** A chosen district the map shows none of, with the dropdown row's words: 'city · No landmarks yet' (L-2 R-9). */
    neighbourhoodEmpty: (title: string, why: string) => `${title}${SEP}${why}`,
  },

  // ------------------------------------------------ map (t:254, t:340, t:381, t:1573, t:1658)
  map: {
    description: 'Pick a landmark on the map or search for a place to see who AI names there.', // t:1658
    noWebgl: "Interactive map isn't available on this device", // t:1573
    wholeLondon: WHOLE_LONDON, // t:254
    /**
     * t:381 '{n} landmarks': the words after a group's count, which MapLibre formats inside the layer
     * (map/style/landmarks.ts). A group holds at least two landmarks, so only the plural is needed.
     */
    groupSuffix: ' landmarks',
    /** A landmark with no geo question (L-2 spec §2.10); also its search row's grey type (t:261 `NOT ASKED YET`). */
    notAsked: NOT_ASKED,
    /** Its tooltip and focus-list name, 'The Ned · Not asked yet': t:376's words; the join is PROPOSED, O-51. */
    notAskedTitle: (title: string) => `${title}${SEP}${NOT_ASKED}`,
    /** t:340, t:804: two sentences, shown one per line (map/Attribution). */
    attribution: [
      'Contains OS data © Crown copyright and database right 2026.',
      'Contains National Statistics data © Crown copyright and database right 2026.',
    ],
    /**
     * The third credit line, only while the layer that uses a source is drawn (L-2c §5.4, Q-1 night default). The
     * same short forms as `mapCredit` in scripts/geo/config.mjs, which writes the full credits into ATTRIBUTION.md.
     * PROPOSED (needs owner).
     */
    extraCredits: {
      sights: '© Historic England 2026',
      /** Town centres (L-2d §3.10): the GLA boundaries (on OS mapping) and the FSA counts. PROPOSED L-2d. */
      townCentres:
        'Contains GLA data, OS data © Crown copyright and database rights 2019, and FSA data (Open Government Licence v3.0)',
      walks: '© Natural England copyright',
      rail: 'Contains ORR data and DfT NaPTAN data',
    },
    /** The third line: the extra credits of the layers drawn now, '© Historic England 2026 · © Natural England copyright'. */
    extraLine: (sources: readonly string[]) => sources.join(SEP),
    /** The extra credits collapsed on a narrow map: a link to the attribution file. PROPOSED (needs owner). */
    moreSources: (n: number) => choose(n, '+ 1 source', `+ ${formatInt(n)} sources`),
    /**
     * Its accessible name: starts with the visible words (WCAG 2.5.3 Label in Name), then says the link opens the
     * file of sources and licences in a new tab: '+ 2 sources: map data sources and licences (opens in a new tab)'.
     */
    moreSourcesLabel: (n: number) =>
      `${choose(n, '+ 1 source', `+ ${formatInt(n)} sources`)}: map data sources and licences (opens in a new tab)`,
    /** A Places to know pictogram's tooltip, 'Tate Modern · Museum' (L-2c §2.4). PROPOSED (needs owner). */
    sightTitle: (name: string, type: string) => `${name}${SEP}${type}`,
    /** A town centre's tooltip, 'West End · International centre'; the name alone without kind words. PROPOSED L-2d. */
    townCentreTitle: (name: string, kind: string | undefined) =>
      kind === undefined ? name : `${name}${SEP}${kind}`,
    north: 'N', // spec §6.6, static north mark
  },

  // ------------------------------------------------ the Display popover (t:249-253, t:414; L-2 spec §2.8, §2.9)
  display: {
    button: 'Display', // t:249
    // The two group labels (t:250-251); capitals come from CSS, as for `Filters`.
    onTheMap: 'On the map',
    baseMap: 'Base map',
    // The row labels (t:250-251); `walkingDistance` also names the group of its chips (t:1443).
    walkingDistance: 'Walking distance',
    landmarks: 'Landmarks',
    streets: 'Streets',
    rail: 'Tube & rail',
    boroughs: 'Boroughs',
    walks: 'Walks', // PROPOSED (needs owner), L-2c §2.3
    sights: 'Places to know', // PROPOSED (needs owner), L-2c §2.4
    townCentres: 'Town centres', // PROPOSED L-2d, §3.5 (Q-1: or 'High streets')
    aiStreets: 'Streets AI names', // PROPOSED L-2e, §4.9
    aiAreas: 'Areas AI names', // PROPOSED L-2i, §B
    /** The legend under `Tube & rail` and `Walks`, drawn with the map's own marks (L-2c §2.2, §2.3). PROPOSED. */
    legendName: 'Key',
    legend: {
      rail: 'Rail',
      tube: 'Tube',
      lrt: 'DLR',
      tram: 'Tram',
      multi: 'More than one kind of train', // PROPOSED (needs owner): the stacked mark (spec §2.2 'two or more modes')
      thamesPath: 'Thames Path (National Trail)',
      sharedStreet: 'Shared-use street',
      townCentre: 'Town centre boundary (indicative)', // PROPOSED L-2d, §3.5
    },
    /** The `Places to know` chips (L-2c §2.4); concert halls are under `Theatres`. PROPOSED (needs owner). */
    sightKind: {
      museum: 'Museums',
      theatre: 'Theatres',
      bridge: 'Bridges',
      park: 'Parks',
      market: 'Markets',
    },
    /** A pictogram's type in its tooltip (L-2c §2.4). PROPOSED (needs owner). */
    sightType: {
      museum: 'Museum',
      theatre: 'Theatre or concert hall',
      bridge: 'Bridge',
      park: 'Park or garden',
      market: 'Market',
    },
    /** The `Walking distance` chips, by radius in metres (t:250); the unit after a non-breaking space (t:1528). */
    radius: {
      200: `200${NBSP}m`,
      500: `500${NBSP}m`,
      1000: `1${NBSP}km`,
      2000: `2${NBSP}km`,
    },
    /**
     * The words along each ring, by radius: t:414's numbers kept verbatim (2.5 → 3, 12.5 → 12) in the owner's form
     * of 30 Nov, `6 min walk`, without `≈` (L-2c §4.1, L2c-1; PROPOSED (needs owner)), with non-breaking spaces.
     * Map only; the straight-line rule stays in the Display line.
     */
    ringLabel: {
      200: `3${NBSP}min${NBSP}walk`,
      500: `6${NBSP}min${NBSP}walk`,
      1000: `12${NBSP}min${NBSP}walk`,
      2000: `25${NBSP}min${NBSP}walk`,
    },
    /**
     * The line under each row (t:253, t:1363). PROPOSED (needs owner), O-41, in the words of Revision 3 R-11, which
     * replace L-2 spec §2.8's. `rail` is for the archive's map; `railSimple` for the fallback map, which has no
     * station names (L-2 spec §3.7).
     */
    explain: {
      // The rule is t:414: 80 m a minute, in a straight line.
      walkingDistance: `Rings around the landmark you open, when zoomed in. Straight line, 80${NBSP}m a minute.`,
      landmarks: 'The stations and places we ask AI about, and those not asked yet.',
      streets: 'Roads, with names when you zoom in.',
      // L-2c §2.2: never "busy" (the T2 rules mix a rail count without the Tube and a platform count).
      rail: 'Rail and Tube lines and stations. Bigger marks: London terminals, stations with more than one kind of train, and large stations (see How we count).',
      railSimple: 'Rail and Tube lines.',
      // L-2c §2.1; the fallback map has no area names, so it keeps L-2's words.
      boroughs: 'Borough borders and names, with area names from Ordnance Survey when you zoom in.',
      boroughsSimple: 'Borough borders, with names when zoomed out.',
      // L-2c §2.3 (Q-6): what the layer shows, and what it does not measure. The fallback map has the path only.
      walks: `The Thames Path National Trail and streets Ordnance Survey marks as shared with, or mainly for, people on foot. Where you can walk, not how many people do.`,
      walksSimple: 'The Thames Path National Trail. Where you can walk, not how many people do.',
      // L-2c §2.4 (Q-7).
      sights:
        'Museums, theatres, bridges, parks and markets from public registers (Historic England, Ordnance Survey) and a short list we keep in the open. Not from AI answers.',
      // L-2d §3.5. PROPOSED L-2d. No row states a zoom number, so neither does this one.
      townCentres:
        "London's high streets and town centres: boundaries the local planning authorities (usually the boroughs) draw for planning, published by the GLA. Indicative. Shown when you zoom in. Not from AI answers.",
      // L-2e §4.9. PROPOSED L-2e.
      aiStreets: 'Streets named in the answers at the landmark you opened; other streets fade.',
      // L-2i §B. PROPOSED L-2i.
      aiAreas:
        'Boroughs, stations and town centres named in the answers at the landmark you opened.',
    },
  },

  // ------------------------------------------------ a town centre's card (L-2d §3.8, §3.9; H28). PROPOSED L-2d.
  // Map context from open data, never AI data. Counts are counts of register rows: never ranked, compared or turned
  // into percentages; no business name, no hygiene rating.
  townCentre: {
    /** The GLA classification in words; `Unclassified` has none (the card then shows the borough alone). */
    kind: {
      International: 'International centre',
      Metropolitan: 'Metropolitan centre',
      Major: 'Major centre',
      District: 'District centre',
      'Local Centre': 'Local centre',
      'CAZ retail cluster': 'Central Activities Zone retail cluster',
    },
    meta: (kind: string | undefined, borough: string) =>
      kind === undefined ? borough : `${kind}${SEP}${borough}`,
    /** `updated`: the GLA page's last update, 'December 2025'. */
    indicative: (updated: string) =>
      `Boundary is indicative: drawn by the local planning authority (usually the borough) for planning, published by the GLA (${updated}).`,
    foodTotal: (metres: number, total: number) =>
      `Food businesses on the register, inside the boundary or within ${formatInt(metres)}${NBSP}m: ${formatInt(total)}`,
    /** One group's count beside its words; a group with none says so, never a bare 0. */
    foodCount: (n: number) => (n === 0 ? 'none found' : formatInt(n)),
    foodGroups: {
      eat: 'Restaurants, cafés and takeaways',
      drink: 'Pubs and bars',
      shop: 'Shops selling food',
      stay: 'Hotels and B&Bs',
    },
    foodNone: (metres: number) =>
      `No food business found on the register inside the boundary or within ${formatInt(metres)}${NBSP}m.`,
    /**
     * `copyDate`: our copy's date, '1 December 2026'; `filesDated`: the dates of its 33 files, '13 November to
     * 1 December 2026' (the FSA terms ask to say when the information was updated), absent in an older manifest.
     */
    foodSource: (copyDate: string, filesDated: string | undefined) =>
      `Food Standards Agency register, ${filesDated === undefined ? '' : `files dated ${filesDated}, `}our copy of ${copyDate}; rated and exempt businesses only. Register addresses can sit a few metres from the shop front, so this is a count, not a census.`,
    landmarksHeading: (metres: number) => `Our landmarks within ${formatInt(metres)}${NBSP}m`,
    landmarksNone: (metres: number) =>
      `None of our landmarks is within ${formatInt(metres)}${NBSP}m, so we have not asked AI about this centre yet.`,
    alsoHere: 'Also here:',
    notRanking:
      'Not a ranking: centres are not compared, and register coverage differs by borough.',
    /** A centre's button in the map's focus list. */
    focusName: (name: string) => `${name}, town centre`,
    /** Said through the live region when the card opens. */
    opened: (name: string) => `${name} opened`,
  },

  // ------------------------------------------------ landmark drawer (t:453-467, t:1599, t:1806, t:1843)
  landmark: {
    untitled: 'Untitled landmark', // PROPOSED (needs owner), §5.2: a point whose title is null
  },

  drawer: {
    /** '{type} · {neighbourhood} · {n answers} · last asked {date}'; unknown parts are left out (t:455). */
    meta: (parts: readonly string[]) => parts.join(SEP),
    answersPart: (n: number) => plural.answer(n), // t:455
    lastAskedPart: (date: string) => `last asked ${date}`, // t:455
    askedOnOne: (date: string) => `Asked on ${date}`, // t:1599
    /** Two or three dates: 'Asked on 20 Oct, 3 Nov and 17 Nov 2026' (t:1843). */
    askedOnFew: (dates: readonly string[]) => `Asked on ${askedOnDates.listed(dates)}`,
    askedOnMany: (n: number, lastDate: string) => `Asked on ${askedOnDates.counted(n, lastDate)}`, // t:1806
    /** PROPOSED (needs owner), L-2 spec §2.3: after `Asked on …`, e.g. 'Show 17 Nov 2026 only' (t:1914's link). */
    showOneDay: (date: string) => `Show ${date} only`,
    failed: (model: string, k: number, n: number) =>
      `${model}: ${formatInt(k)} of ${formatInt(n)} answers failed and are excluded`, // t:285
  },

  tabs: {
    places: 'Places', // t:459
    questions: 'Questions', // t:459
    answers: 'Answers', // t:459
    withCount: (label: string, n: number) => `${label} ${formatInt(n)}`, // t:459, 'Places 31'
    words: 'Words', // PROPOSED L-2e, Q-3
  },

  places: {
    heading: 'Places AI named', // t:1410
    colNumber: '#', // t:461
    colPlace: 'Place', // t:461
    // t:461 `Named (of {N})` and `In AI's first 3 (of {N})`, in two parts drawn with a space between, so the bracket
    // never splits (L-2 spec §2.1).
    colNamed: 'Named',
    colTop3: "In AI's first 3",
    ofTotal: (n: number) => `(of ${formatInt(n)})`,
    /**
     * Above the caption when `q` is empty and the analysed answers cover k > 1 questions (L-2 spec §2.1). The first
     * sentence is t:461's; the second is PROPOSED (needs owner), O-42: t:461 says "a category", which 1.6.0 lacks.
     */
    allQuestions: (k: number) =>
      `Counts include all ${formatInt(k)} questions. Pick a question to compare like with like.`,
    total: (places: number, answers: number) =>
      `${plural.place(places)}${SEP}${plural.answer(answers)}`, // t:1617
    /**
     * The denominator in full (t:1384), language part left out until O-4:
     * '48 answers – gpt-4o and claude-opus-5-5, 6 questions, asked on 20 Oct, 3 Nov and 17 Nov 2026'.
     * `dates` comes from `dates` below.
     */
    definition: (answers: number, models: readonly string[], questions: number, dates: string) =>
      `${plural.answer(answers)} – ${joinAnd(models)}, ${plural.question(questions)}, asked on ${dates}`,
    /** The caption's dates, in the same forms as `Asked on …` (spec §5.5.6). */
    dates: askedOnDates,
    notAnalysed: (k: number, n: number) =>
      `${formatInt(k)} of ${formatInt(n)} answers aren't analysed yet and are left out here.`, // PROPOSED (needs owner), O-32
    noPosition: '–', // spec §2.2: a mention whose position is null

    /** L-2g §5: under a row that joins several spellings; only spellings actually seen. PROPOSED L-2g, words L-2i. */
    alsoWritten: (list: readonly string[]) => `also written as: ${list.join(', ')}`,
    /** L-2i: the heading of one answer's list, one row per place. PROPOSED L-2i. */
    answerHeading: 'Places AI named in this answer, in the order it named them',
    /** L-2i: under a row of one answer's list whose place the answer named n > 1 times. PROPOSED L-2i. */
    mentionedAgain: (n: number) =>
      n === 2 ? 'mentioned again' : `mentioned again (${formatInt(n)} times in all)`,
    /** L-2g §4: under a places list, only when n > 0; unit = mentions (answers per website or app). PROPOSED L-2g. */
    hiddenSites: (n: number) =>
      choose(
        n,
        '1 mention of a website or app not shown',
        `${formatInt(n)} mentions of websites and apps not shown`,
      ),

    /**
     * L-2c §4.2 (L2c-2): with the service panel on, the yellow failed-answer lines leave the drawer and this clause
     * ends the Places caption and the Answers counter instead, counted in the same filters. PROPOSED (needs owner).
     */
    emptyLeftOut: (k: number) =>
      choose(k, '1 empty answer left out', `${formatInt(k)} empty answers left out`),

    /**
     * L-2c §4.6 (H §2 I2): one line above the caption, from 24 analysed answers. `question` is one picked question,
     * already cut (empty.questionCut), because contract 1.7.1 has no question category. PROPOSED (needs owner).
     */
    concentration: (k: number, n: number, question?: string) =>
      `3 places were named in ${formatInt(k)} of ${formatInt(n)} ${
        question === undefined ? 'answers here' : `answers to “${question}”`
      }.`,

    // L-2c §4.5 (H §2 I1), in an expanded row. Never the word "instead": we do not measure replacement.
    alsoNamed: 'Also named in these answers:', // PROPOSED (needs owner)
    namedWithout: (place: string) =>
      `In answers here that didn't name ${place}, AI most often named:`, // PROPOSED (needs owner)
    /** `{n} of {m}` after a place in those lists and in the model comparison. */
    share: (n: number, of: number) => `${formatInt(n)} of ${formatInt(of)}`,
    /** Below a comparison's threshold of 24 answers (COMPARE_MIN; L-2 §0, H §2). */
    notEnough: 'Not enough answers yet',

    // L-2c §4.4 (Q-12 night default (a) + (a′)): the owner's `Only ChatGPT · Both · Only Claude`, for any two models.
    agreement: {
      heading: 'Where models disagree', // the owner's words
      pickA: 'First model', // PROPOSED (needs owner): the two pickers' labels
      pickB: 'Second model',
      only: (model: string) => `Only ${model}`,
      both: 'Both',
      none: 'None', // an empty group
      more: (n: number) => `+${formatInt(n)} more`,
      /** H §2 I19's "How often", never "how much to trust". PROPOSED (needs owner). */
      share: (both: number, either: number) =>
        `How often the models agree here: ${formatInt(both)} of the ${plural.place(either)} named by either were named by both.`,
      /** Over the comparable models with at least 24 answers, shown from three such models. PROPOSED. */
      namedByEach: (models: number, places: number) =>
        `Named by each of the ${formatInt(models)} models with at least 24 answers here: ${plural.place(places)}.`,
      /** Each model with its analysed answers here: 'gpt-4o: 31 answers · claude: 3 answers'. */
      counts: (parts: readonly { model: string; answers: number }[]) =>
        parts.map(({ model, answers }) => `${model}: ${plural.answer(answers)}`).join(SEP),
      /** Only while `llm` is set: the comparison ignores it by design. PROPOSED (needs owner). */
      modelNote: "The Model choice above doesn't apply here.",
      /** A picker's filter text that matches no model. PROPOSED (needs owner), mirrors hood.noMatches. */
      noModelMatches: 'No models found.',
      /** L-2e §5: an empty column folded into one line. PROPOSED L-2e. */
      onlyNone: (model: string) => `Only ${model}: none`,
    },
  },

  questions: {
    heading: 'Questions', // t:459
    // The `Question` dropdown above the Places and Answers tabs (L-2 spec §2.2).
    label: 'Question', // PROPOSED (needs owner): its visible label and its list's accessible name
    all: 'All questions', // t:1759, t:461
    several: (n: number) => plural.question(n), // t:1384: `q` holds n > 1 questions, set from the Questions tab
    noMatches: 'No questions found.', // PROPOSED (needs owner), mirrors hood.noMatches
    /** L-2h: 'Asked on Fridays and Sundays', read by screen readers with the short days. PROPOSED L-2h. */
    askedOn: (days: readonly string[]) => `Asked on ${joinAnd(days)}`,
    /** L-2h: no days set = asked every day (backend answer 139, 5 Dec 2026). PROPOSED L-2h. */
    everyDay: 'Every day',
    /** L-2i §A: the bar while `q` is set; the whole drawer and the map follow it. PROPOSED L-2i. */
    showing: (n: number) =>
      n === 1 ? 'Showing one question' : `Showing ${formatInt(n)} questions`,
    showAll: 'Show all',
  },

  answers: {
    heading: 'Answers', // t:459
    warning:
      'AI answers can be wrong or out of date. Check opening hours, halal or vegan status and allergens with the venue before you go.', // t:1388
    showing: (x: number, y: number) => `Showing ${formatInt(x)} of ${formatInt(y)}`, // t:464
  },

  // ------------------------------------------------ answer level (t:476, t:499-505, t:1894-1895)
  answer: {
    readFull: 'Read full answer', // t:476
    exactRequest: 'Exact request', // t:502
    textSent: 'Text sent to the model', // t:502
    asked: (date: string) => `Asked: ${date}`, // t:502
    id: (id: number) => `Answer ID ${String(id)}`, // t:502; an id, so no thousands separator
    crumb: (title: string) => `← ${title}`, // t:1894
    backToMap: 'Back to map', // t:1895
    notFound: "This answer isn't available.", // PROPOSED (needs owner), §3
    /** L-2d §4: in place of a sentence or table cell of an AI answer that names access (lib/accessText.ts). PROPOSED L-2d. */
    accessRemoved: ACCESS_REMOVED,
    /** '{model} · {date}', e.g. 'gpt-4o · 3 Nov 2026' (t:1531; spec §5.5.2). */
    serviceLine: (model: string, date: string) => `${model}${SEP}${date}`,
  },

  quote: {
    // Reserved for №12 (quote hiding); not reachable on 1.6.0 (t:512).
    hidden: (model: string, date: string) =>
      `Quote not shown. ${model} named this place in an answer on ${date}. We only republish answer text that meets our editorial policy. How we handle quotes →`,
  },

  cantTell: {
    title: "What this map can't tell you", // t:1383
    lines: [
      "How many people ask these questions. We wrote the questions; we don't see real searches.", // t:1621
      "What you'd see in the ChatGPT or Claude app. We ask through the API, without your history or location.", // t:1622
      'Whether a place is good, open or as described. We record what AI said, not what is true.', // t:1623
      "A ranking. A number is a place's position in one answer, not a score.", // t:1624
      "Anything about areas we didn't ask near. Blank means not asked, not nothing there.", // t:1625
    ],
  },

  // ------------------------------------------------ empty states (t:281-282, t:467, t:1897)
  empty: {
    notAsked: (landmark: string) => `We haven't asked AI about ${landmark} yet.`, // t:467
    /** L-2d §4: every question of the landmark is about access, so none is shown. PROPOSED L-2d. */
    askedOnlyAboutAccess: (landmark: string) =>
      `We have asked AI only about access at ${landmark}, and we do not show those answers. Please check access with the venue.`,
    /**
     * PROPOSED (needs owner), O-43, L-2 spec §2.10: the line under it. t:467's `Nearest landmark we asked at` needs the
     * asked status (№3); this names what 1.6.0 knows.
     */
    nearestLabel: 'Nearest landmarks with questions:',
    /** One of them as a text button, in t:1778's shape: 'Trafalgar Square 2.7 km' (`distance` below). */
    nearestItem: (title: string, distance: string) => `${title} ${distance}`,
    noAnswersInPeriod: (days: number, date: string) =>
      `No answers in the last ${plural.day(days)}. Last asked ${date}`, // t:281
    show30: 'Show 30 days', // t:281
    intersection: (parts: readonly string[], days: number) =>
      `No answers for ${[...parts, `last ${plural.day(days)}`].join(SEP)}.`, // t:282
    remove: (part: string) => `Remove ${part}`, // t:282
    /** PROPOSED (needs owner), L-2 §2.4: ticks back a model that `llm` leaves out, the way out under option B. */
    addModel: (model: string) => `Add ${model}`,
    /** PROPOSED (needs owner), §3: one question as its own text, which labels.ts cuts to 40 characters. */
    questionCut: (start: string) => `${start}…`,
  },

  // ------------------------------------------------ distances (t:1528, t:1832; L-2 spec §2.10)
  // The number comes rounded and formatted from lib/numbers.roundDistance: '350', '2.7'.
  distance: {
    metres: (n: string) => `${n}${NBSP}m`,
    kilometres: (x: string) => `${x}${NBSP}km`,
  },

  // ------------------------------------------------ screen states (t:280, t:286; spec §3)
  state: {
    loadingAnswers: 'Loading answers…', // t:280
    stillLoading: 'Still loading…', // t:280
    couldntLoad: "Couldn't load", // t:286
    retry: 'Retry', // t:286
    // PROPOSED L-2m (public build): the drawer's own line when its data could not be loaded, above `Retry`.
    drawerCouldntLoad: "Couldn't load this landmark's answers.",
  },

  // Interim: AI check's approved strings (ai-connect/texts.js:27-31). PROPOSED (needs owner), O-6.
  signedOut: {
    title: 'You are not signed in',
    text: 'Your access link is missing or has expired. Please sign in to get a new one.',
    signIn: 'Sign in',
  },
  expired: {
    title: 'Your session has expired',
    text: 'Please sign in again to continue.',
    signIn: 'Sign in',
  },

  // ------------------------------------------------ Neighbourhood facts (L-2c §3; Q-8, Q-9 night defaults)
  // Map context, not AI data: every number comes from geo/borough-facts.json (ONS, ORR, DCMS), each line names its
  // source and period. Never "visitors", "busy" or "footfall". PROPOSED (needs owner).
  facts: {
    /** The list's accessible name: 'Camden in open data'. */
    label: (borough: string) => `${borough} in open data`,
    residents: (people: string, period: string) =>
      `About ${people} people live here (ONS estimate, ${period}).`,
    rail: (millionsPerYear: string, perDay: string, period: string) =>
      `Rail journeys to or from its stations: about ${millionsPerYear} million a year, roughly ${perDay} a day on average (ORR, ${period}; Tube not included).`,
    /** Below half a million a year the rounded number would read 0. */
    railUnderMillion: (perDay: string, period: string) =>
      `Rail journeys to or from its stations: under 1 million a year, roughly ${perDay} a day on average (ORR, ${period}; Tube not included).`,
    museums: (visits: string, month: string) =>
      `Visits to national museums here: about ${visits} in ${month} (DCMS).`,
    noTourists: 'No current open data on tourists by borough.', // L-2c §1.2: older GLA estimates only
  },

  // ------------------------------------------------ the service panel (L-2c §4.2; Q-10, Q-11 night defaults)
  // PROPOSED (needs owner). Fractions only, never percentages.
  service: {
    button: 'Service',
    /** With problem rows: 'Service · 3' (no colour, no badge). */
    buttonWithCount: (n: number) => `Service${SEP}${formatInt(n)}`,
    panelLabel: 'Service panel',
    about: {
      heading: 'About',
      lines: [
        'London Through AI Eyes shows which places AI assistants name when asked questions near London landmarks.',
        'Admin view: this panel is visible to signed-in accounts only.',
      ],
    },
    build: {
      heading: 'Build',
      app: (contract: string, build: string, builtAt: string) =>
        `Contract ${contract}${SEP}Build ${build}${SEP}${builtAt}`,
      baseMap: (builtAt: string, release: string, archive: string) =>
        `Base map built ${builtAt}${SEP}OS release ${release}${SEP}archive ${archive}`,
      /** The fallback renderer (L-2 §3.7): the archive did not open. */
      simple: 'Simple base map',
      unknown: 'Base map not loaded yet',
    },
    data: {
      heading: 'Data',
      loadedAt: (time: string) => `Points and questions loaded at ${time}`,
      notLoaded: 'Points and questions not loaded yet',
      counts: (landmarks: number, questions: number, models: number) =>
        `${plural.landmark(landmarks)}${SEP}${plural.question(questions)}${SEP}${choose(models, '1 model', `${formatInt(models)} models`)}`,
      newestAnswer: (date: string) => `Newest answer seen: ${date}`,
      noAnswers: 'No answers loaded yet',
      checked: (a: number, b: number) => `Checked: ${formatInt(a)} of ${plural.question(b)}.`,
      checkedScope: 'From landmarks opened in this session.',
      /** L-2d §4: questions about access are never shown (lib/accessQuestions.ts). PROPOSED L-2d. */
      accessHidden: (n: number) => `Access questions not shown: ${formatInt(n)}`,
    },
    problems: {
      heading: 'Problems',
      none: 'No problems in the data loaded so far.',
      /** "Empty" = a question row with a null or blank text (t:285): never counted on the map. */
      emptyByModel: (model: string, k: number, n: number) =>
        `${model}: ${formatInt(k)} of ${plural.answer(n)} empty`,
      /** One question of those: its text cut to 40 characters, then its dates. */
      emptyQuestion: (question: string, dates: string) => `${question}${SEP}${dates}`,
      notAnalysed: (k: number) =>
        choose(
          k,
          '1 answer has no extracted places yet',
          `${formatInt(k)} answers have no extracted places yet`,
        ),
      unknownModels: (n: number) =>
        choose(n, '1 model not in /llms:', `${formatInt(n)} models not in /llms:`),
      modelId: (id: number) => `Model ID ${String(id)}`,
      untitled: (n: number) =>
        choose(n, '1 landmark without a title:', `${formatInt(n)} landmarks without a title:`),
      landmarkId: (id: number) => `ID ${String(id)}`,
      offMap: (n: number) =>
        choose(n, '1 landmark off the map:', `${formatInt(n)} landmarks off the map:`),
      failedRequests: (n: number) =>
        choose(n, '1 failed request:', `${formatInt(n)} failed requests:`),
      /** '/responses?question_id=12 · 500 · 02:14'; a request that got no answer says so. */
      failedRow: (endpoint: string, status: number, time: string) =>
        `${endpoint}${SEP}${status === 0 ? 'no answer' : String(status)}${SEP}${time}`,
      retryAll: 'Retry all',
    },
  },

  // ------------------------------------------------ the guided tour (L-2c §4.3; H §2 I31; Q-13 night default)
  // Every number is filled from the stop's loaded answers, never typed by hand. PROPOSED (needs owner).
  tour: {
    button: 'Take a 2-minute tour', // H §2 I31's words
    label: 'Tour',
    stop: (i: number, n: number) => `Stop ${formatInt(i)} of ${formatInt(n)}`,
    back: 'Back',
    next: 'Next',
    exit: 'Exit',
    loading: 'Loading answers…', // t:280's words
    summary: (landmark: string, places: number, answers: number) =>
      `At ${landmark}, AI named ${plural.place(places)} in ${plural.answer(answers)}.`,
    /** The place with the largest `named`; never "top" or "most popular". */
    topPlace: (place: string, named: number, answers: number) =>
      `${place} was named in ${formatInt(named)} of ${plural.answer(answers)} here.`,
    agreement: (landmark: string, modelA: string, modelB: string, both: number, either: number) =>
      `At ${landmark}, ${modelA} and ${modelB}: ${formatInt(both)} of the ${plural.place(either)} named by either were named by both.`,
    concentration: (landmark: string, k: number, n: number) =>
      `At ${landmark}, 3 places were named in ${formatInt(k)} of ${plural.answer(n)}.`,
    closing: 'Pick any landmark to see who AI names there.', // t:1658's wording
    notEnough: 'Not enough answers yet for a tour.',
  },

  // ------------------------------------------------ How we count (L-2c §4.7; t:787)
  // The owner's process in plain words («берём и спрашиваем … разными моделями, дальше извлечение текста и
  // публикация»); anything beyond it is PROPOSED (needs owner). `{owner-confirm}` parts are shown only once
  // config.ts METHODOLOGY_CONFIRMED says so.
  methodology: {
    title: 'How we count',
    ask: {
      heading: 'How we ask',
      text: 'We pick places in London we call landmarks: stations, squares and sights. For each one we write questions a person standing there might ask, such as where to get a coffee nearby. We ask several AI assistants the same questions.',
      /** {owner-confirm}: replaces the last sentence once the owner confirms the backend asks repeatedly. */
      repeated: 'We ask several AI assistants the same questions, more than once over time.',
    },
    count: {
      heading: 'What we count',
      text: 'From the text of each answer we extract the places it names. Then we count in how many of the answers here a place was named. We show counts as fractions, such as 9 of 31, and compare only when there are at least 24 answers on each side.',
    },
    meaning: {
      heading: "What the numbers don't mean",
      text: 'This is not a ranking or a recommendation. AI can be wrong and can name places that have closed. A small number of answers can change a lot from week to week.',
      /** {owner-confirm}: H §2 I33's line, a business commitment. */
      noPaid: 'Nobody can pay to appear on this map.',
      empty: 'Answers that came back empty are left out, and we say how many.',
    },
    map: {
      heading: 'The map itself',
      /** `extra`: the publishers beyond OS and ONS that this build uses, e.g. ['Historic England', 'ORR']. */
      sources: (extra: readonly string[]) =>
        extra.length === 0
          ? 'The base map is drawn from open data: Ordnance Survey and the Office for National Statistics. The full list with licences and dates is in our attribution file.'
          : `The base map is drawn from open data: Ordnance Survey and the Office for National Statistics, with ${joinAnd(extra)} where those layers are on. The full list with licences and dates is in our attribution file.`,
      stations: (millionEntries: number, platforms: number) =>
        `Station marks: London terminals, stations served by more than one kind of train, stations with at least ${formatInt(millionEntries)} million rail entries and exits a year (ORR, which does not count the Tube) and stations with ${formatInt(platforms)} or more Tube platforms (NaPTAN; a measure of size, not of passengers) are drawn larger.`,
      stationsModesOnly:
        'Station marks: London terminals and stations served by more than one kind of train are drawn larger.',
      walks:
        'Walks show the Thames Path National Trail and streets Ordnance Survey marks as shared-use: where you can walk, not how many people do.',
      sights:
        'Places to know come from public registers and a short list we keep in the open; they are not from AI answers.',
    },
    /** L-2d §3.11. PROPOSED L-2d. Dates and distances from the manifest and config.ts, never typed. */
    townCentres: {
      heading: 'Town centres',
      text: (
        updated: string,
        copyDate: string,
        filesDated: string | undefined,
        nearMetres: number,
        landmarkMetres: number,
      ) =>
        `The outlines are the planning boundaries for town centres and high streets that the local planning authorities (usually the boroughs) draw, published by the GLA (${updated}). They are indicative. The food count is every business on the Food Standards Agency register, in our copy of ${copyDate}${filesDated === undefined ? '' : ` (files dated ${filesDated})`}, that is a restaurant, café, takeaway, pub, bar, shop selling food, supermarket, hotel or B&B, has a rating or is exempt, has a map position, and lies inside the boundary or within ${formatInt(nearMetres)}${NBSP}m of it. Some businesses have no map position on the register, and how many differs by borough, so please do not compare centres. We never show business names or hygiene ratings. The landmarks listed are ours within ${formatInt(landmarkMetres)}${NBSP}m.`,
    },
    /**
     * L-2g (docs/L-2g-names-spec.md): which names we treat as one place, with the whole open chain list and the stop
     * list, both read from lib/placeNames.data.json. PROPOSED L-2g.
     */
    names: {
      heading: 'Names we join',
      // PROPOSED L-2i: the rule with level 2 (owner, 5 Dec 2026).
      rule: "AI writes the same place in different ways. We treat two names as one place when they are the same after we ignore capitals, accents, the kind of apostrophe, punctuation, spaces, a leading “The”, a trailing “Ltd”, “&” against “and”, and a plural last word, so Gail’s Bakery and GAIL's Bakery are one row, and so are The T-Rooms and T-Room. A joined row shows its most usual spelling and says how else it was written. In each answer a place counts once, and one answer's list shows each place once, where the answer first named it.",
      /** L-2i, level 2: `types` the published type words. PROPOSED L-2i. */
      level2: (types: readonly string[]) =>
        `We also take a few words off the end of a name, as long as a real name is left. Type words: ${types.join(', ')}; so Pembroke Lodge Café, Pembroke Lodge Tea Rooms and Pembroke Lodge Tearooms are one place, and so are Pen Ponds Café and Pen Ponds Kiosk. Area names: the London borough, station and town centre names our map already uses (a few that are ordinary words, such as Bank or Angel, are not used); so Gail’s Richmond counts as GAIL’s and Long Black Richmond as Long Black. We never take off the last real word: Richmond Café, Soho Café and Museum of Richmond stay as they are, and two different names are never joined. Names that are only similar stay apart: Monmouth and Monmouth Coffee Company are two rows.`,
      /** `chains`: e.g. ['Pret A Manger (also Pret)', 'Starbucks (also Starbucks Coffee)', 'Greggs']. */
      chains: (chains: readonly string[]) =>
        `We also keep a short open list of ${formatInt(chains.length)} London chains, written here in full, and join their usual short and long names: ${joinAnd(chains)}. A chain row counts every branch together, because AI rarely says which one.`,
      chain: (display: string, forms: readonly string[]) =>
        forms.length === 0 ? display : `${display} (also ${forms.join(', ')})`,
      /** `sites`: the stop list's display names. */
      stop: (sites: readonly string[]) =>
        `Websites and apps are not places, so we leave them out of the lists and counts when AI names one of them exactly: ${joinAnd(sites)}. Under a list we say how many such mentions were left out. Names that only start the same way, such as Time Out Market, are kept.`,
    },
    /** L-2d §4 (H38): the access guard, said once. PROPOSED L-2d. */
    access: `We do not show AI answers to questions about access, such as step-free entry or accessible toilets, and in other answers we replace any sentence about access with “${ACCESS_REMOVED}”: a wrong answer can send someone to a door they cannot use. Please check access with the venue.`,
    /** L-2e §5, part 1: the drawer features. PROPOSED L-2e. */
    /** L-2i §A, §B: one question as a filter, and Areas AI names. PROPOSED L-2i. */
    l2i: {
      heading: 'Areas AI names',
      text: 'We look for the London borough, station and town centre names of our own map files in the answers the drawer counts, picked question included: whole words, capitals as written, not inside the name of a place AI named, once per answer. Ordinary words such as Bank or Angel are left out; a name shared by a town centre, a borough or a station counts as the first of these. The places AI named have no position on our map.',
    },
    /** L-2h: questions and the Europe view (contract 1.8.1). PROPOSED L-2h. */
    l2h: {
      questions: {
        heading: 'Languages, times and days',
        language:
          "A question's language is the one our admin records for it; we do not read it from the text.",
        times:
          'Times of day, such as Morning 8–10 UTC, are hours in UTC, not London time; a time of day never crosses midnight.',
        days: 'A question is asked every day unless our admin sets days for it.',
        answers:
          'All answers are in English, the language of this map, also for questions written in French.',
        askedFrom:
          "'Asked from' is the point a question belongs to in our admin; it does not say what the question is about.",
      },
      europe: {
        heading: 'Europe',
        rule: 'Europe shows every country whose capital lies west of Warsaw (21.0°E), and Poland; far islands in the Atlantic and the Arctic are left out. A point of ours outside London is drawn there when it lies in one of these countries; any other stays in Outside the map.',
        source:
          'Country shapes: Natural Earth 1:50m, public domain, the one source on this map not under the Open Government Licence. Made with Natural Earth.',
      },
    },
    l2e: {
      words: {
        heading: "In AI's words",
        text: (words: readonly string[], minAnswers: number, minSlice: number) =>
          `From a list of ${formatInt(words.length)} descriptive words we track: ${joinAnd(words)}. A word counts once per answer, not when it is part of a place's name and not after "not", "never", "hardly", "no longer" or "far from". We count only from ${formatInt(minSlice)} answers and list a word only when it appears in ${formatInt(minAnswers)} or more different answers. The list holds no negative words.`,
      },
      gems: {
        heading: 'Hidden gems',
        text: (phrases: readonly string[]) =>
          `We look for these phrases: ${joinAnd(phrases.map((p) => `“${p}”`))}. A phrase belongs to a place only when it is in that place's own quote, or in a sentence that names exactly one place; otherwise we say it was said without naming one place.`,
      },
      streets: {
        heading: 'Streets AI names',
        text: (radius: number, allow: readonly string[], stop: readonly string[]) =>
          `We take the street names of the base map within ${formatInt(radius)}${NBSP}m of the landmark and look for each, exactly as Ordnance Survey writes it, in the answers. A name counts when it has a word such as Street, Road or Square, or is one of ${joinAnd(allow)}. Names that are also a landmark's or a station's, and ${joinAnd(stop)}, are never counted. Abbreviations such as "St" are not expanded.`,
      },
      links: {
        heading: 'Links in these answers',
        text: 'These are web addresses the AI wrote in its answer text, shown by site name only. They are not the sources it searched, which the map does not receive yet, and not what it learned from.',
      },
      weekChange: {
        heading: 'What changed in 7 days',
        text: 'We compare the last 7 days with the 7 before, only for questions and models with answers in both weeks, and only from 24 answers in each week. A place is listed when it was named in at least 2 answers in one week and in none in the other. Names are joined as in “Names we join”.', // L-2g: last sentence PROPOSED L-2g,
      },
      magnets: {
        heading: 'AI magnets',
        text: (perLandmark: number, maxRequests: number) =>
          `Only when you press the button: we read up to ${formatInt(perLandmark)} recent answers at each landmark, one request at a time, at most ${formatInt(maxRequests)} requests, and keep the result only until you leave the page. "Near" means named in answers to questions asked at that landmark; we do not know where the place is.`,
      },
      // L-2e part 2 (§5). PROPOSED L-2e.
      night: {
        heading: 'Night view',
        text: 'Night view changes only the colours of the base map: the same data, nothing about nightlife. The panels, the postcard and the printed sheet stay in day colours.',
      },
      exports: {
        heading: 'Postcard and print',
        text: 'The postcard and the printed sheet are drawn in your browser from what the map shows; nothing is sent or stored. They carry names, counts as fractions, dates and our own lines, never the text of an AI answer, and place names on a postcard only from 24 answers and only when you choose to add them.',
      },
      languages:
        'Main languages come from the 2021 Census (ONS table TS024, Open Government Licence v3.0): the language each resident aged 3 and over uses most naturally, counted on 21 March 2021, with small counts adjusted by ONS. We show English, up to five other languages with at least 100 residents as ONS names them, and the rest as one number. They are official statistics, never joined to AI answers.',
      compare:
        'Compare two boroughs puts these official numbers side by side with their sources and periods. It shows no differences, ratios or order: boroughs differ in size, stations and museums.',
      textSource: (models: readonly string[]) =>
        models.length === 0
          ? 'Counts of words, streets and links use the answer text as we show it; sentences about access are removed first.'
          : `Counts of words, streets and links use the answer text as we show it; sentences about access are removed first. Answers from ${joinAnd(models)} are not read for words, phrases, streets or links until a legal check.`,
    },
    hoods: {
      heading: 'Neighbourhood lines',
      text: 'Residents are ONS estimates. Rail journeys count trips, not people, include residents travelling out and leave out the Tube. Museum visits are visits to national museums, not people. We found no current open data on tourists by borough.',
    },
    /** The publishers' short names in the map sentence (L-2c §4.7 `{Historic England, Natural England, ORR, DfT and DCMS}`). */
    publisher: {
      historicEngland: 'Historic England',
      naturalEngland: 'Natural England',
      orr: 'ORR',
      dft: 'DfT',
      dcms: 'DCMS',
    },
    attribution: 'Attribution and licences',
    attributionLabel: 'Attribution and licences (opens in a new tab)',
  },

  // ------------------------------------------------ L-2e part 1: the drawer features (L-2e spec §3–§5). PROPOSED L-2e.
  // Fractions with their sample size, never percentages; never best, top, popular, rising or falling; lists of places
  // alphabetical or grouped, each with `Not a ranking.`; quotes short and as written.

  /** Shared lines of the text-signal features (§0.1, §3). */
  signals: {
    read: (n: number) => `${plural.answer(n)} read.`,
    /** Q-2: Gemini's answers are left out of words, phrases, streets and links until the lawyer answers. */
    legalCheck: (models: readonly string[]) =>
      `Answers from ${joinAnd(models)} not read here until a legal check.`,
    noSources: 'The sources the model used are not passed to this map yet.',
    modelsLoading: 'Loading the list of models…',
    modelsFailed: "The list of models didn't load, so these answers aren't read here.",
    notAnalysed: 'Places not analysed yet.',
    showAnswer: 'Show answer',
    notRanking: 'Not a ranking.',
  },

  /** Answer Replay (§4.1, I30). */
  replay: {
    button: 'Replay',
    buttonLabel: 'Replay the answer as it was typed',
    showWhole: 'Show whole answer',
    again: 'Replay again',
    close: 'Close replay',
    /** The counter above the text: distinct places, not mentions. */
    counter: (n: number) => choose(n, '1 place named', `${formatInt(n)} places named`),
    /** In the place list: a title not found word for word in the text. */
    notShown: "named in a part we don't show word for word",
    end: (date: string, model: string) => `Replay of the answer of ${date} by ${model}. Not live.`,
    order: "The numbers are the AI's own order in its answer.",
    /** When some place was named outside the AI's numbered list. PROPOSED L-2e. */
    orderSome:
      "The numbers are the AI's own order in its answer; a place named outside its list has no number.",
    notAnalysed: "Places in this answer aren't analysed yet.",
    noPlaces: 'AI named no specific place here.',
    started: 'Replay started',
    finished: (n: number) =>
      `Replay finished: ${choose(n, '1 place named', `${formatInt(n)} places named`)}`,
  },

  /** In AI's words (§4.2, I28). */
  words: {
    heading: "In AI's words",
    /** `found`: only the spellings AI wrote (`buzzy`, or `cosy` or `cozy`), never the list's headword. */
    line: (found: readonly string[], k: number, n: number) =>
      `AI said ${quotedOr(found)} in ${formatInt(k)} of ${formatInt(n)} answers here`,
    tooFew: (n: number) => `Only ${plural.answer(n)} – too few to count words.`,
    none: (words: number, n: number) =>
      `None of the ${formatInt(words)} words we track appears in 5 or more of these ${plural.answer(n)}.`,
    caption: (minAnswers: number) =>
      `Descriptive words from our published list, counted once per answer, shown from ${formatInt(minAnswers)} answers. Place names are not counted.`,
    quotesLabel: (found: readonly string[]) => `Quotes with ${quotedOr(found)}`,
  },

  /** Hidden gems (§4.3, I29). */
  gems: {
    heading: 'Hidden gems',
    /** `phrases`: the phrases of our list AI wrote about this place (`tucked away`), never a fixed “hidden gem”. */
    line: (place: string, phrases: readonly string[], k: number, m: number) =>
      `AI said ${quotedOr(phrases)} about ${place} in ${formatInt(k)} of ${formatInt(m)} answers here`,
    withoutPlace: (x: number) => `Said in ${plural.answer(x)} without naming one place.`,
    footer:
      'What AI said, not our view. Being called a hidden gem by AI says nothing about how known a place is. Not a ranking.',
    none: (n: number) => `No answer here called a place a hidden gem (${plural.answer(n)}).`,
  },

  /** Streets AI names (§4.9, I7). */
  streets: {
    heading: 'Streets AI names here',
    line: (name: string, k: number, n: number) =>
      `${name}${SEP}named in ${formatInt(k)} of ${formatInt(n)} answers here`,
    note: 'Base map streets within 1 km, matched by exact name. Not a ranking.',
    noteSimple: 'Main roads within 1 km on this simpler map, matched by exact name. Not a ranking.',
    show: 'Show on the map',
    shown: 'Shown on the map',
    none: (n: number) => `No base map street within 1 km is named in these ${plural.answer(n)}.`,
    waiting: 'Reading the street names around this landmark from the map…',
    noMap: "The map isn't available here, so streets can't be matched.",
    /** The caption on the map while the row is on. */
    caption: (k: number, n: number) =>
      `Streets named in ${formatInt(k)} of ${formatInt(n)} answers here${SEP}others faded`,
    captionNone: (n: number) =>
      `No base map street within 1 km is named in these ${plural.answer(n)}.`,
    captionZoom: 'Zoom in to see street names.',
    captionNoLandmark: 'Open a landmark to see the streets AI names there.',
    /** After the caption on the fallback map, which has main roads only. */
    captionSimple: (caption: string) => `${caption}${SEP}main roads only on this simpler map`,
  },

  /** Links in these answers (§4.4, I4): links written in the text, not sources. */
  /** L-2i §B: Areas AI names on the map (boroughs, stations, town centres of our geo files). PROPOSED L-2i. */
  namedAreas: {
    label: (name: string, k: number, n: number) =>
      `${name}\nnamed in ${formatInt(k)} of ${formatInt(n)} answers`,
    caption: (k: number, n: number) =>
      `Areas named in ${formatInt(k)} of ${formatInt(n)} answers here`,
    none: (n: number) =>
      `No borough, station or town centre is named in these ${plural.answer(n)}.`,
    waiting: 'Reading the answers for area names…',
    failed: 'The list of area names could not be loaded.',
    noPlaces: 'The places AI named have no position on our map',
  },

  links: {
    heading: 'Links in these answers',
    // L-2k: the page's name (a link) comes first, drawn apart; this is the rest of the line.
    line: (k: number, n: number) => `${SEP}in ${formatInt(k)} of ${formatInt(n)} answers here`,
    social: 'social media (personal)',
    caption:
      'Links written in the answers, not checked. The sources an assistant searched are not passed to this map yet, and this is not what AI learned from. Not a ranking.',
    none: (n: number) => `No links in these answers (${plural.answer(n)}).`,
  },

  /** What changed in 7 days (§4.5). Never up, down, rising, falling, gained or lost. */
  weekChange: {
    heading: 'What changed in 7 days',
    windows: (b: string, a: string) => `${b} vs ${a}`,
    period: (to: string) => `Uses the 14 days up to ${to}, whatever the period above.`,
    loading: 'Loading answers…',
    notEnough: (a: number, b: number) =>
      `Not enough answers yet to compare weeks: ${formatInt(a)} and ${formatInt(b)} of 24.`,
    oneWeekOnly: (model: string) =>
      `${model} answered only in one of the two weeks; its answers are left out.`,
    newList: 'Named in the last 7 days, not in the 7 before',
    oldList: 'Named in the 7 days before, not in the last 7',
    row: (k: number, n: number, other: number) =>
      `${formatInt(k)} of ${formatInt(n)}${SEP}0 of ${formatInt(other)}`,
    none: 'None',
    more: (n: number) => `+${formatInt(n)} more`,
    /** L-2h: some question here has days set in our admin (contract 1.8.1 `wdays`). PROPOSED L-2h. */
    someDays: 'Some questions are asked on selected days only.',
    chance:
      'Lists change from week to week, often by chance; one more or one fewer answer can do it. This does not say why. Not a ranking.',
  },

  /** AI magnets (§4.13, I26): only by the button, signed in, one request at a time, kept in memory. */
  magnets: {
    heading: 'Across landmarks',
    intro: 'Places AI names at more than one of our landmarks.',
    read: (t: number) => choose(t, 'Read 1 landmark', `Read all ${plural.landmark(t)}`),
    /** `r` counts every request the read can make, so it says "at most". */
    before: (t: number, r: number, perLandmark: number) =>
      `Reads up to ${formatInt(perLandmark)} recent answers ${choose(t, 'at 1 landmark', `at each of ${plural.landmark(t)}`)} in this period, at most ${formatInt(r)} requests, one at a time. Kept only until you leave the page.`,
    noLandmarks: 'No landmark has a question we can read yet.',
    stop: 'Stop',
    progress: (r: number, t: number, n: number) =>
      `Reading ${formatInt(r)} of ${plural.landmark(t)}${SEP}${plural.answer(n)}`,
    stopped: (r: number, t: number) => `Stopped after ${formatInt(r)} of ${plural.landmark(t)}.`,
    capped: (r: number, t: number) =>
      `Stopped at the cap: read ${formatInt(r)} of ${plural.landmark(t)}.`,
    failed: (r: number, t: number) =>
      `Couldn't read every landmark: stopped after ${formatInt(r)} of ${plural.landmark(t)}.`,
    again: 'Read again',
    group: (k: number, l: number) =>
      `Named near ${formatInt(k)} of the ${plural.landmark(l)} we read`,
    share: (landmark: string, k: number, n: number) =>
      `${landmark}${SEP}${formatInt(k)} of ${formatInt(n)}`,
    placeLabel: (place: string, k: number) => `${place}, named near ${plural.landmark(k)}`,
    always: (l: number, t: number, n: number, period: string) =>
      `From ${formatInt(l)} of ${plural.landmark(t)}, ${plural.answer(n)}, ${period}. “Near” means in answers to questions asked at that landmark; we don't know where the place is. Many landmarks share the same question text. Names are joined only as How we count says. Not a ranking.`,
    none: (l: number) => `No place is named near 2 or more of the ${plural.landmark(l)} we read.`,
    inactive: (k: number) =>
      choose(k, '1 paused question is not read.', `${formatInt(k)} paused questions are not read.`),
  },

  // ------------------------------------------------ L-2e part 2: the map and open-data features (L-2e spec §4.6–§4.12).
  // PROPOSED L-2e. Official statistics are never joined to AI answers; exports carry no AI text; never percentages.

  /** Census 2021 main language under the Neighbourhood lines (§4.6): ONS names as published, counts as published. */
  languages: {
    heading: 'Main language of residents aged 3 and over (Census 2021)',
    english: (n: string, base: string) => `English: ${n} of ${base}`,
    language: (name: string, n: string) => `${name}: ${n}`,
    rest: (n: string) => `All other main languages: ${n}`,
    note: 'Main language is the one a person uses most naturally; many also speak English. Small counts are adjusted by ONS.',
    credit:
      'Source: Office for National Statistics, Census 2021 (TS024), Open Government Licence v3.0.',
  },

  /** Compare two boroughs (§4.7): official statistics side by side, no differences, ratios or order by size. */
  compare: {
    link: 'Compare two boroughs',
    title: 'Compare two boroughs',
    intro: 'Official statistics side by side, each with its source and period.',
    boroughA: 'Borough A',
    boroughB: 'Borough B',
    choose: 'Choose a borough',
    noMatches: 'No boroughs found.',
    chooseTwo: 'Choose two boroughs to compare.',
    chooseOther: (a: string) => `Choose a borough to compare with ${a}.`,
    noData: "The borough figures couldn't be loaded.",
    caption: (a: string, b: string) => `${a} and ${b} in official statistics`,
    statistic: 'Figure',
    residents: 'Residents',
    residentsSource: (period: string) => `ONS estimate, ${period}`,
    rail: 'Rail journeys to or from its stations',
    railSource: (period: string) => `ORR Table 1595, ${period}; Tube not included`,
    railYear: (millions: string) => `About ${millions} million a year`,
    railUnderMillion: 'Under 1 million a year',
    railDay: (perDay: string) => `roughly ${perDay} a day on average`,
    museums: 'Visits to national museums',
    museumsSource: (month: string) => (month === '' ? 'DCMS' : `DCMS, ${month}`),
    noMuseum: 'No DCMS-sponsored museum here',
    about: (n: string) => `About ${n}`,
    languages: 'Main languages other than English',
    languagesSource: 'Census 2021 (ONS TS024), residents aged 3 and over',
    noOtherLanguage: 'None with 100 or more residents',
    noLanguageData: 'Not available',
    differentPeriods: 'different periods',
    /** The footer: sources with their periods, from the files, then the two fixed lines. */
    sources: (residents: string, rail: string, month: string | undefined) =>
      `Sources: ONS mid-year population estimates (${residents}); ORR Estimates of station usage, Table 1595 (${rail})${month === undefined ? '' : `; DCMS visits to sponsored museums and galleries (${month})`}; ONS Census 2021, TS024 Main language. Open Government Licence v3.0.`,
    noTourists: 'No current open data on tourists by borough.',
    notRanking:
      'Official statistics, not AI answers. Not a ranking: boroughs differ in size, stations and museums.',
  },

  /** Night view (§4.8): the base map only; the panels stay paper. */
  night: {
    group: 'View',
    label: 'Night view',
    explain: 'A darker base map. Same data; not about nightlife.',
  },

  /** `Share ▾` in the header (§4.10): Postcard and Print only. */
  share: {
    button: 'Share',
    postcard: 'Postcard (PNG)…',
    print: 'Print / PDF…', // t:876
    needLandmark: 'Open a landmark first',
    mapUnavailable: "The map image isn't available on this device.",
  },

  /** Postcard (§4.11, I33): names, fractions, dates and our own lines only; never AI answer text. */
  postcard: {
    title: 'Postcard',
    drawing: 'Drawing the postcard…',
    waiting: 'Waiting for the answers…',
    failed: "Couldn't draw the postcard. Try again.",
    noAnswers: 'No analysed answers here with these filters, so there is nothing to put on a card.',
    preview: 'Postcard preview',
    download: 'Download PNG',
    copyAlt: 'Copy alt text',
    altCopied: 'Alt text copied.',
    altLabel: 'Alt text',
    placesOption: 'Add up to 3 places named here, with their fractions',
    placesNotEnough: (n: number) =>
      `Not enough answers yet for places on a card (${formatInt(n)} of 24).`,
    /** Rare: the credits and address took the room, so fewer place lines fit. PROPOSED L-2e. */
    placesCut: (k: number) =>
      choose(
        k,
        'Only 1 place line fits on this card.',
        `Only ${formatInt(k)} place lines fit on this card.`,
      ),
    brand: 'zeroeight · London Through AI Eyes',
    near: 'What AI names near',
    summary: (places: number, answers: number) =>
      `AI named ${plural.place(places)} in ${plural.answer(answers)} here.`,
    place: (place: string, k: number, n: number) =>
      `${place}${SEP}named in ${formatInt(k)} of ${formatInt(n)} answers here`,
    filters: (models: readonly string[], range: string, question: string) =>
      [joinAnd(models), range, question].join(SEP),
    allQuestions: 'all questions',
    /**
     * The concentration line on a card or sheet, where no table of the drawer gives it its meaning: it says which 3
     * places it means. Also on the print. PROPOSED L-2e.
     */
    concentration: (k: number, n: number, question?: string) =>
      `The 3 places named most often here appear in ${formatInt(k)} of ${formatInt(n)} ${
        question === undefined ? 'answers' : `answers to “${question}”`
      }.`,
    always: 'No ads, no paid placements. Not a ranking. AI can be wrong.',
    made: (date: string) => `Made ${date}`,
    alt: (landmark: string, places: number, answers: number, range: string) =>
      `Postcard: what AI names near ${landmark}. AI named ${plural.place(places)} in ${plural.answer(answers)} here, ${range}. With a map of the area. No ads, no paid placements. Not a ranking.`,
  },

  /** Print / PDF (§4.12): an A4 landscape sheet per landmark; no answer text, no quotes, nothing about access. */
  print: {
    preparing: 'Preparing the sheet…',
    brand: 'London Through AI Eyes · zeroeight',
    filters: (questions: string, models: readonly string[], range: string, answers: number) =>
      [questions, joinAnd(models), range, plural.answer(answers)].join(SEP),
    allQuestions: 'All questions',
    tableLabel: (landmark: string) => `Places AI named near ${landmark}`,
    /** Named places are never drawn on the map (no coordinates): the rest are in the drawer's Places table. */
    more: (n: number) => `+${formatInt(n)} more in the Places table online`,
    /** Instead of a sheet when nothing here is analysed (not asked, or no analysed answer in these filters). */
    nothing: 'No analysed answers here with these filters, so there is nothing to print.',
    noPlaces: 'AI named no specific place in these answers.',
    printed: (date: string, url: string) => `Printed ${date}${SEP}${url}`,
    mapAlt: (landmark: string) => `Map around ${landmark}`,
  },

  models: {
    // t:239, t:1431, t:1772: the label of the model chips, in the header and the Answers tab (L-2 spec §2.4)
    label: 'Model',
    unknown: 'Unknown model', // PROPOSED (needs owner), O-3: an llm_id missing from /llms
  },

  plural,

  // ------------------------------------------------ accessibility names (t:897-901)
  a11y: {
    close: 'Close', // PROPOSED (needs owner), O-29
    map: 'Map', // PROPOSED (needs owner), O-29; MapLibre's own default name for the map canvas
    zoomIn: 'Zoom in', // PROPOSED (needs owner), O-29; MapLibre's own default
    zoomOut: 'Zoom out', // PROPOSED (needs owner), O-29; MapLibre's own default
    openPanel: SEARCH_LABEL, // spec §2.3: the narrow strip's search button, named like the search field
  },
} as const;
