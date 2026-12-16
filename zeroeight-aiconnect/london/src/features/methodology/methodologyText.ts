// The `How we count` sections (L-2c §4.7): the owner's process in five short sections, built from copy/en.ts. The
// `{owner-confirm}` sentences appear only once config.ts METHODOLOGY_CONFIRMED says so, and the map's source notes
// only for the sources the map build actually used (manifest.json's publishers and data files), so the sheet never
// names a source the build does not have. Pure, no React. L-2d: the access sentence (§4) under `What we count`, and a
// `Town centres` section when the build has the town centres file (§3.11), its dates from the manifest. L-2e §5: the
// sections of the drawer features (words, hidden gems, streets, links, what changed, AI magnets) with their lists;
// part 2: Night view, the postcard and print, and the Census languages with Compare under the Neighbourhood lines.
import {
  MAGNET_ANSWERS_PER_LANDMARK,
  MAGNET_MAX_REQUESTS,
  TOWN_CENTRE_LANDMARK_METRES,
} from '../../config';
import { copy } from '../../copy/en';
import { formatDateLong, formatMonthYearLong } from '../../lib/dates';
import { CHAINS, cleanPlaceName, STOP_LIST, TYPE_WORDS } from '../../lib/placeNames';
import { COMPARE_EXCLUDED_MODELS } from '../../lib/sampleRules';
import { GEM_PHRASES } from '../../lib/textSignals/gemPhrases';
import { STREET_ALLOW, STREET_RADIUS_METRES, STREET_STOP } from '../../lib/textSignals/streets';
import { WORD_LIST } from '../../lib/textSignals/wordList';
import { WORD_MIN_ANSWERS, WORDS_MIN_SLICE } from '../../lib/textSignals/words';
import type { MapBuild } from '../../map/frame';
import { EUROPE_FILE } from '../europe/europeCountries';
import { registerFilesWords } from '../townCentre/townCentreLines';

export interface MethodologySection {
  heading: string;
  paragraphs: string[];
}

/** The owner's yes for each `{owner-confirm}` sentence. */
export interface Confirmed {
  REPEATED_ASKING: boolean;
  NO_PAID_PLACEMENT: boolean;
}

/**
 * The station-size rules the geo build applies (scripts/geo/config.mjs STATIONS.orrMinEntriesExits = 10,000,000 and
 * naptanMinTubePlatforms = 4). Named here because every rule that makes a mark bigger must be said (L-2c §0.1).
 * Change both places together.
 */
export const STATION_RULES = { orrMillionEntriesExits: 10, naptanMinTubePlatforms: 4 } as const;

/** The manifest's publisher names, as scripts/geo writes them, with the short name the sheet uses. */
const PUBLISHERS = {
  historicEngland: 'Historic England',
  naturalEngland: 'Natural England',
  orr: 'Office of Rail and Road',
  dft: 'Department for Transport',
  dcms: 'Department for Culture, Media and Sport',
} as const;

type PublisherKey = keyof typeof PUBLISHERS;

/** In the spec's order: Historic England, Natural England, ORR, DfT and DCMS. */
const PUBLISHER_ORDER: readonly PublisherKey[] = [
  'historicEngland',
  'naturalEngland',
  'orr',
  'dft',
  'dcms',
];

/**
 * The models the legal-check rule leaves out of words, phrases, streets and links (L-2e §3, Q-2), by name for the
 * sheet: lib/sampleRules COMPARE_EXCLUDED_MODELS matches `gemini` and `google`.
 */
const LEGAL_CHECK_MODELS: readonly string[] =
  COMPARE_EXCLUDED_MODELS.length === 0 ? [] : ['Google Gemini'];

/** The file of the Neighbourhood lines (scripts/geo; map/style/basemapSources.ts BOROUGH_FACTS_FILE). */
const FACTS_FILE = 'borough-facts.json';
/** L-2e §4.6: the Census 2021 languages file (lib/boroughLanguagesFile.ts BOROUGH_LANGUAGES_FILE). */
const LANGUAGES_FILE = 'borough-languages.json';

