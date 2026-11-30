import { getGalleryImages } from "@/actions/adminGallery";
import GalleryClient from "@/components/gallery/GalleryClient";

import { buildDynamicMetadata, getBaseSiteUrl } from "@/lib/seo/metadata";
import { getCachedSeoSettings } from "@/lib/publicData";
import {
  generateBreadcrumbJsonLd,
  generateImageGalleryJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonLd";

export const revalidate = 60;

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/gallery" });
}

export default async function GalleryPage() {
  const [images, seoSettings] = await Promise.all([
    getGalleryImages(),
    getCachedSeoSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const galleryJsonLd = generateImageGalleryJsonLd(
    images || [],
    baseUrl,
    seoSettings?.primary_name
  );
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Gallery", path: "/gallery" },
    ],
    baseUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(galleryJsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <GalleryClient initialImages={images || []} />
    </>
  );
}
