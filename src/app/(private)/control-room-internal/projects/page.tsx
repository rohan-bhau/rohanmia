import React from "react";
import { getProjectsDb } from "@/lib/db/projects";
import { getTechStackDb } from "@/lib/db/stack";
import AdminProjectsManager from "@/components/admin/AdminProjectsManager";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const [projects, techCategories] = await Promise.all([
    getProjectsDb(),
    getTechStackDb().catch(() => []),
  ]);

  const techIconMap: Record<
    string,
    { iconSlug?: string; brandColor?: string }
  > = {};
  for (const cat of techCategories) {
    for (const item of cat.items || []) {
      const key = item.name.toLowerCase().trim();
      if (key && !techIconMap[key]) {
        techIconMap[key] = {
          iconSlug: item.icon_slug || undefined,
          brandColor: item.brand_color || undefined,
        };
      }
    }
  }

  return (
    <AdminProjectsManager
      initialProjects={projects}
      initialTechIconMap={techIconMap}
    />
  );
}
