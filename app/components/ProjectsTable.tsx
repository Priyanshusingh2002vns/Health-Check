"use client";

import Link from "next/link";
import React from "react";
import type { Project, ProjectStatus } from "../types/health";
import { Sparkline } from "./Sparkline";

interface ProjectsTableProps {
  projects: Project[];
  checkingIds: Set<string>;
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
          NOT CONFIGURED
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
  checkingIds,
  activeFilterLabel,
  onClearFilter,
}: ProjectsTableProps) {
  return (
    <div
      className="animate-fade-slide-up rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] overflow-hidden"
      style={{ animationDelay: "180ms" }}
    >
      {activeFilterLabel && (
        <div className="flex items-center justify-between bg-blue-50/70 px-5 py-2.5 border-b border-blue-100 text-xs text-slate-700">
          <span>
            Showing{" "}
            <strong className="font-semibold text-slate-900">
              {projects.length}
            </strong>{" "}
            {activeFilterLabel.toLowerCase()} project
            {projects.length === 1 ? "" : "s"}
          </span>
          {onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Show all
            </button>
          )}
        </div>
      )}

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
          <p className="text-sm font-medium text-slate-700">
            No matching projects in this view
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Adjust the filter or add a new project to start monitoring.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="py-4.5 pl-8 pr-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Project Name
                  </th>
                  <th className="py-4.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Health Check Method
                  </th>
                  <th className="py-4.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="py-4.5 px-4 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                    Response Time
                  </th>
                  <th className="py-4.5 pl-4 pr-8 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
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
                      style={{ animationDelay: `${210 + index * 45}ms` }}
                      className="animate-fade-slide-up group relative transition-colors duration-150 hover:bg-[#f8faff]"
                    >
                      <td className="py-4.5 pl-8 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[14.5px] font-semibold text-slate-800 group-hover:text-slate-950 transition-colors">
                            {project.name}
                          </span>
                          <span className="text-slate-300 font-normal">–</span>
                        </div>
                      </td>

                      <td className="py-4.5 px-4 whitespace-nowrap text-[14px] text-slate-600">
                        {project.method}
                      </td>

                      <td className="py-4.5 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={project.status}
                          isChecking={isChecking}
                        />
                      </td>

                      <td className="py-4.5 px-4 whitespace-nowrap">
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
                          <div className="flex items-center gap-12 text-sm text-slate-400 pl-2">
                            <span>-</span>
                            <span>-</span>
                          </div>
                        )}
                      </td>

                      <td className="py-4.5 pl-4 pr-8 whitespace-nowrap">
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1 text-[14px] font-medium text-[#2563eb] hover:text-[#1d4ed8] transition-colors group/btn"
                        >
                          <span>View Profile</span>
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
                  style={{ animationDelay: `${180 + index * 45}ms` }}
                  className="animate-fade-slide-up p-4 space-y-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-semibold text-slate-900">
                        {project.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {project.method}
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
                          No telemetry yet
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/projects/${project.id}`}
                      className="text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] px-2.5 py-1.5 rounded-lg bg-blue-50/70 active:scale-95 transition-all"
                    >
                      View Profile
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