/** `build` undefined (manifest still loading or failed): only what holds for every build. */
export function methodologySections(
  build: MapBuild | undefined,
  confirmed: Confirmed,
): MethodologySection[] {
  const has = (key: PublisherKey) => build?.publishers.includes(PUBLISHERS[key]) ?? false;
  const t = copy.methodology;

  const ask = confirmed.REPEATED_ASKING ? withLastSentence(t.ask.text, t.ask.repeated) : t.ask.text;
  const meaning = [
    t.meaning.text,
    ...(confirmed.NO_PAID_PLACEMENT ? [t.meaning.noPaid] : []),
    t.meaning.empty,
  ];

  const extra = PUBLISHER_ORDER.filter(has).map((key) => t.publisher[key]);
  const mapNotes = [t.map.sources(extra)];
  if (build !== undefined) {
    mapNotes.push(
      has('orr') && has('dft')
        ? t.map.stations(STATION_RULES.orrMillionEntriesExits, STATION_RULES.naptanMinTubePlatforms)
        : t.map.stationsModesOnly,
    );
  }
  if (has('naturalEngland')) mapNotes.push(t.map.walks);
  if (has('historicEngland')) mapNotes.push(t.map.sights);

  const sections: MethodologySection[] = [
    { heading: t.ask.heading, paragraphs: [ask] },
    {
      heading: t.count.heading,
      paragraphs: [t.count.text, t.access, t.l2e.textSource(LEGAL_CHECK_MODELS)],
    },
    namesSection(),
    { heading: t.meaning.heading, paragraphs: [meaning.join(' ')] },
    { heading: t.map.heading, paragraphs: mapNotes },
  ];
  sections.push(...drawerFeatureSections());
  sections.push({ heading: t.l2i.heading, paragraphs: [t.l2i.text] });
  // L-2h: questions' languages, times and days (contract 1.8.1), and the Europe view when the build has its file.
  const q = t.l2h.questions;
  sections.push({
    heading: q.heading,
    paragraphs: [q.language, q.answers, q.times, q.days, q.askedFrom],
  });
  if (build?.dataFiles.includes(EUROPE_FILE)) {
    const e = t.l2h.europe;
    sections.push({ heading: e.heading, paragraphs: [e.rule, e.source] });
  }
  if (build?.dataFiles.includes(FACTS_FILE)) {
    // L-2e §4.6, §4.7: the languages and Compare two boroughs, only when the build has the languages file.
    const languages = build.dataFiles.includes(LANGUAGES_FILE)
      ? [t.l2e.languages, t.l2e.compare]
      : [];
    sections.push({ heading: t.hoods.heading, paragraphs: [t.hoods.text, ...languages] });
  }
  const centres = build?.townCentres;
  if (centres !== undefined) {
    const text = t.townCentres.text(
      formatMonthYearLong(centres.boundariesUpdated),
      formatDateLong(centres.registerCopy),
      registerFilesWords(centres),
      centres.nearMetres,
      TOWN_CENTRE_LANDMARK_METRES,
    );
    sections.push({ heading: t.townCentres.heading, paragraphs: [text] });
  }
  return sections;
}

/**
 * L-2g: `Names we join`, the rule, every chain of the open list with the forms that differ from its display name after
 * cleaning (Pret A Manger's `Pret`, not GAIL's apostrophe variants), and the stop list.
 */
function namesSection(): MethodologySection {
  const t = copy.methodology.names;
  const chains = CHAINS.map((chain) => {
    const shown = new Set([cleanPlaceName(chain.display)]);
    const forms = chain.forms.filter((form) => {
      const cleaned = cleanPlaceName(form);
      if (shown.has(cleaned)) return false;
      shown.add(cleaned);
      return true;
    });
    return t.chain(chain.display, forms);
  });
  return {
    heading: t.heading,
    paragraphs: [
      t.rule,
      t.level2(TYPE_WORDS),
      t.chains(chains),
      t.stop(STOP_LIST.map((entry) => entry.display)),
    ],
  };
}

/** L-2e §5, part 1: what the Words tab, What changed and AI magnets count, with the lists and limits they use. */
function drawerFeatureSections(): MethodologySection[] {
  const t = copy.methodology.l2e;
  return [
    {
      heading: t.words.heading,
      paragraphs: [
        t.words.text(
          WORD_LIST.map(({ word }) => word),
          WORD_MIN_ANSWERS,
          WORDS_MIN_SLICE,
        ),
      ],
    },
    { heading: t.gems.heading, paragraphs: [t.gems.text(GEM_PHRASES)] },
    {
      heading: t.streets.heading,
      paragraphs: [t.streets.text(STREET_RADIUS_METRES, STREET_ALLOW, STREET_STOP)],
    },
    { heading: t.links.heading, paragraphs: [t.links.text] },
    { heading: t.weekChange.heading, paragraphs: [t.weekChange.text] },
    {
      heading: t.magnets.heading,
      paragraphs: [t.magnets.text(MAGNET_ANSWERS_PER_LANDMARK, MAGNET_MAX_REQUESTS)],
    },
    // L-2e part 2 (§5): the map's look and the exports.
    { heading: t.night.heading, paragraphs: [t.night.text] },
    { heading: t.exports.heading, paragraphs: [t.exports.text] },
  ];
}

/** The text with its last sentence replaced: the confirmed wording of "We ask several AI assistants …". */
function withLastSentence(text: string, last: string): string {
  const cut = text.lastIndexOf('. ', text.length - 2);
  return cut < 0 ? last : `${text.slice(0, cut + 2)}${last}`;
}
