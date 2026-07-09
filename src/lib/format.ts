export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds - mins * 60;
  if (mins > 0) {
    return `${mins}:${secs.toFixed(3).padStart(6, "0")}`;
  }
  return secs.toFixed(3);
}

/** Title-case a name part (handles hyphenated / spaced surnames). */
function titleCasePart(value: string): string {
  return value
    .toLowerCase()
    .split(/([\s'-]+)/)
    .map((part) =>
      /^[\s'-]+$/.test(part)
        ? part
        : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join("");
}

/** Broadcast-style display names when OpenF1 uses a longer legal first name. */
const DISPLAY_NAME_BY_ACRONYM: Record<string, string> = {
  ALB: "Alex Albon",
  HUL: "Nico Hülkenberg",
};

/**
 * Prefer first + last name as "Lando Norris".
 * Falls back to cleaning OpenF1 full_name ("Lando NORRIS").
 */
export function formatDriverName(driver: {
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  name_acronym?: string | null;
}): string {
  const acronym = driver.name_acronym?.trim().toUpperCase();
  if (acronym && DISPLAY_NAME_BY_ACRONYM[acronym]) {
    return DISPLAY_NAME_BY_ACRONYM[acronym];
  }

  const first = driver.first_name?.trim();
  const last = driver.last_name?.trim();
  if (first && last) {
    return `${titleCasePart(first)} ${titleCasePart(last)}`;
  }

  const full = driver.full_name?.trim();
  if (full) {
    // Strip a leading acronym if OpenF1 ever concatenates it
    const cleaned =
      acronym && full.toUpperCase().startsWith(acronym)
        ? full.slice(acronym.length).trim()
        : full;
    return cleaned
      .split(/\s+/)
      .map((part) => titleCasePart(part))
      .join(" ");
  }

  return first ? titleCasePart(first) : "Unknown driver";
}

export function formatSector(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  return seconds.toFixed(3);
}

export function formatPlayback(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds - mins * 60;
  if (mins > 0) {
    return `${mins}:${secs.toFixed(1).padStart(4, "0")}`;
  }
  return secs.toFixed(1);
}
