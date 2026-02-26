"use client";

import type { Verdict } from "@/lib/types";

interface ScoreGaugeProps {
  score: number;
  verdict: Verdict;
  verdictColor: "green" | "amber" | "red";
}

const COLOR_MAP = {
  green: "#22c55e",
  amber: "#f59e0b",
  red: "#ef4444",
};

const LABEL_COLOR_MAP = {
  green: "text-green-400",
  amber: "text-amber-400",
  red: "text-red-400",
};

export function ScoreGauge({ score, verdict, verdictColor }: ScoreGaugeProps) {
  const color = COLOR_MAP[verdictColor];
  const labelColor = LABEL_COLOR_MAP[verdictColor];

  // SVG semicircle gauge
  // Center: (100, 100), radius: 80
  // Arc from 180° (left) to 0° (right) — top half
  const cx = 100;
  const cy = 100;
  const r = 80;
  const strokeWidth = 14;

  function polarToCartesian(angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function describeArc(startDeg: number, endDeg: number) {
    const start = polarToCartesian(startDeg);
    const end = polarToCartesian(endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  }

  // Track: from 180° to 360° (half circle, going clockwise through top)
  // Remap: 180° = left (start), 360° = right (end)
  // Actually: start at bottom-left (-90°+180° = 90° in SVG terms)
  // Let's use: 0° = left end, 180° = right end of semicircle
  // SVG: 0° = top, goes clockwise
  // Semicircle from 180° to 360° (top-left to top-right via top)
  const trackStart = 180;
  const trackEnd = 360;
  const fillEnd = trackStart + (score / 100) * 180;

  const trackPath = describeArc(trackStart, trackEnd);
  const fillPath = score > 0 ? describeArc(trackStart, fillEnd) : "";

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-28">
        <svg viewBox="20 20 160 90" className="w-full h-full overflow-visible">
          {/* Track */}
          <path
            d={trackPath}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            className="text-muted/30"
          />
          {/* Fill */}
          {fillPath && (
            <path
              d={fillPath}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
            />
          )}
        </svg>

        {/* Score number centered in gauge */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span
            className="text-4xl font-black tabular-nums leading-none"
            style={{ color }}
          >
            {score}
          </span>
          <span className="text-xs text-muted-foreground mt-0.5">/ 100</span>
        </div>
      </div>

      <p className={`font-bold text-lg mt-1 ${labelColor}`}>{verdict}</p>
    </div>
  );
}
