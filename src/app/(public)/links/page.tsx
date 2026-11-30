import React from 'react';
import { getPublicLinks } from '@/actions/adminLinks';
import { getHeroData } from '@/actions/adminHero';
import { getSettings } from '@/actions/adminSettings';
import LinksClient from './LinksClient';

import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import { getCachedSeoSettings } from '@/lib/publicData';
import {
  generateBreadcrumbJsonLd,
  generateLinksPageJsonLd,
  serializeJsonLd,
} from '@/lib/seo/jsonLd';

export const revalidate = 60;

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/links" });
}

export default async function LinksPage() {
  const [{ links, socialMap }, heroData, settings, seoSettings] = await Promise.all([
    getPublicLinks(),
    getHeroData(),
    getSettings(),
    getCachedSeoSettings().catch(() => null),
  ]);

  const primaryName =
    seoSettings?.primary_name ||
    (heroData?.name ? `${heroData.name} ${heroData.surname || ''}`.trim() : '');
  const avatarUrl = seoSettings?.profile_image_url || heroData?.profile_image || '';
  const location = [seoSettings?.location_locality, seoSettings?.location_country].filter(Boolean).join(", ");
  const roles = [
    seoSettings?.professional_title,
    ...(heroData?.rotating_roles || []),
  ].filter((r): r is string => Boolean(r?.trim()));

  const profileData = {
    name: primaryName,
    roles: roles.length > 0 ? roles : undefined,
    avatar: avatarUrl,
    location: location || undefined,
    email: socialMap?.email || settings?.contact_email || ''
  };

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const linksJsonLd = seoSettings
    ? generateLinksPageJsonLd(links, seoSettings, baseUrl)
    : null;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Links", path: "/links" },
    ],
    baseUrl
  );

  return (
    <>
      {linksJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(linksJsonLd),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <LinksClient links={links} profileData={profileData} />
    </>
  );
}
