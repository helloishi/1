// `Print / PDF…` (L-2e §4.12): an A4 landscape sheet per landmark. It takes a day-map picture, mounts a print-only
// sheet in a portal on <body>, calls window.print() once the picture has decoded and unmounts on `afterprint`; focus
// goes back to `Share` (shareStore.returnFocusFromShare). On screen only a small status shows while the sheet is
// prepared; @media print hides the app and shows only the sheet (PrintSheet.module.css). Without a picture the sheet
// is text and tables and says so. With no analysed answer here (a landmark not asked, or none in these filters) there
// is nothing to print: no sheet, no print dialog, only that line and `Close`, as the postcard says. No answer text, no
// quotes, nothing about access. Lazy.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Id } from '../../../api/model';
import { copy } from '../../../copy/en';
import { useEscapeLayer } from '../../../hooks/useEscapeLayer';
import { formatDate, todayLondon } from '../../../lib/dates';
import { cx } from '../../../lib/cx';
import { Button } from '../../../ui/Button';
import { resolvePeriod } from '../../../state/period';
import { getUrlState } from '../../../state/urlState';
import { viewUrl, type ExportFacts } from '../exportFacts';
import { closeShare, returnFocusFromShare, takeMapPicture } from '../shareStore';
import { useExportFacts } from '../useExportFacts';
import { printText, type PrintText } from './printLines';
import styles from './PrintSheet.module.css';

export interface PrintSheetProps {
  landmarkId: Id;
}

/** The picture's shape on the sheet: 150 × 90 mm, so the sheet fits one A4 landscape page with 20 rows. */
const MAP_ASPECT = 5 / 3;

interface Prepared {
  text: PrintText;
  /** The PNG data: URL of the map picture; undefined when the map could not be pictured. */
  map: string | undefined;
}

export function PrintSheet({ landmarkId }: PrintSheetProps) {
  const facts = useExportFacts(landmarkId);
  const [prepared, setPrepared] = useState<Prepared>();
  const [imageReady, setImageReady] = useState(false);

  // Once, from the first complete facts: the sheet shows the numbers as they were when it was asked for.
  const started = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      returnFocusFromShare();
    };
  }, []);
  const nothing = facts !== undefined && facts.answers === 0;
  useEffect(() => {
    if (facts === undefined || facts.answers === 0 || started.current) return;
    started.current = true;
    void prepare(facts).then((result) => {
      if (mounted.current) setPrepared(result);
    });
  }, [facts]);

  // Print once the sheet (and its picture, if any) is on the page; close on `afterprint`.
  const mayPrint = prepared !== undefined && (prepared.map === undefined || imageReady);
  useEffect(() => {
    if (!mayPrint) return;
    window.addEventListener('afterprint', closeShare);
    const timer = setTimeout(() => {
      window.print();
    }, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', closeShare);
    };
  }, [mayPrint]);

  if (nothing) return createPortal(<NothingToPrint />, document.body);

  return createPortal(
    <div data-print-sheet="" className={styles.root}>
      <p className={styles.status} role="status">
        {copy.print.preparing}
      </p>
      {prepared !== undefined && (
        <Sheet
          prepared={prepared}
          onImageReady={() => {
            setImageReady(true);
          }}
        />
      )}
    </div>,
    document.body,
  );
}

/** No analysed answer here: the honest line instead of a sheet of zeros (`Close`, Escape). */
function NothingToPrint() {
  const close = useRef<HTMLButtonElement>(null);
  useEscapeLayer('share', true, closeShare);
  useEffect(() => {
    close.current?.focus();
  }, []);
  return (
    <div className={styles.root}>
      <div className={cx(styles.status, styles.nothing)}>
        <p role="status">{copy.print.nothing}</p>
        <Button ref={close} variant="text" onClick={closeShare}>
          {copy.a11y.close}
        </Button>
      </div>
    </div>
  );
}

interface SheetProps {
  prepared: Prepared;
  onImageReady: () => void;
}

function Sheet({ prepared: { text, map }, onImageReady }: SheetProps) {
  return (
    <article className={styles.sheet}>
      <p className={styles.brand}>{text.brand}</p>
      <h1 className={styles.title}>{text.title}</h1>
      <p className={styles.noAds}>{text.noAds}</p>
      <p className={styles.filters}>{text.filters}</p>
      <div className={styles.columns}>
        <div className={styles.mapBox}>
          {map === undefined ? (
            <p className={styles.service}>{copy.share.mapUnavailable}</p>
          ) : (
            <img
              className={styles.map}
              src={map}
              alt={copy.print.mapAlt(text.title)}
              onLoad={onImageReady}
              onError={onImageReady}
            />
          )}
          <p className={styles.line}>{text.warning}</p>
          <section className={styles.cantTell}>
            <h2 className={styles.subheading}>{text.cantTellTitle}</h2>
            <ul className={styles.list}>
              {text.cantTell.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
          <p className={styles.line}>{text.noSources}</p>
        </div>
        <div className={styles.tableBox}>
          {text.concentration !== undefined && <p className={styles.line}>{text.concentration}</p>}
          {text.noPlaces !== undefined ? (
            <p className={styles.line}>{text.noPlaces}</p>
          ) : (
            <table className={cx(styles.table, text.smallSample && styles.small)}>
              <thead>
                <tr>
                  <th scope="col">{text.heads.place}</th>
                  <th scope="col" className={styles.number}>
                    {text.heads.named}
                  </th>
                  <th scope="col" className={styles.number}>
                    {text.heads.top3}
                  </th>
                </tr>
              </thead>
              <tbody>
                {text.rows.map((row, index) => (
                  // Same titles are not merged (t:200), so the index keeps rows apart.
                  <tr key={`${String(index)}-${row.title}`}>
                    <td dir="auto">{row.title}</td>
                    <td className={styles.number}>{row.named}</td>
                    <td className={styles.number}>{row.top3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {text.more !== undefined && <p className={styles.service}>{text.more}</p>}
        </div>
      </div>
      <footer className={styles.credits}>
        <div className={styles.creditLines}>
          {text.credits.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p>{text.printed}</p>
      </footer>
    </article>
  );
}

/** The day-map picture and the sheet's words. */
async function prepare(facts: ExportFacts): Promise<Prepared> {
  let map: string | undefined;
  let extraCredits: readonly string[] = [];
  if (facts.position !== undefined) {
    const picture = await takeMapPicture(facts.position, MAP_ASPECT);
    if (picture !== undefined) {
      map = picture.canvas.toDataURL('image/png');
      extraCredits = picture.extraCredits;
    }
  }
  const text = printText(facts, {
    extraCredits,
    url: viewUrl(location.href, resolvePeriod(getUrlState()).to),
    date: formatDate(todayLondon()),
  });
  return { text, map };
}
