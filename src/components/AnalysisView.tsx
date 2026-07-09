"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChartWorkspace } from "@/components/ChartWorkspace";
import { DriverToggleList } from "@/components/DriverToggleList";
import { DualTrackComparePanel } from "@/components/DualTrackComparePanel";
import { PlaybackControls } from "@/components/PlaybackControls";
import { QualifyingResultsPanel } from "@/components/QualifyingResultsPanel";
import { SectorTimesPanel } from "@/components/SectorTimesPanel";
import { TelemetryChart } from "@/components/TelemetryChart";
import { TrackMinimap } from "@/components/TrackMinimap";
import type {
  AnalysisPayload,
  DriverTelemetry,
  QualSegment,
} from "@/lib/types";

interface Props {
  sessionKey: string;
  initialSegment: QualSegment;
}

export function AnalysisView({ sessionKey, initialSegment }: Props) {
  const router = useRouter();
  const [segment, setSegment] = useState<QualSegment>(initialSegment);
  const [payload, setPayload] = useState<AnalysisPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [telemetry, setTelemetry] = useState<DriverTelemetry[]>([]);
  const [telemetryLoading, setTelemetryLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const FRAME_COUNT = 240;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPlaying(false);
    setProgress(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTelemetry([]);

    fetch(`/api/analysis?session_key=${sessionKey}&segment=${segment}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load analysis");
        if (cancelled) return;
        setPayload(data);
        const available = (data.drivers as AnalysisPayload["drivers"])
          .filter((d) => d.available)
          .slice(0, 3)
          .map((d) => d.driver_number);
        setSelected(new Set(available));
      })
      .catch((err: Error) => {
        if (!cancelled) {
          const msg = err.message.includes("429")
            ? "OpenF1 is rate-limiting requests. Wait a few seconds and refresh."
            : err.message;
          setError(msg);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sessionKey, segment]);

  const selectedDrivers = useMemo(() => {
    if (!payload) return [];
    return payload.drivers.filter(
      (d) => selected.has(d.driver_number) && d.available,
    );
  }, [payload, selected]);

  const selectedKey = useMemo(
    () =>
      selectedDrivers
        .map((d) => `${d.driver_number}:${d.date_start}`)
        .sort()
        .join("|"),
    [selectedDrivers],
  );

  useEffect(() => {
    if (!payload || selectedDrivers.length === 0) {
      setTelemetry([]);
      return;
    }

    let cancelled = false;
    setTelemetryLoading(true);

    const driversPayload = selectedDrivers.map((d) => ({
      driver_number: d.driver_number,
      acronym: d.acronym,
      team_colour: d.team_colour,
      date_start: d.date_start,
      date_end: d.date_end,
      lap_duration: d.lap_duration,
      last_name: d.last_name,
      full_name: d.full_name,
      helmet_url: d.helmet_url,
    }));

    fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_key: sessionKey,
        track_points: payload.track?.points ?? [],
        drivers: driversPayload,
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Telemetry failed");
        if (!cancelled) setTelemetry(data.telemetry ?? []);
      })
      .catch(() => {
        if (!cancelled) setTelemetry([]);
      })
      .finally(() => {
        if (!cancelled) setTelemetryLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // selectedKey captures the meaningful selection identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, selectedKey, sessionKey]);

  const duration = useMemo(() => {
    if (selectedDrivers.length === 0) return 70;
    return Math.max(
      ...selectedDrivers.map((d) => d.lap_duration ?? 0),
      1,
    );
  }, [selectedDrivers]);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const delta = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setProgress((prev) => {
        const next = prev + delta / duration;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, duration]);

  const toggleDriver = useCallback((driverNumber: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(driverNumber)) next.delete(driverNumber);
      else next.add(driverNumber);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    if (!payload) return;
    setSelected(
      new Set(
        payload.drivers.filter((d) => d.available).map((d) => d.driver_number),
      ),
    );
  }, [payload]);

  const clearAll = useCallback(() => setSelected(new Set()), []);

  const seekTo = useCallback((value: number) => {
    setPlaying(false);
    setProgress(Math.min(1, Math.max(0, value)));
  }, []);

  const stepFrame = useCallback(
    (delta: number) => {
      setPlaying(false);
      setProgress((prev) => {
        const frame = Math.round(prev * (FRAME_COUNT - 1));
        const next = Math.min(FRAME_COUNT - 1, Math.max(0, frame + delta));
        return next / (FRAME_COUNT - 1);
      });
    },
    [FRAME_COUNT],
  );

  const frameIndex = Math.round(progress * (FRAME_COUNT - 1));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepFrame(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepFrame(1);
      } else if (event.key === " ") {
        event.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepFrame]);

  function changeSegment(next: QualSegment) {
    setSegment(next);
    router.replace(`/analyze/${sessionKey}?segment=${next}`, { scroll: false });
  }

  if (loading) {
    return (
      <div className="analyze-shell">
        <p className="muted center-msg">Loading qualifying analysis…</p>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="analyze-shell">
        <p className="error-text center-msg">{error ?? "Unable to load session"}</p>
        <Link href="/" className="text-btn center-link">
          ← Back to race picker
        </Link>
      </div>
    );
  }

  return (
    <div className="analyze-shell">
      <header className="analyze-header">
        <div>
          <Link href="/" className="back-link">
            ← Sector
          </Link>
          <h1>
            {payload.meta.meeting_name}{" "}
            <span className="year-tag">{payload.meta.year}</span>
          </h1>
          <p className="header-sub">
            Qualifying · {payload.meta.circuit_short_name}
            {telemetryLoading ? " · Loading telemetry…" : ""}
          </p>
        </div>
        <div className="segment-row header-segments" role="group" aria-label="Segment">
          {(["Q1", "Q2", "Q3"] as QualSegment[]).map((q) => (
            <button
              key={q}
              type="button"
              className={`segment-btn ${segment === q ? "segment-active" : ""}`}
              onClick={() => changeSegment(q)}
            >
              {q}
            </button>
          ))}
        </div>
      </header>

      <QualifyingResultsPanel
        results={payload.qualifyingResults ?? []}
        activeSegment={segment}
        seasonYear={payload.meta.year}
      />

      <div className="analyze-grid">
        <div className="track-column">
          <TrackMinimap
            track={payload.track}
            telemetry={telemetry}
            progress={progress}
            zoom={zoom}
            pan={pan}
            seasonYear={payload.meta.year}
            onZoomChange={setZoom}
            onPanChange={setPan}
          />
          <PlaybackControls
            playing={playing}
            progress={progress}
            duration={duration}
            frameIndex={frameIndex}
            frameCount={FRAME_COUNT}
            onTogglePlay={() => setPlaying((p) => !p)}
            onSeek={seekTo}
            onStep={stepFrame}
          />
        </div>

        <aside className="side-column">
          <DriverToggleList
            drivers={payload.drivers}
            selected={selected}
            seasonYear={payload.meta.year}
            onToggle={toggleDriver}
            onSelectAll={selectAll}
            onClear={clearAll}
          />
          <SectorTimesPanel
            drivers={payload.drivers}
            selected={selected}
            seasonYear={payload.meta.year}
          />
        </aside>
      </div>

      <ChartWorkspace
        panels={[
          {
            id: "brake",
            title: "Brake (%)",
            render: () => (
              <TelemetryChart
                telemetry={telemetry}
                progress={progress}
                metric="brake"
                bare
                seasonYear={payload.meta.year}
              />
            ),
          },
          {
            id: "throttle",
            title: "Throttle (%)",
            render: () => (
              <TelemetryChart
                telemetry={telemetry}
                progress={progress}
                metric="throttle"
                bare
                seasonYear={payload.meta.year}
              />
            ),
          },
          {
            id: "brake-live",
            title: "Brake — live",
            live: true,
            render: () => (
              <TelemetryChart
                telemetry={telemetry}
                progress={progress}
                metric="brake"
                follow
                windowHalf={0.07}
                bare
                seasonYear={payload.meta.year}
              />
            ),
          },
          {
            id: "throttle-live",
            title: "Throttle — live",
            live: true,
            render: () => (
              <TelemetryChart
                telemetry={telemetry}
                progress={progress}
                metric="throttle"
                follow
                windowHalf={0.07}
                bare
                seasonYear={payload.meta.year}
              />
            ),
          },
        ]}
      />

      <DualTrackComparePanel
        track={payload.track}
        telemetry={telemetry}
        progress={progress}
        seasonYear={payload.meta.year}
        playing={playing}
        duration={duration}
        frameIndex={frameIndex}
        frameCount={FRAME_COUNT}
        onTogglePlay={() => setPlaying((p) => !p)}
        onSeek={seekTo}
        onStep={stepFrame}
      />
    </div>
  );
}
