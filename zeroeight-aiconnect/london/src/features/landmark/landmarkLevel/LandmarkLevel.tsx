// The landmark level of the drawer (t:453-464; spec §2.2): the header; then either `We haven't asked AI about … yet.`
// (or, asked only about access, the line that says those answers are not shown, L-2d §4) with the nearest landmarks
// with questions (t:467; L-2 §2.10), or the tabs, the notices (answer not found; the
// yellow failed-answer lines only while the service panel is off, L-2c §4.2) and one scroll area: the open tab, then
// `What this map can't tell you` beside `How we count` (L-2c §4.7). Counts follow the chain.
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import type { Id } from '../../../api/model';
import { useAskedOnlyAboutAccess } from '../../../api/queries/questions';
import { SERVICE_PANEL_ENABLED } from '../../../config';
import { copy } from '../../../copy/en';
import { useAnnounceNew } from '../../../hooks/useAnnounceNew';
import { useLandmarkPlacement } from '../../../map/useLandmarkPlacement';
import { isOpenedByLink } from '../../../state/urlState';
import { MethodologyLink } from '../../methodology/MethodologyLink';
import { useRefocusAfterChange } from '../focus/useRefocusAfterChange';
import { removeQuestions } from '../state/drawerActions';
import { tabCounts, visibleTab, type DrawerTab } from '../model/drawerTabs';
import { landmarkHeaderText } from '../model/labels';
import type { LandmarkView } from '../state/useLandmarkView';
import { CantTell } from './CantTell';
import { DrawerHeader } from './DrawerHeader';
import { FailedAnswers } from './FailedAnswers';
import { NearestWithQuestions } from './NearestWithQuestions';
import { Notice } from './Notice';
import { TabPanel } from './TabPanel';
import { Tabs } from './Tabs';
import styles from './LandmarkLevel.module.css';

export interface LandmarkLevelProps {
  landmarkId: Id;
  view: LandmarkView;
  /** Show `This answer isn't available.` (spec §3). */
  answerNotFound: boolean;
  /** The drawer's heading slot: this level's title. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Focus was in the drawer: take it back if a change in the drawer lost it. */
  restoreFocus: boolean;
}

export function LandmarkLevel({
  landmarkId,
  view,
  answerNotFound,
  headingRef,
  restoreFocus,
}: LandmarkLevelProps) {
  const idPrefix = useId();
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const text = landmarkHeaderText(view, useAskedOnlyAboutAccess(landmarkId));
  const tab = visibleTab(view.urlState.tab);
  // L-2h: a point with a position outside the map (Paris): its places cannot be placed on the London map.
  const outside = useLandmarkPlacement()?.outside;
  const far =
    view.landmark?.position != null && (outside?.some(({ id }) => id === landmarkId) ?? false);
  // L-2i §A: the questions in `q` that are this landmark's (the URL check drops the others).
  const picked = view.urlState.q.filter((id) => view.allGeoQuestions?.some((q) => q.id === id));
  // Not again when a filter change only refetches the places: the line is the same, its count unfiltered (L1 §5.5.4).
  useAnnounceNew(text.announcement);
  useRefocusAfterChange(panel, restoreFocus);

  // A newly opened tab starts at its top, not at the previous tab's scroll position.
  useEffect(() => {
    scrollElement?.scrollTo(0, 0);
  }, [scrollElement, tab]);

  const header = (
    <DrawerHeader
      headingRef={headingRef}
      title={text.title}
      meta={text.meta}
      askedOn={text.askedOn}
      oneDay={text.oneDay}
      showBackToMap={isOpenedByLink(landmarkId)}
      restoreFocus={restoreFocus}
    />
  );

  if (view.emptyState?.kind === 'notAsked') {
    return (
      <div className={styles.level}>
        {header}
        {text.notAsked !== undefined && <p className={styles.notAsked}>{text.notAsked}</p>}
        <NearestWithQuestions landmarkId={landmarkId} />
      </div>
    );
  }

  const tabId = (shown: DrawerTab) => `${idPrefix}-tab-${shown}`;
  const panelId = `${idPrefix}-panel`;
  return (
    <div className={styles.level}>
      {header}
      <Tabs selected={tab} counts={tabCounts(view)} tabId={tabId} panelId={panelId} />
      <div className={styles.notices}>
        {picked.length > 0 && (
          <p className={styles.questionBar}>
            <span>{copy.questions.showing(picked.length)}</span>
            <span aria-hidden="true">{copy.separator}</span>
            <button type="button" className={styles.showAll} onClick={removeQuestions}>
              {copy.questions.showAll}
            </button>
          </p>
        )}
        {answerNotFound && <Notice>{copy.answer.notFound}</Notice>}
        {far && (
          <p className={styles.far}>
            {copy.outside.farNote(view.landmark?.title ?? copy.landmark.untitled)}
          </p>
        )}
        {/* With the panel on, the detail lives there and the counts say `· {k} empty answers left out` (L2c-2). */}
        {!SERVICE_PANEL_ENABLED && <FailedAnswers failures={view.failures} models={view.models} />}
      </div>
      <div ref={setScrollElement} className={styles.scroll}>
        <div
          ref={panel}
          role="tabpanel"
          id={panelId}
          aria-labelledby={tabId(tab)}
          tabIndex={-1}
          className={styles.panel}
        >
          <TabPanel tab={tab} view={view} scrollElement={scrollElement} />
        </div>
        <div className={styles.footer}>
          <CantTell />
          <MethodologyLink className={styles.howWeCount} />
        </div>
      </div>
    </div>
  );
}
