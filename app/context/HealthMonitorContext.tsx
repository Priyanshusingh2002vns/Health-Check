"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  buildEndpointsFromDefaultPaths,
  DEFAULT_SETTINGS,
  DEFAULT_SUITE_PATHS,
  extractComponentKeyFromPath,
  formatComponentTitle,
  getSummaryPathFromSuite,
  INITIAL_PROJECTS,
  isSummarySuitePath,
  type ApiHitEndpoint,
  type ComponentProbe,
  type DefaultSuitePath,
  type HealthIssue,
  type HealthQueryParams,
  type MonitorSettings,
  type Project,
  type ProjectStatus,
  type SuiteReport,
} from "../types/health";
import type {
  AddProjectPayload,
  ProjectConfigPayload,
} from "../components/AddProjectModal";

interface HealthMonitorContextValue {
  activeTab: "dashboard" | "settings";
  setActiveTab: (tab: "dashboard" | "settings") => void;
  isLoaded: boolean;
  projects: Project[];
  settings: MonitorSettings;
  checkingIds: Set<string>;
  checkingEndpointIds: Set<string>;
  isRunningAll: boolean;
  lastRunText: string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  runCheckForProjects: (
    targetIds: string[],
    queryParams?: HealthQueryParams
  ) => Promise<void>;
  runAllChecks: () => Promise<void>;
  runEndpointCheck: (
    projectId: string,
    endpointId: string,
    queryParams?: HealthQueryParams
  ) => Promise<void>;
  addProject: (payload: AddProjectPayload) => Promise<void>;
  configureProject: (
    projectId: string,
    payload: ProjectConfigPayload
  ) => Promise<void>;
  deleteProject: (projectId: string) => Promise<boolean>;
  updateSettings: (next: MonitorSettings) => Promise<void>;
}

interface HealthCheckApiResponse {
  ok: boolean;
  httpStatus: number;
  latencyMs: number;
  timestamp: string;
  targetUrl: string;
  error?: string;
  data: Record<string, unknown> | null;
}

const HealthMonitorContext = createContext<HealthMonitorContextValue | null>(
  null
);

function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return "Never";
  const diffSeconds = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSeconds < 10) return "just now";
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  return `${diffMinutes}m ago`;
}

function normalizeStatus(
  rawStatus: unknown,
  isHttpOk: boolean
): ProjectStatus {
  if (
    rawStatus === "HEALTHY" ||
    rawStatus === "DEGRADED" ||
    rawStatus === "UNHEALTHY" ||
    rawStatus === "NOT CONFIGURED"
  ) {
    return rawStatus;
  }
  return isHttpOk ? "HEALTHY" : "UNHEALTHY";
}

function buildTargetUrl(
  project: Project,
  path: string,
  queryParams?: HealthQueryParams
): string {
  let baseUrl: string;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    baseUrl = path;
  } else {
    let protocol = "https:";
    if (project.endpointUrl) {
      try {
        protocol = new URL(project.endpointUrl).protocol;
      } catch {
        protocol = "https:";
      }
    }
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    baseUrl = `${protocol}//${project.domain}${normalizedPath}`;
  }

  if (project.method === "Standard Swagger Suite" || queryParams) {
    const url = new URL(baseUrl);
    const fresh = queryParams?.fresh ?? false;
    const suppressErrorCode = queryParams?.suppressErrorCode ?? false;
    url.searchParams.set("fresh", String(fresh));
    url.searchParams.set("suppress_error_code", String(suppressErrorCode));
    return url.toString();
  }

  return baseUrl;
}

const DEFAULT_KNOWN_KEYS = new Set(
  DEFAULT_SUITE_PATHS.map((p) => extractComponentKeyFromPath(p.path))
);

