import { buildDynamicMetadata, getBaseSiteUrl } from '@/lib/seo/metadata';
import { getCachedSeoSettings } from '@/lib/publicData';
import { generateBreadcrumbJsonLd, serializeJsonLd } from '@/lib/seo/jsonLd';
import GuestbookClient from './GuestbookClient';
import { getGuestbookData, getOAuthStatus } from '@/lib/guestbook';

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/guestbook" });
}

export default async function GuestbookPage() {
  // Load entries on the server so they are already in the HTML on first paint
  const [data, seoSettings] = await Promise.all([
    getGuestbookData().catch((error) => {
      console.error('Guestbook SSR load error:', (error as Error).message);
      return { entries: [], oauthConfigured: getOAuthStatus() };
    }),
    getCachedSeoSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Guestbook", path: "/guestbook" },
    ],
    baseUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <GuestbookClient
        initialEntries={data.entries}
        initialOauthConfigured={data.oauthConfigured}
      />
    </>
  );
}
