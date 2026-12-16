// Joins CSS module class names, skipping the ones a condition turned off: cx(styles.chip, pressed && styles.on).

export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
