// One notice line on --notice-bg with --ink text (t:1507): the failed-answers lines, the "not analysed yet" line above
// the Places caption and `This answer isn't available.` No icon, no colour for good or bad (t:1513-1515).
import type { ReactNode } from 'react';
import styles from './Notice.module.css';

export interface NoticeProps {
  children: ReactNode;
}

export function Notice({ children }: NoticeProps) {
  return <p className={styles.notice}>{children}</p>;
}
