"use client";

import { formatPlayback } from "@/lib/format";

interface Props {
  playing: boolean;
  progress: number;
  duration: number;
  frameIndex: number;
  frameCount: number;
  onTogglePlay: () => void;
  onSeek: (progress: number) => void;
  onStep: (delta: number) => void;
}

export function PlaybackControls({
  playing,
  progress,
  duration,
  frameIndex,
  frameCount,
  onTogglePlay,
  onSeek,
  onStep,
}: Props) {
  const current = progress * duration;

  return (
    <div className="playback">
      <div className="playback-buttons">
        <button
          type="button"
          className="play-btn"
          onClick={() => onStep(-1)}
          aria-label="Previous frame"
          title="Previous frame"
        >
          ‹
        </button>
        <button
          type="button"
          className="play-btn"
          onClick={onTogglePlay}
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <button
          type="button"
          className="play-btn"
          onClick={() => onStep(1)}
          aria-label="Next frame"
          title="Next frame"
        >
          ›
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={1000}
        value={Math.round(progress * 1000)}
        onChange={(e) => onSeek(Number(e.target.value) / 1000)}
        className="scrubber"
        aria-label="Lap progress"
      />
      <div className="playback-meta mono">
        <span>
          {formatPlayback(current)} / {formatPlayback(duration || 0)}
        </span>
        <span className="frame-meta">
          Frame {Math.min(frameIndex + 1, frameCount)} / {frameCount}
        </span>
      </div>
    </div>
  );
}
