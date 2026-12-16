// A table inside AI text (answers carry Markdown tables, c:428). A wide one scrolls sideways inside the answer
// instead of widening the drawer; nothing is clipped (t:2021).
import type { ComponentPropsWithoutRef } from 'react';
import type { ExtraProps } from 'react-markdown';
import styles from './Markdown.module.css';

export function MarkdownTable({ children }: ComponentPropsWithoutRef<'table'> & ExtraProps) {
  return (
    <div className={styles.tableScroll}>
      <table>{children}</table>
    </div>
  );
}
