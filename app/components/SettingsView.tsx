"use client";

import React, { useState } from "react";
import { DEFAULT_SUITE_PATHS, type MonitorSettings } from "../types/health";

interface SettingsViewProps {
  settings: MonitorSettings;
  onSaveSettings: (next: MonitorSettings) => void | Promise<void>;
  onNavigateDashboard?: () => void;
}

export function SettingsView({
  settings,
  onSaveSettings,
  onNavigateDashboard,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<MonitorSettings>(settings);
  const [timeoutText, setTimeoutText] = useState(
    String(settings.requestTimeoutMs)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [isDefaultSuiteExpanded, setIsDefaultSuiteExpanded] = useState(false);
  const [revealedHeaderIdx, setRevealedHeaderIdx] = useState<Set<number>>(
    () => new Set()
  );

  const parsedTimeout = Number(timeoutText);
  const normalizedDraft: MonitorSettings = {
    ...draft,
    requestTimeoutMs:
      timeoutText.trim() !== "" && !Number.isNaN(parsedTimeout)
        ? Math.max(500, Math.min(60000, parsedTimeout))
        : draft.requestTimeoutMs,
  };

  const hasUnsavedChanges =
    JSON.stringify(normalizedDraft) !== JSON.stringify(settings);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveSettings({
        ...normalizedDraft,
        defaultSuitePaths: normalizedDraft.defaultSuitePaths
          .map((item) => ({
            label: item.label.trim(),
            path: item.path.trim(),
          }))
          .filter((item) => item.label.length > 0 && item.path.length > 0),
        globalHeaders: normalizedDraft.globalHeaders.map((h) => ({
          key: h.key.trim(),
          value: h.value,
        })),
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDefaultPathChange = (
    idx: number,
    field: "label" | "path",
    val: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      defaultSuitePaths: prev.defaultSuitePaths.map((row, i) =>
        i === idx ? { ...row, [field]: val } : row
      ),
    }));
  };

  const handleAddDefaultPath = () => {
    setDraft((prev) => ({
      ...prev,
      defaultSuitePaths: [...prev.defaultSuitePaths, { label: "", path: "" }],
    }));
  };

  const handleRemoveDefaultPath = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      defaultSuitePaths: prev.defaultSuitePaths.filter((_, i) => i !== idx),
    }));
  };

  const handleHeaderChange = (
    idx: number,
    field: "key" | "value",
    val: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      globalHeaders: prev.globalHeaders.map((row, i) =>
        i === idx ? { ...row, [field]: val } : row
      ),
    }));
  };

  const handleAddHeader = () => {
    setDraft((prev) => ({
      ...prev,
      globalHeaders: [...prev.globalHeaders, { key: "", value: "" }],
    }));
  };

  const handleRemoveHeader = (idx: number) => {
    setDraft((prev) => {
      const next = prev.globalHeaders.filter((_, i) => i !== idx);
      return {
        ...prev,
        globalHeaders: next.length > 0 ? next : [{ key: "", value: "" }],
      };
    });
  };

  const toggleRevealHeader = (idx: number) => {
    setRevealedHeaderIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="animate-fade-slide-up flex items-center gap-2 text-[13px] text-slate-500"
      >
        <button
          type="button"
          onClick={onNavigateDashboard}
          className="hover:text-[#2563eb] transition-colors cursor-pointer"
        >
          Dashboard
        </button>
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-800">Global Settings</span>
      </nav>

      {/* Header Row */}
      <header className="animate-fade-slide-up flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f172a] leading-tight">
            Global Settings
          </h1>
          <p className="mt-1.5 text-[14px] text-slate-600">
            Manage probe timeouts, standard health check endpoints, and global
            request headers.
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end shrink-0">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-[#1d4ed8] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-65 cursor-pointer"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path
                d="M3 8.5L6.5 12L13 4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{isSaving ? "Saving..." : "Save Settings"}</span>
          </button>
          <span
            className={`mt-1.5 text-[11.5px] font-medium ${
              savedBanner
                ? "text-emerald-600"
                : hasUnsavedChanges
                  ? "text-amber-600"
                  : "text-slate-400"
            }`}
          >
            {savedBanner
              ? "Settings saved"
              : hasUnsavedChanges
                ? "Unsaved changes"
                : "All changes saved"}
          </span>
        </div>
      </header>

      {/* Card 1: Probe & Timeout Settings */}
      <section
        className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06)] p-6 sm:p-7"
        style={{ animationDelay: "50ms" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-center">
          <div>
            <h2 className="text-[15.5px] font-bold text-slate-900">
              Probe &amp; Timeout Settings
            </h2>
            <p className="mt-1 text-[13px] text-slate-500 leading-relaxed">
              Set request timeout limits, retry counts, and parallel execution
              for health checks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label
                htmlFor="settings-timeout-ms"
                className="block text-[12.5px] font-medium text-slate-700 mb-1.5"
              >
                Request Timeout (ms)
              </label>
              <input
                id="settings-timeout-ms"
                type="number"
                min={500}
                max={60000}
                step={500}
                value={timeoutText}
                onChange={(e) => setTimeoutText(e.target.value)}
                onBlur={() => {
                  const num = Number(timeoutText);
                  const clamped =
                    timeoutText.trim() !== "" && !Number.isNaN(num)
                      ? Math.max(500, Math.min(60000, num))
                      : 5000;
                  setTimeoutText(String(clamped));
                  setDraft((prev) => ({ ...prev, requestTimeoutMs: clamped }));
                }}
                className="w-full h-10 rounded-lg border border-slate-300/90 bg-white px-3.5 text-[14px] text-slate-900 tabular-nums focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label
                htmlFor="settings-retry-attempts"
                className="block text-[12.5px] font-medium text-slate-700 mb-1.5"
              >
                Retry Attempts
              </label>
              <input
                id="settings-retry-attempts"
                type="number"
                min={0}
                max={5}
                step={1}
                value={draft.retryAttempts}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    retryAttempts: Math.max(
                      0,
                      Math.min(5, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-full h-10 rounded-lg border border-slate-300/90 bg-white px-3.5 text-[14px] text-slate-900 tabular-nums focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div className="flex flex-col justify-end">
              <span className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                Run Checks in Parallel
              </span>
              <div className="flex h-10 items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-slate-700">
                  {draft.runInParallel ? "Enabled" : "Sequential"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.runInParallel}
                  onClick={() =>
                    setDraft({ ...draft, runInParallel: !draft.runInParallel })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    draft.runInParallel ? "bg-[#2563eb]" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      draft.runInParallel ? "translate-x-5.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Card 2: Default Health Check Suite */}
      <section
        className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06)] p-6 sm:p-7"
        style={{ animationDelay: "100ms" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
          <div>
            <h2 className="text-[15.5px] font-bold text-slate-900 leading-snug">
              Default Health Check Suite
              <span className="block text-[13px] font-medium text-slate-500 font-mono mt-0.5">
                /api/v1/health/*
              </span>
            </h2>
            <p className="mt-2 text-[13px] text-slate-500 leading-relaxed">
              Manage the standard component labels and endpoint paths used by
              projects on the Default Suite.
            </p>
          </div>

          <div className="space-y-3">
            {/* Collapsible Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#2563eb]">
                  {draft.defaultSuitePaths.length} endpoint
                  {draft.defaultSuitePaths.length === 1 ? "" : "s"}
                </span>
                {!isDefaultSuiteExpanded &&
                  draft.defaultSuitePaths.slice(0, 3).map((item, i) => (
                    <code
                      key={i}
                      className="hidden sm:inline-block rounded bg-white border border-slate-200/70 px-2 py-0.5 text-[11px] font-mono text-slate-600"
                    >
                      {item.path}
                    </code>
                  ))}
                {!isDefaultSuiteExpanded &&
                  draft.defaultSuitePaths.length > 3 && (
                    <span className="text-[11.5px] text-slate-400">
                      +{draft.defaultSuitePaths.length - 3} more
                    </span>
                  )}
              </div>

              <button
                type="button"
                onClick={() => setIsDefaultSuiteExpanded((v) => !v)}
                aria-expanded={isDefaultSuiteExpanded}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:border-blue-300 hover:text-[#2563eb] transition-colors cursor-pointer"
              >
                <span>{isDefaultSuiteExpanded ? "Collapse" : "Expand"}</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  className={`transition-transform duration-200 ${
                    isDefaultSuiteExpanded ? "rotate-180" : ""
                  }`}
                >
                  <path
                    d="M4 6l4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {isDefaultSuiteExpanded && (
              <div className="animate-fade-in space-y-2.5 pt-1">
                {draft.defaultSuitePaths.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-[220px_1fr_32px] items-center gap-2.5"
                  >
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        handleDefaultPathChange(idx, "label", e.target.value)
                      }
                      placeholder="Component Label"
                      className="h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3.5 text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                    <input
                      type="text"
                      value={row.path}
                      onChange={(e) =>
                        handleDefaultPathChange(idx, "path", e.target.value)
                      }
                      placeholder="/api/v1/health/..."
                      className="h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3.5 text-[13.5px] font-mono text-slate-800 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDefaultPath(idx)}
                      className="flex h-9 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors cursor-pointer"
                      aria-label="Remove default path"
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
                        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                ))}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddDefaultPath}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-blue-400 bg-blue-50/35 px-3.5 py-2 text-[12.5px] font-semibold text-[#2563eb] hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <span>+ Add Endpoint</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        defaultSuitePaths: DEFAULT_SUITE_PATHS.map((p) => ({
                          ...p,
                        })),
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Restore Defaults
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Card 3: Global Request Headers (Optional) */}
      <section
        className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06)] p-6 sm:p-7"
        style={{ animationDelay: "150ms" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
          <div>
            <h2 className="text-[15.5px] font-bold text-slate-900">
              Global Request Headers (Optional)
            </h2>
            <p className="mt-1 text-[13px] text-slate-500 leading-relaxed">
              Attach optional HTTP headers (such as API tokens or auth headers)
              to all outbound health probes.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="hidden sm:grid sm:grid-cols-[220px_1fr_68px] gap-2.5 text-[12px] font-medium text-slate-600 px-0.5">
              <span>Key</span>
              <span>Value</span>
              <span />
            </div>

            {draft.globalHeaders.map((header, idx) => {
              const isRevealed = revealedHeaderIdx.has(idx);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[220px_1fr_68px] items-center gap-2.5"
                >
                  <input
                    type="text"
                    value={header.key}
                    onChange={(e) =>
                      handleHeaderChange(idx, "key", e.target.value)
                    }
                    placeholder="Authorization"
                    className="h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3.5 text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                  />

                  <div className="relative">
                    <input
                      type={isRevealed ? "text" : "password"}
                      value={header.value}
                      onChange={(e) =>
                        handleHeaderChange(idx, "value", e.target.value)
                      }
                      placeholder="Bearer ••••••••••••"
                      className="h-10 w-full rounded-lg border border-slate-300/90 bg-white pl-3.5 pr-9 text-[13.5px] font-mono text-slate-800 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                    <button
                      type="button"
                      onClick={() => toggleRevealHeader(idx)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={isRevealed ? "Hide header value" : "Show header value"}
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={handleAddHeader}
                      className="flex h-9 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#2563eb] transition-colors cursor-pointer"
                      aria-label="Add request header"
                      title="Add header row"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M8 3.2v9.6M3.2 8h9.6" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveHeader(idx)}
                      className="flex h-9 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors cursor-pointer"
                      aria-label="Remove request header"
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
                        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </form>
  );
}
