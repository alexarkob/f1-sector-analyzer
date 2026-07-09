"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { DriverHelmet } from "@/components/DriverHelmet";
import { pointAtProgress, tangentAtProgress } from "@/lib/track";
import { sampleAtProgress } from "@/lib/telemetry";
import type { DriverTelemetry, TrackOutline } from "@/lib/types";

interface Props {
  track: TrackOutline | null;
  telemetry: DriverTelemetry[];
  progress: number;
  zoom: number;
  pan: { x: number; y: number };
  seasonYear?: number;
  onZoomChange: (zoom: number) => void;
  onPanChange: (pan: { x: number; y: number }) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;

export function TrackMinimap({
  track,
  telemetry,
  progress,
  zoom,
  pan,
  seasonYear = 2024,
  onZoomChange,
  onPanChange,
}: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const viewBox = useMemo(() => {
    if (!track) return "0 0 1 1";
    const [minX, minY, width, height] = track.bounds;
    const vw = width / zoom;
    const vh = height / zoom;
    const cx = minX + width / 2 + pan.x;
    const cy = minY + height / 2 + pan.y;
    return `${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`;
  }, [track, zoom, pan]);

  const strokeScale = 1 / Math.sqrt(zoom);

  const clampPan = useCallback(
    (next: { x: number; y: number }, nextZoom: number) => {
      if (!track) return next;
      const [, , width, height] = track.bounds;
      const maxX = (width / 2) * (1 - 1 / nextZoom);
      const maxY = (height / 2) * (1 - 1 / nextZoom);
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y)),
      };
    },
    [track],
  );

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!track) return;
    event.preventDefault();
    const direction = event.deltaY > 0 ? -1 : 1;
    const factor = direction > 0 ? 1.12 : 1 / 1.12;
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
    if (nextZoom === zoom) return;

    // Zoom toward cursor position in SVG space
    const svg = svgRef.current;
    if (svg) {
      const rect = svg.getBoundingClientRect();
      const [minX, minY, width, height] = track.bounds;
      const vw = width / zoom;
      const vh = height / zoom;
      const cx = minX + width / 2 + pan.x;
      const cy = minY + height / 2 + pan.y;
      const cursorX = cx - vw / 2 + ((event.clientX - rect.left) / rect.width) * vw;
      const cursorY = cy - vh / 2 + ((event.clientY - rect.top) / rect.height) * vh;

      const nextVw = width / nextZoom;
      const nextVh = height / nextZoom;
      const fracX = (event.clientX - rect.left) / rect.width;
      const fracY = (event.clientY - rect.top) / rect.height;
      const nextCx = cursorX - (fracX - 0.5) * nextVw;
      const nextCy = cursorY - (fracY - 0.5) * nextVh;
      const nextPan = clampPan(
        {
          x: nextCx - (minX + width / 2),
          y: nextCy - (minY + height / 2),
        },
        nextZoom,
      );
      onPanChange(nextPan);
    }

    onZoomChange(nextZoom);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
    };
    setIsPanning(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !track || drag.pointerId !== event.pointerId) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const [, , width, height] = track.bounds;
    const vw = width / zoom;
    const vh = height / zoom;
    const dx = ((event.clientX - drag.startX) / rect.width) * vw;
    const dy = ((event.clientY - drag.startY) / rect.height) * vh;
    onPanChange(
      clampPan(
        {
          x: drag.originPanX - dx,
          y: drag.originPanY - dy,
        },
        zoom,
      ),
    );
  };

  const endPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setIsPanning(false);
    }
  };

  if (!track) {
    return (
      <div className="track-empty">
        <p className="muted">Track outline unavailable for this session.</p>
      </div>
    );
  }

  const asphaltWidth = 520 * strokeScale;
  const sectorWidth = 160 * strokeScale;
  const helmetR = 340 * strokeScale;
  const offsetStep = 420 * strokeScale;

  return (
    <div
      className={`track-wrap ${isPanning ? "track-panning" : ""} ${zoom > 1 ? "track-zoomed" : ""}`}
      onWheel={handleWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
    >
      <div className="track-legend" aria-hidden>
        <span>
          <i className="legend-swatch s1" /> S1
        </span>
        <span>
          <i className="legend-swatch s2" /> S2
        </span>
        <span>
          <i className="legend-swatch s3" /> S3
        </span>
      </div>

      <div className="zoom-controls">
        <button
          type="button"
          className="zoom-btn"
          aria-label="Zoom in"
          onClick={(e) => {
            e.stopPropagation();
            const next = Math.min(MAX_ZOOM, Number((zoom * 1.25).toFixed(2)));
            onZoomChange(next);
            onPanChange(clampPan(pan, next));
          }}
        >
          +
        </button>
        <button
          type="button"
          className="zoom-btn"
          aria-label="Zoom out"
          onClick={(e) => {
            e.stopPropagation();
            const next = Math.max(MIN_ZOOM, Number((zoom / 1.25).toFixed(2)));
            onZoomChange(next);
            onPanChange(next === MIN_ZOOM ? { x: 0, y: 0 } : clampPan(pan, next));
          }}
        >
          −
        </button>
        <button
          type="button"
          className="zoom-btn"
          aria-label="Reset zoom"
          onClick={(e) => {
            e.stopPropagation();
            onZoomChange(1);
            onPanChange({ x: 0, y: 0 });
          }}
        >
          ⌖
        </button>
        <span className="zoom-label mono">{zoom.toFixed(1)}×</span>
      </div>

      <p className="track-hint">Scroll to zoom · drag to pan</p>

      <svg
        ref={svgRef}
        className="track-svg"
        viewBox={viewBox}
        role="img"
        aria-label="Circuit minimap"
      >
        <path
          d={track.pathD}
          fill="none"
          stroke="#1a1f28"
          strokeWidth={asphaltWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={track.pathSector1}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={sectorWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={track.pathSector2}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={sectorWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={track.pathSector3}
          fill="none"
          stroke="#22c55e"
          strokeWidth={sectorWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {telemetry.map((driver, index) => {
          // Time-normalized progress: every driver advances together through their lap
          const sample = sampleAtProgress(driver.points, progress);
          const fallback = pointAtProgress(track.points, progress);
          if (!sample && !fallback) return null;

          let pos = sample
            ? { x: sample.x, y: sample.y }
            : { x: fallback!.x, y: fallback!.y };

          // Slight fan when cars overlap so labels stay readable
          const { nx, ny } = tangentAtProgress(track.points, progress);
          const fan = index - (telemetry.length - 1) / 2;
          pos = {
            x: pos.x + nx * fan * offsetStep * 0.35,
            y: pos.y + ny * fan * offsetStep * 0.35,
          };

          return (
            <DriverHelmet
              key={driver.driver_number}
              acronym={driver.acronym}
              teamColour={driver.team_colour}
              size={helmetR}
              x={pos.x}
              y={pos.y}
              seasonYear={seasonYear}
              lastName={driver.last_name}
              fullName={driver.full_name}
              helmetUrl={driver.helmet_url}
            />
          );
        })}
      </svg>
    </div>
  );
}

export { MIN_ZOOM, MAX_ZOOM };
