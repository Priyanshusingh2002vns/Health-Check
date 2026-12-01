"use client";

import React from "react";

export type KpiVariant = "total" | "healthy" | "pending" | "degraded";

interface KpiCardProps {
  title: string;
  value: number;
  variant: KpiVariant;
  isActive?: boolean;
  onClick?: () => void;
  delayMs?: number;
}

const VARIANT_STYLES: Record<
  KpiVariant,
  {
    barColor: string;
    activeRing: string;
  }
> = {
  total: {
    barColor: "bg-[#2563eb]",
    activeRing: "ring-2 ring-blue-500/40 border-blue-300",
  },
  healthy: {
    barColor: "bg-[#22c55e]",
    activeRing: "ring-2 ring-emerald-500/40 border-emerald-300",
  },
  pending: {
    barColor: "bg-[#f59e0b]",
    activeRing: "ring-2 ring-amber-500/40 border-amber-300",
  },
  degraded: {
    barColor: "bg-[#94a3b8]",
    activeRing: "ring-2 ring-slate-400/50 border-slate-400",
  },
};

function StatusIndicator({
  variant,
  value,
}: {
  variant: KpiVariant;
  value: number;
}) {
  if (variant === "healthy") {
    return (
      <span className="relative flex h-5 w-5 items-center justify-center">
        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/50 animate-pulse-ring" />
        <span className="relative inline-flex h-[18px] w-[18px] rounded-full bg-[#38a169] shadow-xs" />
      </span>
    );
  }

  if (variant === "pending") {
    return (
      <span
        className="inline-flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#e6a23c] text-white shadow-xs"
        aria-hidden="true"
      >
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path
            d="M6 3v3.8M6 9h.01"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  if (variant === "degraded") {
    const isDegraded = value > 0;
    return (
      <span
        className={`inline-flex h-[19px] w-[19px] items-center justify-center rounded-full text-white shadow-xs transition-colors ${
          isDegraded ? "bg-rose-500" : "bg-[#9ca3af]"
        }`}
        aria-hidden="true"
      >
        {isDegraded ? (
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path
              d="M6 3v3.8M6 9h.01"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path
              d="M3.2 6.2l1.9 1.9 3.7-4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    );
  }

  return null;
}

export function KpiCard({
  title,
  value,
  variant,
  isActive = false,
  onClick,
  delayMs = 0,
}: KpiCardProps) {
  const styles = VARIANT_STYLES[variant];
  const barColor =
    variant === "degraded" && value > 0 ? "bg-rose-500" : styles.barColor;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delayMs}ms` }}
      className={`animate-fade-slide-up group relative flex items-stretch overflow-hidden rounded-xl bg-white px-5 py-4.5 text-left border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(15,23,42,0.12)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        isActive ? styles.activeRing : ""
      }`}
    >
      {/* Left vertical colored accent bar */}
      <span
        className={`w-[3.5px] shrink-0 rounded-full mr-4 transition-all duration-200 group-hover:scale-y-105 ${barColor}`}
      />

      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13.5px] font-medium text-slate-600 truncate">
            {title}
          </span>
          <StatusIndicator variant={variant} value={value} />
        </div>

        <div className="mt-2.5 flex items-baseline justify-between">
          <span className="text-[28px] leading-tight font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </span>
          {isActive && (
            <span className="text-[11px] font-medium text-blue-600 animate-fade-in">
              Filtered
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
