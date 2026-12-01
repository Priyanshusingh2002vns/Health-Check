"use client";

import React from "react";
import type { ComponentProbe, HealthIssue } from "../types/health";

function MetricBox({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "green" | "amber" | "rose";
}) {
  const valueClass =
    tone === "green"
      ? "text-emerald-700"
      : tone === "amber"
        ? "text-amber-700"
        : tone === "rose"
          ? "text-rose-700"
          : "text-slate-900";

  return (
    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1 text-[14px] font-semibold tabular-nums break-all ${valueClass}`}
      >
        {String(value)}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
    </div>
  );
}

export function IssueDiagnosticsList({ issues }: { issues: HealthIssue[] }) {
  if (!issues || issues.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {issues.map((issue, idx) => (
        <div
          key={`${issue.code}-${idx}`}
          className="rounded-xl border border-amber-200/90 bg-amber-50/70 p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-amber-900">
                {issue.severity}
              </span>
              <code className="text-[12px] font-mono font-semibold text-amber-950">
                {issue.code}
              </code>
            </div>
            {issue.component && (
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-amber-200/70">
                {issue.component}
              </span>
            )}
          </div>

          <p className="text-[13.5px] font-medium text-slate-800">
            {issue.message}
          </p>

          {issue.possible_reasons.length > 0 && (
            <ul className="list-disc pl-5 text-[12px] text-slate-600 space-y-0.5">
              {issue.possible_reasons.map((reason, rIdx) => (
                <li key={rIdx}>{reason}</li>
              ))}
            </ul>
          )}

          <div className="rounded-lg bg-white/90 border border-amber-200/70 px-3 py-2 text-[12px] text-slate-700">
            <span className="font-semibold text-amber-900">
              Suggested Action:{" "}
            </span>
            <span className="font-mono text-[11.5px]">
              {issue.suggested_action}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ComponentDetailsRenderer({ probe }: { probe: ComponentProbe }) {
  const details = probe.details;
  const key = probe.component;

  if (key === "database") {
    const pool = (details.pool as Record<string, number>) ?? {};
    const tables = (details.table_estimates as Record<string, number>) ?? {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricBox label="Dialect" value={String(details.dialect ?? "postgres")} />
          <MetricBox
            label="Host & Port"
            value={`${details.host ?? "localhost"}:${details.port ?? 5432}`}
          />
          <MetricBox label="Database" value={String(details.database ?? "—")} />
          <MetricBox
            label="Pool Usage"
            value={`${pool.using ?? 0} / ${pool.max ?? 10}`}
            sub={`${pool.available ?? 0} available • ${pool.waitingClientCount ?? 0} waiting`}
          />
        </div>
        {Object.keys(tables).length > 0 && (
          <div className="rounded-xl border border-slate-200/70 bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Table Row Estimates
            </p>
            <div className="flex flex-wrap gap-3">
              {Object.entries(tables).map(([tbl, count]) => (
                <div
                  key={tbl}
                  className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono text-slate-600">{tbl}:</span>{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {count.toLocaleString("en-US")}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (key === "redis") {
    const memory = (details.memory as Record<string, string | number>) ?? {};
    const clients = (details.clients as Record<string, number>) ?? {};
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricBox
          label="Connection"
          value={details.connected ? "Connected" : "Disconnected"}
          tone={details.connected ? "green" : "rose"}
          sub={`Ping ${details.ping_ms ?? "—"}ms`}
        />
        <MetricBox
          label="Memory Used"
          value={String(memory.used_memory_human ?? "—")}
          sub={`Peak ${memory.used_memory_peak_human ?? "—"} • Frag ${memory.fragmentation_ratio ?? "—"}`}
        />
        <MetricBox
          label="Clients"
          value={`${clients.connected_clients ?? 0} active`}
          sub={`${clients.blocked_clients ?? 0} blocked`}
        />
        <MetricBox
          label="Uptime"
          value={`${Math.round(Number(details.uptime_seconds ?? 0) / 3600)}h`}
          sub={String(details.url ?? "")}
        />
      </div>
    );
  }

  if (key === "openai") {
    const limits = (details.rate_limits as Record<string, string | number>) ?? {};
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricBox
          label="Auth & Quota"
          value={String(details.auth_status ?? "—")}
          tone="green"
          sub={String(details.quota_status ?? "")}
        />
        <MetricBox
          label="Configured Model"
          value={String(details.configured_model ?? "—")}
          sub={`${details.models_available_count ?? 0} models available`}
        />
        <MetricBox
          label="Request Quota"
          value={`${Number(limits.remaining_requests ?? 0).toLocaleString("en-US")} / ${Number(limits.limit_requests ?? 0).toLocaleString("en-US")}`}
          sub={`Resets in ${limits.reset_requests ?? "—"}`}
        />
        <MetricBox
          label="Probe Latency"
          value={`${details.probe_latency_ms ?? probe.latency_ms}ms`}
          sub={`Credits: ${details.credit_balance ?? "AVAILABLE"}`}
        />
      </div>
    );
  }

  if (key === "gemini") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricBox
            label="API Key"
            value={details.key_configured ? "Configured" : "Missing"}
            tone={details.key_configured ? "green" : "amber"}
          />
          <MetricBox
            label="Auth Status"
            value={String(details.auth_status ?? "UNTESTED")}
            tone="amber"
          />
          <MetricBox
            label="Models Count"
            value={Number(details.models_count ?? 0)}
          />
          <MetricBox
            label="Endpoint"
            value={String(details.api_endpoint ?? "—")}
          />
        </div>
        <IssueDiagnosticsList issues={probe.issues} />
      </div>
    );
  }

  if (key === "storage") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricBox label="Provider" value={String(details.provider ?? "S3")} />
        <MetricBox
          label="Bucket & Region"
          value={String(details.bucket ?? "—")}
          sub={`Region: ${details.region ?? "—"}`}
        />
        <MetricBox
          label="Accessibility"
          value={details.bucket_accessible ? "Accessible" : "Blocked"}
          tone={details.bucket_accessible ? "green" : "rose"}
        />
        <MetricBox
          label="Probe Latency"
          value={`${details.latency_ms ?? probe.latency_ms}ms`}
          sub={String(details.endpoint ?? "")}
        />
      </div>
    );
  }

  if (key === "queues") {
    const queues =
      (details.queues as Record<
        string,
        {
          status: string;
          is_paused: boolean;
          counts: Record<string, number>;
        }
      >) ?? {};

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {Object.entries(queues).map(([qName, qData]) => {
            const waiting = qData.counts?.waiting ?? 0;
            const highBacklog = waiting > 1000;
            return (
              <div
                key={qName}
                className={`rounded-xl border p-3.5 ${
                  highBacklog
                    ? "border-amber-200 bg-amber-50/40"
                    : "border-slate-200/80 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <code className="text-xs font-mono font-semibold text-slate-900">
                    {qName}
                  </code>
                  <span className="rounded-full bg-[#bbf7d0]/75 px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                    {qData.status}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                  <div className="rounded bg-white p-1.5 border border-slate-100">
                    <div className="text-slate-400">Wait</div>
                    <div
                      className={`font-bold tabular-nums ${
                        highBacklog ? "text-amber-700" : "text-slate-800"
                      }`}
                    >
                      {waiting.toLocaleString("en-US")}
                    </div>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-slate-100">
                    <div className="text-slate-400">Act</div>
                    <div className="font-bold text-slate-800 tabular-nums">
                      {qData.counts?.active ?? 0}
                    </div>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-slate-100">
                    <div className="text-slate-400">Done</div>
                    <div className="font-bold text-emerald-700 tabular-nums">
                      {qData.counts?.completed ?? 0}
                    </div>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-slate-100">
                    <div className="text-slate-400">Fail</div>
                    <div className="font-bold text-rose-600 tabular-nums">
                      {qData.counts?.failed ?? 0}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <IssueDiagnosticsList issues={probe.issues} />
      </div>
    );
  }

  if (key === "workers") {
    const concurrency = (details.concurrency as Record<string, number>) ?? {};
    const workers =
      (details.registered_workers as {
        name: string;
        queue: string;
        role: string;
      }[]) ?? [];

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {workers.map((w) => (
            <div
              key={w.name}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
            >
              <p className="text-xs font-mono font-semibold text-slate-900">
                {w.name}
              </p>
              <p className="text-[11.5px] text-slate-600 mt-1">{w.role}</p>
              <p className="text-[11px] text-slate-500 mt-2">
                Queue: <code className="font-mono">{w.queue}</code>
              </p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(concurrency).map(([k, v]) => (
            <span
              key={k}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700"
            >
              <span className="font-mono text-slate-500">{k}:</span>{" "}
              <strong className="text-slate-900">{v}</strong>
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (key === "external-feeds") {
    const accord = (details.accord as Record<string, unknown>) ?? {};
    const bse = (details.bse as Record<string, unknown>) ?? {};
    const proxy = (details.proxy as Record<string, unknown>) ?? {};
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricBox
          label="Accord / ACE Feed"
          value={accord.reachable ? "Reachable" : "Unreachable"}
          tone={accord.reachable ? "green" : "rose"}
          sub={`${accord.latency_ms ?? "—"}ms • Token ${accord.token_configured ? "configured" : "missing"}`}
        />
        <MetricBox
          label="BSE Portal"
          value={bse.reachable ? "Reachable" : "Unreachable"}
          tone={bse.reachable ? "green" : "rose"}
          sub={`${bse.latency_ms ?? "—"}ms • ${String(bse.url ?? "")}`}
        />
        <MetricBox
          label="Proxy Routing"
          value={proxy.enabled ? "Enabled" : "Disabled"}
          sub={`BSE proxy: ${proxy.proxy_for_bse ? "On" : "Off"} • Accord: ${proxy.proxy_for_accord ? "On" : "Off"}`}
        />
      </div>
    );
  }

  if (key === "discord") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricBox
          label="Webhook"
          value={String(details.webhook_name ?? "Configured")}
          tone={details.webhook_configured ? "green" : "amber"}
        />
        <MetricBox
          label="Channel ID"
          value={String(details.channel_id ?? "—")}
        />
        <MetricBox
          label="Rate Limit Remaining"
          value={String(details.rate_limit_remaining ?? "—")}
        />
        <MetricBox
          label="Latency"
          value={`${details.latency_ms ?? probe.latency_ms}ms`}
        />
      </div>
    );
  }

  if (key === "python-engine") {
    const libs = (details.libraries as Record<string, boolean>) ?? {};
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <MetricBox
            label="Python Runtime"
            value={`v${details.python_version ?? "—"}`}
            sub={
              details.executable_exists
                ? "Virtualenv executable found"
                : "Missing executable"
            }
          />
          <MetricBox
            label="Execution Latency"
            value={`${details.execution_latency_ms ?? probe.latency_ms}ms`}
          />
          <MetricBox
            label="Engine Path"
            value={String(details.engine_path ?? "—")}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(libs).map(([lib, ok]) => (
            <span
              key={lib}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                ok
                  ? "bg-[#bbf7d0]/75 text-[#15803d]"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              <span>{ok ? "✓" : "✕"}</span>
              <span className="font-mono">{lib}</span>
            </span>
          ))}
        </div>

        <IssueDiagnosticsList issues={probe.issues} />
      </div>
    );
  }

  if (key === "crons") {
    const schedulers =
      (details.schedulers as {
        name: string;
        file: string;
        schedule: string;
        role: string;
        status: string;
      }[]) ?? [];

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200/80">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50 border-b border-slate-200/80">
            <tr>
              <th className="py-2.5 px-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Job
              </th>
              <th className="py-2.5 px-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Schedule
              </th>
              <th className="py-2.5 px-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Role
              </th>
              <th className="py-2.5 px-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {schedulers.map((job) => (
              <tr key={job.name} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-3.5 whitespace-nowrap">
                  <div className="font-mono font-semibold text-slate-900">
                    {job.name}
                  </div>
                  <div className="text-[11px] text-slate-400">{job.file}</div>
                </td>
                <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-700 max-w-xs">
                  {job.schedule}
                </td>
                <td className="py-2.5 px-3.5 text-slate-600">{job.role}</td>
                <td className="py-2.5 px-3.5 whitespace-nowrap">
                  <span className="rounded-full bg-[#bbf7d0]/75 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#15803d]">
                    {job.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (key === "system") {
    const memory = (details.memory as Record<string, string>) ?? {};
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricBox
          label="Process Uptime"
          value={String(details.uptime_human ?? "—")}
          sub={`Node ${details.node_version ?? ""} • ${details.platform ?? ""} ${details.arch ?? ""}`}
        />
        <MetricBox
          label="Memory RSS"
          value={String(memory.rss ?? "—")}
          sub={`External: ${memory.external ?? "—"}`}
        />
        <MetricBox
          label="Heap Utilization"
          value={String(memory.heap_utilization_pct ?? "—")}
          tone="amber"
          sub={`${memory.heap_used ?? "—"} / ${memory.heap_total ?? "—"}`}
        />
        <MetricBox
          label="Event Loop Lag"
          value={`${details.event_loop_lag_ms ?? 0}ms`}
          tone="green"
          sub={`Env: ${details.environment ?? "production"}`}
        />
      </div>
    );
  }

  return <RecursiveDetailsView details={details} />;
}

function RecursiveDetailsView({
  details,
}: {
  details: Record<string, unknown>;
}) {
  const entries = Object.entries(details);
  if (entries.length === 0) {
    return (
      <p className="text-xs text-slate-500">No additional details reported.</p>
    );
  }

  const primitives: [string, unknown][] = [];
  const nested: [string, Record<string, unknown>][] = [];
  const arrays: [string, unknown[]][] = [];

  for (const [k, v] of entries) {
    if (Array.isArray(v)) {
      arrays.push([k, v]);
    } else if (v !== null && typeof v === "object") {
      nested.push([k, v as Record<string, unknown>]);
    } else {
      primitives.push([k, v]);
    }
  }

  return (
    <div className="space-y-3">
      {primitives.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {primitives.map(([k, v]) => {
            const tone =
              typeof v === "boolean" ? (v ? "green" : "rose") : "default";
            const displayVal =
              v === null || v === undefined
                ? "—"
                : typeof v === "boolean"
                  ? v
                    ? "Yes"
                    : "No"
                  : String(v);
            return (
              <MetricBox
                key={k}
                label={k.replace(/[_-]+/g, " ")}
                value={displayVal}
                tone={tone}
              />
            );
          })}
        </div>
      )}

      {nested.map(([k, obj]) => (
        <div
          key={k}
          className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {k.replace(/[_-]+/g, " ")}
          </p>
          <RecursiveDetailsView details={obj} />
        </div>
      ))}

      {arrays.map(([k, arr]) => (
        <div
          key={k}
          className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {k.replace(/[_-]+/g, " ")} ({arr.length})
          </p>
          {arr.length === 0 ? (
            <p className="text-xs text-slate-400">Empty list</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {arr.map((item, idx) =>
                item !== null && typeof item === "object" && !Array.isArray(item) ? (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <RecursiveDetailsView
                      details={item as Record<string, unknown>}
                    />
                  </div>
                ) : (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-700"
                  >
                    {String(item)}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
