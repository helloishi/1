// The drawer's content for the selected landmark (t:453-505; spec §2.2): the answer level when the URL's `answer` is
// one of the landmark's counted answers (or may still be, while the chain loads), else the landmark level. Escape
// goes up one level (spec §4.4); focus moves in on opening and back out on closing (§6.8). The public build shows
// `Couldn't load` with `Retry` in place of either level when what it needs failed (DrawerLoadError).
import { useRef } from 'react';
import type { Id } from '../../api/model';
import { useDrawerFailures } from '../../api/queries';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { useFocusFallback } from '../../hooks/useFocusFallback';
import { goUpOneLevel } from '../../state/urlActions';
import { DrawerLoadError } from './DrawerLoadError';
import { AnswerView } from './answerLevel/AnswerView';
import { useFocusInside } from './focus/useFocusInside';
import { useFocusOnOpen } from './focus/useFocusOnOpen';
import { LandmarkLevel } from './landmarkLevel/LandmarkLevel';
import { useAnswerNotFound } from './state/useAnswerNotFound';
import { useDrawerUrlChecks } from './state/useDrawerUrlChecks';
import { useLandmarkView } from './state/useLandmarkView';
import styles from './LandmarkDrawer.module.css';

export interface LandmarkDrawerProps {
  /** The open landmark (state/useOpenLandmark). */
  landmarkId: Id;
}

export function LandmarkDrawer({ landmarkId }: LandmarkDrawerProps) {
  const view = useLandmarkView(landmarkId);
  const { urlState, openAnswer, answerMissing } = view;
  const { focusInside, handlers } = useFocusInside();
  const drawer = useRef<HTMLDivElement>(null);
  // The level's h2, whichever level is showing: the answer's question or the landmark's title.
  const heading = useRef<HTMLHeadingElement>(null);
  useFocusOnOpen(drawer, heading, landmarkId);
  // Where focus goes when the tour card closes while a drawer is open (L-2c §4.3).
  useFocusFallback('drawerHeading', heading);
  useDrawerUrlChecks(view);
  useEscapeLayer('drawer', true, goUpOneLevel);
  const answerNotFound = useAnswerNotFound(landmarkId, answerMissing, openAnswer !== undefined);
  const atAnswerLevel = urlState.answer !== undefined && !answerMissing;
  // Always false in the signed-in build.
  const failures = useDrawerFailures();

  return (
    <div ref={drawer} className={styles.drawer} {...handlers}>
      {failures.hasFailures ? (
        <DrawerLoadError
          landmarkId={landmarkId}
          landmark={view.landmark}
          retry={failures.retry}
          headingRef={heading}
          restoreFocus={focusInside}
        />
      ) : atAnswerLevel ? (
        <AnswerView
          key={urlState.answer}
          landmarkId={landmarkId}
          landmark={view.landmark}
          answer={openAnswer}
          questionText={view.openAnswerQuestion}
          models={view.models}
          activeOrdinal={urlState.m}
          headingRef={heading}
          restoreFocus={focusInside}
        />
      ) : (
        // Keyed by landmark, so expanded rows and the scroll position start fresh with each landmark.
        <LandmarkLevel
          key={landmarkId}
          landmarkId={landmarkId}
          view={view}
          answerNotFound={answerNotFound}
          headingRef={heading}
          restoreFocus={focusInside}
        />
      )}
    </div>
  );
}
