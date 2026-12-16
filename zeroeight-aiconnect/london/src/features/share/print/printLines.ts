// The words of the printed sheet (L-2e §4.12): our lines, the landmark, the filter in words with the questions
// verbatim, the places table (Place · Named (of N) · In AI's first 3 (of N)), the concentration line when the drawer
// shows it, the TZ's warning (t:1388), `What this map can't tell you`, the sources line and the credits of what is
// drawn. No answer text, no quotes, nothing about access. Pure, no React.
import { copy } from '../../../copy/en';
import { SMALL_SAMPLE } from '../../../lib/sampleRules';
import type { ExportFacts } from '../exportFacts';

/** At most this many table rows, then `+{n} more in the Places table online` (§4.12). */
export const PRINT_ROWS = 20;

export interface PrintRow {
  title: string;
  named: string;
  top3: string;
}

export interface PrintText {
  brand: string;
  title: string;
  noAds: string;
  filters: string;
  /** The column heads, as the drawer's table writes them. */
  heads: { place: string; named: string; top3: string };
  rows: readonly PrintRow[];
  /** Below 12 answers the counts are in the small-sample style, as in the drawer. */
  smallSample: boolean;
  more: string | undefined;
  noPlaces: string | undefined;
  concentration: string | undefined;
  warning: string;
  cantTellTitle: string;
  cantTell: readonly string[];
  noSources: string;
  credits: readonly string[];
  printed: string;
}

export interface PrintOptions {
  extraCredits: readonly string[];
  url: string;
  /** `2 Dec 2026`. */
  date: string;
}

export function printText(facts: ExportFacts, options: PrintOptions): PrintText {
  const t = copy.print;
  const n = facts.answers;
  const shown = facts.places.slice(0, PRINT_ROWS);
  const hidden = facts.places.length - shown.length;
  return {
    brand: t.brand,
    title: facts.title,
    noAds: copy.intro.noAds,
    filters: t.filters(
      facts.questionsFull.length === 0 ? t.allQuestions : facts.questionsFull.join('; '),
      facts.models,
      facts.range,
      n,
    ),
    heads: {
      place: copy.places.colPlace,
      named: `${copy.places.colNamed} ${copy.places.ofTotal(n)}`,
      top3: `${copy.places.colTop3} ${copy.places.ofTotal(n)}`,
    },
    rows: shown.map((place) => ({
      title: place.title,
      named: copy.places.share(place.named, n),
      top3: copy.places.share(place.top3, n),
    })),
    smallSample: n < SMALL_SAMPLE,
    more: hidden > 0 ? t.more(hidden) : undefined,
    noPlaces: facts.places.length === 0 ? t.noPlaces : undefined,
    concentration: facts.concentration,
    warning: copy.answers.warning,
    cantTellTitle: copy.cantTell.title,
    cantTell: copy.cantTell.lines,
    noSources: copy.signals.noSources,
    credits: [
      ...copy.map.attribution,
      ...(options.extraCredits.length === 0 ? [] : [copy.map.extraLine(options.extraCredits)]),
    ],
    printed: t.printed(options.date, options.url),
  };
}
