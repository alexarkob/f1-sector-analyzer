"use client";

import { useId, useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HelmetSwatch } from "@/components/HelmetSwatch";
import { buildDriverLineStyles } from "@/lib/lineStyles";
import type { DriverTelemetry } from "@/lib/types";

interface Props {
  telemetry: DriverTelemetry[];
  progress: number;
  metric: "brake" | "throttle";
  /** When true, X domain follows a window around current progress */
  follow?: boolean;
  /** Half-width of follow window as fraction of lap (default 0.08 = ±8%) */
  windowHalf?: number;
  /** Hide outer panel chrome when embedded in ChartWorkspace */
  bare?: boolean;
  seasonYear?: number;
}

function buildChartData(
  telemetry: DriverTelemetry[],
  metric: "brake" | "throttle",
  minP: number,
  maxP: number,
) {
  const buckets = new Map<number, Record<string, number>>();
  for (const driver of telemetry) {
    for (const point of driver.points) {
      if (point.progress < minP - 0.01 || point.progress > maxP + 0.01) continue;
      const key = Math.round(point.progress * 200);
      const row = buckets.get(key) ?? { progress: key / 200 };
      row[driver.acronym] = point[metric];
      buckets.set(key, row);
    }
  }
  return Array.from(buckets.values()).sort(
    (a, b) => (a.progress as number) - (b.progress as number),
  );
}

export function TelemetryChart({
  telemetry,
  progress,
  metric,
  follow = false,
  windowHalf = 0.08,
  bare = false,
  seasonYear = 2024,
}: Props) {
  const glowId = useId().replace(/:/g, "");

  const domain = useMemo(() => {
    if (!follow) return [0, 1] as [number, number];
    const half = windowHalf;
    let min = progress - half;
    let max = progress + half;
    if (min < 0) {
      max = Math.min(1, max - min);
      min = 0;
    }
    if (max > 1) {
      min = Math.max(0, min - (max - 1));
      max = 1;
    }
    return [min, max] as [number, number];
  }, [follow, progress, windowHalf]);

  const data = useMemo(
    () => buildChartData(telemetry, metric, domain[0], domain[1]),
    [telemetry, metric, domain],
  );

  const lineStyles = useMemo(
    () => buildDriverLineStyles(telemetry),
    [telemetry],
  );

  const cursorColor = metric === "brake" ? "#ff6b6b" : "#4ade80";

  const body = (
    <>
      {telemetry.length === 0 ? (
        <p className="muted">Select drivers to load telemetry.</p>
      ) : (
        <>
          <div className={`chart-body ${follow ? "chart-body-live" : ""}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <filter
                    id={`cursor-glow-${glowId}`}
                    x="-50%"
                    y="-50%"
                    width="200%"
                    height="200%"
                  >
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="progress"
                  type="number"
                  domain={domain}
                  allowDataOverflow
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  stroke="#6b7280"
                  fontSize={11}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#6b7280"
                  fontSize={11}
                  width={32}
                />
                <Tooltip
                  contentStyle={{
                    background: "#14181f",
                    border: "1px solid #2a3140",
                    borderRadius: 8,
                    fontFamily: "var(--font-plex)",
                    fontSize: 12,
                  }}
                  labelFormatter={(v) => `Lap ${Math.round(Number(v) * 100)}%`}
                />
                <ReferenceLine
                  x={progress}
                  stroke={cursorColor}
                  strokeWidth={8}
                  strokeOpacity={0.45}
                  ifOverflow="extendDomain"
                  style={{ filter: `url(#cursor-glow-${glowId})` }}
                />
                <ReferenceLine
                  x={progress}
                  stroke={cursorColor}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  strokeOpacity={1}
                  ifOverflow="extendDomain"
                />
                {lineStyles.map((style) => (
                  <Line
                    key={style.driver_number}
                    type="monotone"
                    dataKey={style.acronym}
                    stroke={style.stroke}
                    strokeDasharray={style.strokeDasharray}
                    strokeWidth={follow ? style.strokeWidth + 0.4 : style.strokeWidth}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="chart-legend">
            {lineStyles.map((style) => (
              <li key={style.driver_number}>
                <HelmetSwatch
                  acronym={style.acronym}
                  teamColour={style.team_colour}
                  seasonYear={seasonYear}
                  lastName={style.last_name}
                  fullName={style.full_name}
                  helmetUrl={style.helmet_url}
                />
                <svg width="28" height="10" aria-hidden>
                  <line
                    x1="0"
                    y1="5"
                    x2="28"
                    y2="5"
                    stroke={style.stroke}
                    strokeWidth="2.5"
                    strokeDasharray={style.strokeDasharray}
                  />
                </svg>
                <span className="mono">{style.acronym}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );

  if (bare) return <div className="chart-bare">{body}</div>;

  return (
    <section className={`chart-panel ${follow ? "chart-panel-live" : ""}`}>
      {body}
    </section>
  );
}
