// Where the exports live (L-2e §4.11, §4.12): mounted by the layout; the postcard dialog and the print sheet are lazy
// chunks loaded on the first use, and nothing is mounted while neither is open.
import { lazy, Suspense, useEffect } from 'react';
import { useOpenLandmark } from '../../state/useOpenLandmark';
import { closeShare, useShareOpen } from './shareStore';

const PostcardDialog = lazy(async () => ({
  default: (await import('./postcard/PostcardDialog')).PostcardDialog,
}));

const PrintSheet = lazy(async () => ({
  default: (await import('./print/PrintSheet')).PrintSheet,
}));

export function ShareHost() {
  const open = useShareOpen();
  const landmarkId = useOpenLandmark();
  // The landmark closed (Back, the title's reset): the export closes with it, so it never reopens on the next one.
  useEffect(() => {
    if (landmarkId === undefined && open !== 'none') closeShare();
  }, [landmarkId, open]);
  if (open === 'none' || landmarkId === undefined) return null;
  return (
    <Suspense fallback={null}>
      {open === 'postcard' ? (
        <PostcardDialog landmarkId={landmarkId} />
      ) : (
        <PrintSheet landmarkId={landmarkId} />
      )}
    </Suspense>
  );
}
