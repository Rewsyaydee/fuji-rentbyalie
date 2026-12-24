const DAY_MS = 86_400_000;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** Parse a YYYY-MM-DD date-only string as a UTC midnight date. */
export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODateUTC(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDaysISO(value: string, amount: number): string {
  const date = parseDateOnly(value);
  date.setUTCDate(date.getUTCDate() + amount);
  return toISODateUTC(date);
}

export function formatDateShort(value: string): string {
  const date = parseDateOnly(value);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatRangeShort(start: string, end: string): string {
  if (start === end) return formatDateShort(start);
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

/** Today in the visitor's local timezone, as YYYY-MM-DD. */
export function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Monday-first month grid. Leading/trailing cells are null. */
export function monthMatrix(year: number, monthIndex: number): (string | null)[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const leading = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${year}-${pad(monthIndex + 1)}-${pad(day)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function eachDayISO(start: string, end: string): string[] {
  const s = parseDateOnly(start).getTime();
  const e = parseDateOnly(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return [];
  const days: string[] = [];
  for (let t = s; t <= e && days.length < 800; t += DAY_MS) {
    days.push(toISODateUTC(new Date(t)));
  }
  return days;
}

export interface DateRange {
  start: string;
  end: string;
}

export function isDayBusy(day: string, ranges: DateRange[]): boolean {
  return ranges.some((range) => day >= range.start && day <= range.end);
}

export function doesRangeHitBusy(
  start: string,
  end: string,
  ranges: DateRange[],
): boolean {
  return ranges.some((range) => start <= range.end && end >= range.start);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
