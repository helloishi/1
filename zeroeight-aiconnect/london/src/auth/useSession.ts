// React's view of the session state (signed in, signed out, expired). Spec §3, §5.1.
import { useSyncExternalStore } from 'react';
import { getSession, subscribeSession, type SessionState } from './session';

export function useSession(): SessionState {
  return useSyncExternalStore(subscribeSession, getSession);
}
