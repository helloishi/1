// `Service` in the header, before `Sign out`, signed in only (L-2c §4.2, Q-10 night default: on, behind the build
// switch VITE_SERVICE_PANEL). With problems it reads `Service · {n}` (no colour, no badge). An APG Disclosure like
// `Display` (L-2 §2.8): opening moves focus into the panel; Escape or the button closes it and returns focus to the
// button; a pointerdown or focus outside closes it in place. The panel's code is its own chunk, loaded on first open,
// and it moves focus into itself when it mounts.
import { lazy, Suspense, useId, useRef, useState } from 'react';
import { copy } from '../../copy/en';
import { useEscapeLayer } from '../../hooks/useEscapeLayer';
import { Button } from '../../ui/Button';
import { useCloseOutside } from '../display/useCloseOutside';
import { useServiceReport } from './useServiceReport';
import styles from './ServiceButton.module.css';

const ServicePanel = lazy(async () => ({ default: (await import('./ServicePanel')).ServicePanel }));

export function ServiceButton() {
  const [open, setOpen] = useState(false);
  const report = useServiceReport(open);
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  function closeToButton(): void {
    setOpen(false);
    button.current?.focus();
  }

  useEscapeLayer('servicePanel', open, closeToButton);
  useCloseOutside(container, open, () => {
    setOpen(false);
  });

  return (
    <div ref={container} className={styles.service}>
      <Button
        ref={button}
        variant="text"
        className={styles.button}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open) closeToButton();
          else setOpen(true);
        }}
      >
        {report.count > 0 ? copy.service.buttonWithCount(report.count) : copy.service.button}
      </Button>
      {open && (
        <Suspense fallback={null}>
          <ServicePanel id={panelId} report={report} />
        </Suspense>
      )}
    </div>
  );
}