function buildDynamicEndpointsFromSuite(
  existing: ApiHitEndpoint[] | undefined,
  suite: SuiteReport,
  httpStatus: number,
  defaultSuitePaths: DefaultSuitePath[],
  includeExtraDiscovered = true
): ApiHitEndpoint[] {
  const configured = buildEndpointsFromDefaultPaths(defaultSuitePaths, existing);
  const suiteComponents = suite.components ?? {};

  const mapped = configured.map((ep) => {
    if (isSummarySuitePath(ep.path)) {
      return {
        ...ep,
        httpStatus,
        status: suite.status,
        latencyMs: suite.total_duration_ms,
        timestamp: suite.timestamp,
        issues: suite.issues,
      };
    }
    const compKey = ep.componentKey ?? extractComponentKeyFromPath(ep.path);
    const compProbe = suiteComponents[compKey];
    if (!compProbe) return ep;
    return {
      ...ep,
      httpStatus,
      status: compProbe.status,
      latencyMs: compProbe.latency_ms,
      timestamp: compProbe.timestamp,
      probe: compProbe,
      issues: compProbe.issues,
    };
  });

  if (!includeExtraDiscovered) {
    return mapped;
  }

  const configuredKeys = new Set(
    mapped.map((ep) => ep.componentKey ?? extractComponentKeyFromPath(ep.path))
  );

  // Append any extra dynamic keys returned by a backend that aren't part of DEFAULT_SUITE_PATHS
  const extraEndpoints: ApiHitEndpoint[] = Object.entries(suiteComponents)
    .filter(([key]) => !configuredKeys.has(key) && !DEFAULT_KNOWN_KEYS.has(key))
    .map(([compKey, compProbe]) => ({
      id: `ep-${compKey}`,
      method: "GET",
      path: `/api/v1/health/${compKey}`,
      title: formatComponentTitle(compKey),
      description: `${formatComponentTitle(compKey)} health probe`,
      componentKey: compKey,
      supportsHealthParams: true,
      httpStatus,
      status: compProbe.status,
      latencyMs: compProbe.latency_ms,
      timestamp: compProbe.timestamp,
      probe: compProbe,
      issues: compProbe.issues,
    }));

  return [...mapped, ...extraEndpoints];
}

