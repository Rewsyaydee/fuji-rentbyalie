import { addDaysISO, type DateRange } from "./dates";

export type BusyRange = DateRange;

interface IcsProp {
  name: string;
  params: Record<string, string>;
  value: string;
}

interface IcsEvent {
  dtstart?: IcsProp;
  dtend?: IcsProp;
}

/** RFC 5545 line unfolding: CRLF + space/tab continuations. */
function unfold(ics: string): string[] {
  const raw = ics.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const lines: string[] = [];
  for (const line of raw) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function parseProp(line: string): IcsProp | null {
  const colon = line.indexOf(":");
  if (colon === -1) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const [name, ...rawParams] = head.split(";");
  const params: Record<string, string> = {};
  for (const rawParam of rawParams) {
    const eq = rawParam.indexOf("=");
    if (eq === -1) continue;
    const key = rawParam.slice(0, eq).toUpperCase();
    const val = rawParam.slice(eq + 1).replace(/^"|"$/g, "");
    params[key] = val;
  }
  return { name: name.toUpperCase(), params, value: value.trim() };
}

function parseEvents(ics: string): IcsEvent[] {
  const lines = unfold(ics);
  const events: IcsEvent[] = [];
  let current: IcsEvent | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) events.push(current);
      current = null;
      continue;
    }
    if (!current) continue;
    if (line.startsWith("DTSTART")) {
      const prop = parseProp(line);
      if (prop) current.dtstart = prop;
    } else if (line.startsWith("DTEND")) {
      const prop = parseProp(line);
      if (prop) current.dtend = prop;
    }
  }
  return events;
}

function isDateOnly(prop: IcsProp): boolean {
  const raw = prop.value.replace(/[^0-9TZ]/g, "");
  return prop.params.VALUE === "DATE" || /^\d{8}$/.test(raw);
}

function compactDateToISO(value: string): string {
  const clean = value.replace(/[^0-9]/g, "");
  return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
}

const KL_TZ = "Asia/Kuala_Lumpur";
const klFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: KL_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function klDateFromMs(ms: number): string {
  const parts = klFormatter.formatToParts(new Date(ms));
  const pick = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

/**
 * Convert an ICS DATE-TIME value to an absolute timestamp.
 * UTC values ("Z") are exact; floating / TZID values are read as
 * Asia/Kuala_Lumpur wall time (Google's calendar is set to MYT).
 */
function icsDateTimeToMs(value: string): number | null {
  const match = value.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/,
  );
  if (!match) return null;
  const [, y, mo, d, hh, mi, ss, z] = match;
  const utc = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(hh),
    Number(mi),
    Number(ss ?? "0"),
  );
  return z === "Z" ? utc : utc - 8 * 3_600_000;
}

function eventToRange(event: IcsEvent): BusyRange | null {
  if (!event.dtstart) return null;

  const startIsDate = isDateOnly(event.dtstart);
  const endIsDate = event.dtend ? isDateOnly(event.dtend) : false;

  if (startIsDate) {
    const start = compactDateToISO(event.dtstart.value);
    // All-day DTEND is exclusive in RFC 5545.
    const exclusiveEnd =
      event.dtend && endIsDate
        ? compactDateToISO(event.dtend.value)
        : addDaysISO(start, 1);
    let end = addDaysISO(exclusiveEnd, -1);
    if (end < start) end = start;
    return { start, end };
  }

  const startMs = icsDateTimeToMs(event.dtstart.value);
  if (startMs === null) return null;
  const start = klDateFromMs(startMs);

  if (!event.dtend) return { start, end: start };

  if (endIsDate) {
    const end = addDaysISO(compactDateToISO(event.dtend.value), -1);
    return { start, end: end < start ? start : end };
  }

  const endMs = icsDateTimeToMs(event.dtend.value);
  if (endMs === null) return { start, end: start };
  // A timed event ending at 00:00 should not claim the next day.
  const end = klDateFromMs(Math.max(startMs, endMs - 1000));
  return { start, end: end < start ? start : end };
}

/** Merge overlapping or adjacent inclusive date ranges. */
export function mergeBusyRanges(ranges: BusyRange[]): BusyRange[] {
  const sorted = ranges
    .filter((range) => range.start <= range.end)
    .sort(
      (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end),
    );
  const merged: BusyRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range.start <= addDaysISO(last.end, 1)) {
      if (range.end > last.end) last.end = range.end;
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/**
 * Parse a Google Calendar .ics feed into busy date ranges.
 * Only date ranges leave this function — event titles, descriptions and
 * attendee details are never returned.
 *
 * Recurring events (RRULE) are not expanded; only their first occurrence is used.
 */
export function parseBusyRanges(ics: string): BusyRange[] {
  const events = parseEvents(ics);
  const ranges: BusyRange[] = [];
  for (const event of events) {
    const range = eventToRange(event);
    if (range) ranges.push(range);
  }
  return mergeBusyRanges(ranges);
}
