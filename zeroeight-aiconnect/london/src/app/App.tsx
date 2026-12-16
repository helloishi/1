// The app's providers: one in-memory query client for the page (t:916). When the session ends, by expiry or Sign
// out, its API data is discarded, so none outlives it (spec §5.6); the basemap frame stays. The Layout is the screen.
import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { isSessionData } from '../api/queries';
import { createQueryClient } from '../api/queryClient';
import { onSessionEnd } from '../auth/session';
import { Layout } from './Layout';

export function App() {
  const [queryClient] = useState(createQueryClient);

  useEffect(
    () =>
      onSessionEnd(() => {
        queryClient.removeQueries({ predicate: isSessionData });
      }),
    [queryClient],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Layout />
    </QueryClientProvider>
  );
}
