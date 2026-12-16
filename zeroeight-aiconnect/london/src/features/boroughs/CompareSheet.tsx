// Compare two boroughs (L-2e §4.7): a modal sheet the size of `How we count` with two borough pickers and a table of
// official statistics side by side (residents, rail journeys, national museum visits, main languages other than
// English), each row with its source and period. No AI numbers, no differences, ratios, bars, colour or order by size.
// Borough A starts at the Neighbourhood's borough when it is one; B starts empty and never offers A. Focus goes to the
// heading on open and back to the link on close (compareStore); the native <dialog> traps focus; Escape closes it.
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useBoroughFacts, useDistricts } from '../../api/queries';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import type { BoroughFacts } from '../../lib/boroughFactsFile';
import { compareTitles } from '../../lib/collate';
import { useUrlState } from '../../state/useUrlState';
import { FilterCombobox } from '../../ui/FilterCombobox';
import { IconButton } from '../../ui/IconButton';
import { boroughOfDistrict } from '../filters/boroughOfDistrict';
import { closeCompare, returnFocusFromCompare } from './compareStore';
import { CompareTable } from './CompareTable';
import { useBoroughLanguages } from './useBoroughLanguages';
import styles from './CompareSheet.module.css';

/** The sources with the periods the file gives (the first borough's; compareRows says when two differ). */
function footerLines(facts: readonly BoroughFacts[]): string[] {
  const t = copy.compare;
  const first = facts[0];
  const month = facts.find((borough) => borough.museums !== undefined)?.museums?.month;
  return [
    ...(first === undefined ? [] : [t.sources(first.residentsPeriod, first.railPeriod, month)]),
    t.noTourists,
    t.notRanking,
  ];
}

/** Not an option id: the pickers have no "everything" row. */
const NO_ALL_OPTION = '';

export function CompareSheet() {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const labelA = useId();
  const labelB = useId();
  useEscapeLayer('compare', true, closeCompare);

  const facts = useBoroughFacts(true);
  const languages = useBoroughLanguages();
  const { hood } = useUrlState();
  const districts = useDistricts().data;
  const sorted = useMemo(
    () => [...(facts ?? [])].sort((x, y) => compareTitles(x.name, y.name)),
    [facts],
  );
  const hoodTitle = districts?.find((district) => district.id === hood)?.title ?? null;
  const [chosenA, setChosenA] = useState<string>();
  const [chosenB, setChosenB] = useState<string>();
  // A follows the Neighbourhood's borough until the user picks one.
  const codeA = chosenA ?? boroughOfDistrict(hoodTitle, sorted)?.code;
  const codeB = chosenB !== codeA ? chosenB : undefined;
  const a = sorted.find((borough) => borough.code === codeA);
  const b = sorted.find((borough) => borough.code === codeB);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    heading.current?.focus();
    return () => {
      element?.close();
      returnFocusFromCompare();
    };
  }, []);

  const optionsA = sorted.map((borough) => ({ id: borough.code, label: borough.name }));
  const optionsB = optionsA.filter((option) => option.id !== codeA);
  const t = copy.compare;

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        closeCompare();
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} ref={heading} tabIndex={-1} className={styles.title}>
          {t.title}
        </h2>
        <IconButton icon="close" label={copy.a11y.close} onClick={closeCompare} />
      </div>
      <div className={styles.body}>
        <p className={styles.intro}>{t.intro}</p>
        {facts !== undefined && facts.length === 0 ? (
          <p className={styles.note}>{t.noData}</p>
        ) : (
          <div className={styles.pickers}>
            <div className={styles.picker}>
              <span id={labelA} className={styles.label}>
                {t.boroughA}
              </span>
              <FilterCombobox
                labelId={labelA}
                listLabel={t.boroughA}
                value={a?.name ?? t.choose}
                options={optionsA}
                chosenId={codeA}
                allOptionId={NO_ALL_OPTION}
                noMatches={t.noMatches}
                onChoose={setChosenA}
              />
            </div>
            <div className={styles.picker}>
              <span id={labelB} className={styles.label}>
                {t.boroughB}
              </span>
              <FilterCombobox
                labelId={labelB}
                listLabel={t.boroughB}
                value={b?.name ?? t.choose}
                options={optionsB}
                chosenId={codeB}
                allOptionId={NO_ALL_OPTION}
                noMatches={t.noMatches}
                onChoose={setChosenB}
              />
            </div>
          </div>
        )}
        {a !== undefined && b !== undefined ? (
          <CompareTable
            a={{ facts: a, languages: languages?.get(a.code) }}
            b={{ facts: b, languages: languages?.get(b.code) }}
          />
        ) : (
          facts !== undefined &&
          facts.length > 0 && (
            <p className={styles.note}>{a === undefined ? t.chooseTwo : t.chooseOther(a.name)}</p>
          )
        )}
        <footer className={styles.footer}>
          {footerLines(sorted).map((line) => (
            <p key={line} className={styles.note}>
              {line}
            </p>
          ))}
        </footer>
      </div>
    </dialog>
  );
}
