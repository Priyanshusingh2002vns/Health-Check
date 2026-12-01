export type ProjectStatus =
  | "HEALTHY"
  | "DEGRADED"
  | "UNHEALTHY"
  | "NOT CONFIGURED"
  | "PENDING";

export type HealthCheckMethod =
  | "Standard Swagger Suite"
  | "Custom URL Ping"
  | "Pending Endpoints";

export type ComponentKey =
  | "database"
  | "redis"
  | "openai"
  | "gemini"
  | "storage"
  | "queues"
  | "workers"
  | "external-feeds"
  | "discord"
  | "python-engine"
  | "crons"
  | "system";

export interface HealthIssue {
  severity: "WARNING" | "ERROR" | "CRITICAL";
  code: string;
  message: string;
  possible_reasons: string[];
  suggested_action: string;
  component?: string;
}

export interface ComponentProbe {
  status: ProjectStatus;
  component: string;
  timestamp: string;
  latency_ms: number;
  details: Record<string, unknown>;
  issues: HealthIssue[];
  cached?: boolean;
}

export interface HealthQueryParams {
  fresh: boolean;
  suppressErrorCode: boolean;
}

export interface ApiHitEndpoint {
  id: string;
  method: "GET" | "POST";
  path: string;
  title: string;
  description?: string;
  componentKey?: ComponentKey | string;
  supportsHealthParams?: boolean;
  httpStatus?: number;
  status: ProjectStatus;
  latencyMs: number | null;
  timestamp: string;
  probe?: ComponentProbe;
  issues?: HealthIssue[];
}

export interface SuiteReport {
  status: ProjectStatus;
  timestamp: string;
  total_duration_ms: number;
  summary: {
    total_components: number;
    healthy: number;
    degraded: number;
    unhealthy: number;
  };
  components: Record<string, ComponentProbe>;
  issues: HealthIssue[];
}

export interface StatusLogEntry {
  id: string;
  timestamp: string;
  status: ProjectStatus;
  responseTimeMs: number | null;
  message: string;
}

export interface CustomEndpointConfig {
  label: string;
  path: string;
}

export interface Project {
  id: string;
  name: string;
  domain: string;
  docsUrl?: string;
  method: HealthCheckMethod;
  status: ProjectStatus;
  responseTimeMs: number | null;
  history: number[];
  endpointUrl: string;
  uptimePercent: number | null;
  lastChecked: string;
  logs: StatusLogEntry[];
  customEndpoints?: CustomEndpointConfig[];
  selectedSuitePaths?: DefaultSuitePath[];
  suiteReport?: SuiteReport;
  apiEndpoints?: ApiHitEndpoint[];
}

export function formatMethodLabel(method: HealthCheckMethod): string {
  switch (method) {
    case "Standard Swagger Suite":
      return "Default Health Suite";
    case "Custom URL Ping":
      return "Custom Endpoints";
    case "Pending Endpoints":
      return "Pending Setup";
  }
}

