"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CalendarRace, QualSegment } from "@/lib/types";

const YEARS = [2026, 2025, 2024, 2023];

export function RacePicker() {
  const router = useRouter();
  const [year, setYear] = useState(2025);
  const [races, setRaces] = useState<CalendarRace[]>([]);
  const [meetingKey, setMeetingKey] = useState<number | null>(null);
  const [segment, setSegment] = useState<QualSegment>("Q3");
  const [error, setError] = useState<string | null>(null);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    setLoadingMeetings(true);
    setError(null);
    setMeetingKey(null);

    fetch(`/api/calendar?year=${year}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load races");
        if (!cancelled) {
          setRaces(data);
          if (data.length > 0) setMeetingKey(data[0].meeting_key);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setRaces([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMeetings(false);
      });

    return () => {
      cancelled = true;
    };
  }, [year]);

  const selected = races.find((r) => r.meeting_key === meetingKey) ?? null;

  function handleAnalyze() {
    if (!selected?.qualifying_session_key) {
      setError("No qualifying session available for this race yet");
      return;
    }
    setError(null);
    startTransition(() => {
      router.push(
        `/analyze/${selected.qualifying_session_key}?segment=${segment}`,
      );
    });
  }

  return (
    <div className="picker-stack">
      <div className="chip-row" role="group" aria-label="Season">
        {YEARS.map((y) => (
          <button
            key={y}
            type="button"
            className={`chip ${year === y ? "chip-active" : ""}`}
            onClick={() => setYear(y)}
          >
            {y}
          </button>
        ))}
      </div>

      <div className="race-list" role="listbox" aria-label="Grand Prix">
        {loadingMeetings && <p className="muted">Loading races…</p>}
        {!loadingMeetings && races.length === 0 && (
          <p className="muted">No qualifying sessions found for {year}.</p>
        )}
        {!loadingMeetings &&
          races.map((race) => (
            <button
              key={race.meeting_key}
              type="button"
              role="option"
              aria-selected={meetingKey === race.meeting_key}
              className={`race-item ${meetingKey === race.meeting_key ? "race-item-active" : ""}`}
              onClick={() => setMeetingKey(race.meeting_key)}
            >
              <span className="race-name">{race.meeting_name}</span>
              <span className="race-meta">
                {race.circuit_short_name} · {race.country_name}
              </span>
            </button>
          ))}
      </div>

      <div className="segment-row" role="group" aria-label="Qualifying segment">
        {(["Q1", "Q2", "Q3"] as QualSegment[]).map((q) => (
          <button
            key={q}
            type="button"
            className={`segment-btn ${segment === q ? "segment-active" : ""}`}
            onClick={() => setSegment(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="cta"
        disabled={!selected || isPending || loadingMeetings}
        onClick={handleAnalyze}
      >
        {isPending ? "Opening…" : "Analyze qualifying"}
      </button>

      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
