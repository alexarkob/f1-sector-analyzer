import { formatDriverName } from "./format";
import { pickPrimaryHelmetUrl } from "./helmetAssets";
import { teamColorHex } from "./openf1";
import type {
  Driver,
  DriverLapAnalysis,
  Lap,
  QualSegment,
  SessionResult,
} from "./types";

const SEGMENT_INDEX: Record<QualSegment, number> = {
  Q1: 0,
  Q2: 1,
  Q3: 2,
};

export function getSegmentTargetDuration(
  result: SessionResult | undefined,
  segment: QualSegment,
): number | null {
  if (!result?.duration) return null;
  const { duration } = result;
  if (Array.isArray(duration)) {
    const value = duration[SEGMENT_INDEX[segment]];
    return typeof value === "number" ? value : null;
  }
  // Non-array duration only meaningful for overall best; treat as Q3-ish fallback
  if (segment === "Q3" && typeof duration === "number") return duration;
  return null;
}

function findMatchingLap(
  laps: Lap[],
  target: number | null,
): Lap | undefined {
  const candidates = laps.filter(
    (lap) =>
      lap.lap_duration != null &&
      lap.date_start != null &&
      !lap.is_pit_out_lap &&
      lap.duration_sector_1 != null &&
      lap.duration_sector_2 != null &&
      lap.duration_sector_3 != null,
  );

  if (candidates.length === 0) return undefined;

  if (target != null) {
    const matched = candidates
      .map((lap) => ({
        lap,
        delta: Math.abs((lap.lap_duration as number) - target),
      }))
      .sort((a, b) => a.delta - b.delta)[0];

    // Prefer the lap that matches session_result for this Q segment.
    // Allow a slightly wider tolerance for rounding / timing feed drift.
    if (matched && matched.delta < 0.25) {
      return matched.lap;
    }
    return undefined;
  }

  return candidates.reduce((best, lap) =>
    (lap.lap_duration as number) < (best.lap_duration as number) ? lap : best,
  );
}

export function buildDriverAnalyses(
  drivers: Driver[],
  laps: Lap[],
  results: SessionResult[],
  segment: QualSegment,
  seasonYear = 2024,
): DriverLapAnalysis[] {
  const lapsByDriver = new Map<number, Lap[]>();
  for (const lap of laps) {
    const list = lapsByDriver.get(lap.driver_number) ?? [];
    list.push(lap);
    lapsByDriver.set(lap.driver_number, list);
  }

  const resultByDriver = new Map(
    results.map((result) => [result.driver_number, result]),
  );

  const analyses = drivers.map((driver) => {
    const result = resultByDriver.get(driver.driver_number);
    const target = getSegmentTargetDuration(result, segment);
    const driverLaps = lapsByDriver.get(driver.driver_number) ?? [];

    const base = {
      driver_number: driver.driver_number,
      acronym: driver.name_acronym,
      full_name: formatDriverName(driver),
      last_name: driver.last_name,
      team_name: driver.team_name,
      team_colour: teamColorHex(driver.team_colour),
      helmet_url: pickPrimaryHelmetUrl(driver, seasonYear),
      target_duration: target,
    };

    if (target == null) {
      return {
        ...base,
        available: false,
        reason: `No ${segment} time`,
      } satisfies DriverLapAnalysis;
    }

    const lap = findMatchingLap(driverLaps, target);
    if (!lap || !lap.date_start || lap.lap_duration == null) {
      return {
        ...base,
        available: false,
        reason: "Lap telemetry unavailable",
      } satisfies DriverLapAnalysis;
    }

    const dateEnd = new Date(
      new Date(lap.date_start).getTime() + lap.lap_duration * 1000 + 400,
    ).toISOString();

    return {
      ...base,
      available: true,
      lap_number: lap.lap_number,
      lap_duration: lap.lap_duration,
      date_start: lap.date_start,
      date_end: dateEnd,
      sector_1: lap.duration_sector_1 ?? undefined,
      sector_2: lap.duration_sector_2 ?? undefined,
      sector_3: lap.duration_sector_3 ?? undefined,
    } satisfies DriverLapAnalysis;
  });

  return (analyses as DriverLapAnalysis[]).sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    const aTime = a.lap_duration ?? Number.POSITIVE_INFINITY;
    const bTime = b.lap_duration ?? Number.POSITIVE_INFINITY;
    return aTime - bTime;
  });
}

export function lapEndIso(dateStart: string, lapDuration: number): string {
  return new Date(
    new Date(dateStart).getTime() + lapDuration * 1000 + 400,
  ).toISOString();
}
