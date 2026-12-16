// The `How we count` sheet (L-2c §4.7; t:787): a modal dialog over the page with five short sections and a link to
// the attribution file. The native <dialog> traps focus; Escape closes it through the app's Escape layers (on top of
// everything, as a modal is); closing gives focus back to the link that opened it. Open state: methodologyStore.
import { useId, useLayoutEffect, useRef } from 'react';
import { METHODOLOGY_CONFIRMED } from '../../config';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { ATTRIBUTION_URL } from '../../map/style/basemapSources';
import { useGeoFrame } from '../../map/useGeoFrame';
import { IconButton } from '../../ui/IconButton';
import { closeMethodology, takeMethodologySection } from './methodologyStore';
import { methodologySections } from './methodologyText';
import styles from './MethodologySheet.module.css';

export function MethodologySheet() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const build = useGeoFrame()?.build;
  useEscapeLayer('methodology', true, closeMethodology);

  // Opened as a modal on mount, closed on unmount; focus goes back to the opener (a layout effect, so the opener is
  // focused before the dialog leaves the page).
  useLayoutEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    // Opened at a section (L-2d §3.8): its heading scrolls into view at the top of the sheet's body.
    const target = takeMethodologySection();
    if (target !== undefined) {
      const headings = element?.querySelectorAll('h3') ?? [];
      [...headings].find((h) => h.textContent === target)?.scrollIntoView({ block: 'start' });
    }
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-labelledby={titleId}
      // The browser's own Escape handling ("cancel") would close the dialog behind React's back.
      onCancel={(event) => {
        event.preventDefault();
        closeMethodology();
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {copy.methodology.title}
        </h2>
        <IconButton icon="close" label={copy.a11y.close} onClick={closeMethodology} />
      </div>
      <div className={styles.body}>
        {methodologySections(build, METHODOLOGY_CONFIRMED).map((section) => (
          <section key={section.heading} className={styles.section}>
            <h3 className={styles.heading}>{section.heading}</h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className={styles.text}>
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <a
          className={styles.attribution}
          href={ATTRIBUTION_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.methodology.attributionLabel}
        >
          {copy.methodology.attribution}
        </a>
      </div>
    </dialog>
  );
}
