/**
 * Official-looking season helmet stills hosted on Formula 1's media CDN.
 * OpenF1 does not expose helmet URLs; these paths are the public F1 asset
 * convention used for 2023–2024. Newer seasons fall back to the latest
 * available year, then to our stylized helmets.
 */

const SLUG_OVERRIDES: Record<string, string> = {
  // CDN slug quirks / preferred spellings
  "max verstappen": "verstappen",
  verstappen: "verstappen",
  "kimi antonelli": "antonelli",
  antonelli: "antonelli",
  "oliver bearman": "bearman",
  bearman: "bearman",
  "jack doohan": "doohan",
  doohan: "doohan",
  "isack hadjar": "hadjar",
  hadjar: "hadjar",
  "gabriel bortoleto": "bortoleto",
  bortoleto: "bortoleto",
  "liam lawson": "lawson",
  lawson: "lawson",
  "franco colapinto": "colapinto",
  colapinto: "colapinto",
  "andrea kimi antonelli": "antonelli",
};

/** Years known to have Helmets{year}/{slug}.png on the F1 CDN. */
const CDN_HELMET_YEARS = [2024, 2023] as const;

function slugifyLastName(lastName: string): string {
  return lastName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

export function helmetSlugForDriver(input: {
  last_name?: string | null;
  full_name?: string | null;
  acronym?: string | null;
}): string | null {
  const last = input.last_name?.trim();
  if (last) {
    const key = last.toLowerCase();
    if (SLUG_OVERRIDES[key]) return SLUG_OVERRIDES[key];
    const slug = slugifyLastName(last);
    return slug || null;
  }

  const full = input.full_name?.trim().toLowerCase();
  if (full && SLUG_OVERRIDES[full]) return SLUG_OVERRIDES[full];

  return null;
}

export function buildHelmetImageUrl(slug: string, year: number): string {
  return `https://media.formula1.com/image/upload/f_auto,q_auto,w_256/content/dam/fom-website/manual/Helmets${year}/${slug}.png`;
}

/** Ordered candidate URLs for a driver/season (best year first). */
export function getHelmetImageCandidates(
  driver: {
    last_name?: string | null;
    full_name?: string | null;
    acronym?: string | null;
  },
  seasonYear: number,
): string[] {
  const slug = helmetSlugForDriver(driver);
  if (!slug) return [];

  const years = [
    seasonYear,
    ...CDN_HELMET_YEARS.filter((y) => y !== seasonYear),
  ];

  // Prefer years that are known to exist on the CDN; still try season year first
  const uniqueYears = Array.from(new Set(years));
  return uniqueYears.map((year) => buildHelmetImageUrl(slug, year));
}

export function pickPrimaryHelmetUrl(
  driver: {
    last_name?: string | null;
    full_name?: string | null;
    acronym?: string | null;
  },
  seasonYear: number,
): string | null {
  return getHelmetImageCandidates(driver, seasonYear)[0] ?? null;
}
