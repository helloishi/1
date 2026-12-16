// The live width of an element, measured with a ResizeObserver; 0 while the element is not mounted. The layout uses
// it for the drawer, whose width becomes the map's right padding (t:232; spec §6.5).
import { useEffect, useState } from 'react';

/** Returns a callback ref to put on the element, and its border-box width in px. */
export function useElementWidth(): [ref: (element: HTMLElement | null) => void, width: number] {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (element === null) return;
    const observer = new ResizeObserver(() => {
      setWidth(element.getBoundingClientRect().width);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [element]);

  return [setElement, element === null ? 0 : width];
}
