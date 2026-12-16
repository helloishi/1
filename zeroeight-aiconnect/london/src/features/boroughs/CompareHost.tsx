// Where the Compare two boroughs sheet lives (L-2e §4.7): mounted by the layout, so the sheet shows while the narrow
// left panel is closed; it loads the sheet's own chunk on the first open and keeps nothing mounted while closed.
import { lazy, Suspense } from 'react';
import { useCompareOpen } from './compareStore';

const CompareSheet = lazy(async () => ({
  default: (await import('./CompareSheet')).CompareSheet,
}));

export function CompareHost() {
  if (!useCompareOpen()) return null;
  return (
    <Suspense fallback={null}>
      <CompareSheet />
    </Suspense>
  );
}
