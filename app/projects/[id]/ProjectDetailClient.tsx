"use client";

import { useParams } from "next/navigation";
import { ProjectDetailView } from "../../components/ProjectDetailView";

export function ProjectDetailClient() {
  const params = useParams<{ id: string }>();
  const projectId = typeof params?.id === "string" ? params.id : "";

  return <ProjectDetailView projectId={projectId} />;
}
