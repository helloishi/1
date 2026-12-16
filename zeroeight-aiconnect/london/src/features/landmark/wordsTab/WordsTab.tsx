// The Words tab (L-2e spec §4.2–§4.4, §4.9; Q-3): four sections over the readable answers of the current slice —
// In AI's words, Hidden gems, Streets AI names here, Links in these answers — each with its own empty state, and once
// above them what was read and what was not (other languages, the models of the legal check). A lazy chunk. Answer
// text and quotes come only after the access adapter (api/mapAdapter.ts), through the drawer's cached queries.
// `tab=sources` (kept since L-1) opens it scrolled to Links.
import { useEffect, useRef } from 'react';
import type { Id, Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import { modelLabel } from '../model/labels';
import { useStreetMatches } from '../../streets/useStreetMatches';
import { AIWords } from './AIWords';
import { AnswerLinks } from './AnswerLinks';
import { HiddenGems } from './HiddenGems';
import { NamedStreets } from './NamedStreets';
import styles from './WordsTab.module.css';

export interface WordsTabProps {
  landmarkId: Id;
  models: readonly Model[] | undefined;
  /** The URL asked for `sources`: open at Links. */
  atLinks: boolean;
}

const SKELETON_ROWS = 6;

export function WordsTab({ landmarkId, models, atLinks }: WordsTabProps) {
  const { readable, names, streets, noneAnalysed } = useStreetMatches(landmarkId);
  const links = useRef<HTMLElement>(null);
  const ready = readable?.kind === 'ready';

  useEffect(() => {
    if (atLinks && ready) links.current?.scrollIntoView({ block: 'start' });
  }, [atLinks, ready]);

  if (readable === undefined) return <SkeletonRows rows={SKELETON_ROWS} />;
  if (readable.kind === 'wait') return <p className={styles.note}>{copy.signals.modelsLoading}</p>;
  if (readable.kind === 'noModels') {
    return <p className={styles.note}>{copy.signals.modelsFailed}</p>;
  }

  const { answers } = readable;
  return (
    <div className={styles.tab}>
      <div className={styles.read}>
        {noneAnalysed && <p>{copy.signals.notAnalysed}</p>}
        <p>{copy.signals.read(answers.length)}</p>
        {readable.leftOutModels.length > 0 && (
          <p>
            {copy.signals.legalCheck(readable.leftOutModels.map((id) => modelLabel(models, id)))}
          </p>
        )}
      </div>
      <AIWords answers={answers} models={models} />
      <HiddenGems answers={answers} models={models} />
      <NamedStreets names={names} streets={streets} read={answers.length} />
      <AnswerLinks ref={links} answers={answers} />
    </div>
  );
}
