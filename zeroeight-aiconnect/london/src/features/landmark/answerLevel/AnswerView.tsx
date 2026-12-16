// The answer level (t:499-505, t:1883; spec §2.2), in the TZ order: the question, the answer in full with its named
// places marked (the one in `m` active and scrolled to), the service line, `Exact request` open, and `Places AI
// named`. findings[] are never shown (t:484, t:747). Placeholders while the chain that holds the answer loads.
import { lazy, Suspense, useCallback, useRef, useState, type RefObject } from 'react';
import type { Answer, Id, Landmark, Model } from '../../../api/model';
import { useMentionsOf } from '../../../api/queries';
import { mentionsToMark } from '../../../lib/highlight';
import { AIQuote } from '../../../ui/AIQuote';
import { LoadingText } from '../../../ui/LoadingText';
import { SeparatedText } from '../../../ui/SeparatedText';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import { useFocusWhenLost } from '../focus/useFocusWhenLost';
import { serviceLine } from '../model/labels';
import { AnswerHeader } from './AnswerHeader';
import { AnswerText } from './AnswerText';
import { ExactRequest } from './ExactRequest';
import { NamedPlaces } from './NamedPlaces';
import { ReplayButton } from './replay/ReplayButton';
import type { ReplayMarks } from './replay/replayMarks';
import { useScrollToMark } from './useScrollToMark';
import styles from './AnswerView.module.css';

export interface AnswerViewProps {
  landmarkId: Id;
  landmark: Landmark | undefined;
  /** undefined while the chain that holds it is still loading. */
  answer: Answer | undefined;
  /** undefined while /questions loads. */
  questionText: string | undefined;
  models: readonly Model[] | undefined;
  /** The URL's `m`. */
  activeOrdinal: number | undefined;
  /** The drawer's heading slot: this level's question. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Focus was in the drawer: the question heading takes it if the level change lost it. */
  restoreFocus: boolean;
}

const SKELETON_ROWS = 6;

/** Answer Replay (L-2e §4.1): its own chunk, loaded on the first press. */
const ReplayView = lazy(async () => ({
  default: (await import('./replay/ReplayView')).ReplayView,
}));

/** Which answer a replay runs for, and its run number (a new run remounts it). */
interface ReplayRun {
  answerId: Id;
  run: number;
}

export function AnswerView({
  landmarkId,
  landmark,
  answer,
  questionText,
  models,
  activeOrdinal,
  headingRef,
  restoreFocus,
}: AnswerViewProps) {
  const mentions = useMentionsOf(answer?.id);
  const text = useRef<HTMLDivElement>(null);
  useFocusWhenLost(headingRef, restoreFocus);
  useScrollToMark(text, activeOrdinal, mentions.data);

  // A replay belongs to the answer it started on: opening another answer leaves it behind.
  const [replay, setReplay] = useState<ReplayRun>();
  const [replayMarks, setReplayMarks] = useState<ReplayMarks>();
  const replaying = replay !== undefined && replay.answerId === answer?.id;
  const startReplay = (): void => {
    if (answer === undefined) return;
    setReplayMarks(undefined);
    setReplay({ answerId: answer.id, run: (replay?.run ?? 0) + 1 });
  };
  const closeReplay = useCallback(() => {
    setReplay(undefined);
    setReplayMarks(undefined);
  }, []);
  const canReplay = answer?.text.kind === 'shown' && answer.text.markdown.trim() !== '';

  return (
    <div className={styles.level}>
      <AnswerHeader landmarkId={landmarkId} landmark={landmark} />
      <div className={styles.scroll}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.question} dir="auto">
          {questionText ?? <LoadingText />}
        </h2>
        {answer === undefined ? (
          <SkeletonRows rows={SKELETON_ROWS} />
        ) : (
          <>
            {replaying ? (
              <Suspense fallback={<SkeletonRows rows={SKELETON_ROWS} />}>
                <ReplayView
                  key={replay.run}
                  answer={answer}
                  models={models}
                  mentions={mentions}
                  onRestart={startReplay}
                  onClose={closeReplay}
                  onMarks={setReplayMarks}
                />
              </Suspense>
            ) : (
              <div ref={text}>
                <AIQuote>
                  <AnswerText
                    answer={answer}
                    models={models}
                    mentions={mentionsToMark(mentions.data)}
                    activeOrdinal={activeOrdinal}
                  />
                </AIQuote>
              </div>
            )}
            <div className={styles.serviceRow}>
              <p className={styles.serviceLine}>
                <SeparatedText text={serviceLine(answer, models)} />
              </p>
              {canReplay && !replaying && <ReplayButton onStart={startReplay} />}
            </div>
            <ExactRequest answer={answer} />
            <NamedPlaces
              mentions={mentions}
              activeOrdinal={activeOrdinal}
              replay={replaying ? replayMarks : undefined}
            />
          </>
        )}
      </div>
    </div>
  );
}
