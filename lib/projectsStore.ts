import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildEndpointsFromDefaultPaths,
  DEFAULT_SETTINGS,
  getSummaryPathFromSuite,
  isSummarySuitePath,
  type ApiHitEndpoint,
  type DefaultSuitePath,
  type HealthCheckMethod,
  type MonitorSettings,
  type Project,
} from "../app/types/health";

export interface StoredCustomEndpoint {
  label: string;
  path: string;
}

export interface StoredProjectRecord {
  id: string;
  name: string;
  domain: string;
  docsUrl?: string;
  method: HealthCheckMethod;
  endpointUrl: string;
  customEndpoints?: StoredCustomEndpoint[];
  selectedSuitePaths?: DefaultSuitePath[];
}

export function buildStoredEndpointFields(input: {
  baseUrl?: string;
  endpointMode?: "default_suite" | "custom_endpoints";
  customEndpoints?: StoredCustomEndpoint[];
  selectedDefaultPaths?: DefaultSuitePath[];
  globalDefaultPaths?: DefaultSuitePath[];
}): {
  domain: string;
  docsUrl?: string;
  method: HealthCheckMethod;
  endpointUrl: string;
  customEndpoints?: StoredCustomEndpoint[];
  selectedSuitePaths?: DefaultSuitePath[];
  error?: string;
} {
  const baseUrlRaw = input.baseUrl?.trim() ?? "";
  let domain = "";
  let cleanBaseUrl = "";

  if (baseUrlRaw) {
    const withProtocol = /^https?:\/\//i.test(baseUrlRaw)
      ? baseUrlRaw
      : `https://${baseUrlRaw}`;
    try {
      const parsed = new URL(withProtocol);
      domain = parsed.host;
      cleanBaseUrl = `${parsed.protocol}//${parsed.host}`;
    } catch {
      return {
        domain: "",
        method: "Pending Endpoints",
        endpointUrl: "",
        error: "Invalid Base URL",
      };
    }
  }

  const normalizedCustom = (input.customEndpoints ?? [])
    .map((ce) => ({
      label: ce.label?.trim() ?? "",
      path: ce.path?.trim() ?? "",
    }))
    .filter((ce) => ce.label.length > 0 && ce.path.length > 0)
    .map((ce) => ({
      label: ce.label,
      path: ce.path.startsWith("/") ? ce.path : `/${ce.path}`,
    }));

  if (input.endpointMode === "default_suite" && cleanBaseUrl) {
    const normalizedSelected = (input.selectedDefaultPaths ?? [])
      .map((item) => ({
        label: item.label?.trim() ?? "",
        path: item.path?.trim() ?? "",
      }))
      .filter((item) => item.label.length > 0 && item.path.length > 0)
      .map((item) => ({
        label: item.label,
        path: item.path.startsWith("/") ? item.path : `/${item.path}`,
      }));

    const globalPaths = input.globalDefaultPaths ?? DEFAULT_SETTINGS.defaultSuitePaths;
    const isAllGlobalSelected =
      normalizedSelected.length > 0 &&
      normalizedSelected.length === globalPaths.length &&
      globalPaths.every((gp) =>
        normalizedSelected.some(
          (sp) =>
            (sp.path.startsWith("/") ? sp.path : `/${sp.path}`) ===
            (gp.path.startsWith("/") ? gp.path : `/${gp.path}`)
        )
      );

    const activePaths =
      normalizedSelected.length > 0 ? normalizedSelected : globalPaths;
    const summaryEntry = activePaths.find((item) => isSummarySuitePath(item.path));
    const entryPath = summaryEntry?.path ?? activePaths[0]?.path ?? "/api/v1/health";

    return {
      domain,
      docsUrl: `${cleanBaseUrl}/api-docs/#/`,
      method: "Standard Swagger Suite",
      endpointUrl: `${cleanBaseUrl}${entryPath}?fresh=false&suppress_error_code=false`,
      customEndpoints: undefined,
      selectedSuitePaths:
        normalizedSelected.length > 0 && !isAllGlobalSelected
          ? normalizedSelected
          : undefined,
    };
  }

  if (normalizedCustom.length > 0 && cleanBaseUrl) {
    return {
      domain,
      docsUrl: undefined,
      method: "Custom URL Ping",
      endpointUrl: `${cleanBaseUrl}${normalizedCustom[0].path}`,
      customEndpoints: normalizedCustom,
      selectedSuitePaths: undefined,
    };
  }

  return {
    domain,
    docsUrl: undefined,
    method: "Pending Endpoints",
    endpointUrl: "",
    customEndpoints: undefined,
    selectedSuitePaths: undefined,
  };
}

function resolveDataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.join(process.cwd(), "data");
}

function getProjectsFilePath(): string {
  return path.join(resolveDataDir(), "projects.json");
}

function getSettingsFilePath(): string {
  return path.join(resolveDataDir(), "settings.json");
}

const DEFAULT_STORED_PROJECTS: StoredProjectRecord[] = [
  {
    id: "dizclsr",
    name: "Dizclsr",
    domain: "disclzr.webninjaz.com",
    docsUrl: "https://disclzr.webninjaz.com/api-docs/#/",
    method: "Standard Swagger Suite",
    endpointUrl:
      "https://disclzr.webninjaz.com/api/v1/health?fresh=false&suppress_error_code=false",
  },
];

let writeChain: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeChain.then(task, task);
  writeChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function ensureDir(): Promise<void> {
  await mkdir(resolveDataDir(), { recursive: true });
}

export function hydrateStoredProject(
  record: StoredProjectRecord,
  defaultSuitePaths: DefaultSuitePath[] = DEFAULT_SETTINGS.defaultSuitePaths
): Project {
  const isNotConfigured =
    record.method === "Pending Endpoints" ||
    (!record.endpointUrl &&
      (!record.customEndpoints || record.customEndpoints.length === 0));

  let apiEndpoints: ApiHitEndpoint[] = [];
  let effectiveEndpointUrl = record.endpointUrl;

  if (record.method === "Standard Swagger Suite") {
    const activeSuitePaths =
      record.selectedSuitePaths && record.selectedSuitePaths.length > 0
        ? record.selectedSuitePaths
        : defaultSuitePaths;
    apiEndpoints = buildEndpointsFromDefaultPaths(activeSuitePaths);
    if (record.domain) {
      const hasSummary = activeSuitePaths.some((p) =>
        isSummarySuitePath(p.path)
      );
      const entryPath = hasSummary
        ? getSummaryPathFromSuite(activeSuitePaths)
        : (activeSuitePaths[0]?.path ?? "/api/v1/health");
      let protocol = "https:";
      if (record.endpointUrl) {
        try {
          protocol = new URL(record.endpointUrl).protocol;
        } catch {
          protocol = "https:";
        }
      }
      effectiveEndpointUrl = `${protocol}//${record.domain}${entryPath}?fresh=false&suppress_error_code=false`;
    }
  } else if (
    record.customEndpoints &&
    record.customEndpoints.length > 0
  ) {
    apiEndpoints = record.customEndpoints.map((ce, idx) => ({
      id: `ep-${record.id}-${idx}`,
      method: "GET",
      path: ce.path.startsWith("/") ? ce.path : `/${ce.path}`,
      title: ce.label,
      description: `Custom endpoint ${ce.path.startsWith("/") ? ce.path : `/${ce.path}`}`,
      supportsHealthParams: false,
      status: "PENDING",
      latencyMs: null,
      timestamp: "",
    }));
  } else if (record.endpointUrl) {
    let parsedPath = "/health";
    try {
      parsedPath = new URL(record.endpointUrl).pathname || "/health";
    } catch {
      parsedPath = "/health";
    }
    apiEndpoints = [
      {
        id: `ep-${record.id}-0`,
        method: "GET",
        path: parsedPath,
        title: "Primary Health Endpoint",
        description: `Configured endpoint ${parsedPath}`,
        supportsHealthParams: false,
        status: "PENDING",
        latencyMs: null,
        timestamp: "",
      },
    ];
  }

  return {
    id: record.id,
    name: record.name,
    domain: record.domain,
    docsUrl: record.docsUrl,
    method: record.method,
    status: isNotConfigured ? "NOT CONFIGURED" : "PENDING",
    responseTimeMs: null,
    history: [],
    endpointUrl: effectiveEndpointUrl,
    uptimePercent: null,
    lastChecked: "Not checked",
    logs: [],
    customEndpoints: record.customEndpoints,
    selectedSuitePaths: record.selectedSuitePaths,
    apiEndpoints,
  };
}

