// The Europe view (L-2h spec §1-§7): a still map of the countries in geo/europe.json over the London map region, with
// France and every drawn country holding one of our points tinted, our points outside London as plaques that open
// their drawer, one mark for London that switches back, and a dashed line from each point to London labelled with the
// questions asked from it (counted from /questions in memory; never answers). A lazy chunk: nothing of it loads until
// `area=europe` (or the background prefetch a few seconds after the first London map is idle, L-2i).
// L-2i C (owner, 5 Dec 2026): a line on top built from the data (the points' titles and their questions' languages),
// one list per country with points, light zoom and drag (useEuropeZoom), and the line follows the drawer's `q`.
import { useMemo, useState, type ReactNode } from 'react';
import type { Id, Question } from '../../api/model';
import { useQuestions } from '../../api/queries';
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { setCssVar } from '../../lib/cssVar';
import { useGeoFrame } from '../../map/useGeoFrame';
import { useLandmarkPlacement } from '../../map/useLandmarkPlacement';
import { selectLandmark, setArea } from '../../state/urlActions';
import { useUrlState } from '../../state/useUrlState';
import { IconButton } from '../../ui/IconButton';
import { europeText as t } from './europeText';
import { project, type EuropeMap, type Projected } from './europePoints';
import { useEuropeData } from './useEuropeData';
import type { ZoomView } from './europeZoom';
import { useEuropeZoom } from './useEuropeZoom';
import styles from './EuropeView.module.css';

/** Where the two country labels sit (lng, lat): inland, clear of London's mark. */
const FRANCE_LABEL = { lng: 2.4, lat: 46.6 };
const UK_LABEL = { lng: -2.6, lat: 54.4 };
/** France is always tinted (owner, 4 Dec 2026); so is every drawn country with one of our points. */
const ALWAYS_LIT = 'FRA';
/** How far the dashed line bows from the straight line, as a share of its length. */
const ARC_BOW = 0.35;

export function EuropeView() {
  const { map, points } = useEuropeData(true);
  const placement = useLandmarkPlacement();
  const frame = useGeoFrame();
  const questions = useQuestions(true).data;
  const { anchor, q } = useUrlState();
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const zoom = useEuropeZoom(stage);

  const byLandmark = useMemo(() => questionsByLandmark(questions ?? []), [questions]);
  const outsideCount = placement?.outside.length ?? 0;

  if (map === undefined) return <Shell>{<p className={styles.note}>{copy.area.loading}</p>}</Shell>;
  if (map === null) return <Shell>{<p className={styles.note}>{t.failed}</p>}</Shell>;

  const lit = new Set([ALWAYS_LIT, ...points.map((point) => point.a3)]);
  const london =
    frame === undefined
      ? undefined
      : project(
          {
            lng: (frame.londonBounds[0] + frame.londonBounds[2]) / 2,
            lat: (frame.londonBounds[1] + frame.londonBounds[3]) / 2,
          },
          map.proj,
        );
  const drawn = points.map((point) => {
    const asked = byLandmark.get(point.landmark.id) ?? [];
    return { ...point, asked, title: point.landmark.title ?? t.untitled };
  });
  const beyond = outsideCount - points.length;
  const withQuestions = drawn.filter((point) => point.asked.length > 0);
  const languages = [
    ...new Set(
      withQuestions.flatMap((point) => point.asked.flatMap((x) => x.language?.title ?? [])),
    ),
  ];
  const byCountry = new Map<string, typeof drawn>();
  for (const point of drawn) byCountry.set(point.a3, [...(byCountry.get(point.a3) ?? []), point]);
  /** `q` while this point's drawer is open: the line says how many of its questions are shown. */
  const arcText = (id: Id, list: readonly Question[], title: string) => {
    const picked = anchor === id ? list.filter((x) => q.includes(x.id)).length : 0;
    return picked > 0 ? t.arcPicked(picked, list.length, title) : t.arc(list.length, title);
  };

  return (
    <Shell
      top={
        withQuestions.length > 0 && (
          <>
            <p className={styles.intro}>
              {t.intro(
                withQuestions.map((point) => point.title),
                languages,
              )}
            </p>
            <nav className={styles.countries} aria-label={t.countries}>
              {[...byCountry].map(([a3, list]) => (
                <section key={a3} className={styles.countryGroup}>
                  <h3 className={styles.countryName}>
                    {map.countries.find((country) => country.a3 === a3)?.name ?? a3}
                  </h3>
                  {list.map((point) => (
                    <button
                      key={point.landmark.id}
                      type="button"
                      aria-pressed={anchor === point.landmark.id}
                      className={styles.pointRow}
                      onClick={() => {
                        selectLandmark(point.landmark.id);
                      }}
                    >
                      {t.pointRow(point.title, point.asked.length)}
                    </button>
                  ))}
                </section>
              ))}
            </nav>
          </>
        )
      }
      notes={
        <>
          {points.length === 0 && <p className={styles.note}>{t.none}</p>}
          {beyond > 0 && <p className={styles.note}>{t.beyond(beyond)}</p>}
          <p className={styles.credit}>{t.credit}</p>
        </>
      }
    >
      <div className={styles.zoom}>
        <IconButton icon="plus" label={t.zoomIn} onClick={zoom.zoomIn} />
        <IconButton icon="minus" label={t.zoomOut} onClick={zoom.zoomOut} />
        <button type="button" className={styles.reset} onClick={zoom.reset}>
          {t.reset}
        </button>
      </div>
      <div
        className={styles.stage}
        tabIndex={0}
        role="group"
        aria-label={t.stage}
        onKeyDown={zoom.onKeyDown}
        ref={(element) => {
          if (element !== null) setCssVar(element, '--ratio', String(map.width / map.height));
          setStage(element);
        }}
      >
        <svg className={styles.svg} viewBox={zoomedViewBox(zoom.view, map)} aria-hidden="true">
          {map.countries.map((country) => (
            <path
              key={country.a3}
              d={country.d}
              className={cx(styles.country, lit.has(country.a3) && styles.lit)}
            />
          ))}
          {london !== undefined &&
            drawn
              .filter(({ asked }) => asked.length > 0)
              .map(({ landmark, at }) => (
                <path key={landmark.id} d={arcPath(at, london)} className={styles.arc} />
              ))}
        </svg>

        <Placed
          at={project(FRANCE_LABEL, map.proj)}
          map={map}
          className={cx(styles.centred, styles.countryLabel)}
        >
          {t.france}
        </Placed>
        <Placed
          at={project(UK_LABEL, map.proj)}
          map={map}
          className={cx(styles.centred, styles.countryLabel)}
        >
          {t.uk}
        </Placed>

        {london !== undefined &&
          drawn
            .filter(({ asked }) => asked.length > 0)
            .map(({ landmark, at, asked, title }) => (
              <Placed
                key={landmark.id}
                at={arcMiddle(at, london)}
                map={map}
                className={cx(
                  styles.arcLabel,
                  control(at, london).x < (at.x + london.x) / 2 ? styles.toLeft : styles.toRight,
                )}
              >
                {arcText(landmark.id, asked, title)}
              </Placed>
            ))}

        {london !== undefined && (
          <Placed at={london} map={map} className={cx(styles.mark, styles.london)}>
            <button
              type="button"
              className={styles.plaque}
              onClick={() => {
                setArea(null);
              }}
            >
              {t.london(placement?.onMap.length ?? 0)}
            </button>
          </Placed>
        )}

        {drawn.map(({ landmark, at, asked, title }) => {
          const mix = languageMix(asked);
          return (
            <Placed key={landmark.id} at={at} map={map} className={styles.mark}>
              <button
                type="button"
                aria-label={t.pointName(title, asked.length)}
                aria-pressed={anchor === landmark.id}
                className={cx(styles.plaque, anchor === landmark.id && styles.selected)}
                onClick={() => {
                  selectLandmark(landmark.id);
                }}
              >
                <span dir="auto">{title}</span>
                {mix !== '' && <span className={styles.mix}>{mix}</span>}
              </button>
            </Placed>
          );
        })}
      </div>
    </Shell>
  );
}

