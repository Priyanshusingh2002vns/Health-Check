"use client";

import React, { useState } from "react";
import { useHealthMonitor } from "../context/HealthMonitorContext";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import type {
  CustomEndpointConfig,
  DefaultSuitePath,
  Project,
} from "../types/health";
import type { ProjectConfigPayload } from "./AddProjectModal";
import { DefaultSuiteChecklist } from "./DefaultSuiteChecklist";

interface ConfigureEndpointsDrawerProps {
  isOpen: boolean;
  project: Project;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (payload: ProjectConfigPayload) => Promise<void> | void;
}

function getInitialBaseUrl(project: Project): string {
  if (project.endpointUrl) {
    try {
      const u = new URL(project.endpointUrl);
      return `${u.protocol}//${u.host}`;
    } catch {
      // fallback to domain
    }
  }
  return project.domain ? `https://${project.domain}` : "";
}

function getInitialCustomEndpoints(project: Project): CustomEndpointConfig[] {
  if (project.customEndpoints && project.customEndpoints.length > 0) {
    return project.customEndpoints.map((ce) => ({ ...ce }));
  }
  if (
    project.method === "Custom URL Ping" &&
    project.apiEndpoints &&
    project.apiEndpoints.length > 0
  ) {
    return project.apiEndpoints.map((ep) => ({
      label: ep.title,
      path: ep.path,
    }));
  }
  return [{ label: "Overall Health", path: "/api/health" }];
}

