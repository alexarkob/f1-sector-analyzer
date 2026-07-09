import type { LocationSample, Point2D, TrackOutline } from "./types";

function downsample(points: Point2D[], maxPoints: number): Point2D[] {
  if (points.length <= maxPoints) return points;
  const step = (points.length - 1) / (maxPoints - 1);
  const result: Point2D[] = [];
  for (let i = 0; i < maxPoints; i++) {
    result.push(points[Math.round(i * step)]);
  }
  return result;
}

export function locationsToPoints(samples: LocationSample[]): Point2D[] {
  return samples
    .filter((s) => Number.isFinite(s.x) && Number.isFinite(s.y))
    .map((s) => ({ x: s.x, y: -s.y })); // flip Y for screen coords
}

function pathFromPoints(points: Point2D[]): string {
  if (points.length === 0) return "";
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}

export function cumulativeDistances(points: Point2D[]): number[] {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    distances.push(distances[i - 1] + Math.hypot(dx, dy));
  }
  return distances;
}

function sliceByProgress(
  points: Point2D[],
  distances: number[],
  start: number,
  end: number,
): Point2D[] {
  if (points.length < 2) return points;
  const total = distances[distances.length - 1] || 1;
  const startDist = Math.min(1, Math.max(0, start)) * total;
  const endDist = Math.min(1, Math.max(0, end)) * total;

  const slice: Point2D[] = [];
  const startPt = pointAtDistance(points, distances, startDist);
  const endPt = pointAtDistance(points, distances, endDist);
  if (startPt) slice.push(startPt);

  for (let i = 0; i < points.length; i++) {
    if (distances[i] > startDist && distances[i] < endDist) {
      slice.push(points[i]);
    }
  }
  if (endPt) slice.push(endPt);
  return slice.length >= 2 ? slice : points.slice(0, 2);
}

function pointAtDistance(
  points: Point2D[],
  distances: number[],
  target: number,
): Point2D | null {
  if (points.length === 0) return null;
  if (points.length === 1) return points[0];
  let i = 1;
  while (i < distances.length && distances[i] < target) i++;
  if (i >= distances.length) return points[points.length - 1];
  const prev = distances[i - 1];
  const next = distances[i];
  const span = next - prev || 1;
  const t = (target - prev) / span;
  return {
    x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
    y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
  };
}

export function buildTrackOutline(
  samples: LocationSample[],
  sectorRatios: [number, number] = [1 / 3, 2 / 3],
): TrackOutline | null {
  const raw = locationsToPoints(samples);
  if (raw.length < 20) return null;

  const points = downsample(raw, 280);
  const distances = cumulativeDistances(points);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }

  const pad = Math.max((maxX - minX) * 0.08, (maxY - minY) * 0.08, 200);
  const bounds: [number, number, number, number] = [
    minX - pad,
    minY - pad,
    maxX - minX + pad * 2,
    maxY - minY + pad * 2,
  ];
  const viewBox = `${bounds[0]} ${bounds[1]} ${bounds[2]} ${bounds[3]}`;

  const [s1, s2] = sectorRatios;
  const sector1 = sliceByProgress(points, distances, 0, s1);
  const sector2 = sliceByProgress(points, distances, s1, s2);
  const sector3 = sliceByProgress(points, distances, s2, 1);

  return {
    points,
    pathD: pathFromPoints(points),
    pathSector1: pathFromPoints(sector1),
    pathSector2: pathFromPoints(sector2),
    pathSector3: pathFromPoints(sector3),
    viewBox,
    bounds,
    sectorBoundaries: sectorRatios,
  };
}

export function pointAtProgress(
  points: Point2D[],
  progress: number,
): Point2D | null {
  if (points.length === 0) return null;
  const distances = cumulativeDistances(points);
  const total = distances[distances.length - 1];
  if (total <= 0) return points[0];
  const target = Math.min(1, Math.max(0, progress)) * total;
  return pointAtDistance(points, distances, target);
}

/** Unit tangent + normal at a progress along the track (for offsetting stacked dots). */
export function tangentAtProgress(
  points: Point2D[],
  progress: number,
): { tx: number; ty: number; nx: number; ny: number } {
  if (points.length < 2) return { tx: 1, ty: 0, nx: 0, ny: 1 };
  const distances = cumulativeDistances(points);
  const total = distances[distances.length - 1] || 1;
  const target = Math.min(1, Math.max(0, progress)) * total;
  let i = 1;
  while (i < distances.length && distances[i] < target) i++;
  i = Math.min(Math.max(i, 1), points.length - 1);
  const dx = points[i].x - points[i - 1].x;
  const dy = points[i].y - points[i - 1].y;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  return { tx, ty, nx: -ty, ny: tx };
}

export function progressAlongTrack(
  points: Point2D[],
  sample: Point2D,
): number {
  if (points.length < 2) return 0;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(points[i].x - sample.x, points[i].y - sample.y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  const distances = cumulativeDistances(points);
  const total = distances[distances.length - 1] || 1;
  return distances[bestIdx] / total;
}

export function sectorRatiosFromTimes(
  s1?: number,
  s2?: number,
  s3?: number,
): [number, number] {
  if (s1 && s2 && s3) {
    const total = s1 + s2 + s3;
    return [s1 / total, (s1 + s2) / total];
  }
  return [1 / 3, 2 / 3];
}

export function parseViewBox(viewBox: string): [number, number, number, number] {
  const parts = viewBox.split(/\s+/).map(Number);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 1, parts[3] || 1];
}
