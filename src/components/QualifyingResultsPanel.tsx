"use client";

import { useMemo, useState } from "react";
import { HelmetSwatch } from "@/components/HelmetSwatch";
import { formatLapTime } from "@/lib/format";
import type { QualifyingResultRow, QualSegment } from "@/lib/types";

interface Props {
  results: QualifyingResultRow[];
  activeSegment: QualSegment;
  seasonYear: number;
}

function bestInColumn(
  rows: QualifyingResultRow[],
  key: "q1" | "q2" | "q3",
): number | null {
  const values = rows
    .map((r) => r[key])
    .filter((v): v is number => typeof v === "number");
  if (values.length === 0) return null;
  return Math.min(...values);
}

function TimeCell({
  value,
  best,
  active,
}: {
  value: number | null;
  best: number | null;
  active: boolean;
}) {
  const empty = value == null;
  return (
    <td
      className={[
        "quali-time",
        active ? "is-active" : "",
        !empty && value === best ? "is-best" : "",
        empty ? "is-empty" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="quali-time-value">
        {empty ? "—" : formatLapTime(value)}
      </span>
    </td>
  );
}

export function QualifyingResultsPanel({
  results,
  activeSegment,
  seasonYear,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);

  const columns = useMemo(() => {
    const hasQ1 = results.some((r) => r.q1 != null);
    const hasQ2 = results.some((r) => r.q2 != null);
    const hasQ3 = results.some((r) => r.q3 != null);
    return { hasQ1, hasQ2, hasQ3 };
  }, [results]);

  const bestQ1 = bestInColumn(results, "q1");
  const bestQ2 = bestInColumn(results, "q2");
  const bestQ3 = bestInColumn(results, "q3");

  if (results.length === 0) return null;

  return (
    <section
      className={`quali-panel ${collapsed ? "quali-panel-collapsed" : ""}`}
    >
      <header className="quali-panel-header">
        <div className="quali-panel-title">
          <h2>Qualifying results</h2>
          <p className="quali-panel-sub">
            Final classification with segment times
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={
            collapsed
              ? "Expand qualifying results"
              : "Minimize qualifying results"
          }
          title={collapsed ? "Expand" : "Minimize"}
          onClick={() => setCollapsed((v) => !v)}
        >
          {collapsed ? "+" : "−"}
        </button>
      </header>

      {!collapsed && (
        <div className="quali-table-wrap">
          <table className="quali-table">
            <colgroup>
              <col className="col-pos" />
              <col className="col-driver" />
              <col className="col-helmet" />
              {columns.hasQ1 && <col className="col-time" />}
              {columns.hasQ2 && <col className="col-time" />}
              {columns.hasQ3 && <col className="col-time" />}
            </colgroup>
            <thead>
              <tr>
                <th className="quali-th-pos">Pos</th>
                <th className="quali-th-driver">Driver</th>
                <th className="quali-th-helmet" aria-label="Helmet" />
                {columns.hasQ1 && (
                  <th
                    className={`quali-th-time ${activeSegment === "Q1" ? "is-active" : ""}`}
                  >
                    Q1
                  </th>
                )}
                {columns.hasQ2 && (
                  <th
                    className={`quali-th-time ${activeSegment === "Q2" ? "is-active" : ""}`}
                  >
                    Q2
                  </th>
                )}
                {columns.hasQ3 && (
                  <th
                    className={`quali-th-time ${activeSegment === "Q3" ? "is-active" : ""}`}
                  >
                    Q3
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {results.map((row) => {
                const status = row.dsq
                  ? "DSQ"
                  : row.dns
                    ? "DNS"
                    : row.dnf
                      ? "DNF"
                      : null;
                return (
                  <tr key={row.driver_number}>
                    <td className="quali-pos">
                      <span className="quali-pos-badge">{row.position}</span>
                    </td>
                    <td className="quali-driver">
                      <span
                        className="quali-team-bar"
                        style={{ background: row.team_colour }}
                        aria-hidden
                      />
                      <span className="quali-acronym">{row.acronym}</span>
                      <div className="quali-driver-meta">
                        <span className="quali-fullname">
                          {row.full_name}
                          {status && (
                            <span className="quali-status">{status}</span>
                          )}
                        </span>
                        <span className="quali-team-name">{row.team_name}</span>
                      </div>
                    </td>
                    <td className="quali-helmet">
                      <HelmetSwatch
                        acronym={row.acronym}
                        teamColour={row.team_colour}
                        seasonYear={seasonYear}
                        lastName={row.last_name}
                        fullName={row.full_name}
                        helmetUrl={row.helmet_url}
                      />
                    </td>
                    {columns.hasQ1 && (
                      <TimeCell
                        value={row.q1}
                        best={bestQ1}
                        active={activeSegment === "Q1"}
                      />
                    )}
                    {columns.hasQ2 && (
                      <TimeCell
                        value={row.q2}
                        best={bestQ2}
                        active={activeSegment === "Q2"}
                      />
                    )}
                    {columns.hasQ3 && (
                      <TimeCell
                        value={row.q3}
                        best={bestQ3}
                        active={activeSegment === "Q3"}
                      />
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