function ConfigureEndpointsDrawerBody({
  project,
  isSaving,
  defaultSuitePaths,
  onClose,
  onSave,
}: {
  project: Project;
  isSaving: boolean;
  defaultSuitePaths: DefaultSuitePath[];
  onClose: () => void;
  onSave: (payload: ProjectConfigPayload) => Promise<void> | void;
}) {
  const [baseUrl, setBaseUrl] = useState(() => getInitialBaseUrl(project));
  const [endpointMode, setEndpointMode] = useState<
    "default_suite" | "custom_endpoints"
  >(
    project.method === "Standard Swagger Suite"
      ? "default_suite"
      : "custom_endpoints"
  );
  const [selectedPaths, setSelectedPaths] = useState<string[]>(() => {
    if (project.selectedSuitePaths && project.selectedSuitePaths.length > 0) {
      return project.selectedSuitePaths.map((p) => p.path);
    }
    return defaultSuitePaths.map((p) => p.path);
  });
  const [customEndpoints, setCustomEndpoints] = useState<
    CustomEndpointConfig[]
  >(() => getInitialCustomEndpoints(project));
  const [error, setError] = useState<string | null>(null);

  const cleanBasePreview = (() => {
    const raw = baseUrl.trim();
    if (!raw) return "https://example.com";
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const u = new URL(withProto);
      return `${u.protocol}//${u.host}`;
    } catch {
      return raw.replace(/\/+$/, "");
    }
  })();

  const handleAddRow = () => {
    setCustomEndpoints((prev) => [...prev, { label: "", path: "" }]);
  };

  const handleRemoveRow = (index: number) => {
    setCustomEndpoints((prev) => prev.filter((_, i) => i !== index));
  };

  const handleChangeRow = (
    index: number,
    field: "label" | "path",
    value: string
  ) => {
    setCustomEndpoints((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (endpointMode === "default_suite" && !baseUrl.trim()) {
      setError("Please enter a Base URL for the default suite.");
      return;
    }

    const selectedSet = new Set(selectedPaths);
    const chosenDefaultPaths = defaultSuitePaths.filter((item) =>
      selectedSet.has(item.path)
    );

    if (
      endpointMode === "default_suite" &&
      defaultSuitePaths.length > 0 &&
      chosenDefaultPaths.length === 0
    ) {
      setError(
        "Please select at least one health API from the default suite."
      );
      return;
    }

    const validCustom = customEndpoints.filter(
      (ep) => ep.label.trim().length > 0 && ep.path.trim().length > 0
    );

    if (
      endpointMode === "custom_endpoints" &&
      validCustom.length > 0 &&
      !baseUrl.trim()
    ) {
      setError("Please enter a Base URL for your custom endpoints.");
      return;
    }

    setError(null);
    await onSave({
      name: project.name,
      baseUrl: baseUrl.trim(),
      endpointMode,
      selectedDefaultPaths:
        endpointMode === "default_suite" ? chosenDefaultPaths : undefined,
      customEndpoints:
        endpointMode === "custom_endpoints" ? validCustom : [],
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch justify-end bg-slate-900/35 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="configure-endpoints-title"
    >
      <div
        className="animate-drawer-slide w-full md:max-w-lg max-h-[92vh] md:max-h-full bg-white rounded-t-2xl md:rounded-none md:rounded-l-2xl shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-stretch gap-3">
            <span className="w-[3.5px] rounded-full bg-[#2563eb] shrink-0" />
            <div>
              <h2
                id="configure-endpoints-title"
                className="text-[18px] font-bold text-[#0f172a]"
              >
                Configure Endpoints
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Manage health routes for{" "}
                <strong className="font-semibold text-slate-800">
                  {project.name}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close configure endpoints drawer"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-1 flex-col min-h-0"
        >
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {/* Base URL */}
            <div>
              <label
                htmlFor="drawer-base-url"
                className="block text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 mb-2"
              >
                Application Base URL
              </label>
              <input
                id="drawer-base-url"
                type="text"
                autoFocus
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://api.companywiki.in"
                className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-[13.5px] font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            {/* Monitoring Mode Switcher */}
            <div>
              <span className="block text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Monitoring Mode
              </span>
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEndpointMode("default_suite");
                    if (error) setError(null);
                  }}
                  className={`rounded-lg py-2 px-3 text-xs font-semibold transition-all cursor-pointer ${
                    endpointMode === "default_suite"
                      ? "bg-white text-[#2563eb] shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Default Swagger Suite
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEndpointMode("custom_endpoints");
                    if (error) setError(null);
                  }}
                  className={`rounded-lg py-2 px-3 text-xs font-semibold transition-all cursor-pointer ${
                    endpointMode === "custom_endpoints"
                      ? "bg-white text-[#2563eb] shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Custom Endpoints
                </button>
              </div>
            </div>

            {endpointMode === "default_suite" ? (
              <div className="animate-fade-in space-y-3">
                <DefaultSuiteChecklist
                  availablePaths={defaultSuitePaths}
                  selectedPaths={selectedPaths}
                  onChange={(nextPaths) => {
                    setSelectedPaths(nextPaths);
                    if (error) setError(null);
                  }}
                />
              </div>
            ) : (
              <div className="animate-fade-in space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                      Endpoint Routes ({customEndpoints.length})
                    </h3>
                    <p className="text-[11.5px] text-slate-500 mt-0.5">
                      Each route is probed and shown under System Components.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {customEndpoints.map((row, idx) => {
                    const normalizedPath = row.path.trim()
                      ? row.path.trim().startsWith("/")
                        ? row.path.trim()
                        : `/${row.path.trim()}`
                      : "/...";
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 space-y-2"
                      >
                        <div className="grid grid-cols-[1fr_1fr_28px] items-center gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              handleChangeRow(idx, "label", e.target.value)
                            }
                            placeholder="Label (e.g. Database)"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={row.path}
                            onChange={(e) =>
                              handleChangeRow(idx, "path", e.target.value)
                            }
                            placeholder="/api/health"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="flex h-8 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Remove endpoint"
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
                        <p className="text-[11px] font-mono text-slate-500 truncate px-0.5">
                          <span className="font-semibold text-[#2563eb] mr-1.5">
                            GET
                          </span>
                          {cleanBasePreview}
                          {normalizedPath}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleAddRow}
                  className="w-full rounded-xl border border-dashed border-blue-400 bg-blue-50/40 py-2.5 text-[12.5px] font-semibold text-[#2563eb] hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  + Add Custom Endpoint
                </button>
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300/90 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#2563eb] px-4 py-2 text-[13px] font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-[#1d4ed8] disabled:opacity-65 cursor-pointer"
            >
              {isSaving ? "Saving..." : "Save & Run Check"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ConfigureEndpointsDrawer({
  isOpen,
  project,
  isSaving = false,
  onClose,
  onSave,
}: ConfigureEndpointsDrawerProps) {
  const { settings } = useHealthMonitor();

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const drawerKey = `${project.id}-${project.method}-${(project.selectedSuitePaths ?? [])
    .map((p) => p.path)
    .join("|")}-${settings.defaultSuitePaths.map((p) => p.path).join("|")}`;

  return (
    <ConfigureEndpointsDrawerBody
      key={drawerKey}
      project={project}
      isSaving={isSaving}
      defaultSuitePaths={settings.defaultSuitePaths}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
