import React from 'react';
import { getSettings } from '@/actions/adminSettings';
import { getPublicLinks } from '@/actions/adminLinks';
import ContactClientView from './ContactClientView';

import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import { getCachedSeoSettings } from '@/lib/publicData';
import {
  generateBreadcrumbJsonLd,
  generateContactPageJsonLd,
  serializeJsonLd,
} from '@/lib/seo/jsonLd';

export const revalidate = 60;

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/contact" });
}

export default async function ContactPage() {
  const [settings, { socialMap }, seoSettings] = await Promise.all([
    getSettings(),
    getPublicLinks(),
    getCachedSeoSettings().catch(() => null),
  ]);

  const contactEmail = settings?.contact_email || socialMap?.email || '';
  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const contactJsonLd = seoSettings
    ? generateContactPageJsonLd(seoSettings, contactEmail, baseUrl)
    : null;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ],
    baseUrl
  );

  return (
    <>
      {contactJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(contactJsonLd),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <ContactClientView
        contactEmail={contactEmail}
        socialMap={socialMap || {}}
      />
    </>
  );
}
