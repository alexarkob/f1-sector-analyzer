import { formatDriverName } from "@/lib/format";
import { pickPrimaryHelmetUrl } from "@/lib/helmetAssets";
import { teamColorHex } from "@/lib/openf1";
import type { Driver, QualifyingResultRow, SessionResult } from "@/lib/types";

function segmentTime(
  duration: SessionResult["duration"],
  index: number,
): number | null {
  if (duration == null) return null;
  if (Array.isArray(duration)) {
    const value = duration[index];
    return typeof value === "number" ? value : null;
  }
  // Non-array duration is overall best — treat as Q3-ish only
  if (index === 2 && typeof duration === "number") return duration;
  return null;
}

export function buildQualifyingResults(
  drivers: Driver[],
  results: SessionResult[],
  seasonYear = 2024,
): QualifyingResultRow[] {
  const driverByNumber = new Map(
    drivers.map((d) => [d.driver_number, d]),
  );

  return results
    .map((result) => {
      const driver = driverByNumber.get(result.driver_number);
      const q1 = segmentTime(result.duration, 0);
      const q2 = segmentTime(result.duration, 1);
      const q3 = segmentTime(result.duration, 2);

      return {
        position: result.position,
        driver_number: result.driver_number,
        acronym: driver?.name_acronym ?? `#${result.driver_number}`,
        full_name: driver
          ? formatDriverName(driver)
          : `Driver ${result.driver_number}`,
        last_name: driver?.last_name ?? "",
        team_name: driver?.team_name ?? "—",
        team_colour: teamColorHex(driver?.team_colour),
        helmet_url: driver
          ? pickPrimaryHelmetUrl(driver, seasonYear)
          : null,
        q1,
        q2,
        q3,
        dnf: result.dnf,
        dns: result.dns,
        dsq: result.dsq,
      } satisfies QualifyingResultRow;
    })
    .sort((a, b) => a.position - b.position);
}
