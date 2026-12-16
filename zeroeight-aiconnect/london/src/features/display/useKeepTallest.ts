// Keeps the open Display popover at the tallest it has been since it opened (L-2 spec §2.8): it grows upwards from the
// control row, so ring chips hiding would move every row above them down from under the pointer. The room they leave
// stays at its bottom instead, until it closes. The height goes to CSS through --panel-min-h (lib/cssVar.ts).
import { useEffect, type RefObject } from 'react';
import { px, setCssVar } from '../../lib/cssVar';

export function useKeepTallest(panel: RefObject<HTMLElement | null>, open: boolean): void {
  useEffect(() => {
    const element = panel.current;
    if (!open || element === null) return;

    let tallest = 0;
    // The first observation gives the height on opening; after that only growth is kept.
    const observer = new ResizeObserver(() => {
      if (element.offsetHeight <= tallest) return;
      tallest = element.offsetHeight;
      setCssVar(element, '--panel-min-h', px(tallest));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      setCssVar(element, '--panel-min-h', px(0));
    };
  }, [panel, open]);
}
