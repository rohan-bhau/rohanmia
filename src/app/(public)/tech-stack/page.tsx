import React from "react";
import { getCachedSeoSettings, getCachedTechStack } from "@/lib/publicData";
import TechStackClientView from "@/components/stack/TechStackClientView";
import { buildDynamicMetadata, getBaseSiteUrl } from "@/lib/seo/metadata";
import {
  generateBreadcrumbJsonLd,
  generateTechStackJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonLd";

export const revalidate = 60; // 0ms instantaneous visitor load with background revalidation

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/tech-stack" });
}

export default async function TechStackPage() {
  const [categories, seoSettings] = await Promise.all([
    getCachedTechStack(),
    getCachedSeoSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const stackJsonLd = seoSettings
    ? generateTechStackJsonLd(categories, seoSettings, baseUrl)
    : null;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Tech Stack", path: "/tech-stack" },
    ],
    baseUrl
  );

  return (
    <>
      {stackJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(stackJsonLd),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <TechStackClientView categories={categories} />
    </>
  );
}
