// A town centre's card (L-2d §3.8, H28): map context from open data, never AI data. Its name, kind and borough; that
// the boundary is indicative; the count of food businesses on the FSA register with its date and limits; our landmarks
// within 250 m (signed in, from the /points the session already holds; no new request); `Also here:` for overlapping
// centres; that this is not a ranking, with `How we count`; `Close`.
// A labelled region, not a modal. On opening (and on `Also here:`) focus goes to the heading and `{name} opened` is
// announced. Escape (useEscapeLayer 'townCentre', after the drawer) or Close gives focus back to the focus-list button
// that opened it, else to a stable place. Docked on a narrow map: fixed at the bottom of the window, above the drawer.
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLandmarks } from '../../api/queries';
import { TOWN_CENTRE_LANDMARK_METRES } from '../../config';
import { notAskedTitle } from '../../state/seenByTitle';
import { copy } from '../../copy/en';
import { useDockRoom } from '../../hooks/useDockRoom';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { focusFallback } from '../../hooks/useFocusFallback';
import { announce } from '../../lib/announcer';
import { cx } from '../../lib/cx';
import { useGeoFrame } from '../../map/useGeoFrame';
import type { TownCentre } from '../../map/townCentreFeatures';
import { useTownCentresFile } from '../../map/townCentresFile';
import { selectLandmark } from '../../state/urlActions';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { MethodologyLink } from '../methodology/MethodologyLink';
import { nearLandmarks } from './nearLandmarks';
import { cardLines } from './townCentreLines';
import {
  closeTownCentre,
  showTownCentre,
  takeReturnTarget,
  type OpenCard,
} from './townCentreStore';
import styles from './TownCentreCard.module.css';

export interface TownCentreCardProps {
  open: OpenCard;
  /** Fixed at the bottom of the window, above the drawer, instead of in the map's corner. */
  docked: boolean;
}

export function TownCentreCard({ open, docked }: TownCentreCardProps) {
  const file = useTownCentresFile();
  const centre = file?.byId.get(open.id);
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  /** Closes the card; focus in it goes back to the button that opened it, else to a stable place. */
  function close(): void {
    const focus = document.activeElement;
    const focusInCard = focus === document.body || (card.current?.contains(focus) ?? false);
    closeTownCentre();
    if (!focusInCard) return;
    const opener = takeReturnTarget();
    if (opener !== null) opener.focus({ preventScroll: true });
    else focusFallback();
  }
  useEscapeLayer('townCentre', true, close);
  useDockRoom(card, docked);

  // On opening, on `Also here:` and when it docks or undocks (drawn anew): the heading takes focus; a new centre is
  // announced once.
  const name = centre?.name;
  useLayoutEffect(() => {
    if (name !== undefined) heading.current?.focus({ preventScroll: true });
  }, [name, docked]);
  useEffect(() => {
    if (name !== undefined) announce(copy.townCentre.opened(name));
  }, [name]);

  if (file === undefined || centre === undefined) return null;
  const others = open.here.flatMap((id) => {
    const other = id === centre.id ? undefined : file.byId.get(id);
    return other === undefined ? [] : [other];
  });

  const element = (
    <section
      ref={card}
      aria-labelledby={headingId}
      className={cx(styles.card, docked && styles.docked)}
    >
      <div className={styles.top}>
        <h2 ref={heading} id={headingId} tabIndex={-1} className={styles.heading}>
          {centre.name}
        </h2>
        <IconButton icon="close" label={copy.a11y.close} className={styles.close} onClick={close} />
      </div>
      <CardBody centre={centre} />
      {others.length > 0 && (
        <div className={styles.block}>
          <p className={styles.small}>{copy.townCentre.alsoHere}</p>
          <ul className={styles.list}>
            {others.map((other) => (
              <li key={other.id}>
                <Button
                  variant="text"
                  className={styles.link}
                  onClick={() => {
                    showTownCentre(other.id);
                  }}
                >
                  {other.name}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={styles.block}>
        <p className={styles.small}>{copy.townCentre.notRanking}</p>
        <MethodologyLink className={styles.link} section={copy.methodology.townCentres.heading} />
      </div>
    </section>
  );

  // Docked, the card leaves the map region, whose layer sits under the drawer's.
  return docked ? createPortal(element, document.body) : element;
}

/** The lines about the centre itself, then its food count and our landmarks near it. */
function CardBody({ centre }: { centre: TownCentre }) {
  const entry = useGeoFrame()?.build.townCentres;
  const lines = cardLines(centre, entry);
  return (
    <>
      <p className={styles.meta}>{lines.meta}</p>
      {lines.indicative !== undefined && <p className={styles.small}>{lines.indicative}</p>}
      {lines.food !== undefined && (
        <div className={styles.block}>
          <p className={styles.text}>{lines.food.summary}</p>
          {lines.food.groups !== undefined && (
            <ul className={styles.counts}>
              {lines.food.groups.map((group) => (
                <li key={group.words} className={styles.count}>
                  <span>{group.words}</span>
                  <span className={styles.number}>{group.count}</span>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.small}>{lines.food.source}</p>
        </div>
      )}
      <Landmarks centre={centre} />
    </>
  );
}

/** Signed in and /points loaded: our landmarks within 250 m, nearest first, or the line that there are none. */
function Landmarks({ centre }: { centre: TownCentre }) {
  const landmarks = useLandmarks().data;
  if (landmarks === undefined) return null;
  const near = nearLandmarks(centre, landmarks, TOWN_CENTRE_LANDMARK_METRES);
  const t = copy.townCentre;
  if (near.length === 0) {
    return (
      <p className={cx(styles.text, styles.block)}>
        {t.landmarksNone(TOWN_CENTRE_LANDMARK_METRES)}
      </p>
    );
  }
  return (
    <div className={styles.block}>
      <h3 className={styles.subheading}>{t.landmarksHeading(TOWN_CENTRE_LANDMARK_METRES)}</h3>
      <ul className={styles.list}>
        {near.map(({ landmark }) => {
          const title = landmark.title ?? copy.landmark.untitled;
          return (
            <li key={landmark.id}>
              <Button
                variant="text"
                className={styles.link}
                onClick={() => {
                  closeTownCentre();
                  selectLandmark(landmark.id);
                }}
              >
                {landmark.state === 'notAsked' ? notAskedTitle(title) : title}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
