// AI magnets' reader (L-2e spec §4.13, Q-6): only after the button, one request at a time (it holds one of the four
// queue slots, so the drawer stays quick), through the same cache keys, endpoints and adapter as the drawer
// (responsesQueryOptions, analyticsQueryOptions), never a fetch of its own. Per landmark: /responses for each of its
// questions, then /analytics_data for its most recent counted answers in the period, at most
// MAGNET_ANSWERS_PER_LANDMARK. Stops at MAGNET_MAX_REQUESTS, on Stop, or on a failed request, and says which. A lazy
// module, loaded by the button; the result goes to the in-memory magnetStore.
import type { QueryClient } from '@tanstack/react-query';
import type { Answer } from '../../api/model';
import { analyticsQueryOptions, responsesQueryOptions } from '../../api/queries';
import { MAGNET_ANSWERS_PER_LANDMARK, MAGNET_MAX_REQUESTS } from '../../config';
import { copy } from '../../copy/en';
import { announce } from '../../lib/announcer';
import { isInWindow } from '../../lib/dates';
import { chainTitle } from '../../lib/placeNames';
import { magnetStore, type MagnetEnd } from './magnetStore';
import type { LandmarkRead, MagnetPlan, MagnetWindow } from './model/magnets';

/** Thrown when the next request would pass the cap. */
class CapReached extends Error {}

let current: AbortController | undefined;

export function startMagnetRead(
  queryClient: QueryClient,
  plan: readonly MagnetPlan[],
  window: MagnetWindow,
  period: string,
): void {
  current?.abort();
  const controller = new AbortController();
  current = controller;
  void read(queryClient, plan, window, period, controller.signal);
}

export function stopMagnetRead(): void {
  current?.abort();
}

async function read(
  queryClient: QueryClient,
  plan: readonly MagnetPlan[],
  window: MagnetWindow,
  period: string,
  signal: AbortSignal,
): Promise<void> {
  const reads: LandmarkRead[] = [];
  /** A call, so the check is read again after every await. */
  const stopped = (): boolean => signal.aborted;
  let answersRead = 0;
  let requests = 0;
  const publish = (end: MagnetEnd | undefined): void => {
    const progress = {
      total: plan.length,
      read: reads.length,
      answers: answersRead,
      reads: [...reads],
      period,
    };
    magnetStore.set(
      end === undefined ? { kind: 'running', ...progress } : { kind: 'finished', end, ...progress },
    );
  };

  /** A cached answer costs nothing; every real request counts towards the cap. */
  const fetchOne = async <T>(queryKey: readonly unknown[], fetch: () => Promise<T>): Promise<T> => {
    const cached = queryClient.getQueryData<T>(queryKey);
    if (cached !== undefined) return cached;
    if (requests >= MAGNET_MAX_REQUESTS) throw new CapReached();
    requests += 1;
    return fetch();
  };

  publish(undefined);
  try {
    for (const landmark of plan) {
      if (stopped()) {
        publish('stopped');
        return;
      }
      const answers: Answer[] = [];
      for (const questionId of landmark.questionIds) {
        const options = responsesQueryOptions(questionId);
        const responses = await fetchOne(options.queryKey, () => queryClient.query(options));
        answers.push(...responses.answers.filter((a) => isInWindow(a.londonDate, window)));
      }
      const recent = answers
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
        .slice(0, MAGNET_ANSWERS_PER_LANDMARK);

      const places = new Map<string, { title: string; named: number }>();
      let analysed = 0;
      for (const answer of recent) {
        if (stopped()) break;
        const options = analyticsQueryOptions(answer.id);
        const result = await fetchOne(options.queryKey, () => queryClient.query(options));
        if (result.kind !== 'mentions') continue;
        analysed += 1;
        for (const key of new Set(result.mentions.map(({ place }) => place.key))) {
          const title =
            chainTitle(key) ??
            result.mentions.find(({ place }) => place.key === key)?.place.title ??
            '';
          const row = places.get(key);
          if (row === undefined) places.set(key, { title, named: 1 });
          else row.named += 1;
        }
      }
      if (stopped()) {
        publish('stopped');
        return;
      }
      reads.push({ landmarkId: landmark.landmarkId, title: landmark.title, analysed, places });
      answersRead += analysed;
      publish(undefined);
      announce(copy.magnets.progress(reads.length, plan.length, answersRead));
    }
    publish('done');
  } catch (error) {
    publish(error instanceof CapReached ? 'capped' : 'failed');
  }
}
