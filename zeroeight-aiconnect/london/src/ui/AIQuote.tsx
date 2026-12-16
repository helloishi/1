// An AI text block (t:1531; spec §7.4): the service line above in 12/16 --ink-3, then the text with a 2 px
// --quote-rule line at its start. AI text may be in any script, so the body carries dir="auto" and the CSS uses
// logical properties (t:581). Either part can be left out: a mention without context shows the service line only.
import type { ReactNode } from 'react';
import { SeparatedText } from './SeparatedText';
import styles from './AIQuote.module.css';

export interface AIQuoteProps {
  /** '{model} · {date}' (copy.answer.serviceLine). */
  serviceLine?: string;
  /** The AI text: a Markdown answer or a plain-text mention context. */
  children?: ReactNode;
}

export function AIQuote({ serviceLine, children }: AIQuoteProps) {
  const hasText = children !== undefined && children !== null && children !== '';
  return (
    <figure className={styles.quote}>
      {serviceLine !== undefined && (
        <figcaption className={styles.serviceLine}>
          <SeparatedText text={serviceLine} />
        </figcaption>
      )}
      {hasText && (
        <div className={styles.text} dir="auto">
          {children}
        </div>
      )}
    </figure>
  );
}
