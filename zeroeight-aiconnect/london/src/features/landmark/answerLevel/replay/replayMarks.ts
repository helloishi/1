// What a running replay tells the place list below the answer (L-2e spec §4.1): which places have lit so far, and,
// once it ends, which were not found word for word in the text. Types only.

export interface ReplayMarks {
  /** Ordinals of the places the typing has reached. */
  lit: ReadonlySet<number>;
  /** At the end: ordinals named only in a part we don't show word for word. */
  notShown: ReadonlySet<number>;
}
