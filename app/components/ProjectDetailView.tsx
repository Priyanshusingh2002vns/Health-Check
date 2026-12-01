"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useHealthMonitor } from "../context/HealthMonitorContext";
import type {
  ApiHitEndpoint,
  HealthQueryParams,
  ProjectStatus,
} from "../types/health";
import {
  ComponentDetailsRenderer,
  IssueDiagnosticsList,
} from "./ComponentDetailsRenderer";
import { ConfigureEndpointsDrawer } from "./ConfigureEndpointsDrawer";
import { Sidebar } from "./Sidebar";

interface ProjectDetailViewProps {
  projectId: string;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseLocalTimestampParts(iso: string): {
  time24: string;
  dateLabel: string;
  fullLabel: string;
} | null {
  if (!iso || iso === "Not checked") return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const time24 = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const dayDate = `${pad(d.getDate())} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  return {
    time24,
    dateLabel: isToday ? `Today · ${dayDate}` : dayDate,
    fullLabel: `${dayDate}, ${time24}`,
  };
}

function formatLocalTimestamp(iso: string): string {
  if (!iso || iso === "Not checked") return "Not probed yet";
  const parts = parseLocalTimestampParts(iso);
  return parts ? parts.fullLabel : iso;
}

function StatusPill({ status }: { status: ProjectStatus }) {
  if (status === "HEALTHY") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#bbf7d0]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#15803d]">
        HEALTHY
      </span>
    );
  }
  if (status === "DEGRADED") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#fde68a]/85 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#a16207]">
        DEGRADED
      </span>
    );
  }
  if (status === "UNHEALTHY") {
    return (
      <span className="inline-flex items-center rounded-full bg-rose-100 px-3 py-1 text-[11px] font-semibold tracking-wide text-rose-700">
        UNHEALTHY
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-200 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-600">
      {status}
    </span>
  );
}

function StatusDot({ status }: { status: ProjectStatus }) {
  const color =
    status === "HEALTHY"
      ? "bg-emerald-500"
      : status === "DEGRADED"
        ? "bg-amber-500"
        : status === "UNHEALTHY"
          ? "bg-rose-500"
          : "bg-slate-400";

  return <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${color}`} />;
}

