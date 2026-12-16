// The basemap renderer as React state: undefined until the frame is known and the archive's header check has settled
// (at most 2 s), then tiled or simple for the rest of the page. Until then the map region shows --bg, as at the L-1
// start-up. L-2 spec §3.7, §8 (`Archive opening`), Revision 3 R-4.
import { useEffect, useState } from 'react';
import { openBasemap, type BasemapChoice } from './archive';
import { basemapRenderer } from './basemapRenderer';
import type { GeoFrame } from './frame';

export function useBasemapChoice(frame: GeoFrame | undefined): BasemapChoice | undefined {
  const [choice, setChoice] = useState<BasemapChoice>();

  useEffect(() => {
    if (frame === undefined) return;
    let cancelled = false;
    void openBasemap(frame).then((opened) => {
      if (cancelled) return;
      setChoice(opened);
      basemapRenderer.set(opened.kind);
    });
    return () => {
      cancelled = true;
    };
  }, [frame]);

  return choice;
}
