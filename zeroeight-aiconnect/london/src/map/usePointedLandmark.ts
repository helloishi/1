// The landmark the tooltip names: the one under the mouse (after the hover delay) or the one whose focus-list
// button has focus (t:1571; spec §6.5, §6.8). Each source clears only what it set, so moving the mouse away never
// hides the tooltip of a focused landmark.
import { useMemo, useState } from 'react';
import type { PickedLandmark } from './interactions/pick';

export type PointedBy = 'hover' | 'focus';

export interface PointedLandmark extends PickedLandmark {
  by: PointedBy;
}

export interface Pointer {
  point: (landmark: PointedLandmark) => void;
  unpoint: (by: PointedBy) => void;
}

/** The pointed landmark, and a stable Pointer to change it. */
export function usePointedLandmark(): [PointedLandmark | undefined, Pointer] {
  const [pointed, setPointed] = useState<PointedLandmark>();
  const pointer = useMemo<Pointer>(
    () => ({
      point: (landmark) => {
        setPointed(landmark);
      },
      unpoint: (by) => {
        setPointed((current) => (current?.by === by ? undefined : current));
      },
    }),
    [],
  );
  return [pointed, pointer];
}
