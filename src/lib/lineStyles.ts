import { getHelmetScheme } from "@/lib/helmets";
import type { DriverTelemetry } from "@/lib/types";

export interface DriverLineStyle {
  driver_number: number;
  acronym: string;
  stroke: string;
  strokeDasharray?: string;
  strokeWidth: number;
  team_colour: string;
  last_name?: string;
  full_name?: string;
  helmet_url?: string | null;
}

const DASH_PATTERNS = [undefined, "7 4", "2 3", "10 3 2 3"] as const;

/**
 * Assign readable line styles so teammates (same team colour) stay distinct:
 * solid vs dashed patterns, and helmet accent as stroke for the 2nd+ teammate.
 */
export function buildDriverLineStyles(
  telemetry: DriverTelemetry[],
): DriverLineStyle[] {
  const byTeam = new Map<string, DriverTelemetry[]>();
  for (const driver of telemetry) {
    const key = driver.team_colour.toLowerCase();
    const list = byTeam.get(key) ?? [];
    list.push(driver);
    byTeam.set(key, list);
  }

  const styles: DriverLineStyle[] = [];
  for (const teammates of byTeam.values()) {
    teammates.forEach((driver, index) => {
      const helmet = getHelmetScheme(driver.acronym, driver.team_colour);
      const isTeammateVariant = index > 0;
      styles.push({
        driver_number: driver.driver_number,
        acronym: driver.acronym,
        stroke: isTeammateVariant
          ? helmet.accent === driver.team_colour
            ? (helmet.accent2 ?? "#ffffff")
            : helmet.accent
          : driver.team_colour,
        strokeDasharray: DASH_PATTERNS[index % DASH_PATTERNS.length],
        strokeWidth: isTeammateVariant ? 2.6 : 2.2,
        team_colour: driver.team_colour,
        last_name: driver.last_name,
        full_name: driver.full_name,
        helmet_url: driver.helmet_url,
      });
    });
  }

  // Preserve original telemetry order for legend/rendering consistency
  const byNumber = new Map(styles.map((s) => [s.driver_number, s]));
  return telemetry.map(
    (d) =>
      byNumber.get(d.driver_number) ?? {
        driver_number: d.driver_number,
        acronym: d.acronym,
        stroke: d.team_colour,
        strokeWidth: 2.2,
        team_colour: d.team_colour,
        last_name: d.last_name,
        full_name: d.full_name,
        helmet_url: d.helmet_url,
      },
  );
}
