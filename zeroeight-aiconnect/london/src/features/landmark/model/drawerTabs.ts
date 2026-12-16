// The tabs the drawer shows, in the TZ order (t:459), and their counts (spec §5.5.4). `Missing here` is hidden (O-10):
// its URL value stays in the address bar, and Places shows meanwhile (spec §4.2). L-2e adds `Words` (§4.2, Q-3);
// the TZ's `sources` value opens it (at Links). Words has no count.

import type { TabValue } from '../../../state/urlSchema';
import type { LandmarkView } from '../state/useLandmarkView';

export const DRAWER_TABS = [
  'places',
  'questions',
  'answers',
  'words',
] as const satisfies readonly TabValue[];

export type DrawerTab = (typeof DRAWER_TABS)[number];

export function visibleTab(tab: TabValue): DrawerTab {
  if (tab === 'sources') return 'words';
  return DRAWER_TABS.find((shown) => shown === tab) ?? 'places';
}

/**
 * `Places {n}`: distinct places in the analysed answers; `Questions {n}`: every geo question of the landmark;
 * `Answers {n}`: N. undefined until the number is final.
 */
export function tabCounts({
  places,
  geoQuestions,
  answers,
  complete,
}: Pick<LandmarkView, 'places' | 'geoQuestions' | 'answers' | 'complete'>): Record<
  DrawerTab,
  number | undefined
> {
  return {
    places: places?.rows.length,
    questions: geoQuestions?.length,
    answers: complete ? answers.filtered.length : undefined,
    words: undefined,
  };
}
