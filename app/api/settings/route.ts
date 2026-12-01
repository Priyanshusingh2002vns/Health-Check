import { NextResponse } from "next/server";
import type { MonitorSettings } from "@/app/types/health";
import { readSettings, writeSettings } from "@/lib/projectsStore";

export async function GET() {
  try {
    const settings = await readSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to read settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  let body: Partial<MonitorSettings> = {};
  try {
    body = (await request.json()) as Partial<MonitorSettings>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  try {
    const current = await readSettings();
    const saved = await writeSettings({ ...current, ...body });
    return NextResponse.json({ settings: saved });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
