import React from 'react';
import { Outfit, Geist_Mono, Newsreader, Instrument_Serif } from "next/font/google";
import "./globals.css";
import Providers from "@/components/shared/Providers";
import Background from "@/components/shared/Background";
import Preloader from "@/components/shared/Preloader";
import { Toaster } from "sonner";
import { cookies } from "next/headers";
import { AccentColor } from "@/types/theme";
import { auth } from "@/auth";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

import { buildDynamicMetadata, getBaseSiteUrl } from "@/lib/seo/metadata";
import {
  getCachedPublicLinks,
  getCachedSeoSettings,
  getCachedSiteSettings,
  getCachedTechStack,
} from "@/lib/publicData";
import {
  generatePersonJsonLd,
  generateWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonLd";

export async function generateMetadata() {
  return await buildDynamicMetadata({ path: "/" });
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const cookieAccent = cookieStore.get('rohan_portfolio_accent')?.value as AccentColor;
  const initialAccent: AccentColor = 
    (cookieAccent && ['cyan', 'violet', 'emerald', 'rose', 'amber', 'mono'].includes(cookieAccent))
      ? cookieAccent
      : 'cyan';

  const [session, seoSettings, techStack, publicLinks, siteSettings] = await Promise.all([
    auth().catch(() => null),
    getCachedSeoSettings().catch(() => null),
    getCachedTechStack().catch(() => []),
    getCachedPublicLinks().catch(() => []),
    getCachedSiteSettings().catch(() => null),
  ]);

  const baseUrl = getBaseSiteUrl(seoSettings?.canonical_base_url);
  const googleTagId = seoSettings?.google_tag_id;

  const extraSkills = techStack.flatMap((cat) => (cat.items || []).map((item) => item.name));
  const extraSocials = publicLinks
    .filter((l) => l.active && l.href?.startsWith("http"))
    .map((l) => l.href);

  const personJsonLd = seoSettings
    ? generatePersonJsonLd(seoSettings, baseUrl, {
        extraSkills,
        extraSocials,
        contactEmail: siteSettings?.contact_email,
      })
    : null;
  const webSiteJsonLd = seoSettings
    ? generateWebSiteJsonLd(seoSettings, baseUrl)
    : null;

  return (
    <html lang="en" className="dark" data-accent={initialAccent} suppressHydrationWarning>
      <body
        className={`${outfit.variable} ${geistMono.variable} ${newsreader.variable} ${instrumentSerif.variable} font-sans antialiased`}
      >
        {googleTagId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`}
            />
            <script
              id="google-tag"
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${googleTagId}');`,
              }}
            />
          </>
        )}
        {personJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: serializeJsonLd(personJsonLd),
            }}
          />
        )}
        {webSiteJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: serializeJsonLd(webSiteJsonLd),
            }}
          />
        )}

        <Providers initialAccent={initialAccent} session={session}>
          <Preloader />
          <Background />
          <Toaster theme="dark" richColors position="top-right" />
          {children}
        </Providers>
      </body>
    </html>
  );
}
