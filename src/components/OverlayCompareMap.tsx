"use client";

import { useMemo } from "react";
import { DriverHelmet } from "@/components/DriverHelmet";
import { HelmetSwatch } from "@/components/HelmetSwatch";
import { sampleAtProgress } from "@/lib/telemetry";
import { pointAtProgress, tangentAtProgress } from "@/lib/track";
import type { DriverTelemetry, TrackOutline } from "@/lib/types";

export type CompareMetric = "brake" | "throttle";

interface Props {
  track: TrackOutline;
  driverA: DriverTelemetry;
  driverB: DriverTelemetry;
  progress: number;
  metric: CompareMetric;
  seasonYear: number;
}

interface DiffSegment {
  d: string;
  color: string;
  width: number;
  opacity: number;
  delta: number;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function mixHex(a: string, b: string, t: number): string {
  const parse = (hex: string) => {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ] as const;
  };
  try {
    const [ar, ag, ab] = parse(a);
    const [br, bg, bb] = parse(b);
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const bl = Math.round(ab + (bb - ab) * t);
    return `rgb(${r},${g},${bl})`;
  } catch {
    return t > 0.5 ? b : a;
  }
}

function buildDiffSegments(
  track: TrackOutline,
  driverA: DriverTelemetry,
  driverB: DriverTelemetry,
  metric: CompareMetric,
  steps = 100,
): DiffSegment[] {
  const segments: DiffSegment[] = [];
  // Threshold so tiny noise doesn't light up the whole track
  const deadzone = 8;

  for (let i = 0; i < steps; i++) {
    const p0 = i / steps;
    const p1 = (i + 1) / steps;
    const a = pointAtProgress(track.points, p0);
    const b = pointAtProgress(track.points, p1);
    if (!a || !b) continue;

    const mid = (p0 + p1) / 2;
    const sa = sampleAtProgress(driverA.points, mid);
    const sb = sampleAtProgress(driverB.points, mid);
    const va = sa?.[metric] ?? 0;
    const vb = sb?.[metric] ?? 0;
    const delta = va - vb; // + => A higher, - => B higher
    const mag = Math.abs(delta);

    let color = "#3a4558";
    let opacity = 0.35;
    let width = 120;

    if (mag >= deadzone) {
      const intensity = clamp((mag - deadzone) / (100 - deadzone), 0, 1);
      const winnerColour =
        delta > 0 ? driverA.team_colour : driverB.team_colour;
      color = mixHex("#3a4558", winnerColour, 0.35 + intensity * 0.65);
      opacity = 0.55 + intensity * 0.4;
      width = 130 + intensity * 160;
    }

    segments.push({
      d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
      color,
      width,
      opacity,
      delta,
    });
  }
  return segments;
}

