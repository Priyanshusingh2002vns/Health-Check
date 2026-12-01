import { NextResponse } from "next/server";
import type { DefaultSuitePath, HealthCheckMethod } from "@/app/types/health";
import {
  buildStoredEndpointFields,
  deleteStoredProject,
  readSettings,
  updateStoredProject,
  type StoredCustomEndpoint,
} from "@/lib/projectsStore";

interface UpdateProjectBody {
  name?: string;
  baseUrl?: string;
  endpointMode?: "default_suite" | "custom_endpoints";
  selectedDefaultPaths?: DefaultSuitePath[];
  customEndpoints?: StoredCustomEndpoint[];
  method?: HealthCheckMethod;
  endpointUrl?: string;
  domain?: string;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: UpdateProjectBody = {};
  try {
    body = (await request.json()) as UpdateProjectBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (body.endpointMode) {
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

    const updated = await updateStoredProject(id, {
      ...(body.name?.trim() ? { name: body.name.trim() } : {}),
      domain: fields.domain,
      docsUrl: fields.docsUrl,
      method: fields.method,
      endpointUrl: fields.endpointUrl,
      customEndpoints: fields.customEndpoints,
      selectedSuitePaths: fields.selectedSuitePaths,
    });

    if (!updated) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project: updated });
  }

  let parsedDomain = body.domain;
  if (body.endpointUrl) {
    try {
      parsedDomain = new URL(body.endpointUrl).host;
    } catch {
      // keep existing domain if invalid
    }
  }

  const updated = await updateStoredProject(id, {
    ...(body.name?.trim() ? { name: body.name.trim() } : {}),
    ...(body.method ? { method: body.method } : {}),
    ...(body.endpointUrl !== undefined ? { endpointUrl: body.endpointUrl } : {}),
    ...(parsedDomain ? { domain: parsedDomain } : {}),
    ...(body.customEndpoints !== undefined
      ? { customEndpoints: body.customEndpoints }
      : {}),
  });

  if (!updated) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = await deleteStoredProject(id);
  if (!deleted) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
