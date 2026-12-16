// Where the `How we count` sheet lives (L-2c §4.7): mounted by the layout, it loads the sheet's own chunk on the first
// open (§5.3: nothing of it is parsed before the first map) and keeps nothing mounted while it is closed.
import { lazy, Suspense } from 'react';
import { useMethodologyOpen } from './methodologyStore';

const MethodologySheet = lazy(async () => ({
  default: (await import('./MethodologySheet')).MethodologySheet,
}));

export function MethodologyHost() {
  const open = useMethodologyOpen();
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <MethodologySheet />
    </Suspense>
  );
}
