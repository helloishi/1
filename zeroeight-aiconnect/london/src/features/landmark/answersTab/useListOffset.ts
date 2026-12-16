// The virtualised Answers feed shares the drawer's scroll area with the content above it (the `Question` dropdown,
// heading, warning, chips, counter). TanStack Virtual needs the feed's distance from the top of that area as
// `scrollMargin`; it changes whenever the content above it changes size (spec §9.3 recipe; L-2 spec §2.2).
import { useEffect, useState } from 'react';

/**
 * `list.offsetTop`, measured again whenever `above` or the tab panel resizes. The scroll area must be the list's
 * offset parent (LandmarkLevel.module.css makes it `position: relative`, and nothing in between is positioned); its
 * first child is the tab panel, whose top holds the `Question` dropdown, outside `above`: its wrapped full text and
 * its inline list change its height. Callbacks while the feed itself grows the panel set the same value and render
 * nothing.
 */
export function useListOffset(list: HTMLElement | null, above: HTMLElement | null): number {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (list === null || above === null) return;
    const observer = new ResizeObserver(() => {
      setOffset(list.offsetTop);
    });
    observer.observe(above);
    const panel = list.offsetParent?.firstElementChild;
    if (panel) observer.observe(panel);
    return () => {
      observer.disconnect();
    };
  }, [list, above]);

  return offset;
}