export async function readStoredProjects(): Promise<StoredProjectRecord[]> {
  const filePath = getProjectsFilePath();
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed as StoredProjectRecord[];
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      throw err;
    }
  }

  await writeStoredProjects(DEFAULT_STORED_PROJECTS);
  return DEFAULT_STORED_PROJECTS;
}

export async function writeStoredProjects(
  records: StoredProjectRecord[]
): Promise<void> {
  return enqueueWrite(async () => {
    await ensureDir();
    await writeFile(
      getProjectsFilePath(),
      JSON.stringify(records, null, 2),
      "utf8"
    );
  });
}

export async function readProjects(): Promise<Project[]> {
  const [records, settings] = await Promise.all([
    readStoredProjects(),
    readSettings(),
  ]);
  return records.map((rec) =>
    hydrateStoredProject(rec, settings.defaultSuitePaths)
  );
}

export async function addStoredProject(
  record: StoredProjectRecord
): Promise<Project> {
  const [current, settings] = await Promise.all([
    readStoredProjects(),
    readSettings(),
  ]);
  const next = [...current, record];
  await writeStoredProjects(next);
  return hydrateStoredProject(record, settings.defaultSuitePaths);
}

export async function updateStoredProject(
  id: string,
  patch: Partial<StoredProjectRecord>
): Promise<Project | null> {
  const [current, settings] = await Promise.all([
    readStoredProjects(),
    readSettings(),
  ]);
  const idx = current.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const updated: StoredProjectRecord = {
    ...current[idx],
    ...patch,
    id: current[idx].id,
  };
  const next = [...current];
  next[idx] = updated;
  await writeStoredProjects(next);
  return hydrateStoredProject(updated, settings.defaultSuitePaths);
}

export async function deleteStoredProject(id: string): Promise<boolean> {
  const current = await readStoredProjects();
  const next = current.filter((p) => p.id !== id);
  if (next.length === current.length) return false;
  await writeStoredProjects(next);
  return true;
}

export async function readSettings(): Promise<MonitorSettings> {
  const filePath = getSettingsFilePath();
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<MonitorSettings>;
    return {
      requestTimeoutMs:
        typeof parsed.requestTimeoutMs === "number"
          ? parsed.requestTimeoutMs
          : DEFAULT_SETTINGS.requestTimeoutMs,
      retryAttempts:
        typeof parsed.retryAttempts === "number"
          ? parsed.retryAttempts
          : DEFAULT_SETTINGS.retryAttempts,
      runInParallel:
        typeof parsed.runInParallel === "boolean"
          ? parsed.runInParallel
          : DEFAULT_SETTINGS.runInParallel,
      defaultSuitePaths: Array.isArray(parsed.defaultSuitePaths)
        ? parsed.defaultSuitePaths
        : DEFAULT_SETTINGS.defaultSuitePaths,
      globalHeaders: Array.isArray(parsed.globalHeaders)
        ? parsed.globalHeaders
        : DEFAULT_SETTINGS.globalHeaders,
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      throw err;
    }
  }

  await writeSettings(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function writeSettings(
  nextSettings: MonitorSettings
): Promise<MonitorSettings> {
  return enqueueWrite(async () => {
    await ensureDir();
    const merged: MonitorSettings = {
      requestTimeoutMs:
        typeof nextSettings.requestTimeoutMs === "number"
          ? Math.max(500, Math.min(60000, nextSettings.requestTimeoutMs))
          : DEFAULT_SETTINGS.requestTimeoutMs,
      retryAttempts:
        typeof nextSettings.retryAttempts === "number"
          ? Math.max(0, Math.min(5, nextSettings.retryAttempts))
          : DEFAULT_SETTINGS.retryAttempts,
      runInParallel:
        typeof nextSettings.runInParallel === "boolean"
          ? nextSettings.runInParallel
          : DEFAULT_SETTINGS.runInParallel,
      defaultSuitePaths: Array.isArray(nextSettings.defaultSuitePaths)
        ? nextSettings.defaultSuitePaths
        : DEFAULT_SETTINGS.defaultSuitePaths,
      globalHeaders: Array.isArray(nextSettings.globalHeaders)
        ? nextSettings.globalHeaders
        : DEFAULT_SETTINGS.globalHeaders,
    };
    await writeFile(
      getSettingsFilePath(),
      JSON.stringify(merged, null, 2),
      "utf8"
    );
    return merged;
  });
}
