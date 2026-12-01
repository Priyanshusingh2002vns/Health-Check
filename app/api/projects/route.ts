import { NextResponse } from "next/server";
import type { DefaultSuitePath } from "@/app/types/health";
import {
  addStoredProject,
  buildStoredEndpointFields,
  readProjects,
  readSettings,
  type StoredCustomEndpoint,
  type StoredProjectRecord,
} from "@/lib/projectsStore";

export async function GET() {
  try {
    const projects = await readProjects();
    return NextResponse.json({ projects });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to read projects";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface CreateProjectBody {
  name?: string;
  baseUrl?: string;
  endpointMode?: "default_suite" | "custom_endpoints";
  selectedDefaultPaths?: DefaultSuitePath[];
  customEndpoints?: StoredCustomEndpoint[];
}

export async function POST(request: Request) {
  let body: CreateProjectBody = {};
  try {
    body = (await request.json()) as CreateProjectBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json(
      { error: "Project name is required" },
      { status: 400 }
    );
  }

  const settings = await readSettings();
  const fields = buildStoredEndpointFields({
    baseUrl: body.baseUrl,
    endpointMode: body.endpointMode,
    customEndpoints: body.customEndpoints,
    selectedDefaultPaths: body.selectedDefaultPaths,
    globalDefaultPaths: settings.defaultSuitePaths,
  });

  if (fields.error) {
    return NextResponse.json({ error: fields.error }, { status: 400 });
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const id = `${slug || "project"}-${Date.now()}`;

  const record: StoredProjectRecord = {
    id,
    name,
    domain: fields.domain,
    docsUrl: fields.docsUrl,
    method: fields.method,
    endpointUrl: fields.endpointUrl,
    customEndpoints: fields.customEndpoints,
    selectedSuitePaths: fields.selectedSuitePaths,
  };

  try {
    const project = await addStoredProject(record);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save project";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
