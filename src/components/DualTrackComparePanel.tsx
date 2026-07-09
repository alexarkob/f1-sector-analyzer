"use client";

import { useEffect, useMemo, useState } from "react";
import {
  OverlayCompareMap,
  type CompareMetric,
} from "@/components/OverlayCompareMap";
import { PlaybackControls } from "@/components/PlaybackControls";
import type { DriverTelemetry, TrackOutline } from "@/lib/types";

interface Props {
  track: TrackOutline | null;
  telemetry: DriverTelemetry[];
  progress: number;
  seasonYear: number;
  playing: boolean;
  duration: number;
  frameIndex: number;
  frameCount: number;
  onTogglePlay: () => void;
  onSeek: (progress: number) => void;
  onStep: (delta: number) => void;
}

export function DualTrackComparePanel({
  track,
  telemetry,
  progress,
  seasonYear,
  playing,
  duration,
  frameIndex,
  frameCount,
  onTogglePlay,
  onSeek,
  onStep,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [metric, setMetric] = useState<CompareMetric>("brake");
  const [leftId, setLeftId] = useState<number | null>(null);
  const [rightId, setRightId] = useState<number | null>(null);

  const options = useMemo(
    () =>
      telemetry.map((d) => ({
        id: d.driver_number,
        label: `${d.acronym} — ${d.full_name ?? d.acronym}`,
      })),
    [telemetry],
  );

  useEffect(() => {
    if (telemetry.length === 0) {
      setLeftId(null);
      setRightId(null);
      return;
    }
    setLeftId((prev) => {
      if (prev != null && telemetry.some((d) => d.driver_number === prev)) {
        return prev;
      }
      return telemetry[0]?.driver_number ?? null;
    });
    setRightId((prev) => {
      if (prev != null && telemetry.some((d) => d.driver_number === prev)) {
        return prev;
      }
      return (
        telemetry[1]?.driver_number ?? telemetry[0]?.driver_number ?? null
      );
    });
  }, [telemetry]);

  const left = telemetry.find((d) => d.driver_number === leftId) ?? null;
  const right = telemetry.find((d) => d.driver_number === rightId) ?? null;
  const sameDriver = leftId != null && leftId === rightId;

  return (
    <section
      className={`dual-compare-panel ${collapsed ? "is-collapsed" : ""}`}
    >
      <header className="dual-compare-header">
        <div className="dual-compare-title">
          <h2>Driver compare</h2>
          <p className="dual-compare-sub">
            Overlay delta map · where each driver brakes or accelerates more
          </p>
        </div>

        {!collapsed && (
          <div className="dual-compare-controls">
            <label className="dual-select">
              <span>Driver A</span>
              <select
                value={leftId ?? ""}
                onChange={(e) =>
                  setLeftId(e.target.value ? Number(e.target.value) : null)
                }
                disabled={options.length === 0}
              >
                {options.length === 0 && <option value="">No drivers</option>}
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="dual-select">
              <span>Driver B</span>
              <select
                value={rightId ?? ""}
                onChange={(e) =>
                  setRightId(e.target.value ? Number(e.target.value) : null)
                }
                disabled={options.length === 0}
              >
                {options.length === 0 && <option value="">No drivers</option>}
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="dual-metric-toggle" role="group" aria-label="Metric">
              <button
                type="button"
                className={metric === "brake" ? "is-active" : ""}
                onClick={() => setMetric("brake")}
              >
                Brake
              </button>
              <button
                type="button"
                className={metric === "throttle" ? "is-active" : ""}
                onClick={() => setMetric("throttle")}
              >
                Throttle
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          className="icon-btn"
          aria-label={
            collapsed ? "Expand compare panel" : "Minimize compare panel"
          }
          title={collapsed ? "Expand" : "Minimize"}
          onClick={() => setCollapsed((v) => !v)}
        >
          {collapsed ? "+" : "−"}
        </button>
      </header>

      {!collapsed && (
        <div className="dual-compare-body">
          {!track ? (
            <p className="muted dual-compare-empty">
              Track outline unavailable for this session.
            </p>
          ) : telemetry.length < 2 ? (
            <p className="muted dual-compare-empty">
              Select at least two drivers above to compare overlays.
            </p>
          ) : !left || !right ? (
            <p className="muted dual-compare-empty">
              Pick Driver A and Driver B to compare.
            </p>
          ) : sameDriver ? (
            <p className="muted dual-compare-empty">
              Choose two different drivers for a meaningful delta overlay.
            </p>
          ) : (
            <>
              <OverlayCompareMap
                track={track}
                driverA={left}
                driverB={right}
                progress={progress}
                metric={metric}
                seasonYear={seasonYear}
              />
              <div className="dual-compare-playback">
                <PlaybackControls
                  playing={playing}
                  progress={progress}
                  duration={duration}
                  frameIndex={frameIndex}
                  frameCount={frameCount}
                  onTogglePlay={onTogglePlay}
                  onSeek={onSeek}
                  onStep={onStep}
                />
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
