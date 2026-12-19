import React from 'react';
import { getPublicLinks } from '@/actions/adminLinks';
import { getHeroData } from '@/actions/adminHero';
import LinksClient from './LinksClient';

import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import { getCachedSeoSettings, getCachedSiteSettings } from '@/lib/publicData';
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
    getCachedSiteSettings().catch(() => null),
    getCachedSeoSettings().catch(() => null),
  ]);

  const primaryName =
    seoSettings?.primary_name ||
    (heroData?.name ? `${heroData.name} ${heroData.surname || ''}`.trim() : '');
  const avatarUrl = seoSettings?.profile_image_url || heroData?.profile_image || '';
  const location = [seoSettings?.location_locality, seoSettings?.location_country].filter(Boolean).join(", ");
  const rawLinksRoles = settings?.social_links?.links_profile_roles;
  const roles = Array.isArray(rawLinksRoles)
    ? rawLinksRoles.filter((r): r is string => typeof r === 'string' && Boolean(r.trim()))
    : [];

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
