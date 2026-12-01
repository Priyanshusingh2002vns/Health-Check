"use client";

import Link from "next/link";
import React from "react";
import {
  formatMethodLabel,
  type Project,
  type ProjectStatus,
} from "../types/health";
import { Sparkline } from "./Sparkline";

interface ProjectsTableProps {
  projects: Project[];
  totalCount: number;
  checkingIds: Set<string>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilterLabel?: string | null;
  onClearFilter?: () => void;
}

function StatusBadge({
  status,
  isChecking,
}: {
  status: ProjectStatus;
  isChecking: boolean;
}) {
  if (isChecking) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-blue-700 border border-blue-200/70">
        <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
        CHECKING
      </span>
    );
  }

  switch (status) {
    case "HEALTHY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#bbf7d0]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#15803d]">
          HEALTHY
        </span>
      );
    case "NOT CONFIGURED":
      return (
        <span className="inline-flex items-center rounded-full bg-[#fde68a]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#a16207]">
          PENDING SETUP
        </span>
      );
    case "DEGRADED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fde68a]/85 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#a16207]">
          DEGRADED
        </span>
      );
    case "UNHEALTHY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-[11px] font-semibold tracking-wide text-rose-700">
          UNHEALTHY
        </span>
      );
    case "PENDING":
      return (
        <span className="inline-flex items-center rounded-full bg-slate-200/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-600">
          PENDING
        </span>
      );
  }
}

export function ProjectsTable({
  projects,
  totalCount,
  checkingIds,
  searchQuery,
  onSearchChange,
  activeFilterLabel,
  onClearFilter,
}: ProjectsTableProps) {
  const hasActiveFilters =
    Boolean(activeFilterLabel) || searchQuery.trim().length > 0;

  return (
    <div
      className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] overflow-hidden"
      style={{ animationDelay: "180ms" }}
    >
      {/* Table Header Bar with Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 px-5 sm:px-8 py-4 bg-white">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-[15.5px] font-semibold text-slate-900">
            Monitored Projects
          </h2>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11.5px] font-semibold text-slate-600 tabular-nums">
            {hasActiveFilters
              ? `${projects.length} of ${totalCount}`
              : totalCount}
          </span>
          {activeFilterLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-[11.5px] font-medium text-[#2563eb]">
              <span>Status: {activeFilterLabel}</span>
              {onClearFilter && (
                <button
                  type="button"
                  onClick={onClearFilter}
                  className="hover:text-[#1d4ed8] font-bold cursor-pointer"
                  aria-label="Clear filters"
                >
                  ×
                </button>
              )}
            </span>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchQuery) {
                e.stopPropagation();
                onSearchChange("");
              }
            }}
            placeholder="Search projects or domains..."
            aria-label="Search monitored projects"
            className="h-9.5 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 pl-9 pr-9 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {totalCount === 0
              ? "No projects configured yet"
              : "No matching projects found"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {hasActiveFilters
              ? "Try a different project name or domain, or reset your active filters."
              : "Add a project to start monitoring endpoint health."}
          </p>
          {hasActiveFilters && onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2563eb] hover:bg-blue-50/50 transition-colors cursor-pointer"
            >
              Reset search &amp; filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/40">
                  <th className="py-3.5 pl-8 pr-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Project
                  </th>
                  <th className="py-3.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Monitoring Method
                  </th>
                  <th className="py-3.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="py-3.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Response Time
                  </th>
                  <th className="py-3.5 pl-4 pr-8 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/90">
                {projects.map((project, index) => {
                  const isChecking = checkingIds.has(project.id);
                  return (
                    <tr
                      key={project.id}
                      style={{
                        animationDelay: `${Math.min(index, 6) * 30}ms`,
                      }}
                      className="animate-fade-slide-up group relative transition-colors duration-150 hover:bg-[#f8faff]"
                    >
                      <td className="py-4 pl-8 pr-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-[14.5px] font-semibold text-slate-800 group-hover:text-slate-950 transition-colors">
                            {project.name}
                          </span>
                          {project.domain && (
                            <span className="text-[12px] font-mono text-slate-400 mt-0.5">
                              {project.domain}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-[13.5px] text-slate-600">
                        {formatMethodLabel(project.method)}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={project.status}
                          isChecking={isChecking}
                        />
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        {isChecking ? (
                          <div className="relative h-5 w-40 overflow-hidden rounded-md bg-slate-100">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent animate-shimmer" />
                          </div>
                        ) : project.responseTimeMs !== null ? (
                          <div className="flex items-center gap-4">
                            <span className="w-14 text-[14px] font-medium text-slate-700 tabular-nums">
                              {project.responseTimeMs}ms
                            </span>
                            <Sparkline
                              data={project.history}
                              width={92}
                              height={24}
                              color={
                                project.status === "DEGRADED"
                                  ? "#e11d48"
                                  : "#3b6fd8"
                              }
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Not checked yet
                          </span>
                        )}
                      </td>

                      <td className="py-4 pl-4 pr-8 whitespace-nowrap">
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#2563eb] hover:text-[#1d4ed8] transition-colors group/btn"
                        >
                          <span>View Details</span>
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            className="opacity-0 -translate-x-1 transition-all duration-200 group-hover/btn:opacity-100 group-hover/btn:translate-x-0"
                          >
                            <path
                              d="M6 3.5L10.5 8L6 12.5"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Card List */}
          <div className="md:hidden divide-y divide-slate-100">
            {projects.map((project, index) => {
              const isChecking = checkingIds.has(project.id);
              return (
                <div
                  key={project.id}
                  style={{
                    animationDelay: `${Math.min(index, 6) * 30}ms`,
                  }}
                  className="animate-fade-slide-up p-4 space-y-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-slate-900 truncate">
                        {project.name}
                      </h3>
                      {project.domain && (
                        <p className="text-[11.5px] font-mono text-slate-400 truncate mt-0.5">
                          {project.domain}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatMethodLabel(project.method)}
                      </p>
                    </div>
                    <StatusBadge
                      status={project.status}
                      isChecking={isChecking}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-3">
                      {isChecking ? (
                        <div className="relative h-5 w-28 overflow-hidden rounded bg-slate-100">
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent animate-shimmer" />
                        </div>
                      ) : project.responseTimeMs !== null ? (
                        <>
                          <span className="text-xs font-semibold text-slate-700 tabular-nums">
                            {project.responseTimeMs}ms
                          </span>
                          <Sparkline
                            data={project.history}
                            width={74}
                            height={20}
                            color={
                              project.status === "DEGRADED"
                                ? "#e11d48"
                                : "#3b6fd8"
                            }
                          />
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Not checked yet
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/projects/${project.id}`}
                      className="text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] px-2.5 py-1.5 rounded-lg bg-blue-50/70 active:scale-95 transition-all"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
