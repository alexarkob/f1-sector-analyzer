"use client";

import { useId } from "react";
import { useHelmetImage } from "@/hooks/useHelmetImage";
import { getHelmetScheme } from "@/lib/helmets";

interface Props {
  acronym: string;
  teamColour: string;
  seasonYear?: number;
  lastName?: string | null;
  fullName?: string | null;
  helmetUrl?: string | null;
}

/** Small list-row helmet preview matching track markers. */
export function HelmetSwatch({
  acronym,
  teamColour,
  seasonYear = 2024,
  lastName,
  fullName,
  helmetUrl,
}: Props) {
  const reactId = useId().replace(/:/g, "");
  const scheme = getHelmetScheme(acronym, teamColour);
  const { url, status } = useHelmetImage(
    {
      last_name: lastName,
      full_name: fullName,
      acronym,
      helmet_url: helmetUrl,
    },
    seasonYear,
  );
  const id = `swatch-${acronym}-${reactId}`;
  const showPhoto = status === "ready" && url;

  return (
    <svg
      className="helmet-swatch"
      viewBox="-12 -12 24 24"
      width={18}
      height={18}
      aria-hidden
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle r={10} />
        </clipPath>
      </defs>
      {showPhoto ? (
        <>
          <circle r={10} fill="#11151c" />
          <image
            href={url}
            x={-11}
            y={-11}
            width={22}
            height={22}
            clipPath={`url(#${id}-clip)`}
            preserveAspectRatio="xMidYMid slice"
          />
        </>
      ) : (
        <>
          <circle r={10} fill={scheme.base} />
          <g clipPath={`url(#${id}-clip)`}>
            {scheme.pattern === "stripes" && (
              <>
                <rect x={-12} y={-6} width={24} height={3} fill={scheme.accent} />
                <rect
                  x={-12}
                  y={0}
                  width={24}
                  height={3}
                  fill={scheme.accent2 ?? scheme.accent}
                />
                <rect x={-12} y={6} width={24} height={3} fill={scheme.accent} />
              </>
            )}
            {scheme.pattern === "bands" && (
              <>
                <rect x={-12} y={-9} width={24} height={5} fill={scheme.accent} />
                <rect
                  x={-12}
                  y={4}
                  width={24}
                  height={4}
                  fill={scheme.accent2 ?? scheme.accent}
                />
              </>
            )}
            {scheme.pattern === "split" && (
              <path d="M0 -10 A10 10 0 0 1 0 10 Z" fill={scheme.accent} />
            )}
            {scheme.pattern === "chevrons" && (
              <path
                d="M-10 -4 L0 2 L10 -4 L10 0 L0 6 L-10 0 Z"
                fill={scheme.accent}
              />
            )}
            {scheme.pattern === "cross" && (
              <>
                <rect x={-2} y={-10} width={4} height={20} fill={scheme.accent} />
                <rect
                  x={-10}
                  y={-2}
                  width={20}
                  height={4}
                  fill={scheme.accent2 ?? scheme.accent}
                />
              </>
            )}
            {scheme.pattern === "dots" && (
              <>
                <circle cx={-4} cy={-3} r={2} fill={scheme.accent} />
                <circle
                  cx={4}
                  cy={-3}
                  r={2}
                  fill={scheme.accent2 ?? scheme.accent}
                />
                <circle cx={0} cy={4} r={2} fill={scheme.accent} />
              </>
            )}
            {(scheme.pattern === "flame" ||
              scheme.pattern === "arcs" ||
              scheme.pattern === "checks" ||
              scheme.pattern === "solid") && (
              <circle cx={0} cy={-3} r={3.5} fill={scheme.accent} />
            )}
            <ellipse cx={0} cy={2} rx={7} ry={3} fill="#0b0d10" opacity={0.9} />
          </g>
        </>
      )}
      <circle r={10} fill="none" stroke={teamColour} strokeWidth={2.2} />
    </svg>
  );
}
