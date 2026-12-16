// Europe/London calendar dates and their on-screen formats. A date is a 'YYYY-MM-DD' string; arithmetic goes
// through Date.UTC so DST never shifts a day, and windows compare as strings. The time of day is shown only in the
// service panel (L-2c §4.2: when data loaded, when a request failed). Spec §5.5.2; t:67, t:1189, t:1530, t:1609, t:1842.

/** A calendar date in Europe/London, 'YYYY-MM-DD'. */
export type LondonDate = string;

/** An inclusive range of calendar dates. */
export interface DateWindow {
  from: LondonDate;
  to: LondonDate;
}

const LONDON_DATE_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Month names as the TZ writes them: 'Sep', not the platform's 'Sept' (t:765, t:1423, O-22). */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Full month names, for the dates of open-data copies in prose (L-2d §3.8: 'December 2025', '1 December 2026'). */
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const DAY_MS = 24 * 60 * 60 * 1000;

interface DateParts {
  year: number;
  month: number;
  day: number;
}

// ---------------------------------------------------------------- reading and checking

/** The Europe/London calendar date of an instant: '2026-10-24T23:30:00Z' → '2026-10-25' (t:1609). */
export function londonDate(instant: string | Date): LondonDate {
  const parts = LONDON_DATE_PARTS.formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Today in Europe/London: the default `Up to` (O-5). */
export function todayLondon(now: Date = new Date()): LondonDate {
  return londonDate(now);
}

/** True for a real calendar date in 'YYYY-MM-DD' form ('2026-13-40' is not). */
export function isLondonDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  return fromUtcMs(toUtcMs(value)) === value;
}

// ---------------------------------------------------------------- arithmetic

/** The date `days` later (negative: earlier). */
export function addDays(date: LondonDate, days: number): LondonDate {
  return fromUtcMs(toUtcMs(date) + days * DAY_MS);
}

/** The period window: [`to` − (days − 1) … `to`], inclusive (t:1842). 30 days up to 17 Nov = 19 Oct–17 Nov. */
export function periodWindow(to: LondonDate, days: number): DateWindow {
  return { from: addDays(to, -(days - 1)), to };
}

export function isInWindow(date: LondonDate, window: DateWindow): boolean {
  return window.from <= date && date <= window.to;
}

// ---------------------------------------------------------------- formats

/** '17 Nov 2026' (t:765). */
export function formatDate(date: LondonDate): string {
  const { year, month, day } = partsOf(date);
  return `${String(day)} ${monthName(month)} ${String(year)}`;
}

/**
 * A window with an en dash and no spaces (t:1530): '3–17 Nov 2026', '19 Oct–17 Nov 2026',
 * '28 Dec 2026–3 Jan 2027'. A one-day window is the date alone.
 */
export function formatRange(from: LondonDate, to: LondonDate): string {
  if (from === to) return formatDate(to);
  const a = partsOf(from);
  const b = partsOf(to);
  if (a.year !== b.year) return `${formatDate(from)}–${formatDate(to)}`;
  if (a.month !== b.month) return `${String(a.day)} ${monthName(a.month)}–${formatDate(to)}`;
  return `${String(a.day)}–${formatDate(to)}`;
}

/**
 * Dates of a short list, ascending, for the `Asked on …` rule (t:1843 rule 5): the year appears only after the
 * last date, unless the years differ; then every date carries its year. ['20 Oct', '3 Nov', '17 Nov 2026'].
 */
export function formatDateSeries(dates: readonly LondonDate[]): string[] {
  const years = new Set(dates.map((date) => partsOf(date).year));
  if (years.size > 1) return dates.map(formatDate);
  return dates.map((date, i) => (i === dates.length - 1 ? formatDate(date) : formatDayMonth(date)));
}

/** 'December 2025': when a data source was last updated (L-2d §3.8). */
export function formatMonthYearLong(date: LondonDate): string {
  const { year, month } = partsOf(date);
  return `${longMonthName(month)} ${String(year)}`;
}

/** '1 December 2026': the date of our copy of a register (L-2d §3.8). */
export function formatDateLong(date: LondonDate): string {
  const { year, month, day } = partsOf(date);
  return `${String(day)} ${longMonthName(month)} ${String(year)}`;
}

/**
 * Two dates as a range, '13 November to 1 December 2026' (the year once when both share it), or one date when they are
 * the same day: the dates of the FSA register files (L-2d §3.8).
 */
export function formatDateRangeLong(from: LondonDate, to: LondonDate): string {
  if (from === to) return formatDateLong(to);
  const start = partsOf(from);
  const end = partsOf(to);
  const startWords =
    start.year === end.year
      ? `${String(start.day)} ${longMonthName(start.month)}`
      : formatDateLong(from);
  return `${startWords} to ${formatDateLong(to)}`;
}

/** The Europe/London time of an instant, '14:05' (service panel only, L-2c §4.2). */
export function formatTime(instant: number | string): string {
  return LONDON_TIME.format(new Date(instant));
}

/** '30 Nov 2026, 14:05' (service panel only: the app build's time, L-2c §4.2). */
export function formatDateTime(instant: number | string): string {
  return `${formatDate(londonDate(new Date(instant)))}, ${formatTime(instant)}`;
}

const LONDON_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// ---------------------------------------------------------------- helpers

function formatDayMonth(date: LondonDate): string {
  const { month, day } = partsOf(date);
  return `${String(day)} ${monthName(month)}`;
}

function monthName(month: number): string {
  const name = MONTHS[month - 1];
  if (name === undefined) throw new RangeError(`No month ${String(month)}`);
  return name;
}

function longMonthName(month: number): string {
  const name = MONTHS_LONG[month - 1];
  if (name === undefined) throw new RangeError(`No month ${String(month)}`);
  return name;
}

function partsOf(date: LondonDate): DateParts {
  const match = DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Not a YYYY-MM-DD date: ${date}`);
  const [, year, month, day] = match;
  return { year: Number(year), month: Number(month), day: Number(day) };
}

function toUtcMs(date: LondonDate): number {
  const { year, month, day } = partsOf(date);
  return Date.UTC(year, month - 1, day);
}

function fromUtcMs(ms: number): LondonDate {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getUTCFullYear())}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
