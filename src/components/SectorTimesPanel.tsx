"use client";

import { HelmetSwatch } from "@/components/HelmetSwatch";
import { formatLapTime, formatSector } from "@/lib/format";
import type { DriverLapAnalysis } from "@/lib/types";

interface Props {
  drivers: DriverLapAnalysis[];
  selected: Set<number>;
  seasonYear: number;
}

function fastest(
  values: Array<number | undefined>,
): number | undefined {
  const nums = values.filter((v): v is number => typeof v === "number");
  if (nums.length === 0) return undefined;
  return Math.min(...nums);
}

export function SectorTimesPanel({ drivers, selected, seasonYear }: Props) {
  const rows = drivers.filter(
    (d) => selected.has(d.driver_number) && d.available,
  );

  const bestS1 = fastest(rows.map((r) => r.sector_1));
  const bestS2 = fastest(rows.map((r) => r.sector_2));
  const bestS3 = fastest(rows.map((r) => r.sector_3));
  const bestLap = fastest(rows.map((r) => r.lap_duration));

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Sector times</h2>
      </div>
      {rows.length === 0 ? (
        <p className="muted">Select at least one driver.</p>
      ) : (
        <div className="sector-table-wrap">
          <table className="sector-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>S1</th>
                <th>S2</th>
                <th>S3</th>
                <th>Lap</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.driver_number}>
                  <td>
                    <span className="sector-driver-cell">
                      <HelmetSwatch
                        acronym={row.acronym}
                        teamColour={row.team_colour}
                        seasonYear={seasonYear}
                        lastName={row.last_name}
                        fullName={row.full_name}
                        helmetUrl={row.helmet_url}
                      />
                      <span className="mono">{row.acronym}</span>
                    </span>
                  </td>
                  <td className={row.sector_1 === bestS1 ? "best-cell" : ""}>
                    {formatSector(row.sector_1)}
                  </td>
                  <td className={row.sector_2 === bestS2 ? "best-cell" : ""}>
                    {formatSector(row.sector_2)}
                  </td>
                  <td className={row.sector_3 === bestS3 ? "best-cell" : ""}>
                    {formatSector(row.sector_3)}
                  </td>
                  <td
                    className={
                      row.lap_duration === bestLap ? "best-cell" : ""
                    }
                  >
                    {formatLapTime(row.lap_duration)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
