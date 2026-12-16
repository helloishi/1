// The key under a Display row (L-2c §2.2, §2.3), drawn with the map's own marks: under `Tube & rail` the five station
// marks (archive map only: the fallback draws none); under `Walks` the Thames Path and, on the archive map, the
// shared-use street casing; under `Town centres` (L-2d §3.5) the boundary's fill and dotted outline. A list named `Key`
// for screen readers; each mark is decorative beside its word.
import type { ReactNode } from 'react';
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { stationShape } from '../../map/icons/stationShapes';
import { MapShape } from './MapShape';
import styles from './DisplayLegend.module.css';

export interface DisplayLegendProps {
  row: 'rail' | 'walks' | 'centres';
  /** Whether the archive's map is drawn: station marks and shared-use streets exist only there. */
  tiled: boolean;
  className?: string;
}

interface Item {
  key: string;
  mark: ReactNode;
  words: string;
}

/** The legend's marks at the middle tier, the size most stations are drawn at. */
const LEGEND_TIER = 2;

export function DisplayLegend({ row, tiled, className }: DisplayLegendProps) {
  const items =
    row === 'rail' ? railItems(tiled) : row === 'walks' ? walkItems(tiled) : centreItems();
  if (items.length === 0) return null;
  return (
    <ul className={cx(styles.legend, className)} aria-label={copy.display.legendName}>
      {items.map((item) => (
        <li key={item.key} className={styles.item}>
          <span className={styles.mark}>{item.mark}</span>
          {item.words}
        </li>
      ))}
    </ul>
  );
}

function railItems(tiled: boolean): Item[] {
  if (!tiled) return [];
  const legend = copy.display.legend;
  // Every mark the map draws, the stacked one ('multi': most London terminals, Bank / Monument) included.
  return (['rail', 'tube', 'lrt', 'tram', 'multi'] as const).map((symbol) => ({
    key: symbol,
    mark: <MapShape shape={stationShape(symbol, LEGEND_TIER)} family="station" />,
    words: legend[symbol],
  }));
}

function walkItems(tiled: boolean): Item[] {
  const legend = copy.display.legend;
  const path: Item = {
    key: 'thames-path',
    mark: (
      <svg className={styles.line} viewBox="0 0 24 8" aria-hidden="true" focusable="false">
        <path className={styles.path} d="M1 4h22" />
      </svg>
    ),
    words: legend.thamesPath,
  };
  if (!tiled) return [path];
  const shared: Item = {
    key: 'shared-street',
    mark: (
      <svg className={styles.line} viewBox="0 0 24 8" aria-hidden="true" focusable="false">
        <path className={styles.sharedCasing} d="M3 4h18" />
        <path className={styles.sharedStreet} d="M3 4h18" />
      </svg>
    ),
    words: legend.sharedStreet,
  };
  return [path, shared];
}

/** One item: a 20×12 swatch with the layer's own fill and dotted outline (L-2d §3.5). */
function centreItems(): Item[] {
  return [
    {
      key: 'town-centre',
      mark: (
        <svg className={styles.swatch} viewBox="0 0 20 12" aria-hidden="true" focusable="false">
          <rect className={styles.centre} x="1" y="1" width="18" height="10" rx="1" />
        </svg>
      ),
      words: copy.display.legend.townCentre,
    },
  ];
}
