// The body of the open tab: Places, Questions, Answers or Words (L-2e §4.2, a lazy chunk). Places, Answers and Words
// start with the `Question` dropdown,
// mounted once above the body so it keeps its element and focus while the body changes (L-2 spec §2.2); an empty slice
// makes their body only the empty state. Questions puts that state above its list, so `Questions {n}` lists n (§3).
import { lazy, Suspense, type ReactNode } from 'react';
import { SERVICE_PANEL_ENABLED } from '../../../config';
import { copy } from '../../../copy/en';
import { AnswersTab } from '../answersTab/AnswersTab';
import { EmptyTabBody } from '../emptyStates/EmptyTabBody';
import type { DrawerTab } from '../model/drawerTabs';
import { countByQuestion } from '../model/slice';
import { PlacesTab } from '../placesTab/PlacesTab';
import { QuestionPicker } from '../questionPicker/QuestionPicker';
import { showQuestionPicker } from '../questionPicker/questionOptions';
import { QuestionsTab } from '../questionsTab/QuestionsTab';
import type { LandmarkView } from '../state/useLandmarkView';
import { TabSection } from './TabSection';

/** L-2h: the `Language` and `Time of day` chips, their own chunk (the app JS budget, README "L-2h as built"). */
const QuestionFacets = lazy(async () => ({
  default: (await import('./QuestionFacets')).QuestionFacets,
}));

/** The Words tab (L-2e §4.2): its own chunk. */
const WordsTab = lazy(async () => ({
  default: (await import('../wordsTab/WordsTab')).WordsTab,
}));

export interface TabPanelProps {
  tab: DrawerTab;
  view: LandmarkView;
  /** The drawer's scroll area, for the virtualised Answers feed. */
  scrollElement: HTMLElement | null;
}

/** The full name of each tab, its heading (t:459, t:1410). */
const HEADINGS: Record<DrawerTab, string> = {
  places: copy.places.heading,
  questions: copy.questions.heading,
  answers: copy.answers.heading,
  words: copy.tabs.words,
};

export function TabPanel({ tab, view, scrollElement }: TabPanelProps) {
  const emptyBody = emptyTabBody(view);

  if (tab === 'questions') {
    return (
      <>
        {questionFacets(view)}
        <QuestionsTab
          questions={view.geoQuestions}
          selected={view.urlState.q}
          counts={
            view.complete ? countByQuestion(view.answers.inPeriod, view.filters.llm) : undefined
          }
          emptyMessage={emptyBody}
        />
      </>
    );
  }

  // The picker's slot comes first and never changes type, so React keeps it mounted when the body below swaps
  // (table, skeleton rows, empty intersection) and when Places and Answers swap.
  return (
    <>
      {questionFacets(view)}
      {questionPicker(view)}
      {emptyBody === undefined ? (
        tabBody(tab, view, scrollElement)
      ) : (
        <TabSection heading={HEADINGS[tab]}>{emptyBody}</TabSection>
      )}
    </>
  );
}

/** No answers in the period, or an empty filter intersection; undefined when the slice has answers or is loading. */
function emptyTabBody(view: LandmarkView): ReactNode {
  const { emptyState } = view;
  if (emptyState === undefined || emptyState.kind === 'notAsked') return undefined;
  return (
    <EmptyTabBody
      state={emptyState}
      filters={view.filters}
      days={view.days}
      models={view.models}
      geoQuestions={view.geoQuestions}
    />
  );
}

/** L-2h: the `Language` and `Time of day` chips, once the chain is complete; null before (and with no questions). */
function questionFacets(view: LandmarkView): ReactNode {
  const questions = view.allGeoQuestions;
  if (!view.complete || questions === undefined || questions.length === 0) return null;
  return (
    <Suspense fallback={null}>
      <QuestionFacets
        questions={questions}
        inPeriod={view.inPeriodAnyQuestion}
        filters={view.filters}
        scope={view.scope}
      />
    </Suspense>
  );
}

/** The `Question` dropdown, or null where it is hidden (questionOptions.showQuestionPicker). */
function questionPicker(view: LandmarkView): ReactNode {
  const { geoQuestions } = view;
  const shown = showQuestionPicker({
    complete: view.complete,
    geoQuestionCount: geoQuestions?.length ?? 0,
    q: view.urlState.q,
    emptyState: view.emptyState,
  });
  if (!shown || geoQuestions === undefined) return null;
  return (
    <QuestionPicker
      geoQuestions={geoQuestions}
      inPeriod={view.answers.inPeriod}
      filters={view.filters}
      q={view.urlState.q}
    />
  );
}

function tabBody(
  tab: Exclude<DrawerTab, 'questions'>,
  view: LandmarkView,
  scrollElement: HTMLElement | null,
): ReactNode {
  const emptyLeftOut = SERVICE_PANEL_ENABLED ? emptyAnswersInFilters(view) : 0;
  if (tab === 'words') {
    return (
      <Suspense fallback={null}>
        <WordsTab
          landmarkId={view.landmarkId}
          models={view.models}
          atLinks={view.urlState.tab === 'sources'}
        />
      </Suspense>
    );
  }
  if (tab === 'places') {
    return (
      <PlacesTab
        places={view.places}
        sort={view.urlState.sort}
        q={view.urlState.q}
        llm={view.urlState.llm}
        models={view.models}
        geoQuestions={view.geoQuestions}
        inPeriod={view.answers.inPeriod}
        all={view.answers.all}
        to={view.filters.window.to}
        emptyLeftOut={emptyLeftOut}
      />
    );
  }
  return (
    <AnswersTab
      answers={view.answers}
      filters={view.filters}
      complete={view.complete}
      geoQuestions={view.geoQuestions}
      models={view.models}
      mentionsByAnswer={view.mentions.byAnswer}
      scrollElement={scrollElement}
      emptyLeftOut={emptyLeftOut}
    />
  );
}

/** Empty answers in the period, `llm` and `q` filters, over every model: the caption clause (L-2c §4.2, L2c-2). */
function emptyAnswersInFilters(view: LandmarkView): number {
  return view.failures.reduce((sum, { failed }) => sum + failed, 0);
}
