// The tour card (L-2c §4.3): `Stop {i} of {n}`, one sentence with live numbers, `Back · Next · Exit`. Each stop opens
// its landmark (useTour); the drawer takes focus as usual, and focus comes back to the card when the card was what
// the user was in, so the tour can be followed by keyboard:
//   - on opening, the card itself takes focus (the tour button that had it is gone) and gets it back after stop 1's
//     drawer took it;
//   - after Back or Next, the pressed button gets it back;
//   - on Exit or Escape with focus in the card, focus goes to the drawer's heading, or to the line above the map when
//     no drawer is open (hooks/useFocusFallback), never to the page.
// Where it stands:
//   - normally in the map's control row, above `Display` (TourSlot);
//   - `docked`, when the visible map is too narrow for it (a phone, or the drawer covering most of the map): fixed at
//     the bottom of the window, above the drawer, which keeps that much room free at its own bottom (--tour-dock-h),
//     so the sentence and the drawer's numbers can be read together (spec §10: the card must fit at 390 px).
// The sentence is announced politely. Escape closes the drawer first, then the card (useEscapeLayer 'tour'). Exit
// leaves the map where it is.
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { useDockRoom } from '../../hooks/useDockRoom';
import { focusFallback } from '../../hooks/useFocusFallback';
import { cx } from '../../lib/cx';
import { Button } from '../../ui/Button';
import { endTour, exhaustTour } from './tourStore';
import { useTour } from './useTour';
import styles from './TourCard.module.css';

export interface TourCardProps {
  /** Fixed at the bottom of the window, above the drawer, instead of in the map's control row. */
  docked: boolean;
  className?: string;
}

/** Where focus goes back to after a stop's drawer took it: the card, or the button pressed last. */
type FocusTarget = 'card' | 'back' | 'next';

export function TourCard({ docked, className }: TourCardProps) {
  const tour = useTour();
  const { view } = tour;
  const card = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  // Kept as a name, not an element: the card is drawn anew when it docks or undocks.
  const returnFocusTo = useRef<FocusTarget | null>(null);

  /** Closes the card; focus in it (or lost to the page) goes to a stable place instead of the page. */
  function exit(): void {
    const focus = document.activeElement;
    const focusInCard = focus === document.body || (card.current?.contains(focus) ?? false);
    endTour();
    if (focusInCard) focusFallback();
  }
  useEscapeLayer('tour', true, exit);

  // Opening: the tour button that had focus has gone, so the card takes it (and gets it back after stop 1 opens).
  useLayoutEffect(() => {
    card.current?.focus({ preventScroll: true });
    returnFocusTo.current = 'card';
  }, []);

  // `Not enough answers yet for a tour.`: the button hides for the rest of the page.
  const notEnough = view.kind === 'notEnough';
  useEffect(() => {
    if (notEnough) exhaustTour();
  }, [notEnough]);

  // After a stop opened its landmark (and the drawer moved focus to its heading), focus returns to the card or the
  // button pressed, when it was there.
  const stopLandmark = tour.stop?.landmarkId;
  useEffect(() => {
    const target = returnFocusTo.current;
    if (stopLandmark === undefined || target === null) return;
    const frame = requestAnimationFrame(() => {
      const element = { card, back: backButton, next: nextButton }[target].current;
      const disabled = element instanceof HTMLButtonElement && element.disabled;
      if (element?.isConnected && !disabled) element.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [stopLandmark]);

  useDockRoom(card, docked);

  const step =
    view.kind === 'stop' || view.kind === 'closing'
      ? copy.tour.stop(view.number, view.total)
      : undefined;
  const text =
    view.kind === 'stop'
      ? view.text
      : view.kind === 'closing'
        ? copy.tour.closing
        : view.kind === 'loading'
          ? copy.tour.loading
          : copy.tour.notEnough;

  const element = (
    <div
      ref={card}
      role="region"
      aria-labelledby={labelId}
      tabIndex={-1}
      className={cx(styles.card, docked && styles.docked, className)}
    >
      <p id={labelId} className={styles.step}>
        {step ?? copy.tour.label}
      </p>
      <p className={styles.text} aria-live="polite">
        {text}
      </p>
      <div className={styles.buttons}>
        {!notEnough && (
          <>
            <Button
              ref={backButton}
              variant="secondary"
              disabled={!tour.canGoBack}
              onClick={() => {
                returnFocusTo.current = 'back';
                tour.back();
              }}
            >
              {copy.tour.back}
            </Button>
            <Button
              ref={nextButton}
              variant="primary"
              disabled={!tour.canGoNext}
              onClick={() => {
                returnFocusTo.current = 'next';
                tour.next();
              }}
            >
              {copy.tour.next}
            </Button>
          </>
        )}
        <Button variant="text" className={styles.exit} onClick={exit}>
          {copy.tour.exit}
        </Button>
      </div>
    </div>
  );

  // Docked, the card leaves the map's control row, whose layer sits under the drawer's.
  return docked ? createPortal(element, document.body) : element;
}
