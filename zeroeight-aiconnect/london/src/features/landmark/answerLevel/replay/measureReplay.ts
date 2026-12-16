// Where each named place first appears in the rendered answer (L-2e spec §4.1 "Offsets"): read from the full copy of
// the text in the DOM, so the offsets are in the text a reader sees, never in the Markdown source. The cut plugin
// (lib/replayText.ts) counts the same characters.

export interface ReplayLayout {
  /** The visible text, for cutting at word ends. */
  text: string;
  /** Ordinal → where its first mark ends: the place lights once that many characters are typed. */
  litAt: ReadonlyMap<number, number>;
}

export function measureReplay(container: HTMLElement): ReplayLayout {
  const text = container.textContent;
  const litAt = new Map<number, number>();
  const range = document.createRange();
  range.setStart(container, 0);
  for (const mark of container.querySelectorAll<HTMLElement>('mark[data-ordinal]')) {
    range.setEnd(mark, mark.childNodes.length);
    const end = range.toString().length;
    for (const ordinal of (mark.dataset.ordinal ?? '').split(' ').map(Number)) {
      if (Number.isFinite(ordinal) && !litAt.has(ordinal)) litAt.set(ordinal, end);
    }
  }
  return { text, litAt };
}
