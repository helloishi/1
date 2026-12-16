// An empty tab body's message (t:281-282): the sentence in body text, then the secondary buttons that bring answers
// back, if any, wrapping as needed (t:1519-1523).
import type { ReactNode } from 'react';
import { SeparatedText } from '../../../ui/SeparatedText';
import styles from './EmptyMessage.module.css';

export interface EmptyMessageProps {
  sentence: string;
  /** The way-out buttons; none, and the row is not drawn. */
  children?: ReactNode;
}

export function EmptyMessage({ sentence, children }: EmptyMessageProps) {
  return (
    <div className={styles.empty}>
      <p className={styles.sentence}>
        <SeparatedText text={sentence} />
      </p>
      <div className={styles.buttons}>{children}</div>
    </div>
  );
}
