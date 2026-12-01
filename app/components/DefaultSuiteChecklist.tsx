"use client";

import React from "react";
import type { DefaultSuitePath } from "../types/health";

interface DefaultSuiteChecklistProps {
  availablePaths: DefaultSuitePath[];
  selectedPaths: string[];
  onChange: (nextPaths: string[]) => void;
}

export function DefaultSuiteChecklist({
  availablePaths,
  selectedPaths,
  onChange,
}: DefaultSuiteChecklistProps) {
  const selectedSet = new Set(selectedPaths);
  const selectedCount = availablePaths.filter((p) =>
    selectedSet.has(p.path)
  ).length;
  const allSelected =
    availablePaths.length > 0 && selectedCount === availablePaths.length;

  const toggleAll = () => {
    if (allSelected) {
      onChange([]);
    } else {
      onChange(availablePaths.map((p) => p.path));
    }
  };

  const toggleOne = (path: string) => {
    if (selectedSet.has(path)) {
      onChange(selectedPaths.filter((p) => p !== path));
    } else {
      onChange([...selectedPaths, path]);
    }
  };

  return (
    <div className="animate-fade-in pt-1 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-semibold text-slate-800">
            Select Default Health APIs
          </h3>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              selectedCount > 0
                ? "bg-blue-50 text-[#2563eb]"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            {selectedCount} of {availablePaths.length}
          </span>
        </div>

        {availablePaths.length > 0 && (
          <button
            type="button"
            onClick={toggleAll}
            className="text-[12px] font-semibold text-[#2563eb] hover:text-[#1d4ed8] transition-colors cursor-pointer"
          >
            {allSelected ? "Deselect All" : "Select All"}
          </button>
        )}
      </div>

      {availablePaths.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[12px] text-slate-500">
          No default health APIs configured. Add routes in Settings or switch
          to Custom Endpoints.
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {availablePaths.map((item) => {
            const checked = selectedSet.has(item.path);
            return (
              <label
                key={`${item.path}-${item.label}`}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                  checked ? "bg-blue-50/35" : "bg-white hover:bg-slate-50/80"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOne(item.path)}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#2563eb] focus:ring-2 focus:ring-blue-500/20 cursor-pointer accent-[#2563eb]"
                  />
                  <span
                    className={`text-[13px] font-medium truncate ${
                      checked ? "text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {item.label}
                  </span>
                </span>
                <code className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-mono text-slate-600">
                  {item.path}
                </code>
              </label>
            );
          })}
        </div>
      )}

      <p className="text-[11.5px] text-slate-500">
        Choose which default endpoints from Global Settings to monitor for this
        project.
      </p>
    </div>
  );
}
