import { NextRequest, NextResponse } from "next/server";
import { openf1Fetch } from "@/lib/openf1";
import { buildDriverAnalyses } from "@/lib/laps";
import { buildQualifyingResults } from "@/lib/results";
import {
  buildTrackOutline,
  sectorRatiosFromTimes,
} from "@/lib/track";
import type {
  AnalysisPayload,
  Driver,
  Lap,
  LocationSample,
  Meeting,
  QualSegment,
  Session,
  SessionResult,
} from "@/lib/types";

const SEGMENTS: QualSegment[] = ["Q1", "Q2", "Q3"];

async function loadTrackOutline(
  sessionKey: string,
  candidates: Array<{
    driver_number: number;
    date_start?: string;
    date_end?: string;
    sector_1?: number;
    sector_2?: number;
    sector_3?: number;
  }>,
) {
  for (const source of candidates.slice(0, 4)) {
    if (!source.date_start || !source.date_end) continue;
    try {
      const locations = await openf1Fetch<LocationSample[]>(
        "location",
        {
          session_key: sessionKey,
          driver_number: source.driver_number,
          "date>=": source.date_start,
          "date<=": source.date_end,
        },
        86400,
      );
      if (!locations || locations.length < 20) continue;

      const ratios = sectorRatiosFromTimes(
        source.sector_1,
        source.sector_2,
        source.sector_3,
      );
      const track = buildTrackOutline(locations, ratios);
      if (track) return track;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const sessionKey = request.nextUrl.searchParams.get("session_key");
  const segmentParam = (request.nextUrl.searchParams.get("segment") ??
    "Q3") as QualSegment;

  if (!sessionKey) {
    return NextResponse.json({ error: "session_key is required" }, { status: 400 });
  }
  if (!SEGMENTS.includes(segmentParam)) {
    return NextResponse.json(
      { error: "segment must be Q1, Q2, or Q3" },
      { status: 400 },
    );
  }

  try {
    // Fetch core session metadata first, then fan out — reduces burst 429s.
    const sessions = await openf1Fetch<Session[]>(
      "sessions",
      { session_key: sessionKey },
      86400,
    );
    const session = sessions[0];
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const [drivers, laps, results, meetings] = await Promise.all([
      openf1Fetch<Driver[]>("drivers", { session_key: sessionKey }, 86400),
      openf1Fetch<Lap[]>("laps", { session_key: sessionKey }, 86400),
      openf1Fetch<SessionResult[]>(
        "session_result",
        { session_key: sessionKey },
        86400,
      ),
      openf1Fetch<Meeting[]>(
        "meetings",
        { meeting_key: session.meeting_key },
        86400,
      ),
    ]);

    const meeting = meetings[0];
    const uniqueDrivers = Array.from(
      new Map(drivers.map((d) => [d.driver_number, d])).values(),
    );

    const analyses = buildDriverAnalyses(
      uniqueDrivers,
      laps,
      results,
      segmentParam,
      session.year,
    );

    const outlineCandidates = analyses.filter(
      (d) => d.available && d.date_start && d.date_end,
    );

    const track = await loadTrackOutline(sessionKey, outlineCandidates);
    const qualifyingResults = buildQualifyingResults(
      uniqueDrivers,
      results,
      session.year,
    );

    const payload: AnalysisPayload = {
      meta: {
        session_key: session.session_key,
        meeting_name: meeting?.meeting_name ?? session.circuit_short_name,
        circuit_short_name: session.circuit_short_name,
        country_name: session.country_name,
        year: session.year,
        date_start: session.date_start,
      },
      segment: segmentParam,
      drivers: analyses,
      qualifyingResults,
      track,
    };

    return NextResponse.json(payload);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to build analysis";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
