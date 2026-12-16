// The words of the line above the map (t:1757-1761, t:280; L-2 spec §2.6, O-37, Revision 3 R-9 and R-10):
// `{lead} · {neighbourhood} · {models} · {period} · {loading}`, each part present only under its condition. Pure: the
// rules that pick each part live here, the words in copy/en.ts. The rest of the TZ phrase needs №2, №3 and №9.

import type { District, Id, Model } from '../../api/model';
import { copy } from '../../copy/en';
import { formatRange } from '../../lib/dates';
import type { LandmarkPlacement } from '../../map/frame';
import type { ResolvedPeriod } from '../../state/period';
import { emptyDistrictWords } from '../filters/emptyDistrict';
import { modelLabel } from '../models/modelLabel';

// ---------------------------------------------------------------- the parts

/** The parts in their order on screen; null = left out. */
export interface PhraseParts {
  lead: string | null;
  neighbourhood: string | null;
  models: string | null;
  /** Always shown. */
  period: string;
  loading: string | null;
}

/**
 * `Pick a landmark to see who AI names there` (R-10): signed in, with no landmark open and the landmarks shown. With
 * `Landmarks` off in Display it would ask for something the map does not show (L-2 spec §2.6, §2.8).
 */
export function leadPart({
  signedIn,
  landmarkOpen,
  landmarksShown,
}: {
  signedIn: boolean;
  landmarkOpen: boolean;
  landmarksShown: boolean;
}): string | null {
  return signedIn && !landmarkOpen && landmarksShown ? copy.phrase.lead : null;
}

/**
 * The chosen district's title as given (O-21), for example `city`. When the map shows none of its landmarks, the
 * dropdown row's words follow (R-8, R-9, features/filters/emptyDistrict.ts): `city · No landmarks yet` with no /points
 * row of it, `city · None on the map` when all of them are under `Outside the map`. Left out with `hood` absent, while
 * /districts loads, or when the title is null; while /points or the manifest loads (`placement` undefined), the
 * title alone.
 */
export function neighbourhoodPart(
  hood: Id | undefined,
  districts: readonly District[] | undefined,
  placement: LandmarkPlacement | undefined,
): string | null {
  if (hood === undefined) return null;
  const title = districts?.find((district) => district.id === hood)?.title;
  if (title === undefined || title === null) return null;
  if (placement === undefined) return title;

  const inHood = ({ districtId }: { districtId: Id }) => districtId === hood;
  const empty = emptyDistrictWords(
    placement.onMap.filter(inHood).length,
    placement.outside.filter(inHood).length,
  );
  return empty === null ? title : copy.phrase.neighbourhoodEmpty(title, empty);
}

/**
 * The models in `llm`, `A and B` (t:873), each as its label (O-3: `Unknown model` for an id /llms lacks). Left out
 * with `llm` absent, since all models cannot be named honestly city-wide on 1.6.0 (№3, №17), and until /llms loads.
 */
export function modelsPart(
  llm: readonly Id[],
  models: readonly Model[] | undefined,
): string | null {
  if (llm.length === 0 || models === undefined) return null;
  return copy.phrase.models(llm.map((id) => modelLabel(models, id)));
}

/** 'last 30 days (19 Oct–17 Nov 2026)'; one day: 'last 1 day (17 Nov 2026)' (t:1759, t:282). */
export function periodPart({ days, from, to }: ResolvedPeriod): string {
  return copy.period.phrase(days, formatRange(from, to));
}

// ---------------------------------------------------------------- loading (t:280, O-28)

export interface LoadingSignals {
  /** A request of the selected landmark's chain is in flight. */
  chainLoading: boolean;
  /** The chain has been loading for 8 s. */
  chainOverdue: boolean;
  /** /points has been loading for 8 s. */
  pointsOverdue: boolean;
}

/**
 * `Loading answers…` while the chain loads, `Still loading…` after 8 s (t:280). For /points there are no TZ words,
 * so it stays silent for 8 s and then says `Still loading…` (O-28). null = nothing is loading.
 */
export function loadingText({
  chainLoading,
  chainOverdue,
  pointsOverdue,
}: LoadingSignals): string | null {
  if (chainLoading) return chainOverdue ? copy.state.stillLoading : copy.state.loadingAnswers;
  return pointsOverdue ? copy.state.stillLoading : null;
}

// ---------------------------------------------------------------- the line

export interface PhraseText {
  /** `{lead} · {neighbourhood} · {models} · {period}`: the part that gives way with an ellipsis. */
  text: string;
  /** Drawn after it, never cut, so the only visible loading signal stays whole; null when nothing loads. */
  loading: string | null;
  /** The whole line, loading included: the `title` for the ellipsis at narrow widths (L1 §2.3). */
  title: string;
}

export function phraseText({
  lead,
  neighbourhood,
  models,
  period,
  loading,
}: PhraseParts): PhraseText {
  const shown = [lead, neighbourhood, models, period].filter((part) => part !== null);
  const text = copy.phrase.line(shown);
  return {
    text,
    loading,
    title: loading === null ? text : copy.phrase.line([...shown, loading]),
  };
}