function EndpointRecordRow({
  endpoint,
  projectDomain,
  isSwaggerSuite,
  showDeveloperView,
  suitePayload,
  isExpanded,
  isChecking,
  defaultParams,
  onToggle,
  onProbe,
}: {
  endpoint: ApiHitEndpoint;
  projectDomain: string;
  isSwaggerSuite: boolean;
  showDeveloperView: boolean;
  suitePayload?: unknown;
  isExpanded: boolean;
  isChecking: boolean;
  defaultParams: HealthQueryParams;
  onToggle: () => void;
  onProbe: (params: HealthQueryParams) => void;
}) {
  const [tab, setTab] = useState<"visual" | "api">("visual");
  const [copied, setCopied] = useState(false);
  const [fresh, setFresh] = useState<boolean>(defaultParams.fresh);
  const [suppressErrorCode, setSuppressErrorCode] = useState<boolean>(
    defaultParams.suppressErrorCode
  );

  const requestUrl = useMemo(() => {
    const base = `https://${projectDomain}${endpoint.path.startsWith("/") ? endpoint.path : `/${endpoint.path}`}`;
    if (!isSwaggerSuite) return base;
    return `${base}?fresh=${fresh}&suppress_error_code=${suppressErrorCode}`;
  }, [endpoint.path, fresh, isSwaggerSuite, projectDomain, suppressErrorCode]);

  const jsonPayload = useMemo(() => {
    if (endpoint.componentKey === "summary" && suitePayload) {
      return suitePayload;
    }
    if (endpoint.probe) {
      return endpoint.probe;
    }
    return {
      status: endpoint.status,
      path: endpoint.path,
      latency_ms: endpoint.latencyMs,
      timestamp: endpoint.timestamp,
      issues: endpoint.issues ?? [],
    };
  }, [endpoint, suitePayload]);

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(JSON.stringify(jsonPayload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      id={`endpoint-${endpoint.componentKey ?? endpoint.id}`}
      className="border-b border-slate-100 last:border-b-0 transition-colors"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 hover:bg-[#f8faff] transition-colors">
        <button
          type="button"
          onClick={onToggle}
          className="flex flex-1 items-start sm:items-center gap-3.5 text-left min-w-0 cursor-pointer"
        >
          {showDeveloperView ? (
            <span className="shrink-0 rounded-md bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold tracking-wider text-white">
              {endpoint.method}
            </span>
          ) : (
            <StatusDot status={endpoint.status} />
          )}

          <div className="min-w-0 flex-1">
            {showDeveloperView ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <code className="text-[13.5px] font-mono font-semibold text-slate-900 break-all">
                  {endpoint.path}
                </code>
                <span className="text-[13px] text-slate-500 truncate">
                  {endpoint.title}
                </span>
              </div>
            ) : (
              <div>
                <p className="text-[14.5px] font-semibold text-slate-900 leading-snug">
                  {endpoint.title}
                </p>
                {endpoint.description && (
                  <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">
                    {endpoint.description}
                  </p>
                )}
              </div>
            )}
          </div>
        </button>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-6 sm:pl-0">
          {showDeveloperView && typeof endpoint.httpStatus === "number" && (
            <span className="hidden md:inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-600">
              {endpoint.httpStatus > 0 ? `HTTP ${endpoint.httpStatus}` : "ERR"}
            </span>
          )}

          {isChecking ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
              CHECKING
            </span>
          ) : (
            <StatusPill status={endpoint.status} />
          )}

          <span className="w-16 text-right text-[13px] font-medium text-slate-700 tabular-nums">
            {endpoint.latencyMs !== null ? `${endpoint.latencyMs}ms` : "—"}
          </span>

          <button
            type="button"
            disabled={isChecking}
            onClick={(e) => {
              e.stopPropagation();
              onProbe({ fresh, suppressErrorCode });
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-700 hover:border-blue-300 hover:text-[#2563eb] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {showDeveloperView ? "Test" : "Check"}
          </button>

          <button
            type="button"
            onClick={onToggle}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            aria-expanded={isExpanded}
            aria-label={`Toggle details for ${endpoint.title}`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className={`transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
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
      </div>

      {/* Expanded Diagnostic Panel */}
      {isExpanded && (
        <div className="animate-fade-in bg-[#f9fbff] border-t border-slate-100 px-4 sm:px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg bg-slate-200/70 p-0.5">
              <button
                type="button"
                onClick={() => setTab("visual")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  tab === "visual"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Diagnostics
              </button>
              <button
                type="button"
                onClick={() => setTab("api")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  tab === "api"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                API &amp; JSON
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11.5px] text-slate-500">
              <span>
                Last checked:{" "}
                <span
                  className="font-medium text-slate-700 tabular-nums"
                  suppressHydrationWarning
                >
                  {formatLocalTimestamp(endpoint.timestamp)}
                </span>
              </span>
              {tab === "api" && (
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-[#2563eb] cursor-pointer"
                >
                  {copied ? "Copied!" : "Copy JSON"}
                </button>
              )}
            </div>
          </div>

          {tab === "visual" ? (
            endpoint.probe ? (
              <ComponentDetailsRenderer probe={endpoint.probe} />
            ) : endpoint.issues && endpoint.issues.length > 0 ? (
              <IssueDiagnosticsList issues={endpoint.issues} />
            ) : endpoint.status === "PENDING" ? (
              <p className="text-xs text-slate-500">
                Awaiting live check. Click <strong>Check</strong> to inspect{" "}
                {endpoint.title}.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Component reported {endpoint.status} with no detected issues.
              </p>
            )
          ) : (
            <div className="space-y-4">
              {isSwaggerSuite && (
                <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Endpoint Parameters
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFresh(false);
                          setSuppressErrorCode(false);
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        disabled={isChecking}
                        onClick={() => onProbe({ fresh, suppressErrorCode })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-55 cursor-pointer"
                      >
                        {isChecking ? "Executing..." : "Execute"}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono font-semibold text-slate-900">
                            fresh
                          </code>
                          <span className="text-[10.5px] font-mono text-slate-400">
                            boolean
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-500 mt-0.5">
                          Bypass in-memory cache and force a live probe.
                        </p>
                      </div>
                      <select
                        aria-label={`fresh parameter for ${endpoint.path}`}
                        value={String(fresh)}
                        onChange={(e) => setFresh(e.target.value === "true")}
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono font-semibold text-slate-800 focus:border-[#2563eb] focus:outline-none cursor-pointer"
                      >
                        <option value="false">false</option>
                        <option value="true">true</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono font-semibold text-slate-900">
                            suppress_error_code
                          </code>
                          <span className="text-[10.5px] font-mono text-slate-400">
                            boolean
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-500 mt-0.5">
                          Force HTTP 200 even if component status is UNHEALTHY.
                        </p>
                      </div>
                      <select
                        aria-label={`suppress_error_code parameter for ${endpoint.path}`}
                        value={String(suppressErrorCode)}
                        onChange={(e) =>
                          setSuppressErrorCode(e.target.value === "true")
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono font-semibold text-slate-800 focus:border-[#2563eb] focus:outline-none cursor-pointer"
                      >
                        <option value="false">false</option>
                        <option value="true">true</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-[11.5px] font-mono text-slate-600 break-all">
                    <span className="font-semibold text-[#2563eb] mr-2">
                      GET
                    </span>
                    {requestUrl}
                  </div>
                </div>
              )}

              <pre className="max-h-96 overflow-auto rounded-xl bg-[#0d1526] p-4 text-[12px] font-mono text-slate-100 leading-relaxed shadow-inner">
                {JSON.stringify(jsonPayload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const lastDetailAutoRunByProject: Record<string, number> = {};

export function ProjectDetailView({ projectId }: ProjectDetailViewProps) {
  const router = useRouter();
  const {
    isLoaded,
    projects,
    checkingIds,
    checkingEndpointIds,
    runCheckForProjects,
    runEndpointCheck,
    configureProject,
    deleteProject,
  } = useHealthMonitor();

  const project = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  const [filterStatus, setFilterStatus] = useState<
    "ALL" | "HEALTHY" | "DEGRADED" | "UNHEALTHY"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [showRawSuiteJson, setShowRawSuiteJson] = useState(false);
  const [showDeveloperView, setShowDeveloperView] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [suiteFresh, setSuiteFresh] = useState(false);
  const [suiteSuppressError, setSuiteSuppressError] = useState(false);

  const runCheckRef = useRef(runCheckForProjects);
  const projectStatusRef = useRef(project?.status);
  useEffect(() => {
    runCheckRef.current = runCheckForProjects;
    projectStatusRef.current = project?.status;
  }, [runCheckForProjects, project?.status]);

  useEffect(() => {
    if (!isConfigModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsConfigModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isConfigModalOpen]);

  useEffect(() => {
    if (
      !isLoaded ||
      !projectId ||
      !projectStatusRef.current ||
      projectStatusRef.current === "NOT CONFIGURED"
    ) {
      return;
    }
    const timer = setTimeout(() => {
      const now = Date.now();
      const prevRun = lastDetailAutoRunByProject[projectId] ?? 0;
      if (now - prevRun < 2000) return;
      lastDetailAutoRunByProject[projectId] = now;
      void runCheckRef.current([projectId], {
        fresh: false,
        suppressErrorCode: false,
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [isLoaded, projectId]);

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f7fc]">
        <Sidebar activeTab="dashboard" />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center max-w-md shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">
              Project Not Found
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              This project may have been removed or the URL is invalid.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Return to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const isSwaggerSuite = project.method === "Standard Swagger Suite";
  const endpoints = project.apiEndpoints ?? [];
  const filteredEndpoints = endpoints.filter((ep) => {
    const matchesStatus =
      filterStatus === "ALL" || ep.status === filterStatus;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ep.path.toLowerCase().includes(q) ||
      ep.title.toLowerCase().includes(q) ||
      (ep.description?.toLowerCase().includes(q) ?? false);
    return matchesStatus && matchesSearch;
  });

  const isCheckingProject = checkingIds.has(project.id);
  const suite = project.suiteReport;
  const healthyEndpointsCount = endpoints.filter(
    (e) => e.status === "HEALTHY"
  ).length;
  const degradedEndpointsCount = endpoints.filter(
    (e) => e.status === "DEGRADED"
  ).length;
  const unhealthyEndpointsCount = endpoints.filter(
    (e) => e.status === "UNHEALTHY"
  ).length;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(new Set(filteredEndpoints.map((e) => e.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f7fc]">
      <Sidebar activeTab="dashboard" />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-9 lg:px-14">
        <div className="w-full max-w-[1680px] mx-auto space-y-7">
          {/* Header Row */}
          <header className="animate-fade-slide-up flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#2563eb] hover:text-[#1d4ed8] mb-2 transition-colors"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M10 3.5L5.5 8L10 12.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Back to Organization Health Monitor</span>
              </Link>

              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f172a] leading-tight">
                  {project.name}
                </h1>
                <StatusPill status={suite ? suite.status : project.status} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-medium text-slate-800 bg-white border border-slate-200/80 rounded-lg px-2.5 py-0.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {project.domain}
                </span>
                <span>{project.method}</span>
                {project.docsUrl && (
                  <a
                    href={project.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2563eb] hover:underline font-medium"
                  >
                    Open Swagger Docs ↗
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {showDeveloperView && isSwaggerSuite && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={suiteFresh}
                      onChange={(e) => setSuiteFresh(e.target.checked)}
                      className="rounded border-slate-300 text-[#2563eb]"
                    />
                    <span className="font-mono">fresh</span>
                  </label>
                  <span className="text-slate-300">|</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={suiteSuppressError}
                      onChange={(e) => setSuiteSuppressError(e.target.checked)}
                      className="rounded border-slate-300 text-[#2563eb]"
                    />
                    <span className="font-mono">suppress_error_code</span>
                  </label>
                </div>
              )}

              {showDeveloperView && suite && (
                <button
                  type="button"
                  onClick={() => setShowRawSuiteJson((v) => !v)}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300/90 bg-white/85 px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-2xs transition-all hover:bg-white cursor-pointer"
                >
                  {showRawSuiteJson ? "Hide Suite JSON" : "View Suite JSON"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsConfigModalOpen(true)}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300/90 bg-white/85 px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-2xs transition-all hover:bg-white hover:border-slate-400 cursor-pointer"
              >
                Configure Endpoints
              </button>

              {project.status !== "NOT CONFIGURED" && (
                <button
                  type="button"
                  disabled={isCheckingProject}
                  onClick={() =>
                    void runCheckForProjects([project.id], {
                      fresh: suiteFresh,
                      suppressErrorCode: suiteSuppressError,
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-[#1d4ed8] disabled:opacity-65 cursor-pointer"
                >
                  {isCheckingProject && (
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  )}
                  <span>
                    {isCheckingProject ? "Checking Components..." : "Run Health Check"}
                  </span>
                </button>
              )}

              {project.id !== "dizclsr" && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await deleteProject(project.id);
                    if (ok) router.push("/");
                  }}
                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white px-3.5 py-2.5 text-[13px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </header>

          {/* Optional Full Suite JSON Inspector */}
          {suite && showRawSuiteJson && (
            <section className="animate-fade-in rounded-2xl bg-[#0d1526] p-5 shadow-lg border border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-semibold text-slate-300">
                  GET https://{project.domain}/api/v1/health?fresh=
                  {String(suiteFresh)}&amp;suppress_error_code=
                  {String(suiteSuppressError)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowRawSuiteJson(false)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <pre className="max-h-96 overflow-auto text-[12px] font-mono text-slate-100 leading-relaxed">
                {JSON.stringify(suite, null, 2)}
              </pre>
            </section>
          )}

          {/* KPI Summary Strip */}
          {suite ? (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#2563eb]" />
                <div>
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Total Components
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums">
                    {suite.summary.total_components}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    Monitored services
                  </p>
                </div>
              </div>

              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#22c55e]" />
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[13.5px] font-medium text-slate-600">
                      Healthy
                    </p>
                    <span className="relative flex h-4 w-4 items-center justify-center">
                      <span className="absolute h-full w-full rounded-full bg-emerald-400/50 animate-pulse-ring" />
                      <span className="relative h-3.5 w-3.5 rounded-full bg-[#38a169]" />
                    </span>
                  </div>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums">
                    {suite.summary.healthy}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    Operating normally
                  </p>
                </div>
              </div>

              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#f59e0b]" />
                <div>
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Degraded
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums">
                    {suite.summary.degraded}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    Warnings detected
                  </p>
                </div>
              </div>

              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span
                  className={`w-[3.5px] shrink-0 rounded-full mr-4 ${
                    suite.summary.unhealthy > 0
                      ? "bg-rose-500"
                      : "bg-[#94a3b8]"
                  }`}
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[13.5px] font-medium text-slate-600">
                      Unhealthy
                    </p>
                    <span
                      className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-[11px] font-bold text-white ${
                        suite.summary.unhealthy > 0
                          ? "bg-rose-500"
                          : "bg-[#9ca3af]"
                      }`}
                    >
                      {suite.summary.unhealthy > 0 ? "!" : "✓"}
                    </span>
                  </div>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums">
                    {suite.summary.unhealthy}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    Critical failures
                  </p>
                </div>
              </div>

              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#64748b]" />
                <div>
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Suite Duration
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums">
                    {suite.total_duration_ms.toLocaleString("en-US")}ms
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    Parallel probe execution
                  </p>
                </div>
              </div>
            </section>
          ) : project.status !== "NOT CONFIGURED" ? (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#2563eb]" />
                <div className="flex-1">
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Monitored Endpoints
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums leading-tight">
                    {endpoints.length}
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-400">
                    Active health routes
                  </p>
                </div>
              </div>
              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#22c55e]" />
                <div className="flex-1">
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Recorded Uptime
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums leading-tight">
                    {project.uptimePercent !== null
                      ? `${project.uptimePercent}%`
                      : "—"}
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-400">
                    From session checks
                  </p>
                </div>
              </div>
              <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#f59e0b]" />
                <div className="flex-1">
                  <p className="text-[13.5px] font-medium text-slate-600">
                    Response Latency
                  </p>
                  <p className="mt-2 text-[28px] font-bold text-slate-900 tabular-nums leading-tight">
                    {project.responseTimeMs !== null
                      ? `${project.responseTimeMs}ms`
                      : "—"}
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-400">
                    Average round-trip time
                  </p>
                </div>
              </div>
              {(() => {
                const checkedParts = parseLocalTimestampParts(
                  project.lastChecked
                );
                return (
                  <div className="animate-fade-slide-up flex items-stretch rounded-xl bg-white px-5 py-4.5 border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
                    <span className="w-[3.5px] shrink-0 rounded-full mr-4 bg-[#64748b]" />
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-medium text-slate-600">
                          Last Checked
                        </p>
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                          aria-hidden="true"
                        >
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                        </span>
                      </div>
                      <p
                        className="mt-2 text-[28px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight"
                        suppressHydrationWarning
                      >
                        {checkedParts ? checkedParts.time24 : "—"}
                      </p>
                      <p
                        className="mt-1 text-[11.5px] font-medium text-slate-400 truncate"
                        suppressHydrationWarning
                      >
                        {checkedParts
                          ? checkedParts.dateLabel
                          : "Awaiting first check"}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </section>
          ) : null}

          {/* Actionable Diagnostics Banner for Degraded Issues */}
          {suite && suite.issues.length > 0 && (
            <section
              className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-6 space-y-4"
              style={{ animationDelay: "100ms" }}
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-stretch gap-3.5">
                  <span className="w-[3.5px] rounded-full bg-[#f59e0b] shrink-0" />
                  <div>
                    <h2 className="text-[16px] font-bold text-slate-900">
                      Actionable Diagnostics ({suite.issues.length} Detected)
                    </h2>
                    <p className="text-[13px] text-slate-500">
                      Warnings detected during parallel component health probes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {suite.issues.map((issue) => (
                  <div
                    key={issue.code}
                    className="rounded-xl border border-amber-200/90 bg-amber-50/55 p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-900">
                          {issue.severity}
                        </span>
                        {issue.component && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedIds((prev) =>
                                new Set(prev).add(`ep-${issue.component}`)
                              );
                              document
                                .getElementById(`endpoint-${issue.component}`)
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="text-[11.5px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
                          >
                            Inspect {issue.component} →
                          </button>
                        )}
                      </div>
                      <code className="block text-xs font-mono font-bold text-amber-950">
                        {issue.code}
                      </code>
                      <p className="text-[13px] text-slate-800 leading-snug">
                        {issue.message}
                      </p>
                    </div>

                    <div className="rounded-lg bg-white border border-amber-200/70 p-2.5 text-[11.5px] text-slate-700">
                      <span className="font-semibold text-amber-900">
                        Fix:{" "}
                      </span>
                      <span className="font-mono break-all">
                        {issue.suggested_action}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Setup Card if NOT CONFIGURED */}
          {project.status === "NOT CONFIGURED" ? (
            <section className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-6 sm:p-8 max-w-2xl">
              <div className="flex items-stretch gap-3.5 mb-5">
                <span className="w-[3.5px] rounded-full bg-[#f59e0b] shrink-0" />
                <div>
                  <h2 className="text-[17px] font-bold text-slate-900">
                    Endpoints Not Configured Yet
                  </h2>
                  <p className="text-[13px] text-slate-500 mt-0.5">
                    This project is waiting for health endpoints. Configure the
                    default suite or add custom paths to start monitoring.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsConfigModalOpen(true)}
                className="rounded-lg bg-[#2563eb] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#1d4ed8] cursor-pointer"
              >
                Configure Endpoints
              </button>
            </section>
          ) : (
            /* API Hit Records Card (Swagger / Endpoint List) */
            <section
              className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] overflow-hidden"
              style={{ animationDelay: "150ms" }}
            >
              {/* Toolbar */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between px-5 sm:px-6 py-4 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[15.5px] font-bold text-slate-900 mr-2">
                    System Components ({endpoints.length})
                  </h2>

                  <button
                    type="button"
                    onClick={() => setFilterStatus("ALL")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === "ALL"
                        ? "bg-[#2563eb] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    All ({endpoints.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("HEALTHY")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === "HEALTHY"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Healthy ({healthyEndpointsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("DEGRADED")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === "DEGRADED"
                        ? "bg-amber-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Degraded ({degradedEndpointsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("UNHEALTHY")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === "UNHEALTHY"
                        ? "bg-rose-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Unhealthy ({unhealthyEndpointsCount})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter components..."
                    className="h-9 w-full sm:w-52 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#2563eb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeveloperView((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      showDeveloperView
                        ? "border-[#2563eb] bg-blue-50 text-[#2563eb]"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {showDeveloperView ? "API View: On" : "API View"}
                  </button>
                  <button
                    type="button"
                    onClick={expandAll}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Collapse
                  </button>
                </div>
              </div>

              {/* Endpoint Rows */}
              <div>
                {filteredEndpoints.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    No matching components found.
                  </div>
                ) : (
                  filteredEndpoints.map((ep) => (
                    <EndpointRecordRow
                      key={ep.id}
                      endpoint={ep}
                      projectDomain={project.domain}
                      isSwaggerSuite={isSwaggerSuite}
                      showDeveloperView={showDeveloperView}
                      suitePayload={suite}
                      isExpanded={expandedIds.has(ep.id)}
                      isChecking={checkingEndpointIds.has(
                        `${project.id}:${ep.id}`
                      )}
                      defaultParams={{
                        fresh: suiteFresh,
                        suppressErrorCode: suiteSuppressError,
                      }}
                      onToggle={() => toggleExpand(ep.id)}
                      onProbe={(params) =>
                        void runEndpointCheck(project.id, ep.id, params)
                      }
                    />
                  ))
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      <ConfigureEndpointsDrawer
        key={`${project.id}-${project.method}-${project.endpointUrl}-${project.customEndpoints?.length ?? 0}`}
        isOpen={isConfigModalOpen}
        project={project}
        isSaving={isSavingConfig}
        onClose={() => setIsConfigModalOpen(false)}
        onSave={async (payload) => {
          setIsSavingConfig(true);
          try {
            await configureProject(project.id, payload);
          } finally {
            setIsSavingConfig(false);
          }
        }}
      />
    </div>
  );
}
