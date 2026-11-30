import { NextResponse } from "next/server";
import {
  getCachedProjects,
  getCachedPublicLinks,
  getCachedSeoSettings,
  getCachedSiteSettings,
  getCachedTechStack,
} from "@/lib/publicData";
import { getBaseSiteUrl } from "@/lib/seo/metadata";

export const revalidate = 60;

export async function GET(): Promise<NextResponse> {
  const [seo, projects, techStack, siteSettings, links] = await Promise.all([
    getCachedSeoSettings().catch(() => null),
    getCachedProjects().catch(() => []),
    getCachedTechStack().catch(() => []),
    getCachedSiteSettings().catch(() => null),
    getCachedPublicLinks().catch(() => []),
  ]);

  const baseUrl = getBaseSiteUrl(seo?.canonical_base_url);
  const name = seo?.primary_name || "Md Rohan Mia";
  const aliases = Array.isArray(seo?.alternate_names) ? seo.alternate_names : [];
  const title = seo?.professional_title || "Full Stack Software Engineer";
  const location = [seo?.location_locality, seo?.location_country]
    .filter(Boolean)
    .join(", ");
  const shortBio = seo?.short_bio || "";
  const detailedBio = seo?.detailed_bio || shortBio;

  const indexedProjects = projects
    .filter((p) => !(p as { no_index?: boolean }).no_index)
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.featured && b.featured) return a.featured_sort_order - b.featured_sort_order;
      return a.sort_order - b.sort_order;
    });

  const allSkills = Array.from(
    new Set([
      ...(Array.isArray(seo?.skills) ? seo.skills : []),
      ...techStack.flatMap((cat) => (cat.items || []).map((it) => it.name)),
    ])
  ).filter(Boolean);

  const verifiedSocials = Array.from(
    new Set([
      ...(Array.isArray(seo?.social_profiles) ? seo.social_profiles : []),
      ...links
        .filter((l) => l.active && l.href?.startsWith("http"))
        .map((l) => l.href),
    ])
  ).filter(Boolean);

  const lines: string[] = [
    `# ${name} — Complete Technical & Entity Profile`,
    "",
    `> ${detailedBio}`,
    "",
    "## Quick Summary",
    `- **Primary Name**: ${name}`,
    ...(aliases.length > 0 ? [`- **Known Aliases**: ${aliases.join(", ")}`] : []),
    `- **Profession**: ${title}`,
    ...(location ? [`- **Base Location**: ${location} (Tejgaon, ${location})`] : []),
    ...(baseUrl ? [`- **Canonical Portfolio**: ${baseUrl}`] : []),
    ...(seo?.profile_image_url ? [`- **Official Portrait**: ${seo.profile_image_url}`] : []),
    ...(siteSettings?.contact_email ? [`- **Email**: ${siteSettings.contact_email}`] : []),
    "",
    "## Core Technical Competencies",
    ...techStack
      .filter((cat) => (cat.items || []).length > 0)
      .flatMap((cat) => [
        `### ${cat.title}`,
        ...(cat.description ? [cat.description] : []),
        ...(cat.items || []).map(
          (item) =>
            `- **${item.name}**${item.description ? `: ${item.description}` : ""}${
              item.use_case ? ` (Use case: ${item.use_case})` : ""
            }`
        ),
        "",
      ]),
    "## Production Projects & Case Studies",
    ...indexedProjects.flatMap((p) => {
      const projectUrl = baseUrl ? `${baseUrl}/projects/${p.slug}` : `/projects/${p.slug}`;
      const stack = Array.isArray(p.tech_stack) ? p.tech_stack.join(", ") : "";
      const features = Array.isArray(p.key_features)
        ? p.key_features
            .slice(0, 4)
            .map((f: string | { title?: string; description?: string }) =>
              typeof f === "string"
                ? `- ${f}`
                : `- **${f.title || "Feature"}**: ${f.description || ""}`
            )
        : [];
      return [
        `### ${p.title}${p.featured ? " (Featured)" : ""}`,
        `- **Case Study**: ${projectUrl}`,
        ...(p.category ? [`- **Category**: ${p.category}`] : []),
        ...(p.live_url ? [`- **Live Demo**: ${p.live_url}`] : []),
        ...(p.github_url ? [`- **Repository**: ${p.github_url}`] : []),
        ...(stack ? [`- **Tech Stack**: ${stack}`] : []),
        ...(p.tagline ? [`- **Summary**: ${p.tagline}`] : []),
        ...(p.overview ? ["", p.overview] : []),
        ...(p.problem ? ["", `**Problem Solved**: ${p.problem}`] : []),
        ...(p.solution ? ["", `**Engineering Solution**: ${p.solution}`] : []),
        ...(features.length > 0 ? ["", "**Key Features**:", ...features] : []),
        "",
      ];
    }),
    "## Verified Social & Developer Accounts",
    ...verifiedSocials.map((url) => `- ${url}`),
    "",
    "## Frequently Asked Questions (Direct Entity Answers)",
    "",
    `### Who is ${name}?`,
    detailedBio || `${name}${aliases.length > 0 ? ` (also known as ${aliases.slice(0, 3).join(", ")})` : ""} is a ${title} based in ${location || "Dhaka, Bangladesh"}.`,
    "",
    `### Where is ${name} located?`,
    `${name} is based in Tejgaon, ${location || "Dhaka, Bangladesh"}, and collaborates remotely with teams and clients worldwide.`,
    "",
    `### What technologies does ${name} specialize in?`,
    allSkills.length > 0
      ? `${name} builds full-stack production web applications using ${allSkills.slice(0, 18).join(", ")}.`
      : shortBio,
    "",
    `### What projects has ${name} built?`,
    indexedProjects.length > 0
      ? `Notable full-stack applications built by ${name} include ${indexedProjects
          .slice(0, 4)
          .map((p) => `${p.title} (${p.tagline})`)
          .join("; ")}.`
      : `Full case studies are published at ${baseUrl}/projects.`,
    "",
    `### How can I contact or hire ${name}?`,
    `You can contact ${name} or schedule a 30-minute discovery call directly at ${baseUrl}/contact${
      siteSettings?.contact_email ? ` or via email at ${siteSettings.contact_email}` : ""
    }.`,
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
