"use client";

import { useEffect, useState } from "react";
import { getHelmetImageCandidates } from "@/lib/helmetAssets";

/**
 * Resolve the first loadable official helmet image from F1 CDN candidates.
 * Returns null while loading or if none succeed (caller should use stylized fallback).
 */
export function useHelmetImage(
  driver: {
    last_name?: string | null;
    full_name?: string | null;
    acronym?: string | null;
    helmet_url?: string | null;
  },
  seasonYear: number,
): { url: string | null; status: "loading" | "ready" | "missing" } {
  const [url, setUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing">(
    "loading",
  );

  const key = [
    driver.helmet_url ?? "",
    driver.last_name ?? "",
    driver.acronym ?? "",
    seasonYear,
  ].join("|");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setUrl(null);

    const candidates = [
      ...(driver.helmet_url ? [driver.helmet_url] : []),
      ...getHelmetImageCandidates(driver, seasonYear),
    ];
    const unique = Array.from(new Set(candidates));

    if (unique.length === 0) {
      setStatus("missing");
      return;
    }

    let index = 0;

    const tryNext = () => {
      if (cancelled) return;
      if (index >= unique.length) {
        setUrl(null);
        setStatus("missing");
        return;
      }
      const candidate = unique[index++];
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        setUrl(candidate);
        setStatus("ready");
      };
      img.onerror = () => tryNext();
      img.src = candidate;
    };

    tryNext();

    return () => {
      cancelled = true;
    };
    // key captures identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { url, status };
}
