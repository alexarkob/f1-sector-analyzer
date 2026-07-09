const OPENF1_BASE = "https://api.openf1.org/v1";

/** Params whose keys already include a comparison operator (e.g. date>, lap_number<=). */
const COMPARISON_KEY = /[<>=]/;

type CacheEntry = {
  expires: number;
  data: unknown;
};

const memoryCache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildUrl(
  endpoint: string,
  params: Record<string, string | number | undefined>,
): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => {
      const encodedValue = encodeURIComponent(String(value));
      // OpenF1 expects literal operators: date>2023-... not date%3E=...
      if (COMPARISON_KEY.test(key)) {
        return `${key}${encodedValue}`;
      }
      return `${encodeURIComponent(key)}=${encodedValue}`;
    })
    .join("&");

  return `${OPENF1_BASE}/${endpoint}${query ? `?${query}` : ""}`;
}

async function fetchWithRetry(url: string, attempts = 5): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(url, {
        // Prefer long-lived CDN/Next cache; we also keep a process memory cache.
        next: { revalidate: 86400 },
        headers: { Accept: "application/json" },
        cache: "force-cache",
      });

      if (res.status === 429 || res.status === 503) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const waitMs = Number.isFinite(retryAfter)
          ? retryAfter * 1000
          : 400 * 2 ** attempt + Math.floor(Math.random() * 200);
        await sleep(waitMs);
        lastError = new Error(`OpenF1 rate limited (${res.status})`);
        continue;
      }

      return res;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      await sleep(300 * 2 ** attempt);
    }
  }

  throw lastError ?? new Error("OpenF1 request failed");
}

export async function openf1Fetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  revalidate = 3600,
): Promise<T> {
  const url = buildUrl(endpoint, params);
  const now = Date.now();
  const cached = memoryCache.get(url);
  if (cached && cached.expires > now) {
    return cached.data as T;
  }

  const existing = inflight.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const request = (async () => {
    const res = await fetchWithRetry(url);
    if (!res.ok) {
      throw new Error(
        `OpenF1 ${endpoint} failed: ${res.status} ${res.statusText}`,
      );
    }
    const data = (await res.json()) as T;
    memoryCache.set(url, {
      expires: Date.now() + Math.max(revalidate, 60) * 1000,
      data,
    });
    return data;
  })();

  inflight.set(url, request);
  try {
    return await request;
  } finally {
    inflight.delete(url);
  }
}

export function teamColorHex(colour: string | undefined | null): string {
  if (!colour) return "#9ca3af";
  const cleaned = colour.replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split("")
      .map((c) => c + c)
      .join("")}`;
  }
  return "#9ca3af";
}
