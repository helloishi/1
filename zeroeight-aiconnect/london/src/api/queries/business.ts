// L-2m (owner, 6 Dec 2026): `Seen by`, the map seen by one business. GET /offerings and GET /places, once per session
// while signed in, beside /questions: a question belongs to a business through its offering (offering_id →
// offering.place_id). The lists themselves; joining them to the questions is questions.ts's (useBusinessPlaces). Never
// requested by the public build (config PUBLIC_MODE): it has no `Seen by`, and the lists name the clients.
import { useQuery } from '@tanstack/react-query';
import { PUBLIC_MODE } from '../../config';
import { getOfferings, getPlaces } from '../endpoints';
import { queryKeys } from './keys';
import { ONCE_PER_SESSION, useSignedIn } from './session';

export function useOfferingsQuery() {
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: queryKeys.offerings,
    queryFn: ({ signal }) => getOfferings({ signal }),
    enabled: signedIn && !PUBLIC_MODE,
    ...ONCE_PER_SESSION,
  });
}

export function usePlacesQuery() {
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: queryKeys.places,
    queryFn: ({ signal }) => getPlaces({ signal }),
    enabled: signedIn && !PUBLIC_MODE,
    ...ONCE_PER_SESSION,
  });
}
