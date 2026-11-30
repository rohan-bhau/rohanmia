import React from 'react';
import Hero from '@/components/home/Hero';
import BentoGrid from '@/components/home/BentoGrid';
import FeaturedCaseStudies from '@/components/home/FeaturedCaseStudies';
import PinnedSocials from '@/components/layout/PinnedSocials';
import { getHeroData } from '@/actions/adminHero';
import { getBentoData } from '@/actions/adminBento';
import { getFeaturedProjects } from '@/actions/adminProjects';
import { getPublicLinks } from '@/actions/adminLinks';

import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import {
  getCachedSeoSettings,
  getCachedSiteSettings,
  getCachedTechStack,
} from '@/lib/publicData';
import { generateFaqJsonLd, serializeJsonLd } from '@/lib/seo/jsonLd';

export const revalidate = 60; // 0ms instantaneous visitor load with background revalidation

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/" });
}

export default async function Home() {
  const [
    { socialMap },
    heroData,
    bentoData,
    featuredProjects,
    seoSettings,
    techStack,
    siteSettings,
  ] = await Promise.all([
    getPublicLinks(),
    getHeroData(),
    getBentoData(),
    getFeaturedProjects(),
    getCachedSeoSettings().catch(() => null),
    getCachedTechStack().catch(() => []),
    getCachedSiteSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const stackSkills = techStack.flatMap((cat) => (cat.items || []).map((item) => item.name));
  const faqJsonLd = seoSettings
    ? generateFaqJsonLd(
        seoSettings,
        featuredProjects,
        stackSkills,
        baseUrl,
        siteSettings?.contact_email
      )
    : null;

  return (
    <div className="flex flex-col gap-8 pb-12 relative">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(faqJsonLd),
          }}
        />
      )}
      {/* Pinned Left Floating Social Bar for Homepage */}
      <PinnedSocials socialMap={socialMap} />

      <Hero
        initialData={heroData}
        isAdmin={false}
        profileImageAlt={seoSettings?.profile_image_alt}
      />
      <BentoGrid initialData={bentoData} isAdmin={false} />
      <FeaturedCaseStudies initialProjects={featuredProjects} isAdmin={false} />
    </div>
  );
}
