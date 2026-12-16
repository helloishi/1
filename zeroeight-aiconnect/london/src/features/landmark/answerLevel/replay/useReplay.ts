// Answer Replay's clock (L-2e spec §4.1): measures the full text once it is in the DOM, then grows K, the characters
// typed, on animation frames at the replay pace (lib/replayText), cut at word ends, until the whole text shows.
// Reduced motion: the whole text at once. `finish` shows the rest; unmounting stops it.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useMediaQuery } from '../../../../hooks/useMediaQuery';
import { replayPace, toWordEnd } from '../../../../lib/replayText';
import { measureReplay, type ReplayLayout } from './measureReplay';

/** K is written at most this often: about 40 characters a step at the base pace. */
const STEP_MS = 50;

export interface ReplayClock {
  layout: ReplayLayout | undefined;
  /** Characters shown so far; Infinity once finished. */
  k: number;
  done: boolean;
  finish: () => void;
}

/** `measureKey` changes when the marks change (mentions arrived): the offsets are measured again, K goes on. */
export function useReplay(full: RefObject<HTMLElement | null>, measureKey: string): ReplayClock {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [layout, setLayout] = useState<ReplayLayout>();
  const [k, setK] = useState(0);
  const finished = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (full.current !== null) setLayout(measureReplay(full.current));
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [full, measureKey]);

  const total = layout?.text.length ?? 0;
  const text = layout?.text ?? '';

  useEffect(() => {
    if (total === 0) return;
    if (reduced) {
      finished.current = true;
      const frame = requestAnimationFrame(() => {
        setK(Infinity);
      });
      return () => {
        cancelAnimationFrame(frame);
      };
    }
    const pace = replayPace(total);
    let start: number | undefined;
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      if (finished.current) return;
      start ??= now;
      if (now - last >= STEP_MS) {
        last = now;
        const typed = Math.floor(((now - start) * pace) / 1000);
        if (typed >= total) {
          finished.current = true;
          setK(Infinity);
          return;
        }
        setK(toWordEnd(text, typed));
      }
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [total, text, reduced]);

  const finish = useCallback(() => {
    finished.current = true;
    setK(Infinity);
  }, []);

  return { layout, k, done: k === Infinity, finish };
}
