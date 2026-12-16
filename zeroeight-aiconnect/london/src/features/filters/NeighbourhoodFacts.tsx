// Two to four lines under the Neighbourhood dropdown (L-2c §3): when the chosen district's title is a London
// borough's name (Q-8 night default (a), boroughOfDistrict.ts), its residents, rail journeys and national museum
// visits from open data, each with its source and period, then `No current open data on tourists by borough.` and a
// `How we count` link. Nothing for `Whole London`, a district that is no borough, or before the file has loaded.
// L-2e §4.6: the borough's Census 2021 main languages below, a lazy chunk that fetches its own file once.
import { lazy, Suspense } from 'react';
import { useDistricts, useBoroughFacts } from '../../api/queries';
import { copy } from '../../copy/en';
import { useUrlState } from '../../state/useUrlState';
import { MethodologyLink } from '../methodology/MethodologyLink';
import { boroughOfDistrict } from './boroughOfDistrict';
import { factLines } from './factLines';
import styles from './NeighbourhoodFacts.module.css';

const BoroughLanguages = lazy(async () => ({
  default: (await import('../boroughs/BoroughLanguages')).BoroughLanguages,
}));

export function NeighbourhoodFacts() {
  const { hood } = useUrlState();
  const districts = useDistricts().data;
  // Fetched on the first district choice, then kept for the page.
  const facts = useBoroughFacts(hood !== undefined);

  if (hood === undefined || facts === undefined) return null;
  const title = districts?.find((district) => district.id === hood)?.title ?? null;
  const borough = boroughOfDistrict(title, facts);
  if (borough === undefined) return null;

  return (
    <div className={styles.facts}>
      <ul className={styles.lines} aria-label={copy.facts.label(borough.name)}>
        {factLines(borough).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <Suspense fallback={null}>
        <BoroughLanguages code={borough.code} />
      </Suspense>
      <MethodologyLink className={styles.link} />
    </div>
  );
}
