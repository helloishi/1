// Which landmarks AI magnets reads (L-2e spec §4.13): our landmarks that are not business points and have at least one
// active geo question in the cached /questions (access questions already taken out, api/queries/questions.ts);
// paused questions are skipped and counted. In /points order. Pure.
import type { Landmark, Question } from '../../../api/model';
import type { MagnetPlan } from './magnets';

export interface MagnetPlanSummary {
  landmarks: MagnetPlan[];
  /** Active questions to read, one /responses request each. */
  questions: number;
  /** Paused questions of those landmarks, not read. */
  inactive: number;
}

/** undefined while /points or /questions loads. */
export function magnetPlan(
  landmarks: readonly Landmark[] | undefined,
  questions: readonly Question[] | undefined,
): MagnetPlanSummary | undefined {
  if (landmarks === undefined || questions === undefined) return undefined;
  const plans: MagnetPlan[] = [];
  let count = 0;
  let inactive = 0;
  for (const landmark of landmarks) {
    if (landmark.isBusinessPoint) continue;
    const own = questions.filter((question) => question.landmarkId === landmark.id);
    const active = own.filter((question) => question.active);
    if (active.length === 0) continue;
    inactive += own.length - active.length;
    count += active.length;
    plans.push({
      landmarkId: landmark.id,
      title: landmark.title ?? '',
      questionIds: active.map((question) => question.id).sort((a, b) => a - b),
    });
  }
  return { landmarks: plans, questions: count, inactive };
}
