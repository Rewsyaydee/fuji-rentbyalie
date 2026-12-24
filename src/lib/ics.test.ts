import { describe, expect, it } from "vitest";
import { doesRangeHitBusy } from "./dates";
import { mergeBusyRanges, parseBusyRanges } from "./ics";

function calendar(...events: string[]): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//test//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

function event(lines: string[]): string {
  return ["BEGIN:VEVENT", ...lines, "END:VEVENT"].join("\r\n");
}

describe("parseBusyRanges — all-day events", () => {
  it("treats DTEND as exclusive for a single all-day event", () => {
    const ics = calendar(
      event([
        "UID:single",
        "SUMMARY:Private booking — must never leak",
        "DTSTART;VALUE=DATE:20270115",
        "DTEND;VALUE=DATE:20270116",
      ]),
    );

    const ranges = parseBusyRanges(ics);
    expect(ranges).toEqual([{ start: "2027-01-15", end: "2027-01-15" }]);
    expect(Object.keys(ranges[0]).sort()).toEqual(["end", "start"]);
  });

  it("handles a multi-day all-day event with exclusive DTEND", () => {
    const ics = calendar(
      event([
        "DTSTART;VALUE=DATE:20270110",
        "DTEND;VALUE=DATE:20270113",
      ]),
    );

    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-10", end: "2027-01-12" },
    ]);
  });

  it("falls back to a single day when DTEND is missing", () => {
    const ics = calendar(event(["DTSTART;VALUE=DATE:20270118"]));
    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-18", end: "2027-01-18" },
    ]);
  });
});

describe("parseBusyRanges — timed events", () => {
  it("converts UTC times to Asia/Kuala_Lumpur dates", () => {
    // 16:00 UTC on 9 Jan = 00:00 MYT on 10 Jan
    const ics = calendar(
      event([
        "DTSTART:20270109T160000Z",
        "DTEND:20270109T180000Z",
        "SUMMARY:Midnight booking",
      ]),
    );

    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-10", end: "2027-01-10" },
    ]);
  });

  it("reads TZID wall time without shifting the date", () => {
    const ics = calendar(
      event([
        "DTSTART;TZID=Asia/Kuala_Lumpur:20270120T200000",
        "DTEND;TZID=Asia/Kuala_Lumpur:20270120T213000",
      ]),
    );
    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-20", end: "2027-01-20" },
    ]);
  });

  it("does not claim the next day when a timed event ends at midnight", () => {
    const ics = calendar(
      event([
        "DTSTART;TZID=Asia/Kuala_Lumpur:20270121T220000",
        "DTEND;TZID=Asia/Kuala_Lumpur:20270122T000000",
      ]),
    );
    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-21", end: "2027-01-21" },
    ]);
  });

  it("spans both dates for an overnight event", () => {
    const ics = calendar(
      event([
        "DTSTART;TZID=Asia/Kuala_Lumpur:20270110T230000",
        "DTEND;TZID=Asia/Kuala_Lumpur:20270111T010000",
      ]),
    );
    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-01-10", end: "2027-01-11" },
    ]);
  });
});

describe("parseBusyRanges — robustness", () => {
  it("unfolds folded lines without losing the event", () => {
    const ics = calendar(
      event([
        "DTSTART;VALUE=DATE:20270201",
        "DTEND;VALUE=DATE:20270202",
        "DESCRIPTION:A very long description that is folded",
        " across two lines by the calendar exporter",
      ]),
    );
    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-02-01", end: "2027-02-01" },
    ]);
  });

  it("merges overlapping and adjacent events", () => {
    const ics = calendar(
      event(["DTSTART;VALUE=DATE:20270301", "DTEND;VALUE=DATE:20270303"]),
      event(["DTSTART;VALUE=DATE:20270303", "DTEND;VALUE=DATE:20270305"]),
      event(["DTSTART;VALUE=DATE:20270310", "DTEND;VALUE=DATE:20270311"]),
    );

    expect(parseBusyRanges(ics)).toEqual([
      { start: "2027-03-01", end: "2027-03-04" },
      { start: "2027-03-10", end: "2027-03-10" },
    ]);
  });

  it("ignores VEVENTs without a DTSTART", () => {
    expect(parseBusyRanges(calendar(event(["SUMMARY:No dates"])))).toEqual([]);
  });
});

describe("busy-date intersection", () => {
  const busy = [{ start: "2027-01-10", end: "2027-01-12" }];

  it("blocks ranges that touch a busy day", () => {
    expect(doesRangeHitBusy("2027-01-12", "2027-01-14", busy)).toBe(true);
    expect(doesRangeHitBusy("2027-01-08", "2027-01-10", busy)).toBe(true);
  });

  it("allows ranges on either side", () => {
    expect(doesRangeHitBusy("2027-01-13", "2027-01-14", busy)).toBe(false);
    expect(doesRangeHitBusy("2027-01-08", "2027-01-09", busy)).toBe(false);
  });
});

describe("mergeBusyRanges", () => {
  it("leaves a gap when ranges do not touch", () => {
    expect(
      mergeBusyRanges([
        { start: "2027-05-01", end: "2027-05-02" },
        { start: "2027-05-04", end: "2027-05-05" },
      ]),
    ).toHaveLength(2);
  });
});