export function formatComponentTitle(key: string): string {
  const known: Record<string, string> = {
    database: "PostgreSQL Database",
    redis: "Redis Cache & Queue Store",
    openai: "OpenAI Integration",
    gemini: "Google Gemini Integration",
    storage: "Vultr S3 Object Storage",
    queues: "Background Queues (BullMQ)",
    workers: "Background Workers",
    "external-feeds": "External Data Feeds",
    discord: "Discord Alerting Webhook",
    "python-engine": "Python Document Engine",
    crons: "Scheduled Cron Jobs",
    system: "Host & System Resources",
  };
  if (known[key]) return known[key];
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export interface DefaultSuitePath {
  label: string;
  path: string;
}

export interface GlobalRequestHeader {
  key: string;
  value: string;
}

export interface MonitorSettings {
  requestTimeoutMs: number;
  retryAttempts: number;
  runInParallel: boolean;
  defaultSuitePaths: DefaultSuitePath[];
  globalHeaders: GlobalRequestHeader[];
}

export const DEFAULT_SUITE_PATHS: DefaultSuitePath[] = [
  { label: "Overall Summary", path: "/api/v1/health" },
  { label: "PostgreSQL Database", path: "/api/v1/health/database" },
  { label: "Redis Cache & Queue Store", path: "/api/v1/health/redis" },
  { label: "OpenAI Integration", path: "/api/v1/health/openai" },
  { label: "Google Gemini Integration", path: "/api/v1/health/gemini" },
  { label: "Vultr S3 Object Storage", path: "/api/v1/health/storage" },
  { label: "Background Queues (BullMQ)", path: "/api/v1/health/queues" },
  { label: "Background Workers", path: "/api/v1/health/workers" },
  { label: "External Data Feeds", path: "/api/v1/health/external-feeds" },
  { label: "Discord Alerting Webhook", path: "/api/v1/health/discord" },
  { label: "Python Document Engine", path: "/api/v1/health/python-engine" },
  { label: "Scheduled Cron Jobs", path: "/api/v1/health/crons" },
  { label: "Host & System Resources", path: "/api/v1/health/system" },
];

const COMPONENT_DESCRIPTIONS: Record<string, string> = {
  database: "Relational database connectivity, connection pool & table metrics",
  redis: "In-memory cache connectivity, memory footprint & client count",
  openai: "API authentication, credit balance, model availability & rate limits",
  gemini: "Fallback LLM configuration, key validation & model availability",
  storage: "Object bucket reachability, credentials & storage latency",
  queues: "Job queue depths, active workers & failed job counts",
  workers: "Registered worker processes, concurrency & execution status",
  "external-feeds": "Accord / ACE corporate feeds, BSE India portal & proxy status",
  discord: "Incident notification webhook connectivity & rate limit status",
  "python-engine": "Python runtime environment & required PDF/data libraries",
  crons: "Automated market sync, SLA & corporate action schedulers",
  system: "Server uptime, Node.js runtime, RSS/heap memory & event loop lag",
};

export function isSummarySuitePath(pathStr: string): boolean {
  const normalized = pathStr.trim().replace(/\/+$/, "");
  return normalized === "/health" || normalized.endsWith("/health");
}

export function extractComponentKeyFromPath(pathStr: string): string {
  const clean = pathStr.trim().replace(/\/+$/, "");
  const segments = clean.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? clean;
}

export function getSummaryPathFromSuite(paths: DefaultSuitePath[]): string {
  const match = paths.find((p) => isSummarySuitePath(p.path));
  return match?.path.trim() || "/api/v1/health";
}

export function buildEndpointsFromDefaultPaths(
  paths: DefaultSuitePath[],
  existing?: ApiHitEndpoint[]
): ApiHitEndpoint[] {
  const existingByKey = new Map(
    (existing ?? []).map((ep) => [ep.componentKey ?? ep.id, ep])
  );

  const nonSummaryPaths = paths.filter((item) => !isSummarySuitePath(item.path));
  const targetPaths = nonSummaryPaths.length > 0 ? nonSummaryPaths : paths;

  return targetPaths.map((item, idx) => {
      const normalizedPath = item.path.startsWith("/")
        ? item.path
        : `/${item.path}`;
      const compKey = extractComponentKeyFromPath(normalizedPath);
      const prev = existingByKey.get(compKey);

      return {
        id: prev?.id ?? `ep-${compKey}-${idx}`,
        method: "GET",
        path: normalizedPath,
        title: item.label,
        description:
          COMPONENT_DESCRIPTIONS[compKey] ??
          prev?.description ??
          `${item.label} health endpoint`,
        componentKey: compKey,
        supportsHealthParams: true,
        httpStatus: prev?.httpStatus,
        status: prev?.status ?? "PENDING",
        latencyMs: prev?.latencyMs ?? null,
        timestamp: prev?.timestamp ?? "",
        probe: prev?.probe,
        issues: prev?.issues,
      };
    });
}

export const DIZCLSR_ENDPOINTS: ApiHitEndpoint[] =
  buildEndpointsFromDefaultPaths(DEFAULT_SUITE_PATHS);

export const INITIAL_PROJECTS: Project[] = [
  {
    id: "dizclsr",
    name: "Dizclsr",
    domain: "disclzr.webninjaz.com",
    docsUrl: "https://disclzr.webninjaz.com/api-docs/#/",
    method: "Standard Swagger Suite",
    status: "PENDING",
    responseTimeMs: null,
    history: [],
    endpointUrl:
      "https://disclzr.webninjaz.com/api/v1/health?fresh=false&suppress_error_code=false",
    uptimePercent: null,
    lastChecked: "Not checked",
    logs: [],
    apiEndpoints: DIZCLSR_ENDPOINTS,
  },
];

export const DEFAULT_SETTINGS: MonitorSettings = {
  requestTimeoutMs: 5000,
  retryAttempts: 1,
  runInParallel: true,
  defaultSuitePaths: DEFAULT_SUITE_PATHS,
  globalHeaders: [{ key: "Authorization", value: "" }],
};
