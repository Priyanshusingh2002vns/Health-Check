"use client";

import React, { useState } from "react";
import { useHealthMonitor } from "../context/HealthMonitorContext";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import type {
  CustomEndpointConfig,
  DefaultSuitePath,
  Project,
} from "../types/health";
import { DefaultSuiteChecklist } from "./DefaultSuiteChecklist";

export interface ProjectConfigPayload {
  name: string;
  baseUrl: string;
  endpointMode: "default_suite" | "custom_endpoints";
  selectedDefaultPaths?: DefaultSuitePath[];
  customEndpoints: CustomEndpointConfig[];
}

export type AddProjectPayload = ProjectConfigPayload;

interface AddProjectModalProps {
  isOpen: boolean;
  mode?: "create" | "edit";
  initialProject?: Project | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onAddProject: (payload: ProjectConfigPayload) => Promise<void> | void;
}

function getInitialBaseUrl(project?: Project | null): string {
  if (!project) return "";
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

function getInitialCustomEndpoints(
  project?: Project | null
): CustomEndpointConfig[] {
  if (!project) {
    return [
      { label: "Overall Health", path: "/api/healthcheck" },
      { label: "Database", path: "/api/status/db" },
    ];
  }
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

function AddProjectModalForm({
  mode,
  initialProject,
  isSubmitting,
  defaultSuitePaths,
  onClose,
  onAddProject,
}: {
  mode: "create" | "edit";
  initialProject: Project | null;
  isSubmitting: boolean;
  defaultSuitePaths: DefaultSuitePath[];
  onClose: () => void;
  onAddProject: (payload: ProjectConfigPayload) => Promise<void> | void;
}) {
  const isEditMode = mode === "edit";

  const [name, setName] = useState(initialProject?.name ?? "");
  const [baseUrl, setBaseUrl] = useState(() =>
    getInitialBaseUrl(initialProject)
  );
  const [endpointMode, setEndpointMode] = useState<
    "default_suite" | "custom_endpoints"
  >(() => {
    if (!initialProject) return "default_suite";
    return initialProject.method === "Standard Swagger Suite"
      ? "default_suite"
      : "custom_endpoints";
  });
  const [selectedPaths, setSelectedPaths] = useState<string[]>(() => {
    if (
      initialProject?.selectedSuitePaths &&
      initialProject.selectedSuitePaths.length > 0
    ) {
      return initialProject.selectedSuitePaths.map((p) => p.path);
    }
    return defaultSuitePaths.map((p) => p.path);
  });
  const [customEndpoints, setCustomEndpoints] = useState<
    CustomEndpointConfig[]
  >(() => getInitialCustomEndpoints(initialProject));
  const [error, setError] = useState<string | null>(null);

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

  const resetAndClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a project name.");
      return;
    }

    if (endpointMode === "default_suite" && !baseUrl.trim()) {
      setError("Please enter a Base URL to use the default suite.");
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

    const validCustomEndpoints = customEndpoints.filter(
      (ep) => ep.label.trim().length > 0 && ep.path.trim().length > 0
    );

    if (
      endpointMode === "custom_endpoints" &&
      validCustomEndpoints.length > 0 &&
      !baseUrl.trim()
    ) {
      setError("Please enter a Base URL for your custom endpoints.");
      return;
    }

    setError(null);
    await onAddProject({
      name: name.trim(),
      baseUrl: baseUrl.trim(),
      endpointMode,
      selectedDefaultPaths:
        endpointMode === "default_suite" ? chosenDefaultPaths : undefined,
      customEndpoints:
        endpointMode === "custom_endpoints" ? validCustomEndpoints : [],
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4 animate-fade-in"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-project-modal-title"
    >
      <div
        className="animate-modal-pop w-full max-w-[520px] max-h-[92vh] overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-2xl border border-slate-200/90"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2
            id="add-project-modal-title"
            className="text-[19px] font-bold tracking-tight text-[#0f172a]"
          >
            {isEditMode ? "Configure Endpoints" : "Add New Project"}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close modal"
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

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="px-6 pb-5 space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {/* Project Name */}
            <div>
              <label
                htmlFor="modal-project-name"
                className="block text-[13px] font-medium text-slate-700 mb-1.5"
              >
                Project Name
              </label>
              <input
                id="modal-project-name"
                type="text"
                autoFocus={!isEditMode}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., Company Wiki"
                className="w-full h-10 rounded-lg border border-slate-300/90 bg-white px-3.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            {/* Base URL */}
            <div>
              <label
                htmlFor="modal-base-url"
                className="block text-[13px] font-medium text-slate-700 mb-1.5"
              >
                Base URL
              </label>
              <input
                id="modal-base-url"
                type="text"
                autoFocus={isEditMode}
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., https://robo.webninjaz.com"
                className="w-full h-10 rounded-lg border border-slate-300/90 bg-white px-3.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            {/* Endpoint Mode */}
            <div>
              <span className="block text-[13px] font-semibold text-slate-800 mb-2">
                Endpoint Mode
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEndpointMode("default_suite");
                    if (error) setError(null);
                  }}
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    endpointMode === "default_suite"
                      ? "border-[#2563eb] bg-blue-50/55 ring-1 ring-[#2563eb]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      endpointMode === "default_suite"
                        ? "border-[#2563eb] bg-[#2563eb] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {endpointMode === "default_suite" && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 12 12"
                        fill="none"
                      >
                        <path
                          d="M2.5 6.2L5 8.5L9.5 3.5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                      Use Default Suite
                    </p>
                    <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                      Pick from {defaultSuitePaths.length} default API
                      {defaultSuitePaths.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEndpointMode("custom_endpoints");
                    if (error) setError(null);
                  }}
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    endpointMode === "custom_endpoints"
                      ? "border-[#2563eb] bg-blue-50/55 ring-1 ring-[#2563eb]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      endpointMode === "custom_endpoints"
                        ? "border-[#2563eb] bg-[#2563eb] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {endpointMode === "custom_endpoints" && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 12 12"
                        fill="none"
                      >
                        <path
                          d="M2.5 6.2L5 8.5L9.5 3.5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                      Custom Endpoints
                    </p>
                    <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                      Define custom check paths
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Default Suite Checklist */}
            {endpointMode === "default_suite" && (
              <DefaultSuiteChecklist
                availablePaths={defaultSuitePaths}
                selectedPaths={selectedPaths}
                onChange={(nextPaths) => {
                  setSelectedPaths(nextPaths);
                  if (error) setError(null);
                }}
              />
            )}

            {/* Custom Endpoint Configuration */}
            {endpointMode === "custom_endpoints" && (
              <div className="animate-fade-in pt-1 space-y-2.5">
                <div>
                  <h3 className="text-[13px] font-semibold text-slate-800">
                    Custom Endpoint Configuration
                  </h3>
                  <p className="text-[11.5px] text-slate-500 mt-0.5">
                    Add custom endpoints to monitor, or clear rows to leave
                    pending
                  </p>
                </div>

                {customEndpoints.length > 0 && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-[1fr_1fr_28px] gap-2.5 text-[12px] font-medium text-slate-600 px-0.5">
                      <span>Label</span>
                      <span>Path</span>
                      <span />
                    </div>

                    {customEndpoints.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[1fr_1fr_28px] items-center gap-2.5"
                      >
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) =>
                            handleChangeRow(idx, "label", e.target.value)
                          }
                          placeholder="e.g. Overall Health"
                          className="h-9 w-full rounded-lg border border-slate-300/90 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={row.path}
                          onChange={(e) =>
                            handleChangeRow(idx, "path", e.target.value)
                          }
                          placeholder="/api/healthcheck"
                          className="h-9 w-full rounded-lg border border-slate-300/90 bg-white px-3 text-[13px] font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="flex h-8 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                          aria-label="Remove endpoint row"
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
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddRow}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-blue-400 bg-blue-50/40 px-3.5 py-2 text-[12.5px] font-semibold text-[#2563eb] hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  <span>+ Add Custom Endpoint</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-slate-300/90 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#2563eb] px-4 py-2 text-[13px] font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-[#1d4ed8] disabled:opacity-65 transition-all cursor-pointer"
            >
              {isSubmitting
                ? isEditMode
                  ? "Saving..."
                  : "Creating..."
                : isEditMode
                  ? "Save Endpoints"
                  : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddProjectModal({
  isOpen,
  mode = "create",
  initialProject = null,
  isSubmitting = false,
  onClose,
  onAddProject,
}: AddProjectModalProps) {
  const { settings } = useHealthMonitor();

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const formKey = `${mode}-${initialProject?.id ?? "new"}-${settings.defaultSuitePaths
    .map((p) => p.path)
    .join("|")}`;

  return (
    <AddProjectModalForm
      key={formKey}
      mode={mode}
      initialProject={initialProject}
      isSubmitting={isSubmitting}
      defaultSuitePaths={settings.defaultSuitePaths}
      onClose={onClose}
      onAddProject={onAddProject}
    />
  );
}
