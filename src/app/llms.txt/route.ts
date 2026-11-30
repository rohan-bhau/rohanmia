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
  const shortBio = seo?.short_bio || seo?.default_meta_description || "";
  const detailedBio = seo?.detailed_bio || shortBio;

  const indexedProjects = projects.filter((p) => !(p as { no_index?: boolean }).no_index);
  const featuredProjects = indexedProjects
    .filter((p) => p.featured)
    .sort((a, b) => a.featured_sort_order - b.featured_sort_order);
  const displayProjects = featuredProjects.length > 0 ? featuredProjects : indexedProjects;

  const stackLines = techStack
    .filter((cat) => (cat.items || []).length > 0)
    .map(
      (cat) =>
        `- **${cat.title}**: ${(cat.items || []).map((it) => it.name).join(", ")}`
    );

  const verifiedSocials = Array.from(
    new Set([
      ...(Array.isArray(seo?.social_profiles) ? seo.social_profiles : []),
      ...links
        .filter((l) => l.active && l.href?.startsWith("http"))
        .map((l) => l.href),
    ])
  ).filter(Boolean);

  const lines: string[] = [
    `# ${name}`,
    "",
    `> ${detailedBio}`,
    "",
    "## Identity",
    `- **Full Name**: ${name}`,
    ...(aliases.length > 0 ? [`- **Also Known As**: ${aliases.join(", ")}`] : []),
    `- **Role**: ${title}`,
    ...(location ? [`- **Location**: ${location}`] : []),
    ...(baseUrl ? [`- **Official Website**: ${baseUrl}`] : []),
    ...(siteSettings?.contact_email
      ? [`- **Contact Email**: ${siteSettings.contact_email}`]
      : []),
    "",
    "## Key Pages",
    ...(baseUrl
      ? [
          `- [Home & Portfolio Overview](${baseUrl}/): Primary portfolio, capabilities, and featured engineering case studies.`,
          `- [About ${name}](${baseUrl}/about): Engineering background, principles, and core competencies.`,
          `- [Projects & Case Studies](${baseUrl}/projects): Full directory of production full-stack applications.`,
          `- [Tech Stack & Skills](${baseUrl}/tech-stack): Categorized frontend, backend, database, and DevOps toolchain.`,
          `- [Verified Links](${baseUrl}/links): Official social media and developer profiles.`,
          `- [Photo Gallery](${baseUrl}/gallery): Curated visual moments and photos.`,
          `- [Contact & Meeting Booking](${baseUrl}/contact): Direct inquiry form and 30-minute discovery call scheduler.`,
          `- [Full LLM Knowledge Dossier](${baseUrl}/llms-full.txt): Extended technical dossier with full project breakdowns and Q&A.`,
        ]
      : []),
    "",
    "## Featured Projects",
    ...displayProjects.map((p) => {
      const stack = Array.isArray(p.tech_stack) ? p.tech_stack.slice(0, 8).join(", ") : "";
      const projectUrl = baseUrl ? `${baseUrl}/projects/${p.slug}` : `/projects/${p.slug}`;
      const livePart = p.live_url ? ` | Live: ${p.live_url}` : "";
      const repoPart = p.github_url ? ` | GitHub: ${p.github_url}` : "";
      return `- [${p.title}](${projectUrl}): ${p.tagline}${stack ? ` (Tech: ${stack})` : ""}${livePart}${repoPart}`;
    }),
    "",
    "## Technical Stack",
    ...(stackLines.length > 0
      ? stackLines
      : Array.isArray(seo?.skills) && seo.skills.length > 0
        ? [`- ${seo.skills.join(", ")}`]
        : []),
    "",
    "## Official Profiles",
    ...verifiedSocials.map((url) => `- ${url}`),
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
