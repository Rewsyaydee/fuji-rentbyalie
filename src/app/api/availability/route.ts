import { NextResponse } from "next/server";
import { parseBusyRanges } from "@/lib/ics";

export const revalidate = 300;

/**
 * Availability feed for the booking calendar.
 * Only date ranges leave this route — never event titles or descriptions.
 */
export async function GET() {
  const icsUrl = process.env.GCAL_ICS_URL;

  if (!icsUrl) {
    return NextResponse.json({ source: "unconfigured", ranges: [] });
  }

  try {
    const response = await fetch(icsUrl, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "text/calendar" },
    });

    if (!response.ok) {
      throw new Error(`Calendar responded with ${response.status}`);
    }

    const text = await response.text();
    const ranges = parseBusyRanges(text);

    return NextResponse.json({ source: "ics", ranges });
  } catch {
    return NextResponse.json({ source: "error", ranges: [] });
  }
}