function Shell({
  children,
  notes,
  top,
}: {
  children: ReactNode;
  notes?: ReactNode;
  top?: ReactNode;
}) {
  return (
    <section className={styles.europe} aria-label={t.name}>
      <div className={styles.top}>{top}</div>
      <div className={styles.frame}>{children}</div>
      {notes !== undefined && <div className={styles.notes}>{notes}</div>}
    </section>
  );
}

/** A label or mark at a viewBox point, placed as a share of the stage (CSS variables, no style attribute). */
function Placed({
  at,
  map,
  className,
  children,
}: {
  at: Projected;
  map: EuropeMap;
  className: string | undefined;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(styles.placed, className)}
      ref={(element) => {
        if (element === null) return;
        setCssVar(element, '--x', String(at.x / map.width));
        setCssVar(element, '--y', String(at.y / map.height));
      }}
    >
      {children}
    </div>
  );
}

function questionsByLandmark(questions: readonly Question[]): Map<Id, Question[]> {
  const byLandmark = new Map<Id, Question[]>();
  for (const question of questions) {
    if (question.landmarkId === null) continue;
    byLandmark.set(question.landmarkId, [...(byLandmark.get(question.landmarkId) ?? []), question]);
  }
  return byLandmark;
}

/** 'French 2 · English 1': the point's questions by the language our admin records, most first; '' when none has one. */
function languageMix(questions: readonly Question[]): string {
  const counts = new Map<string, number>();
  for (const { language } of questions) {
    if (language !== null) counts.set(language.title, (counts.get(language.title) ?? 0) + 1);
  }
  return counts.size === 0 ? '' : t.languageMix([...counts].sort((a, b) => b[1] - a[1]));
}

/** The part of the drawing the zoom shows, as a viewBox: strokes stay 1 px (non-scaling) at any zoom. */
function zoomedViewBox({ s, x, y }: ZoomView, map: EuropeMap): string {
  return [(-x / s) * map.width, (-y / s) * map.height, map.width / s, map.height / s].join(' ');
}

/** The control point of the bowed line from a point to London (bowing up the screen). */
function control(from: Projected, to: Projected): Projected {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sign = dx >= 0 ? -1 : 1;
  return {
    x: (from.x + to.x) / 2 + sign * dy * ARC_BOW,
    y: (from.y + to.y) / 2 - sign * dx * ARC_BOW,
  };
}

function arcPath(from: Projected, to: Projected): string {
  const c = control(from, to);
  return `M${String(from.x)} ${String(from.y)}Q${String(c.x)} ${String(c.y)} ${String(to.x)} ${String(to.y)}`;
}

/** The middle of the quadratic curve (t = 0.5). */
function arcMiddle(from: Projected, to: Projected): Projected {
  const c = control(from, to);
  return { x: (from.x + 2 * c.x + to.x) / 4, y: (from.y + 2 * c.y + to.y) / 4 };
}
