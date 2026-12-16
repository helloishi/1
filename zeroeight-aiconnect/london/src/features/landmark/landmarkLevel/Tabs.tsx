// `Places {n} · Questions {n} · Answers {n}` (t:459): the WAI-ARIA tabs pattern, one tab stop, arrow keys, Home and
// End move and select. The URL's `tab` decides which is open and selecting writes it (replace, spec §4.4). A count
// shows only once it is final. If the tabs do not fit, the row scrolls sideways.
import { useRef, type KeyboardEvent } from 'react';
import { copy } from '../../../copy/en';
import { cx } from '../../../lib/cx';
import { setTab } from '../../../state/urlActions';
import { DRAWER_TABS, type DrawerTab } from '../model/drawerTabs';
import styles from './Tabs.module.css';

export interface TabsProps {
  selected: DrawerTab;
  /** undefined = not final yet: the tab shows its name only. */
  counts: Readonly<Record<DrawerTab, number | undefined>>;
  /** The ids of each tab and of the one panel they control. */
  tabId: (tab: DrawerTab) => string;
  panelId: string;
}

const LABELS: Record<DrawerTab, string> = {
  places: copy.tabs.places,
  questions: copy.tabs.questions,
  answers: copy.tabs.answers,
  words: copy.tabs.words,
};

/** How each key moves the selection: by one, or to the first or last tab. */
const MOVES: Partial<Record<string, (index: number) => number>> = {
  ArrowRight: (index) => index + 1,
  ArrowLeft: (index) => index - 1,
  Home: () => 0,
  End: () => DRAWER_TABS.length - 1,
};

export function Tabs({ selected, counts, tabId, panelId }: TabsProps) {
  const buttons = useRef(new Map<DrawerTab, HTMLButtonElement>());

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const move = MOVES[event.key];
    if (move === undefined) return;
    event.preventDefault();
    // `at` counts a negative index from the end, so Left on the first tab wraps to the last.
    const next = DRAWER_TABS.at(move(index) % DRAWER_TABS.length);
    if (next === undefined) return;
    setTab(next);
    buttons.current.get(next)?.focus();
  }

  return (
    <div role="tablist" className={styles.tabList}>
      {DRAWER_TABS.map((tab, index) => {
        const count = counts[tab];
        const isSelected = tab === selected;
        return (
          <button
            key={tab}
            ref={(element) => {
              if (element === null) buttons.current.delete(tab);
              else buttons.current.set(tab, element);
            }}
            id={tabId(tab)}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={panelId}
            tabIndex={isSelected ? 0 : -1}
            className={cx(styles.tab, isSelected && styles.selected)}
            onClick={() => {
              setTab(tab);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
          >
            {count === undefined ? LABELS[tab] : copy.tabs.withCount(LABELS[tab], count)}
          </button>
        );
      })}
    </div>
  );
}
