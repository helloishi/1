// The left panel's frame (t:256-264; spec §2.2, §2.3; L-2 spec §2.4, §2.5.2). From 1280 px: a 320 px column that
// scrolls by itself. Below: a 56 px strip whose button opens the panel as a 320 px overlay on its search field, closed
// by ×, Escape (before a drawer level), a choice made in it or focus leaving it. The content belongs to its areas.
import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { PUBLIC_MODE } from '../config';
import { copy } from '../copy/en';
import { CompareLink } from '../features/boroughs/CompareLink';
import { AppliesNote } from '../features/filters/AppliesNote';
import { FiltersHeader } from '../features/filters/FiltersHeader';
import { Neighbourhood } from '../features/filters/Neighbourhood';
import { NeighbourhoodFacts } from '../features/filters/NeighbourhoodFacts';
import { OutsideTheMap } from '../features/filters/OutsideTheMap';
import { Period } from '../features/filters/Period';
import { Search } from '../features/filters/Search';
import { SeenBy } from '../features/filters/SeenBy';
import { UpTo } from '../features/filters/UpTo';
import { Footer } from '../features/intro/Footer';
import { TitleBlock } from '../features/intro/TitleBlock';
import { MagnetsSection } from '../features/magnets/MagnetsSection';
import { useEscapeLayer } from '../hooks/useEscapeLayer';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { cx } from '../lib/cx';
import { choiceIn } from '../state/urlChanges';
import { subscribeUrl } from '../state/urlState';
import { IconButton } from '../ui/IconButton';
import styles from './LeftPanel.module.css';

/** Below this width the panel is a strip with an overlay; the same breakpoint as LeftPanel.module.css. */
const NARROW = '(width < 1280px)';

export function LeftPanel() {
  const narrow = useMediaQuery(NARROW);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const overlayShown = narrow && overlayOpen;
  const panelId = useId();
  const periodNoteId = useId();
  const openButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  function closeOverlay(): void {
    setOverlayOpen(false);
    openButton.current?.focus();
  }

  useEscapeLayer('panelOverlay', overlayShown, closeOverlay);

  // The overlay opens on the search field its button is named after.
  useEffect(() => {
    if (overlayShown) searchInput.current?.focus();
  }, [overlayShown]);

  // A choice made in the overlay closes it, so the map shows what was chosen. A landmark's drawer takes focus
  // (focus/useFocusOnOpen); after a neighbourhood, chosen or cleared, it goes back to the strip, as when the overlay
  // is closed by hand (L-2 spec §2.5.2). Search reaches this through the URL alone.
  useEffect(() => {
    if (!overlayShown) return;
    return subscribeUrl((change) => {
      const choice = choiceIn(change);
      if (choice === undefined) return;
      setOverlayOpen(false);
      if (choice === 'neighbourhood') openButton.current?.focus();
    });
  }, [overlayShown]);

  // Any choice in the Neighbourhood dropdown closes the overlay too, also one that leaves the URL as it was (`Whole
  // London` with `hood` already absent, or the district already chosen), which the URL subscription cannot see.
  function onNeighbourhoodChoice(): void {
    if (overlayShown) closeOverlay();
  }

  // Focus leaving the overlay closes it and stays where it went: the overlay would hide that control, `Display` and
  // the strip's button included (WCAG 2.4.11). No related target: the window lost focus, or a click on plain text.
  // Focus going into a modal dialog opened from the overlay (`How we count` after the Neighbourhood lines) is not
  // leaving it: the dialog covers everything while it is open, and closing it gives focus back to its link here, which
  // must still be shown (below 1280 px the panel is hidden unless the overlay is open).
  function onPanelBlur(event: FocusEvent<HTMLDivElement>): void {
    const next = event.relatedTarget;
    if (next instanceof Element && next.closest('dialog[open]') !== null) return;
    if (overlayShown && next instanceof Node && !event.currentTarget.contains(next)) {
      setOverlayOpen(false);
    }
  }

  return (
    <>
      <div className={styles.strip}>
        <IconButton
          ref={openButton}
          icon="search"
          label={copy.a11y.openPanel}
          aria-expanded={overlayShown}
          aria-controls={panelId}
          onClick={() => {
            setOverlayOpen(true);
          }}
        />
      </div>

      <div
        id={panelId}
        className={cx(styles.panel, overlayShown && styles.overlayOpen)}
        onBlur={onPanelBlur}
      >
        <div className={styles.overlayBar}>
          <IconButton icon="close" label={copy.a11y.close} onClick={closeOverlay} />
        </div>
        <TitleBlock />
        <section className={styles.filters}>
          {/* The public build has no `Seen by` (config PUBLIC_MODE). */}
          {!PUBLIC_MODE && <SeenBy />}
          <FiltersHeader />
          <Search inputRef={searchInput} />
          <div className={styles.periodRow}>
            <Period describedBy={periodNoteId} />
            <UpTo describedBy={periodNoteId} />
          </div>
          <AppliesNote id={periodNoteId} />
          <Neighbourhood onChoice={onNeighbourhoodChoice} />
          <NeighbourhoodFacts />
          <CompareLink />
        </section>
        <MagnetsSection />
        <OutsideTheMap />
        <div className={styles.footer}>
          <Footer />
        </div>
      </div>
    </>
  );
}
