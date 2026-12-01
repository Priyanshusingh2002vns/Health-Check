"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useHealthMonitor } from "../context/HealthMonitorContext";
import { formatMethodLabel, type ProjectStatus } from "../types/health";
import { AddProjectModal } from "./AddProjectModal";
import { KpiCard } from "./KpiCard";
import { ProjectsTable } from "./ProjectsTable";
import { Sidebar } from "./Sidebar";

type StatusFilter = ProjectStatus | "ALL";

let lastDashboardAutoRunAt = 0;

export function HealthMonitorApp() {
  const {
    isLoaded,
    projects,
    checkingIds,
    isRunningAll,
    lastRunText,
    runAllChecks,
    addProject,
  } = useHealthMonitor();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const runAllChecksRef = useRef(runAllChecks);

  useEffect(() => {
    runAllChecksRef.current = runAllChecks;
  }, [runAllChecks]);

  // Automatically trigger Run All Checks once persisted projects finish loading on Dashboard
  useEffect(() => {
    if (!isLoaded) return;
    const timer = setTimeout(() => {
      const now = Date.now();
      if (now - lastDashboardAutoRunAt < 2000) return;
      lastDashboardAutoRunAt = now;
      void runAllChecksRef.current();
    }, 0);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  // Escape key closes Add New Project modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const counts = useMemo(() => {
    const healthy = projects.filter((p) => p.status === "HEALTHY").length;
    const pending = projects.filter((p) => p.status === "NOT CONFIGURED").length;
    const degraded = projects.filter(
      (p) => p.status === "DEGRADED" || p.status === "UNHEALTHY"
    ).length;
    return {
      total: projects.length,
      healthy,
      pending,
      degraded,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter === "DEGRADED") {
        if (project.status !== "DEGRADED" && project.status !== "UNHEALTHY") {
          return false;
        }
      } else if (statusFilter !== "ALL" && project.status !== statusFilter) {
        return false;
      }

      if (!query) return true;
      return (
        project.name.toLowerCase().includes(query) ||
        project.domain.toLowerCase().includes(query) ||
        project.method.toLowerCase().includes(query) ||
        formatMethodLabel(project.method).toLowerCase().includes(query)
      );
    });
  }, [projects, searchQuery, statusFilter]);

  const toggleFilter = (next: StatusFilter) => {
    setStatusFilter((curr) => (curr === next ? "ALL" : next));
  };

  const filterLabel =
    statusFilter === "HEALTHY"
      ? "Healthy"
      : statusFilter === "NOT CONFIGURED"
        ? "Pending Setup"
        : statusFilter === "DEGRADED"
          ? "Degraded / Down"
          : null;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f7fc]">
      <Sidebar activeTab="dashboard" />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-9 lg:px-14">
        <div className="w-full max-w-[1680px] mx-auto space-y-7">
          {/* Top Header Row */}
          <header className="animate-fade-slide-up flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f172a] leading-tight">
                Organization Health Monitor
              </h1>
              <p className="mt-1.5 text-[14px] sm:text-[14.5px] text-slate-600 max-w-2xl">
                Real-time endpoint monitoring, latency tracking, and status logs
                across all organization projects.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-3">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563eb] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-200 hover:bg-[#1d4ed8] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M8 3.2v9.6M3.2 8h9.6" strokeLinecap="round" />
                </svg>
                <span>Add Project</span>
              </button>

              <div className="flex flex-col items-center sm:items-end">
                <button
                  type="button"
                  onClick={() => void runAllChecks()}
                  disabled={isRunningAll}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300/90 bg-white/80 px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-2xs transition-all duration-200 hover:bg-white hover:border-slate-400 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 cursor-pointer"
                >
                  {isRunningAll && (
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-slate-300 border-t-blue-600 animate-spin" />
                  )}
                  <span>
                    {isRunningAll ? "Running Checks..." : "Run All Checks"}
                  </span>
                </button>
                <span className="mt-1.5 text-[11.5px] text-slate-500">
                  Last run: {lastRunText}
                </span>
              </div>
            </div>
          </header>

          {/* KPI Summary Row */}
          <section
            aria-label="Health Summary"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <KpiCard
              title="Total Projects"
              value={counts.total}
              variant="total"
              isActive={false}
              onClick={() => setStatusFilter("ALL")}
              delayMs={40}
            />
            <KpiCard
              title="Healthy"
              value={counts.healthy}
              variant="healthy"
              isActive={statusFilter === "HEALTHY"}
              onClick={() => toggleFilter("HEALTHY")}
              delayMs={90}
            />
            <KpiCard
              title="Pending Setup"
              value={counts.pending}
              variant="pending"
              isActive={statusFilter === "NOT CONFIGURED"}
              onClick={() => toggleFilter("NOT CONFIGURED")}
              delayMs={140}
            />
            <KpiCard
              title="Degraded / Down"
              value={counts.degraded}
              variant="degraded"
              isActive={statusFilter === "DEGRADED"}
              onClick={() => toggleFilter("DEGRADED")}
              delayMs={190}
            />
          </section>

          {/* Projects Table Card */}
          <section aria-label="Monitored Projects">
            <ProjectsTable
              projects={filteredProjects}
              totalCount={projects.length}
              checkingIds={checkingIds}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilterLabel={filterLabel}
              onClearFilter={() => {
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
            />
          </section>
        </div>
      </main>

      <AddProjectModal
        isOpen={isAddModalOpen}
        isSubmitting={isCreatingProject}
        onClose={() => setIsAddModalOpen(false)}
        onAddProject={async (payload) => {
          setIsCreatingProject(true);
          try {
            await addProject(payload);
          } finally {
            setIsCreatingProject(false);
          }
        }}
      />
    </div>
  );
}
