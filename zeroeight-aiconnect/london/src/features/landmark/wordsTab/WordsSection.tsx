// One section of the Words tab (L-2e spec §4.2): an h3 under the drawer's title, then its lines. Set off from the one
// above by a rule, like `Where models disagree`.
import type { ReactNode, Ref } from 'react';
import styles from './WordsTab.module.css';

export interface WordsSectionProps {
  heading: string;
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}

export function WordsSection({ heading, children, ref }: WordsSectionProps) {
  return (
    <section ref={ref} className={styles.section}>
      <h3 className={styles.heading}>{heading}</h3>
      {children}
    </section>
  );
}