export function HealthMonitorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<"dashboard" | "settings">(
    "dashboard"
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [settings, setSettings] = useState<MonitorSettings>(DEFAULT_SETTINGS);
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [checkingEndpointIds, setCheckingEndpointIds] = useState<Set<string>>(
    new Set()
  );
  const [isRunningAll, setIsRunningAll] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<number | null>(null);
  const [lastRunText, setLastRunText] = useState("Never");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Load persisted projects and settings from server store
  useEffect(() => {
    let active = true;
    async function loadPersisted() {
      try {
        const [projRes, setRes] = await Promise.all([
          fetch("/api/projects", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
        ]);

        if (projRes.ok) {
          const projData = (await projRes.json()) as { projects?: Project[] };
          if (active && Array.isArray(projData.projects)) {
            setProjects(projData.projects);
          }
        }
        if (setRes.ok) {
          const setData = (await setRes.json()) as {
            settings?: MonitorSettings;
          };
          if (active && setData.settings) {
            setSettings(setData.settings);
          }
        }
      } catch {
        // Keep initial state if store endpoint temporarily unavailable
      } finally {
        if (active) setIsLoaded(true);
      }
    }
    void loadPersisted();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!lastRunAt) return;
    const interval = setInterval(() => {
      setLastRunText(formatRelativeTime(lastRunAt));
    }, 10000);
    return () => clearInterval(interval);
  }, [lastRunAt]);

  const executeHealthFetch = useCallback(
    async (targetUrl: string): Promise<HealthCheckApiResponse> => {
      const timeoutMs = Math.max(500, settings.requestTimeoutMs || 5000);
      const maxAttempts = 1 + Math.max(0, settings.retryAttempts || 0);
      const customHeaders: Record<string, string> = {};
      for (const h of settings.globalHeaders ?? []) {
        if (h.key.trim() && h.value.trim()) {
          customHeaders[h.key.trim()] = h.value.trim();
        }
      }

      const runOnce = async (): Promise<HealthCheckApiResponse> => {
        const startedAt = performance.now();

        try {
          const directRes = await fetch(targetUrl, {
            method: "GET",
            headers: {
              Accept: "application/json",
              ...customHeaders,
            },
            cache: "no-store",
            signal: AbortSignal.timeout(timeoutMs),
          });
          const elapsedMs = Math.max(
            1,
            Math.round(performance.now() - startedAt)
          );
          const contentType = directRes.headers.get("content-type") ?? "";
          let data: Record<string, unknown> | null = null;

          if (contentType.includes("application/json")) {
            try {
              data = (await directRes.json()) as Record<string, unknown>;
            } catch {
              data = null;
            }
          } else {
            const text = await directRes.text();
            try {
              data = JSON.parse(text) as Record<string, unknown>;
            } catch {
              data = { raw_body: text.slice(0, 500) };
            }
          }

          return {
            ok: directRes.ok,
            httpStatus: directRes.status,
            latencyMs: elapsedMs,
            timestamp: new Date().toISOString(),
            targetUrl,
            data,
          };
        } catch {
          const response = await fetch(
            `/api/health-check?url=${encodeURIComponent(targetUrl)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                url: targetUrl,
                timeoutMs,
                headers: customHeaders,
              }),
            }
          );
          return (await response.json()) as HealthCheckApiResponse;
        }
      };

      let lastResult = await runOnce();
      for (let attempt = 1; attempt < maxAttempts; attempt++) {
        if (lastResult.ok && !lastResult.error) break;
        lastResult = await runOnce();
      }
      return lastResult;
    },
    [settings.globalHeaders, settings.requestTimeoutMs, settings.retryAttempts]
  );

  const runProbeForProjectObject = useCallback(
    async (proj: Project, queryParams?: HealthQueryParams) => {
      if (proj.status === "NOT CONFIGURED") return;

      const projectSuitePaths =
        proj.selectedSuitePaths && proj.selectedSuitePaths.length > 0
          ? proj.selectedSuitePaths
          : settings.defaultSuitePaths;
      const hasSummarySelected =
        proj.method === "Standard Swagger Suite" &&
        projectSuitePaths.some((p) => isSummarySuitePath(p.path));

      const shouldProbeIndividually =
        (proj.method === "Custom URL Ping" ||
          (proj.method === "Standard Swagger Suite" && !hasSummarySelected)) &&
        proj.apiEndpoints &&
        proj.apiEndpoints.length > 0;

      if (shouldProbeIndividually && proj.apiEndpoints) {
        setCheckingIds((prev) => new Set(prev).add(proj.id));
        try {
          const results = await Promise.all(
            proj.apiEndpoints.map(async (ep) => {
              const url = buildTargetUrl(
                proj,
                ep.path,
                proj.method === "Standard Swagger Suite" ? queryParams : undefined
              );
              const res = await executeHealthFetch(url);
              const payload = res.data;
              const status: ProjectStatus = res.error
                ? "UNHEALTHY"
                : normalizeStatus(payload?.status, res.ok);
              const latency =
                payload && typeof payload.latency_ms === "number"
                  ? payload.latency_ms
                  : res.latencyMs;
              const ts =
                payload && typeof payload.timestamp === "string"
                  ? payload.timestamp
                  : res.timestamp;
              const issuesList: HealthIssue[] = res.error
                ? [
                    {
                      severity: "ERROR",
                      code: "ENDPOINT_UNREACHABLE",
                      message: res.error,
                      possible_reasons: [],
                      suggested_action: `Verify ${url} is reachable.`,
                    },
                  ]
                : Array.isArray(payload?.issues)
                  ? (payload.issues as HealthIssue[])
                  : [];

              const probe: ComponentProbe | undefined =
                payload && typeof payload === "object" && "details" in payload
                  ? (payload as unknown as ComponentProbe)
                  : payload
                    ? {
                        status,
                        component: ep.title,
                        timestamp: ts,
                        latency_ms: latency,
                        details: payload,
                        issues: issuesList,
                      }
                    : undefined;

              return {
                ep: {
                  ...ep,
                  httpStatus: res.httpStatus,
                  status,
                  latencyMs: latency,
                  timestamp: ts,
                  issues: issuesList,
                  probe,
                },
                error: res.error,
              };
            })
          );

          const updatedEndpoints = results.map((r) => r.ep);
          const avgLatency = Math.round(
            updatedEndpoints.reduce((acc, e) => acc + (e.latencyMs ?? 0), 0) /
              updatedEndpoints.length
          );
          const overallStatus: ProjectStatus = updatedEndpoints.some(
            (e) => e.status === "UNHEALTHY"
          )
            ? "UNHEALTHY"
            : updatedEndpoints.some((e) => e.status === "DEGRADED")
              ? "DEGRADED"
              : "HEALTHY";
          const nowTs = new Date().toISOString();

          setProjects((prev) =>
            prev.map((p) => {
              if (p.id !== proj.id) return p;
              const nextLogs = [
                {
                  id: `log-${Date.now()}-${p.id}`,
                  timestamp: nowTs,
                  status: overallStatus,
                  responseTimeMs: avgLatency,
                  message: `Checked ${updatedEndpoints.length} endpoint${updatedEndpoints.length === 1 ? "" : "s"} (${avgLatency}ms avg)`,
                },
                ...p.logs.slice(0, 19),
              ];
              const healthyLogs = nextLogs.filter(
                (l) => l.status === "HEALTHY"
              ).length;
              return {
                ...p,
                status: overallStatus,
                responseTimeMs: avgLatency,
                history: [...p.history.slice(-8), avgLatency],
                uptimePercent:
                  Math.round((healthyLogs / nextLogs.length) * 10000) / 100,
                lastChecked: nowTs,
                apiEndpoints: updatedEndpoints,
                logs: nextLogs,
              };
            })
          );
        } finally {
          setCheckingIds((prev) => {
            const next = new Set(prev);
            next.delete(proj.id);
            return next;
          });
        }
        return;
      }

      const summaryPath = getSummaryPathFromSuite(projectSuitePaths);
      const targetUrl =
        proj.method === "Standard Swagger Suite"
          ? buildTargetUrl(proj, summaryPath, queryParams)
          : proj.endpointUrl || buildTargetUrl(proj, "/health");

      if (!targetUrl) return;

      setCheckingIds((prev) => new Set(prev).add(proj.id));

      try {
        const result = await executeHealthFetch(targetUrl);
        const payload = result.data;
        const isAggregatedSuite =
          payload &&
          typeof payload === "object" &&
          "components" in payload &&
          "summary" in payload;

        const reportedDuration =
          payload && typeof payload.total_duration_ms === "number"
            ? payload.total_duration_ms
            : payload && typeof payload.latency_ms === "number"
              ? payload.latency_ms
              : result.latencyMs;

        const nextStatus: ProjectStatus = result.error
          ? "UNHEALTHY"
          : normalizeStatus(payload?.status, result.ok);

        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== proj.id) return p;

            let nextSuite = p.suiteReport;
            let nextEndpoints = p.apiEndpoints;

            if (isAggregatedSuite && payload) {
              const suite = payload as unknown as SuiteReport;
              nextSuite = suite;
              nextEndpoints = buildDynamicEndpointsFromSuite(
                p.apiEndpoints,
                suite,
                result.httpStatus,
                projectSuitePaths,
                !(p.selectedSuitePaths && p.selectedSuitePaths.length > 0)
              );
            } else if (p.apiEndpoints && p.apiEndpoints.length > 0) {
              nextEndpoints = p.apiEndpoints.map((ep, idx) =>
                idx === 0
                  ? {
                      ...ep,
                      httpStatus: result.httpStatus,
                      status: nextStatus,
                      latencyMs: reportedDuration,
                      timestamp: result.timestamp,
                      probe:
                        payload && typeof payload === "object" && "details" in payload
                          ? (payload as unknown as ComponentProbe)
                          : payload
                            ? {
                                status: nextStatus,
                                component: ep.title,
                                timestamp: result.timestamp,
                                latency_ms: reportedDuration,
                                details: payload,
                                issues: [],
                              }
                            : undefined,
                      issues: result.error
                        ? [
                            {
                              severity: "ERROR",
                              code: "ENDPOINT_UNREACHABLE",
                              message: result.error,
                              possible_reasons: [],
                              suggested_action: `Verify ${targetUrl} is reachable.`,
                            },
                          ]
                        : Array.isArray(payload?.issues)
                          ? (payload.issues as HealthIssue[])
                          : [],
                    }
                  : ep
              );
            }

            const nextLogs = [
              {
                id: `log-${Date.now()}-${p.id}`,
                timestamp: result.timestamp,
                status: nextStatus,
                responseTimeMs: reportedDuration,
                message: result.error
                  ? `Request failed — ${result.error}`
                  : `HTTP ${result.httpStatus} — Verified in ${reportedDuration}ms`,
              },
              ...p.logs.slice(0, 19),
            ];

            const healthyLogs = nextLogs.filter(
              (l) => l.status === "HEALTHY"
            ).length;
            const computedUptime =
              nextLogs.length > 0
                ? Math.round((healthyLogs / nextLogs.length) * 10000) / 100
                : null;

            return {
              ...p,
              responseTimeMs: reportedDuration,
              status: nextStatus,
              history: [...p.history.slice(-8), reportedDuration],
              uptimePercent: computedUptime,
              lastChecked: result.timestamp,
              suiteReport: nextSuite,
              apiEndpoints: nextEndpoints,
              logs: nextLogs,
            };
          })
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Probe request failed";
        setProjects((prev) =>
          prev.map((p) =>
            p.id !== proj.id
              ? p
              : {
                  ...p,
                  status: "UNHEALTHY",
                  lastChecked: new Date().toISOString(),
                  logs: [
                    {
                      id: `log-err-${Date.now()}-${p.id}`,
                      timestamp: new Date().toISOString(),
                      status: "UNHEALTHY",
                      responseTimeMs: null,
                      message,
                    },
                    ...p.logs.slice(0, 19),
                  ],
                }
          )
        );
      } finally {
        setCheckingIds((prev) => {
          const next = new Set(prev);
          next.delete(proj.id);
          return next;
        });
      }
    },
    [executeHealthFetch, settings.defaultSuitePaths]
  );

  const runCheckForProjects = useCallback(
    async (targetIds: string[], queryParams?: HealthQueryParams) => {
      const targetProjects = targetIds
        .map((id) => projects.find((p) => p.id === id))
        .filter(
          (p): p is Project => Boolean(p && p.status !== "NOT CONFIGURED")
        );

      if (targetProjects.length === 0) return;

      if (settings.runInParallel) {
        await Promise.all(
          targetProjects.map((proj) =>
            runProbeForProjectObject(proj, queryParams)
          )
        );
      } else {
        for (const proj of targetProjects) {
          await runProbeForProjectObject(proj, queryParams);
        }
      }
    },
    [projects, runProbeForProjectObject, settings.runInParallel]
  );

  const runAllChecks = useCallback(async () => {
    if (isRunningAll) return;
    setIsRunningAll(true);
    const configuredIds = projects
      .filter((p) => p.status !== "NOT CONFIGURED")
      .map((p) => p.id);

    await runCheckForProjects(configuredIds);

    setIsRunningAll(false);
    setLastRunAt(Date.now());
    setLastRunText("just now");
    showToast(
      `Completed live checks across ${configuredIds.length} configured service${configuredIds.length === 1 ? "" : "s"}.`
    );
  }, [isRunningAll, projects, runCheckForProjects, showToast]);

  const runEndpointCheck = useCallback(
    async (
      projectId: string,
      endpointId: string,
      queryParams?: HealthQueryParams
    ) => {
      const proj = projects.find((p) => p.id === projectId);
      const endpoint = proj?.apiEndpoints?.find((e) => e.id === endpointId);
      if (!proj || !endpoint) return;

      const key = `${projectId}:${endpointId}`;
      setCheckingEndpointIds((prev) => new Set(prev).add(key));

      const targetUrl = buildTargetUrl(
        proj,
        endpoint.path,
        proj.method === "Standard Swagger Suite" ? queryParams : undefined
      );

      try {
        const result = await executeHealthFetch(targetUrl);
        const payload = result.data;

        const nextStatus: ProjectStatus = result.error
          ? "UNHEALTHY"
          : normalizeStatus(payload?.status, result.ok);

        const measuredMs =
          payload && typeof payload.total_duration_ms === "number"
            ? payload.total_duration_ms
            : payload && typeof payload.latency_ms === "number"
              ? payload.latency_ms
              : result.latencyMs;

        const timestamp =
          payload && typeof payload.timestamp === "string"
            ? payload.timestamp
            : result.timestamp;

        const issuesList: HealthIssue[] = result.error
          ? [
              {
                severity: "ERROR",
                code: "ENDPOINT_UNREACHABLE",
                message: result.error,
                possible_reasons: [],
                suggested_action: `Verify ${targetUrl} is reachable.`,
              },
            ]
          : Array.isArray(payload?.issues)
            ? (payload.issues as HealthIssue[])
            : [];

        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== projectId || !p.apiEndpoints) return p;

            const nextEndpoints: ApiHitEndpoint[] = p.apiEndpoints.map((ep) => {
              if (ep.id !== endpointId) return ep;
              const updatedProbe: ComponentProbe | undefined =
                payload && typeof payload === "object" && "details" in payload
                  ? (payload as unknown as ComponentProbe)
                  : payload
                    ? {
                        status: nextStatus,
                        component: ep.probe?.component ?? ep.title,
                        timestamp,
                        latency_ms: measuredMs,
                        details: payload,
                        issues: issuesList,
                      }
                    : undefined;

              return {
                ...ep,
                httpStatus: result.httpStatus,
                status: nextStatus,
                latencyMs: measuredMs,
                timestamp,
                issues: issuesList,
                probe: updatedProbe,
              };
            });

            return {
              ...p,
              apiEndpoints: nextEndpoints,
              lastChecked: timestamp,
            };
          })
        );

        showToast(
          result.error
            ? `${endpoint.title} unreachable (${result.error})`
            : `${endpoint.title} — HTTP ${result.httpStatus} (${measuredMs}ms)`
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to execute probe";
        showToast(`Probe error: ${message}`);
      } finally {
        setCheckingEndpointIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    },
    [executeHealthFetch, projects, showToast]
  );

  const addProject = useCallback(
    async (payload: AddProjectPayload) => {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast(errBody.error ?? "Failed to create project.");
        return;
      }

      const data = (await response.json()) as { project: Project };
      const created = data.project;

      setProjects((prev) => [...prev, created]);
      showToast(`Added "${created.name}" to Organization Health Monitor.`);

      if (created.status !== "NOT CONFIGURED") {
        void runProbeForProjectObject(created);
      }
    },
    [runProbeForProjectObject, showToast]
  );

  const configureProject = useCallback(
    async (projectId: string, payload: ProjectConfigPayload) => {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast(errBody.error ?? "Failed to save endpoint configuration.");
        return;
      }

      const data = (await response.json()) as { project: Project };
      const updated = data.project;

      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? updated : p))
      );
      showToast("Endpoints updated.");

      if (updated.status !== "NOT CONFIGURED") {
        void runProbeForProjectObject(updated);
      }
    },
    [runProbeForProjectObject, showToast]
  );

  const deleteProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        showToast("Failed to delete project.");
        return false;
      }
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      showToast("Project removed from monitor.");
      return true;
    },
    [showToast]
  );

  const updateSettings = useCallback(
    async (next: MonitorSettings) => {
      let savedSettings = next;
      setSettings(next);
      try {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        if (res.ok) {
          const data = (await res.json()) as { settings: MonitorSettings };
          savedSettings = data.settings;
          setSettings(data.settings);
        }
      } catch {
        // ignore network hiccup, UI state already updated
      }

      // Sync Default Swagger Suite projects with updated defaultSuitePaths
      const nextSummaryPath = getSummaryPathFromSuite(
        savedSettings.defaultSuitePaths
      );
      setProjects((prev) =>
        prev.map((p) => {
          if (p.method !== "Standard Swagger Suite") return p;
          let nextEndpointUrl = p.endpointUrl;
          if (p.domain) {
            let protocol = "https:";
            try {
              protocol = new URL(p.endpointUrl).protocol;
            } catch {
              protocol = "https:";
            }
            nextEndpointUrl = `${protocol}//${p.domain}${nextSummaryPath}?fresh=false&suppress_error_code=false`;
          }
          return {
            ...p,
            endpointUrl: nextEndpointUrl,
            apiEndpoints: buildEndpointsFromDefaultPaths(
              savedSettings.defaultSuitePaths,
              p.apiEndpoints
            ),
          };
        })
      );

      showToast("Global settings saved and synced.");
    },
    [showToast]
  );

  return (
    <HealthMonitorContext.Provider
      value={{
        activeTab,
        setActiveTab,
        isLoaded,
        projects,
        settings,
        checkingIds,
        checkingEndpointIds,
        isRunningAll,
        lastRunText,
        toastMessage,
        showToast,
        runCheckForProjects,
        runAllChecks,
        runEndpointCheck,
        addProject,
        configureProject,
        deleteProject,
        updateSettings,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          className="animate-fade-slide-up fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#0d1526] px-4 py-3 text-xs font-medium text-white shadow-xl border border-slate-700/60"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </HealthMonitorContext.Provider>
  );
}

export function useHealthMonitor() {
  const ctx = useContext(HealthMonitorContext);
  if (!ctx) {
    throw new Error(
      "useHealthMonitor must be used within a HealthMonitorProvider"
    );
  }
  return ctx;
}
