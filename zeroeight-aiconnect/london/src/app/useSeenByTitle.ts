// L-2m: keeps state/seenByTitle.ts in step with `Seen by`, during the render, so every child that writes a quiet
// landmark's words reads the business being shown.
import { useSeenBy } from '../api/queries';
import { copy } from '../copy/en';
import { setSeenByTitle } from '../state/seenByTitle';

export function useSeenByTitle(): void {
  const seenBy = useSeenBy();
  setSeenByTitle(seenBy.kind === 'place' ? (seenBy.place.title ?? copy.seenBy.untitled) : null);
}
