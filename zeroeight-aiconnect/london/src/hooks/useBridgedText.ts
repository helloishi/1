// The text, carried over a gap shorter than `gapMs`: a text that drops out for a moment and comes back the same is one
// unbroken text, so useAnnounce says it once. `Loading answers…` drops out between the drawer's requests (t:900).
// Only what is said is bridged; the visible text still follows its input.
import { useEffect, useState } from 'react';

export function useBridgedText(text: string | null, gapMs: number): string | null {
  const [held, setHeld] = useState(text);
  // Kept in step while there is a text: React's pattern for state that follows an input, set during render.
  if (text !== null && text !== held) setHeld(text);

  useEffect(() => {
    if (text !== null) return;
    const timer = setTimeout(() => {
      setHeld(null);
    }, gapMs);
    return () => {
      clearTimeout(timer);
    };
  }, [text, gapMs]);

  return text ?? held;
}
