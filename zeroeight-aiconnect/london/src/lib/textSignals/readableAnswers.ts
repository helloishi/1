// Which answers the four text-signal features may read (L-2e spec §3, Q-2): the analysed answers of the current
// slice (all answers are in English, also for French questions: backend answer 143, 5 Dec 2026), minus the
// models of the legal rule (lib/sampleRules COMPARE_EXCLUDED_MODELS, judged on /llms). Nothing is read while /llms
// loads, nor if it failed. Each answer comes with its reader's text and the same text with place titles masked.
// Pure, no React.
import type { Answer, Id, Mention } from '../../api/model';
import { maskTerms } from './maskTitles';
import { plainText } from './plainText';

/** An answer with the places it named (the drawer's AnalysedAnswer). */
export interface AnalysedAnswer {
  answer: Answer;
  mentions: readonly Mention[];
}

/** Which models may be read: features/models/modelComparison, judged on /llms. */
export type ModelRule =
  { kind: 'wait' } | { kind: 'none' } | { kind: 'rule'; comparable: (modelId: Id) => boolean };

/** One answer a text signal reads. */
export interface TextAnswer extends AnalysedAnswer {
  /** The answer as a reader sees it (plainText of the adapted Markdown). */
  plain: string;
  /** `plain` with every place title of its mentions and the access marker turned into spaces. */
  masked: string;
}

export type Readable =
  | { kind: 'wait' }
  | { kind: 'noModels' }
  | {
      kind: 'ready';
      answers: TextAnswer[];
      /** The models left out by the legal rule that have answers here. */
      leftOutModels: Id[];
      /** How many answers those models gave here. */
      leftOutAnswers: number;
    };

export interface ReadableInput {
  analysed: readonly AnalysedAnswer[];
  /** modelComparison(/llms): `wait` while it loads, `none` after it failed. */
  rule: ModelRule;
  /** copy.answer.accessRemoved. */
  marker: string;
}

export function readableAnswers({ analysed, rule, marker }: ReadableInput): Readable {
  const comparison = rule;
  if (comparison.kind === 'wait') return { kind: 'wait' };
  if (comparison.kind === 'none') return { kind: 'noModels' };

  const answers: TextAnswer[] = [];
  const leftOut = new Set<Id>();
  let leftOutAnswers = 0;
  for (const item of analysed) {
    if (item.answer.text.kind !== 'shown') continue;
    if (!comparison.comparable(item.answer.modelId)) {
      leftOut.add(item.answer.modelId);
      leftOutAnswers += 1;
      continue;
    }
    answers.push(toTextAnswer(item, marker));
  }
  return {
    kind: 'ready',
    answers,
    leftOutModels: [...leftOut].sort((a, b) => a - b),
    leftOutAnswers,
  };
}

export function toTextAnswer(item: AnalysedAnswer, marker: string): TextAnswer {
  const markdown = item.answer.text.kind === 'shown' ? item.answer.text.markdown : '';
  const plain = plainText(markdown);
  const titles = item.mentions.map((mention) => mention.place.title);
  return { ...item, plain, masked: maskTerms(plain, [...titles, marker]) };
}
