import type { MetadataRoute } from "next";
import { getProjectSeoListDb, getAllPageSeoDb, getSeoSettingsDb } from "@/lib/db/seo";
import { getBaseSiteUrl } from "@/lib/seo/metadata";
import { getCachedAboutContent, getCachedGalleryPhotos } from "@/lib/publicData";

function toAbsoluteUrl(url: string | null | undefined, baseUrl: string): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${baseUrl}${cleanPath}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [seoSettings, pageSeoList, projects, galleryPhotos, aboutContent] = await Promise.all([
    getSeoSettingsDb().catch(() => null),
    getAllPageSeoDb().catch(() => []),
    getProjectSeoListDb().catch(() => []),
    getCachedGalleryPhotos().catch(() => []),
    getCachedAboutContent().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const profileImages = Array.from(
    new Set(
      [
        seoSettings?.profile_image_url,
        seoSettings?.profile_image_variants?.square_1x1,
        seoSettings?.profile_image_variants?.photo_4x3,
        seoSettings?.profile_image_variants?.landscape_16x9,
      ]
        .map((url) => toAbsoluteUrl(url, baseUrl))
        .filter((url): url is string => Boolean(url))
    )
  );

  // Collect about carousel images alongside profile portrait variants
  const aboutCarouselImages: string[] = [...profileImages];
  if (aboutContent?.carousel_items && Array.isArray(aboutContent.carousel_items)) {
    for (const item of aboutContent.carousel_items) {
      const abs = toAbsoluteUrl(item?.image, baseUrl);
      if (abs && !aboutCarouselImages.includes(abs)) {
        aboutCarouselImages.push(abs);
      }
    }
  }

  // Collect published gallery images
  const galleryImages: string[] = [];
  if (Array.isArray(galleryPhotos)) {
    for (const photo of galleryPhotos) {
      const abs = toAbsoluteUrl(photo?.src, baseUrl);
      if (abs && !galleryImages.includes(abs)) {
        galleryImages.push(abs);
      }
    }
  }

  // Collect all projects preview images
  const projectPreviewImages: string[] = [];
  if (Array.isArray(projects)) {
    for (const project of projects) {
      if (project.no_index) continue;
      const abs = toAbsoluteUrl(project.preview_image || project.og_image, baseUrl);
      if (abs && !projectPreviewImages.includes(abs)) {
        projectPreviewImages.push(abs);
      }
    }
  }

  const pageSeoMap = new Map((pageSeoList || []).map((p) => [p.page_path, p]));

  const standardPages: Array<{
    path: string;
    priority: number;
    changeFrequency: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
    images?: string[];
  }> = [
    {
      path: "/",
      priority: 1.0,
      changeFrequency: "weekly",
      images: profileImages.length > 0 ? profileImages : undefined,
    },
    {
      path: "/about",
      priority: 0.9,
      changeFrequency: "monthly",
      images: aboutCarouselImages.length > 0 ? aboutCarouselImages : undefined,
    },
    {
      path: "/projects",
      priority: 0.9,
      changeFrequency: "weekly",
      images: projectPreviewImages.length > 0 ? projectPreviewImages : undefined,
    },
    {
      path: "/tech-stack",
      priority: 0.8,
      changeFrequency: "monthly",
    },
    {
      path: "/contact",
      priority: 0.8,
      changeFrequency: "monthly",
    },
    {
      path: "/gallery",
      priority: 0.75,
      changeFrequency: "monthly",
      images: galleryImages.length > 0 ? galleryImages : undefined,
    },
    {
      path: "/guestbook",
      priority: 0.7,
      changeFrequency: "weekly",
    },
    {
      path: "/links",
      priority: 0.85,
      changeFrequency: "monthly",
      images: profileImages.length > 0 ? profileImages : undefined,
    },
  ];

  const publicPageUrls: MetadataRoute.Sitemap = standardPages
    .filter((page) => {
      const override = pageSeoMap.get(page.path);
      if (override && override.robots_index === false) {
        return false;
      }
      return true;
    })
    .map((page) => {
      const override = pageSeoMap.get(page.path);
      const lastModDate = override?.updated_at
        ? new Date(override.updated_at)
        : seoSettings?.updated_at
        ? new Date(seoSettings.updated_at)
        : undefined;

      const pageCanonical = override?.canonical_url || `${baseUrl}${page.path === "/" ? "/" : page.path}`;

      return {
        url: pageCanonical,
        lastModified: lastModDate,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        images: page.images,
      };
    });

  const projectUrls: MetadataRoute.Sitemap = (projects || [])
    .filter((project) => project.no_index !== true)
    .map((project) => {
      const lastModDate = project.updated_at
        ? new Date(project.updated_at)
        : undefined;

      const projectCanonical =
        project.canonical_url || `${baseUrl}/projects/${project.slug}`;

      const projectImgs = Array.from(
        new Set(
          [project.preview_image, project.og_image]
            .map((url) => toAbsoluteUrl(url, baseUrl))
            .filter((url): url is string => Boolean(url))
        )
      );

      return {
        url: projectCanonical,
        lastModified: lastModDate,
        changeFrequency: "monthly",
        priority: project.featured ? 0.85 : 0.75,
        images: projectImgs.length > 0 ? projectImgs : undefined,
      };
    });

  return [...publicPageUrls, ...projectUrls];
}
