/** Distinctive helmet paint schemes so teammates are easy to tell apart. */

export type HelmetPattern =
  | "solid"
  | "stripes"
  | "chevrons"
  | "bands"
  | "dots"
  | "split"
  | "flame"
  | "cross"
  | "arcs"
  | "checks";

export interface HelmetScheme {
  base: string;
  accent: string;
  accent2?: string;
  pattern: HelmetPattern;
}

const DEFAULT: HelmetScheme = {
  base: "#e8e8e8",
  accent: "#222222",
  pattern: "solid",
};

/** Known driver schemes (acronym → paint). Falls back to generated scheme. */
const SCHEMES: Record<string, HelmetScheme> = {
  VER: { base: "#1a1a1a", accent: "#ffd700", accent2: "#c0c0c0", pattern: "chevrons" },
  NOR: { base: "#ff6b00", accent: "#1a1a1a", accent2: "#ffffff", pattern: "bands" },
  PIA: { base: "#ff6b00", accent: "#00a3e0", accent2: "#ffffff", pattern: "stripes" },
  LEC: { base: "#dc0000", accent: "#ffffff", accent2: "#1a1a1a", pattern: "split" },
  HAM: { base: "#dc0000", accent: "#c0c0c0", accent2: "#1a1a1a", pattern: "arcs" },
  RUS: { base: "#00d2be", accent: "#1a1a1a", accent2: "#ffffff", pattern: "bands" },
  ANT: { base: "#00d2be", accent: "#ffffff", accent2: "#1a1a1a", pattern: "chevrons" },
  ALO: { base: "#229971", accent: "#1a1a1a", accent2: "#ffd700", pattern: "flame" },
  STR: { base: "#229971", accent: "#ff69b4", accent2: "#1a1a1a", pattern: "dots" },
  GAS: { base: "#0090ff", accent: "#ffffff", accent2: "#1a1a1a", pattern: "stripes" },
  DOO: { base: "#0090ff", accent: "#ffd700", accent2: "#1a1a1a", pattern: "cross" },
  OCO: { base: "#b6babd", accent: "#ff69b4", accent2: "#1a1a1a", pattern: "bands" },
  BEA: { base: "#b6babd", accent: "#00a3e0", accent2: "#ffffff", pattern: "chevrons" },
  HUL: { base: "#52e252", accent: "#1a1a1a", accent2: "#ffffff", pattern: "split" },
  BOR: { base: "#52e252", accent: "#ffd700", accent2: "#1a1a1a", pattern: "dots" },
  ALB: { base: "#64c4ff", accent: "#1a1a1a", accent2: "#ffffff", pattern: "arcs" },
  SAI: { base: "#64c4ff", accent: "#ffd700", accent2: "#1a1a1a", pattern: "flame" },
  TSU: { base: "#6692ff", accent: "#ffffff", accent2: "#c0c0c0", pattern: "checks" },
  HAD: { base: "#6692ff", accent: "#ffd700", accent2: "#1a1a1a", pattern: "stripes" },
  LAW: { base: "#6692ff", accent: "#ff4500", accent2: "#ffffff", pattern: "bands" },
  BOT: { base: "#52e252", accent: "#1a1a1a", accent2: "#c0c0c0", pattern: "cross" },
  ZHO: { base: "#52e252", accent: "#ff0000", accent2: "#ffffff", pattern: "chevrons" },
  MAG: { base: "#b6babd", accent: "#ffffff", accent2: "#1a1a1a", pattern: "flame" },
  RIC: { base: "#0090ff", accent: "#ffd700", accent2: "#1a1a1a", pattern: "bands" },
  PER: { base: "#3671c6", accent: "#ffffff", accent2: "#ffd700", pattern: "chevrons" },
  COL: { base: "#64c4ff", accent: "#ff69b4", accent2: "#1a1a1a", pattern: "dots" },
};

const PATTERNS: HelmetPattern[] = [
  "stripes",
  "chevrons",
  "bands",
  "dots",
  "split",
  "flame",
  "cross",
  "arcs",
  "checks",
];

function hashString(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getHelmetScheme(
  acronym: string,
  teamColour: string,
): HelmetScheme {
  const key = acronym.toUpperCase();
  if (SCHEMES[key]) return SCHEMES[key];

  const h = hashString(key);
  return {
    base: teamColour || DEFAULT.base,
    accent: h % 2 === 0 ? "#ffffff" : "#1a1a1a",
    accent2: h % 3 === 0 ? "#ffd700" : "#c0c0c0",
    pattern: PATTERNS[h % PATTERNS.length],
  };
}
