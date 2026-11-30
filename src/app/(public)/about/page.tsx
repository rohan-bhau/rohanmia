import React from 'react';
import { getAboutData } from '@/actions/adminAbout';
import { getPublicLinks } from '@/actions/adminLinks';
import AboutClient from './AboutClient';

import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import { getCachedSeoSettings } from '@/lib/publicData';
import {
  generateBreadcrumbJsonLd,
  generateProfilePageJsonLd,
  serializeJsonLd,
} from '@/lib/seo/jsonLd';

export const revalidate = 60;

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/about" });
}

export default async function AboutPage() {
  const [content, { socialMap }, seoSettings] = await Promise.all([
    getAboutData(),
    getPublicLinks(),
    getCachedSeoSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const carouselImageUrls = (content?.carousel_items || [])
    .map((item: any) =>
      item?.image
        ? item.image.startsWith("http")
          ? item.image
          : `${baseUrl}${item.image}`
        : null
    )
    .filter((url): url is string => Boolean(url));

  const profilePageJsonLd = seoSettings
    ? generateProfilePageJsonLd(
        seoSettings,
        baseUrl,
        content?.updated_at,
        carouselImageUrls
      )
    : null;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
    ],
    baseUrl
  );

  return (
    <>
      {profilePageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(profilePageJsonLd),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <AboutClient content={content} socialMap={socialMap} />
    </>
  );
}
