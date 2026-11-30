import type { MetadataRoute } from "next";
import { getSeoSettingsDb } from "@/lib/db/seo";
import { getBaseSiteUrl } from "@/lib/seo/metadata";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const seoSettings = await getSeoSettingsDb().catch(() => null);
  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const disallowed = ["/api/", "/control-room-internal/", "/cancel-meeting"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
      {
        userAgent: [
          "Googlebot",
          "Googlebot-Image",
          "Bingbot",
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
        ],
        allow: "/",
        disallow: disallowed,
      },
    ],
    sitemap: baseUrl ? `${baseUrl}/sitemap.xml` : "/sitemap.xml",
    ...(baseUrl ? { host: baseUrl } : {}),
  };
}
