// One section of the service panel (L-2c §4.2): its group label, then its lines.
import type { ReactNode } from 'react';
import styles from './ServiceSection.module.css';

export interface ServiceSectionProps {
  heading: string;
  children: ReactNode;
}

export function ServiceSection({ heading, children }: ServiceSectionProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{heading}</h3>
      {children}
    </section>
  );
}
