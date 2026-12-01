"use client";

import React, { useId, useState } from "react";

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}

export function Sparkline({
  data,
  width = 82,
  height = 22,
  color = "#3b6fd8",
}: SparklineProps) {
  const gradientId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length < 2) {
    return null;
  }

  const paddingX = 2;
  const paddingY = 3;
  const minVal = Math.min(...data);
  const maxVal = Math.max(...data);
  const range = maxVal - minVal || 1;

  const points = data.map((val, idx) => {
    const x =
      paddingX + (idx / (data.length - 1)) * (width - paddingX * 2);
    const y =
      height -
      paddingY -
      ((val - minVal) / range) * (height - paddingY * 2);
    return { x, y, val };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${height} L${points[0].x.toFixed(1)},${height} Z`;

  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div
      className="relative inline-flex items-center select-none"
      onMouseLeave={() => setHoverIndex(null)}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible animate-sparkline"
        aria-label="Response time trend"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activePoint && (
          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r={3}
            fill="#ffffff"
            stroke={color}
            strokeWidth={1.75}
          />
        )}

        {/* Invisible hover hit targets for smooth point scrubbing */}
        {points.map((pt, idx) => {
          const sliceWidth = width / points.length;
          return (
            <rect
              key={idx}
              x={idx * sliceWidth}
              y={0}
              width={sliceWidth}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIndex(idx)}
            />
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute -top-7 z-20 -translate-x-1/2 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-mono font-medium text-white shadow-md whitespace-nowrap"
          style={{ left: `${activePoint.x}px` }}
        >
          {activePoint.val}ms
        </div>
      )}
    </div>
  );
}
