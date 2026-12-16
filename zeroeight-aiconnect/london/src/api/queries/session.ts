// What every data hook shares: requests go out only while signed in (signed out, nothing is ever sent, spec §3), and
// the lists the TZ fetches once are kept for the whole session (spec §5.2), which a session end discards.
import { useSession } from '../../auth/useSession';

/** Fetched once per session: never stale, never collected (spec §5.2; /questions t:1200). */
export const ONCE_PER_SESSION = { staleTime: Infinity, gcTime: Infinity } as const;

export function useSignedIn(): boolean {
  return useSession() === 'signedIn';
}
