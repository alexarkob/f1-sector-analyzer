"use client";

import { useHelmetImage } from "@/hooks/useHelmetImage";
import { getHelmetScheme, type HelmetScheme } from "@/lib/helmets";

interface Props {
  acronym: string;
  teamColour: string;
  /** Radius in SVG user units */
  size: number;
  x: number;
  y: number;
  seasonYear?: number;
  lastName?: string | null;
  fullName?: string | null;
  helmetUrl?: string | null;
}

export function DriverHelmet({
  acronym,
  teamColour,
  size,
  x,
  y,
  seasonYear = 2024,
  lastName,
  fullName,
  helmetUrl,
}: Props) {
  const scheme = getHelmetScheme(acronym, teamColour);
  const { url: resolvedUrl, status } = useHelmetImage(
    {
      last_name: lastName,
      full_name: fullName,
      acronym,
      helmet_url: helmetUrl,
    },
    seasonYear,
  );

  const id = `helm-${acronym}`;
  const r = size;
  const stroke = Math.max(r * 0.14, 40);
  const showPhoto = status === "ready" && resolvedUrl;

  return (
    <g transform={`translate(${x}, ${y})`} className="driver-helmet">
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle r={r} />
        </clipPath>
        <filter id={`${id}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="20" stdDeviation="30" floodOpacity="0.45" />
        </filter>
        {scheme.pattern === "checks" && !showPhoto && (
          <pattern
            id={`${id}-check`}
            width={r * 0.5}
            height={r * 0.5}
            patternUnits="userSpaceOnUse"
            x={-r}
            y={-r}
          >
            <rect width={r * 0.25} height={r * 0.25} fill={scheme.accent} />
            <rect
              x={r * 0.25}
              y={r * 0.25}
              width={r * 0.25}
              height={r * 0.25}
              fill={scheme.accent}
            />
            <rect
              x={r * 0.25}
              width={r * 0.25}
              height={r * 0.25}
              fill={scheme.accent2 ?? scheme.accent}
            />
            <rect
              y={r * 0.25}
              width={r * 0.25}
              height={r * 0.25}
              fill={scheme.accent2 ?? scheme.accent}
            />
          </pattern>
        )}
      </defs>

      <circle r={r * 1.35} fill={teamColour} opacity={0.22} />

      <g filter={`url(#${id}-shadow)`}>
        {showPhoto ? (
          <>
            <circle r={r} fill="#11151c" />
            <image
              href={resolvedUrl}
              x={-r * 1.05}
              y={-r * 1.05}
              width={r * 2.1}
              height={r * 2.1}
              clipPath={`url(#${id}-clip)`}
              preserveAspectRatio="xMidYMid slice"
            />
          </>
        ) : (
          <>
            <circle r={r} fill={scheme.base} />
            <g clipPath={`url(#${id}-clip)`}>
              <HelmetPattern scheme={scheme} r={r} patternId={`${id}-check`} />
              <ellipse
                cx={0}
                cy={r * 0.12}
                rx={r * 0.72}
                ry={r * 0.28}
                fill="#0b0d10"
                opacity={0.92}
              />
              <ellipse
                cx={0}
                cy={r * 0.08}
                rx={r * 0.55}
                ry={r * 0.12}
                fill="#3a4558"
                opacity={0.55}
              />
            </g>
          </>
        )}
        <circle r={r} fill="none" stroke={teamColour} strokeWidth={stroke} />
        <circle
          r={r}
          fill="none"
          stroke="#0b0d10"
          strokeWidth={stroke * 0.25}
          opacity={0.5}
        />
      </g>

      <text
        y={-r * 1.55}
        textAnchor="middle"
        fill={teamColour}
        stroke="#0b0d10"
        strokeWidth={r * 0.06}
        paintOrder="stroke"
        style={{
          fontFamily: "var(--font-plex), monospace",
          fontSize: r * 0.95,
          fontWeight: 700,
        }}
      >
        {acronym}
      </text>
    </g>
  );
}

function HelmetPattern({
  scheme,
  r,
  patternId,
}: {
  scheme: HelmetScheme;
  r: number;
  patternId: string;
}) {
  const { pattern, accent, accent2 = accent } = scheme;

  switch (pattern) {
    case "stripes":
      return (
        <>
          {[-0.55, -0.2, 0.15, 0.5].map((offset, i) => (
            <rect
              key={i}
              x={-r}
              y={r * offset}
              width={r * 2}
              height={r * 0.18}
              fill={i % 2 === 0 ? accent : accent2}
              opacity={0.95}
            />
          ))}
        </>
      );
    case "chevrons":
      return (
        <>
          {[-0.7, -0.25, 0.2].map((y, i) => (
            <path
              key={i}
              d={`M ${-r} ${r * y} L 0 ${r * (y + 0.35)} L ${r} ${r * y} L ${r} ${r * (y + 0.22)} L 0 ${r * (y + 0.57)} L ${-r} ${r * (y + 0.22)} Z`}
              fill={i % 2 === 0 ? accent : accent2}
            />
          ))}
        </>
      );
    case "bands":
      return (
        <>
          <rect x={-r} y={-r * 0.85} width={r * 2} height={r * 0.35} fill={accent} />
          <rect x={-r} y={r * 0.35} width={r * 2} height={r * 0.28} fill={accent2} />
        </>
      );
    case "dots":
      return (
        <>
          {[-0.45, 0, 0.45].flatMap((row, ri) =>
            [-0.45, 0, 0.45].map((col, ci) => (
              <circle
                key={`${ri}-${ci}`}
                cx={r * col}
                cy={r * row}
                r={r * 0.16}
                fill={(ri + ci) % 2 === 0 ? accent : accent2}
              />
            )),
          )}
        </>
      );
    case "split":
      return (
        <>
          <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill={accent} />
          <path
            d={`M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} Z`}
            fill={accent2}
            opacity={0.85}
          />
        </>
      );
    case "flame":
      return (
        <>
          <path
            d={`M ${-r * 0.7} ${r * 0.6} Q ${-r * 0.3} ${-r * 0.2} 0 ${-r * 0.75} Q ${r * 0.3} ${-r * 0.2} ${r * 0.7} ${r * 0.6} Z`}
            fill={accent}
          />
          <path
            d={`M ${-r * 0.4} ${r * 0.55} Q ${-r * 0.1} ${0} 0 ${-r * 0.4} Q ${r * 0.1} ${0} ${r * 0.4} ${r * 0.55} Z`}
            fill={accent2}
          />
        </>
      );
    case "cross":
      return (
        <>
          <rect x={-r * 0.18} y={-r} width={r * 0.36} height={r * 2} fill={accent} />
          <rect x={-r} y={-r * 0.18} width={r * 2} height={r * 0.36} fill={accent2} />
        </>
      );
    case "arcs":
      return (
        <>
          <path
            d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`}
            fill="none"
            stroke={accent}
            strokeWidth={r * 0.22}
          />
          <path
            d={`M ${-r * 0.7} ${r * 0.15} A ${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.7} ${r * 0.15}`}
            fill="none"
            stroke={accent2}
            strokeWidth={r * 0.16}
          />
        </>
      );
    case "checks":
      return <circle r={r} fill={`url(#${patternId})`} />;
    default:
      return <circle r={r * 0.35} cy={-r * 0.35} fill={accent} opacity={0.9} />;
  }
}
