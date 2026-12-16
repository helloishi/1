// The body of one drawer tab: its full name as the heading (`Places AI named`, `Questions`, `Answers`; t:459, t:1410),
// then its content. h3, under the drawer's h2 title; AI text headings are demoted below it (spec §5.7.3).
import type { ReactNode } from 'react';
import styles from './TabSection.module.css';

export interface TabSectionProps {
  heading: string;
  children: ReactNode;
}

export function TabSection({ heading, children }: TabSectionProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{heading}</h3>
      {children}
    </section>
  );
}
