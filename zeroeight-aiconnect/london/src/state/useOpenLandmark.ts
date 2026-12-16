// The landmark whose drawer is open: the URL's `anchor`, but only while signed in, since the drawer's data needs the
// API (spec §3). The one rule for the layout, the title block and the start view. `answer` without `anchor` opens
// nothing and stays in the URL (spec §3, t:1395).
import type { Id } from '../api/model';
import { useSession } from '../auth/useSession';
import { useUrlState } from './useUrlState';

export function useOpenLandmark(): Id | undefined {
  const { anchor } = useUrlState();
  return useSession() === 'signedIn' ? anchor : undefined;
}
