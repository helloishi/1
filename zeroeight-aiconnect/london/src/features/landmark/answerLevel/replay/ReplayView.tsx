// Answer Replay (L-2e spec §4.1, I30; TZ t:1513 overridden by the owner, §11): the answer types again in its own
// AIQuote, no bubble, no avatar, and each named place lights with the AI's number as the typing reaches it, while the
// place list below ticks. Text and places are the cached, adapted answer and its mentions: no request. The animated
// copy is hidden from screen readers; the full text stays in the DOM for them. Escape or `Close replay` stops it.
import { useEffect, useMemo, useRef } from 'react';
import type { Answer, AnswerMentions, Model } from '../../../../api/model';
import type { QueryView } from '../../../../api/queries';
import { copy } from '../../../../copy/en';
import { useAnnounce } from '../../../../hooks/useAnnounce';
import { useEscapeLayer } from '../../../../hooks/useEscapeLayer';
import { formatDate } from '../../../../lib/dates';
import { mentionsToMark } from '../../../../lib/highlight';
import { rehypeReplayCut, type ReplayCutOptions } from '../../../../lib/replayText';
import { AIQuote } from '../../../../ui/AIQuote';
import { Button } from '../../../../ui/Button';
import { Markdown } from '../../../../ui/Markdown';
import { Separator } from '../../../../ui/Separator';
import { modelLabel } from '../../model/labels';
import type { ReplayMarks } from './replayMarks';
import { useReplay } from './useReplay';
import styles from './ReplayView.module.css';

export interface ReplayViewProps {
  answer: Answer;
  models: readonly Model[] | undefined;
  mentions: QueryView<AnswerMentions>;
  onRestart: () => void;
  onClose: () => void;
  /** Tells the place list what has lit. */
  onMarks: (marks: ReplayMarks) => void;
}

const NO_ORDINALS: ReadonlySet<number> = new Set();

export function ReplayView({
  answer,
  models,
  mentions,
  onRestart,
  onClose,
  onMarks,
}: ReplayViewProps) {
  const full = useRef<HTMLDivElement>(null);
  const marks = mentionsToMark(mentions.data);
  const markdown = answer.text.kind === 'shown' ? answer.text.markdown : '';
  const measureKey = marks?.map((m) => m.id).join(',') ?? '';
  const { layout, k, done, finish } = useReplay(full, measureKey);
  useEscapeLayer('replay', true, onClose);

  // The badge is the AI's own list number (Mention.position); a place named outside its list gets none. Our ordinal
  // only orders the marks.
  const badges = useMemo(
    () =>
      new Map(
        (marks ?? []).flatMap((mention) =>
          mention.position === null ? [] : [[mention.ordinal, mention.position] as const],
        ),
      ),
    [marks],
  );
  const placeOf = useMemo(
    () => new Map((marks ?? []).map((mention) => [mention.ordinal, mention.place.key])),
    [marks],
  );
  const cut = useMemo(
    (): [typeof rehypeReplayCut, ReplayCutOptions] => [
      rehypeReplayCut,
      { visible: k, badges, caret: !done },
    ],
    [k, badges, done],
  );

  const ordinals = useMemo(() => (marks ?? []).map((m) => m.ordinal), [marks]);
  const lit = useMemo(
    () =>
      new Set(
        ordinals.filter((o) => {
          const at = layout?.litAt.get(o);
          return at !== undefined && at <= k;
        }),
      ),
    [ordinals, layout, k],
  );
  const notShown = useMemo(
    () =>
      done && layout !== undefined
        ? new Set(ordinals.filter((o) => !layout.litAt.has(o)))
        : NO_ORDINALS,
    [done, layout, ordinals],
  );
  // The sets are rebuilt every step; their keys say when they really changed, so the list re-renders only then.
  const litKey = [...lit].join(',');
  const notShownKey = [...notShown].join(',');
  const replayMarks = useMemo(
    () => ({ lit: ordinalSet(litKey), notShown: ordinalSet(notShownKey) }),
    [litKey, notShownKey],
  );
  useEffect(() => {
    onMarks(replayMarks);
  }, [replayMarks, onMarks]);

  // Places, not mentions: a place the AI named twice in one answer counts once (as in the Places tab).
  const named = new Set([...lit, ...notShown].map((ordinal) => placeOf.get(ordinal))).size;
  const unnumbered = (marks ?? []).some((mention) => mention.position === null);
  useAnnounce(copy.replay.started);
  useAnnounce(done ? copy.replay.finished(named) : undefined);

  const analysed = mentions.data?.kind === 'mentions';
  const counted = analysed && ordinals.length > 0;

  return (
    <section className={styles.replay}>
      {counted && (
        <p className={styles.counter} aria-hidden="true">
          {copy.replay.counter(named)}
        </p>
      )}
      <AIQuote>
        <div aria-hidden="true" className={styles.typed}>
          <Markdown markdown={markdown} mentions={marks} extraRehype={cut} />
        </div>
      </AIQuote>
      <div ref={full} className={styles.full}>
        <Markdown markdown={markdown} mentions={marks} />
      </div>
      <div className={styles.actions}>
        {done ? (
          <>
            <Button variant="text" onClick={onRestart}>
              {copy.replay.again}
            </Button>
            <Separator />
            <Button variant="text" onClick={onClose}>
              {copy.replay.close}
            </Button>
          </>
        ) : (
          <Button variant="text" onClick={finish}>
            {copy.replay.showWhole}
          </Button>
        )}
      </div>
      {done && (
        <div className={styles.end}>
          {mentions.data?.kind === 'notAnalysed' && <p>{copy.replay.notAnalysed}</p>}
          {analysed && ordinals.length === 0 && <p>{copy.replay.noPlaces}</p>}
          <p>
            {copy.replay.end(formatDate(answer.londonDate), modelLabel(models, answer.modelId))}
            {counted && ` ${unnumbered ? copy.replay.orderSome : copy.replay.order}`}
          </p>
          <p>{copy.signals.noSources}</p>
        </div>
      )}
    </section>
  );
}

function ordinalSet(key: string): ReadonlySet<number> {
  return key === '' ? NO_ORDINALS : new Set(key.split(',').map(Number));
}
