"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";

export type NavTab = "dashboard" | "settings";

interface SidebarProps {
  activeTab: NavTab;
}

function BrandLogo({ size = "desktop" }: { size?: "desktop" | "mobile" }) {
  if (size === "mobile") {
    return (
      <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl shadow-sm ring-1 ring-white/10">
        <Image
          src="/assets/image.png"
          alt="Organization Health Monitor Logo"
          width={40}
          height={40}
          className="h-10 w-10 object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative flex w-full aspect-square items-center justify-center overflow-hidden rounded-xl shadow-lg shadow-black/25 ring-1 ring-white/10">
      <Image
        src="/assets/image.png"
        alt="Organization Health Monitor Logo"
        width={64}
        height={64}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function HomeIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 001 1h4v-5a2 2 0 014 0v5h4a1 1 0 001-1V9.5" />
    </svg>
  );
}

function SettingsIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  );
}

export function Sidebar({ activeTab }: SidebarProps) {
  return (
    <>
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-[92px] md:shrink-0 md:flex-col md:items-center md:justify-between bg-[#0d1526] text-white pt-6 pb-8 px-2.5 sticky top-0 h-screen select-none border-r border-slate-800/60">
        <div className="flex flex-col items-center gap-6 w-full">
          <div className="w-full px-1">
            <Link
              href="/"
              className="group block w-full rounded-xl transition-transform duration-200 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              title="Organization Health Monitor"
            >
              <BrandLogo size="desktop" />
            </Link>
          </div>

          <nav
            className="flex flex-col items-center gap-2 w-full px-1"
            aria-label="Primary Navigation"
          >
            <Link
              href="/"
              className={`group flex flex-col items-center justify-center gap-1.5 w-full py-2.5 px-1.5 rounded-xl text-[11px] font-medium transition-all duration-200 ${
                activeTab === "dashboard"
                  ? "bg-gradient-to-b from-[#2563eb] to-[#1d54d4] text-white shadow-lg shadow-blue-950/50"
                  : "text-slate-400 hover:text-white hover:bg-white/8"
              }`}
            >
              <HomeIcon className="w-[19px] h-[19px] transition-transform duration-200 group-hover:scale-105" />
              <span>Dashboard</span>
            </Link>
          </nav>
        </div>

        <div className="w-full px-1">
          <Link
            href="/settings"
            className={`group flex flex-col items-center justify-center gap-1.5 w-full py-2.5 px-1.5 rounded-xl text-[11px] font-medium transition-all duration-200 ${
              activeTab === "settings"
                ? "bg-gradient-to-b from-[#2563eb] to-[#1d54d4] text-white shadow-lg shadow-blue-950/50"
                : "text-slate-400 hover:text-white hover:bg-white/8"
            }`}
          >
            <SettingsIcon className="w-[19px] h-[19px] transition-transform duration-300 group-hover:rotate-45" />
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-[#0d1526] text-white px-4 py-3 shadow-md">
        <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
          <BrandLogo size="mobile" />
          <span className="text-sm font-semibold tracking-tight text-white">
            Health Monitor
          </span>
        </Link>

        <nav
          className="flex items-center gap-1.5 bg-white/8 p-1 rounded-xl"
          aria-label="Mobile Navigation"
        >
          <Link
            href="/"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === "dashboard"
                ? "bg-[#2563eb] text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <HomeIcon className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/settings"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === "settings"
                ? "bg-[#2563eb] text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Settings</span>
          </Link>
        </nav>
      </header>
    </>
  );
}