export function OverlayCompareMap({
  track,
  driverA,
  driverB,
  progress,
  metric,
  seasonYear,
}: Props) {
  const segments = useMemo(
    () => buildDiffSegments(track, driverA, driverB, metric),
    [track, driverA, driverB, metric],
  );

  const sampleA = sampleAtProgress(driverA.points, progress);
  const sampleB = sampleAtProgress(driverB.points, progress);
  const fallback = pointAtProgress(track.points, progress);
  const { nx, ny } = tangentAtProgress(track.points, progress);

  const posA = sampleA
    ? { x: sampleA.x - nx * 220, y: sampleA.y - ny * 220 }
    : fallback
      ? { x: fallback.x - nx * 220, y: fallback.y - ny * 220 }
      : null;
  const posB = sampleB
    ? { x: sampleB.x + nx * 220, y: sampleB.y + ny * 220 }
    : fallback
      ? { x: fallback.x + nx * 220, y: fallback.y + ny * 220 }
      : null;

  const valueA = sampleA?.[metric] ?? 0;
  const valueB = sampleB?.[metric] ?? 0;
  const deltaNow = valueA - valueB;
  const leaderNow =
    Math.abs(deltaNow) < 5
      ? "Similar"
      : deltaNow > 0
        ? `${driverA.acronym} +${Math.round(deltaNow)}%`
        : `${driverB.acronym} +${Math.round(Math.abs(deltaNow))}%`;

  const metricLabel = metric === "brake" ? "Brake" : "Throttle";

  // Summary: share of track where each driver is clearly higher
  const summary = useMemo(() => {
    let aWins = 0;
    let bWins = 0;
    let similar = 0;
    for (const seg of segments) {
      if (seg.delta > 8) aWins++;
      else if (seg.delta < -8) bWins++;
      else similar++;
    }
    const total = segments.length || 1;
    return {
      aPct: Math.round((aWins / total) * 100),
      bPct: Math.round((bWins / total) * 100),
      similarPct: Math.round((similar / total) * 100),
    };
  }, [segments]);

  return (
    <div className="overlay-compare">
      <div className="overlay-compare-stats">
        <div className="overlay-driver-stat">
          <HelmetSwatch
            acronym={driverA.acronym}
            teamColour={driverA.team_colour}
            seasonYear={seasonYear}
            lastName={driverA.last_name}
            fullName={driverA.full_name}
            helmetUrl={driverA.helmet_url}
          />
          <span className="mono overlay-acronym">{driverA.acronym}</span>
          <span className="overlay-stat-value mono">
            {Math.round(valueA)}%
          </span>
        </div>
        <div className="overlay-delta mono">
          <span className="overlay-delta-label">{metricLabel} delta</span>
          <span className="overlay-delta-value">{leaderNow}</span>
        </div>
        <div className="overlay-driver-stat is-right">
          <span className="overlay-stat-value mono">
            {Math.round(valueB)}%
          </span>
          <span className="mono overlay-acronym">{driverB.acronym}</span>
          <HelmetSwatch
            acronym={driverB.acronym}
            teamColour={driverB.team_colour}
            seasonYear={seasonYear}
            lastName={driverB.last_name}
            fullName={driverB.full_name}
            helmetUrl={driverB.helmet_url}
          />
        </div>
      </div>

      <div className="overlay-compare-canvas">
        <svg
          className="overlay-compare-svg"
          viewBox={track.viewBox}
          role="img"
          aria-label={`${driverA.acronym} vs ${driverB.acronym} ${metricLabel} overlay`}
        >
          <path
            d={track.pathD}
            fill="none"
            stroke="#1a1f28"
            strokeWidth={520}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Neutral base line */}
          <path
            d={track.pathD}
            fill="none"
            stroke="#2a3140"
            strokeWidth={110}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.9}
          />
          {segments.map((seg, i) => (
            <path
              key={i}
              d={seg.d}
              fill="none"
              stroke={seg.color}
              strokeWidth={seg.width}
              strokeOpacity={seg.opacity}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {posA && (
            <DriverHelmet
              acronym={driverA.acronym}
              teamColour={driverA.team_colour}
              size={280}
              x={posA.x}
              y={posA.y}
              seasonYear={seasonYear}
              lastName={driverA.last_name}
              fullName={driverA.full_name}
              helmetUrl={driverA.helmet_url}
            />
          )}
          {posB && (
            <DriverHelmet
              acronym={driverB.acronym}
              teamColour={driverB.team_colour}
              size={280}
              x={posB.x}
              y={posB.y}
              seasonYear={seasonYear}
              lastName={driverB.last_name}
              fullName={driverB.full_name}
              helmetUrl={driverB.helmet_url}
            />
          )}
        </svg>
      </div>

      <div className="overlay-compare-legend">
        <div className="overlay-legend-row">
          <HelmetSwatch
            acronym={driverA.acronym}
            teamColour={driverA.team_colour}
            seasonYear={seasonYear}
            lastName={driverA.last_name}
            fullName={driverA.full_name}
            helmetUrl={driverA.helmet_url}
          />
          <span>
            {driverA.acronym} higher {metricLabel.toLowerCase()} ·{" "}
            <strong>{summary.aPct}%</strong> of lap
          </span>
        </div>
        <div className="overlay-legend-row">
          <span className="overlay-legend-chip is-neutral" />
          <span>
            Similar · <strong>{summary.similarPct}%</strong> of lap
          </span>
        </div>
        <div className="overlay-legend-row">
          <HelmetSwatch
            acronym={driverB.acronym}
            teamColour={driverB.team_colour}
            seasonYear={seasonYear}
            lastName={driverB.last_name}
            fullName={driverB.full_name}
            helmetUrl={driverB.helmet_url}
          />
          <span>
            {driverB.acronym} higher {metricLabel.toLowerCase()} ·{" "}
            <strong>{summary.bPct}%</strong> of lap
          </span>
        </div>
      </div>
    </div>
  );
}
