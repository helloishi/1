// One of the map's run-time marks (a station mark or a Places to know pictogram) as inline SVG, from the very steps
// the map paints (map/icons/runtimeShapes.ts), so the Display legend shows exactly what the map draws (L-2c §2.2,
// §2.4). The roles take their colours from CSS. Decorative: aria-hidden; the words beside it carry the meaning.
import { cx } from '../../lib/cx';
import type { RuntimeShape } from '../../map/icons/runtimeShapes';
import styles from './MapShape.module.css';

export interface MapShapeProps {
  shape: RuntimeShape;
  /** Which family's colours: station marks (--ink-2 on --surface) or pictograms (--ink-3 on the panel). */
  family: 'station' | 'sight';
  className?: string;
}

export function MapShape({ shape, family, className }: MapShapeProps) {
  return (
    <svg
      className={cx(styles.shape, styles[family], className)}
      width={shape.width}
      height={shape.height}
      viewBox={`0 0 ${String(shape.width)} ${String(shape.height)}`}
      aria-hidden="true"
      focusable="false"
    >
      {shape.steps.map((step, i) => (
        <path
          key={i}
          d={step.d}
          className={cx(
            step.fill !== undefined && styles[`fill-${step.fill}`],
            step.stroke !== undefined && styles[`stroke-${step.stroke}`],
          )}
          strokeWidth={step.strokeWidth}
        />
      ))}
    </svg>
  );
}
