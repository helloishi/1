// The line under `We haven't asked AI about … yet.` (L-2 spec §2.10; t:467, t:1778): `Nearest landmarks with
// questions:` and up to three of them, nearest first, each a text button `{title} {distance}` that opens it (`anchor`,
// push; the camera follows the URL). Nothing while the lists load, off the map, or with no other landmark to name.
import { Fragment, useMemo } from 'react';
import type { Id } from '../../../api/model';
import { useQuestions } from '../../../api/queries';
import { copy } from '../../../copy/en';
import { useLandmarkPlacement } from '../../../map/useLandmarkPlacement';
import { selectLandmark } from '../../../state/urlActions';
import { Button } from '../../../ui/Button';
import { Separator } from '../../../ui/Separator';
import { NEAREST_MAX, nearestText, nearestWithQuestions } from '../model/nearest';
import styles from './NearestWithQuestions.module.css';

export interface NearestWithQuestionsProps {
  /** The open, not-asked landmark. */
  landmarkId: Id;
}

export function NearestWithQuestions({ landmarkId }: NearestWithQuestionsProps) {
  const onMap = useLandmarkPlacement()?.onMap;
  // Already in the cache: the chain loaded /questions before the drawer could say "not asked".
  const questions = useQuestions(true).data;
  const nearest = useMemo(
    () =>
      onMap === undefined || questions === undefined
        ? []
        : nearestWithQuestions(landmarkId, onMap, questions, NEAREST_MAX),
    [landmarkId, onMap, questions],
  );

  if (nearest.length === 0) return null;
  return (
    <p className={styles.line}>
      {copy.empty.nearestLabel}{' '}
      {nearest.map((item, index) => (
        <Fragment key={item.landmark.id}>
          {index > 0 && (
            <>
              {' '}
              <Separator />{' '}
            </>
          )}
          <Button
            variant="text"
            className={styles.landmark}
            onClick={() => {
              selectLandmark(item.landmark.id);
            }}
          >
            {nearestText(item)}
          </Button>
        </Fragment>
      ))}
    </p>
  );
}
