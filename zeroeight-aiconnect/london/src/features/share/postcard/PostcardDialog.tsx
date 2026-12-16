// `Postcard (PNG)…` (L-2e §4.11, I33): a modal dialog that draws the postcard in the browser and offers it as a PNG.
// `Drawing the postcard…`, then a preview <img src=data:> scaled to fit, the alt text with `Copy alt text`, the
// optional place lines (from 24 answers only, off by default), `Download PNG` and `Close`. The map picture is always
// the day map (map/snapshot.ts); without it the postcard stops and says so. Nothing is stored or sent: the PNG is a
// data: URL on an <a download> (the CSP allows img-src data:; blob: URLs are banned). Lazy.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Id } from '../../../api/model';
import { copy } from '../../../copy/en';
import { useEscapeLayer } from '../../../hooks/useEscapeLayer';
import { formatDate, todayLondon } from '../../../lib/dates';
import { resolvePeriod } from '../../../state/period';
import { getUrlState } from '../../../state/urlState';
import { Button } from '../../../ui/Button';
import { IconButton } from '../../../ui/IconButton';
import { viewUrl, type ExportFacts } from '../exportFacts';
import { closeShare, returnFocusFromShare, takeMapPicture, type MapPicture } from '../shareStore';
import { useExportFacts } from '../useExportFacts';
import { drawPostcard, loadPostcardFonts, MAP_BOX } from './drawPostcard';
import { placesAllowed, postcardText } from './postcardLines';
import styles from './PostcardDialog.module.css';

export interface PostcardDialogProps {
  landmarkId: Id;
}

type Drawn =
  | { kind: 'drawing' }
  /** `placesCut`: how many place lines fit when not all did. */
  | { kind: 'ready'; png: string; alt: string; placesCut: number | undefined }
  | { kind: 'noMap' }
  | { kind: 'failed' };

export function PostcardDialog({ landmarkId }: PostcardDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const optionId = useId();
  const facts = useExportFacts(landmarkId);
  const [withPlaces, setWithPlaces] = useState(false);
  const [drawn, setDrawn] = useState<Drawn>({ kind: 'drawing' });
  const [copied, setCopied] = useState(false);
  const picture = useRef<Promise<MapPicture | undefined> | undefined>(undefined);
  useEscapeLayer('postcard', true, closeShare);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      returnFocusFromShare();
    };
  }, []);

  const hasAnswers = facts !== undefined && facts.answers > 0;
  useEffect(() => {
    if (facts === undefined || !hasAnswers) return;
    // Read through a function, so each check after an await sees the flag the cleanup sets.
    const run = { cancelled: false };
    const stale = (): boolean => run.cancelled;
    picture.current ??= takePicture(facts);
    void picture.current
      .then(async (taken) => {
        if (stale()) return;
        if (taken === undefined) {
          setDrawn({ kind: 'noMap' });
          return;
        }
        await loadPostcardFonts();
        if (stale()) return;
        const text = postcardText(facts, {
          withPlaces,
          extraCredits: taken.extraCredits,
          url: viewUrl(location.href, resolvePeriod(getUrlState()).to),
          made: formatDate(todayLondon()),
        });
        const { canvas, placesDrawn } = drawPostcard(text, taken.canvas);
        setDrawn({
          kind: 'ready',
          png: canvas.toDataURL('image/png'),
          alt: text.alt,
          placesCut: placesDrawn < text.places.length ? placesDrawn : undefined,
        });
      })
      .catch((error: unknown) => {
        console.warn('postcard failed', error);
        if (!stale()) setDrawn({ kind: 'failed' });
      });
    return () => {
      run.cancelled = true;
    };
  }, [facts, hasAnswers, withPlaces]);

  const t = copy.postcard;
  const allowed = facts !== undefined && placesAllowed(facts);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        closeShare();
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {t.title}
        </h2>
        <IconButton icon="close" label={copy.a11y.close} onClick={closeShare} />
      </div>
      <div className={styles.body}>
        {facts === undefined ? (
          <p className={styles.status}>{t.waiting}</p>
        ) : !hasAnswers ? (
          <p className={styles.status}>{t.noAnswers}</p>
        ) : (
          <>
            <div className={styles.option}>
              <input
                id={optionId}
                type="checkbox"
                checked={withPlaces && allowed}
                disabled={!allowed}
                onChange={(event) => {
                  setWithPlaces(event.target.checked);
                  setDrawn({ kind: 'drawing' });
                }}
              />
              <label htmlFor={optionId}>{t.placesOption}</label>
            </div>
            {!allowed && <p className={styles.note}>{t.placesNotEnough(facts.answers)}</p>}
            <PostcardResult drawn={drawn} facts={facts} copied={copied} onCopied={setCopied} />
          </>
        )}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={closeShare}>
            {copy.a11y.close}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

interface PostcardResultProps {
  drawn: Drawn;
  facts: ExportFacts;
  copied: boolean;
  onCopied: (copied: boolean) => void;
}

function PostcardResult({ drawn, facts, copied, onCopied }: PostcardResultProps) {
  const t = copy.postcard;
  if (drawn.kind === 'drawing') return <p className={styles.status}>{t.drawing}</p>;
  if (drawn.kind === 'noMap') return <p className={styles.status}>{copy.share.mapUnavailable}</p>;
  if (drawn.kind === 'failed') return <p className={styles.status}>{t.failed}</p>;
  return (
    <>
      <img className={styles.preview} src={drawn.png} alt={drawn.alt} />
      {drawn.placesCut !== undefined && (
        <p className={styles.note}>{t.placesCut(drawn.placesCut)}</p>
      )}
      <div className={styles.alt}>
        <span className={styles.altLabel}>{t.altLabel}</span>
        <p className={styles.altText}>{drawn.alt}</p>
        <Button
          variant="text"
          onClick={() => {
            void navigator.clipboard.writeText(drawn.alt).then(() => {
              onCopied(true);
            });
          }}
        >
          {t.copyAlt}
        </Button>
        <p className={styles.note} role="status">
          {copied ? t.altCopied : ''}
        </p>
      </div>
      <a className={styles.download} href={drawn.png} download={fileName(facts.title)}>
        {t.download}
      </a>
    </>
  );
}

/** The day map around the landmark, in the frame's shape (map/snapshot.ts through shareStore). */
function takePicture(facts: ExportFacts): Promise<MapPicture | undefined> {
  if (facts.position === undefined) return Promise.resolve(undefined);
  return takeMapPicture(facts.position, MAP_BOX.width / MAP_BOX.height);
}

/** `london-through-ai-eyes-{landmark-slug}-{yyyy-mm-dd}.png`. */
function fileName(title: string): string {
  const slug = title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `london-through-ai-eyes-${slug === '' ? 'landmark' : slug}-${todayLondon()}.png`;
}
