// Run-time values (tooltip position, measured heights, virtual-row offsets) go into CSS custom properties through
// the CSSOM, which the CSP allows, so markup never carries a style attribute (spec §9.3; lint bans JSX `style`).

export type CssVarName = `--${string}`;

export function setCssVar(element: HTMLElement, name: CssVarName, value: string): void {
  element.style.setProperty(name, value);
}

export function clearCssVar(element: HTMLElement, name: CssVarName): void {
  element.style.removeProperty(name);
}

/** 12 → '12px'. */
export function px(value: number): string {
  return `${String(value)}px`;
}
