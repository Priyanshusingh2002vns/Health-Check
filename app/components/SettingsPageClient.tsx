"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { useHealthMonitor } from "../context/HealthMonitorContext";
import { SettingsView } from "./SettingsView";
import { Sidebar } from "./Sidebar";

export function SettingsPageClient() {
  const router = useRouter();
  const { settings, updateSettings } = useHealthMonitor();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f7fc]">
      <Sidebar activeTab="settings" />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-9 lg:px-14">
        <div className="w-full max-w-[1680px] mx-auto">
          <SettingsView
            key={JSON.stringify(settings)}
            settings={settings}
            onSaveSettings={(next) => updateSettings(next)}
            onNavigateDashboard={() => router.push("/")}
          />
        </div>
      </main>
    </div>
  );
}
