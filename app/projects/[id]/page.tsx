import { Suspense } from "react";
import { ProjectDetailClient } from "./ProjectDetailClient";

export default function ProjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f7fc] text-sm text-slate-500">
          Loading project diagnostics...
        </div>
      }
    >
      <ProjectDetailClient />
    </Suspense>
  );
}
