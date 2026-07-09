import { locationsToPoints, cumulativeDistances } from "./track";
import type {
  CarDataSample,
  DriverTelemetry,
  LocationSample,
  Point2D,
  TelemetryPoint,
} from "./types";

function parseTime(iso: string): number {
  return new Date(iso).getTime();
}

function nearestCarData(
  samples: CarDataSample[],
  targetMs: number,
): CarDataSample | null {
  if (samples.length === 0) return null;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (parseTime(samples[mid].date) < targetMs) lo = mid + 1;
    else hi = mid;
  }
  const candidates = [lo, Math.max(0, lo - 1)];
  let best = samples[candidates[0]];
  let bestDelta = Math.abs(parseTime(best.date) - targetMs);
  for (const idx of candidates) {
    const sample = samples[idx];
    const delta = Math.abs(parseTime(sample.date) - targetMs);
    if (delta < bestDelta) {
      best = sample;
      bestDelta = delta;
    }
  }
  return best;
}

export function buildDriverTelemetry(
  driverNumber: number,
  acronym: string,
  teamColour: string,
  locations: LocationSample[],
  carData: CarDataSample[],
  lapStartIso: string,
  lapDuration: number,
  _trackPoints: Point2D[],
  extras?: {
    last_name?: string;
    full_name?: string;
    helmet_url?: string | null;
  },
): DriverTelemetry {
  const startMs = parseTime(lapStartIso);
  const duration = Math.max(lapDuration, 0.001);
  const sortedLoc = [...locations].sort(
    (a, b) => parseTime(a.date) - parseTime(b.date),
  );
  const sortedCar = [...carData].sort(
    (a, b) => parseTime(a.date) - parseTime(b.date),
  );

  const locPoints = locationsToPoints(sortedLoc);
  const distances = cumulativeDistances(locPoints);

  // Progress is time-normalized so every driver advances together in replay
  const points: TelemetryPoint[] = sortedLoc.map((sample, i) => {
    const t = Math.max(0, (parseTime(sample.date) - startMs) / 1000);
    const mapped = locPoints[i];
    const car = nearestCarData(sortedCar, parseTime(sample.date));
    const progress = Math.min(1, Math.max(0, t / duration));

    return {
      t,
      progress,
      distance: distances[i] ?? 0,
      x: mapped.x,
      y: mapped.y,
      brake: car?.brake ?? 0,
      throttle: car?.throttle ?? 0,
      speed: car?.speed ?? 0,
    };
  });

  return {
    driver_number: driverNumber,
    acronym,
    team_colour: teamColour,
    last_name: extras?.last_name,
    full_name: extras?.full_name,
    helmet_url: extras?.helmet_url,
    points,
  };
}

export function downsampleTelemetry(
  points: TelemetryPoint[],
  maxPoints = 180,
): TelemetryPoint[] {
  if (points.length <= maxPoints) return points;
  const step = (points.length - 1) / (maxPoints - 1);
  const result: TelemetryPoint[] = [];
  for (let i = 0; i < maxPoints; i++) {
    result.push(points[Math.round(i * step)]);
  }
  return result;
}

/** Interpolate telemetry fields at a given lap progress (0–1). */
export function sampleAtProgress(
  points: TelemetryPoint[],
  progress: number,
): TelemetryPoint | null {
  if (points.length === 0) return null;
  const p = Math.min(1, Math.max(0, progress));
  if (p <= points[0].progress) return points[0];
  if (p >= points[points.length - 1].progress) return points[points.length - 1];

  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi - 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (points[mid].progress < p) lo = mid;
    else hi = mid;
  }
  const a = points[lo];
  const b = points[hi];
  const span = b.progress - a.progress || 1;
  const t = (p - a.progress) / span;
  return {
    t: a.t + (b.t - a.t) * t,
    progress: p,
    distance: a.distance + (b.distance - a.distance) * t,
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    brake: a.brake + (b.brake - a.brake) * t,
    throttle: a.throttle + (b.throttle - a.throttle) * t,
    speed: a.speed + (b.speed - a.speed) * t,
  };
}
