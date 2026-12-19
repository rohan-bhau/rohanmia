import React from 'react';
import { Outfit, Geist_Mono, Newsreader, Instrument_Serif } from "next/font/google";
import "./globals.css";
import Providers from "@/components/shared/Providers";
import Background from "@/components/shared/Background";
import Preloader from "@/components/shared/Preloader";
import { Toaster } from "sonner";
import { AccentColor } from "@/types/theme";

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
  const initialAccent: AccentColor = 'cyan';

  const [seoSettings, techStack, publicLinks, siteSettings] = await Promise.all([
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
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="darkreader-lock" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k='rohan_portfolio_accent',v=localStorage.getItem(k);if(!v){var m=document.cookie.match(/(?:^|; )rohan_portfolio_accent=([^;]+)/);v=m&&m[1];}if(v&&['cyan','violet','emerald','rose','amber','mono'].indexOf(v)!==-1){document.documentElement.setAttribute('data-accent',v);}}catch(e){}})();`,
          }}
        />
      </head>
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

        <Providers initialAccent={initialAccent}>
          <Preloader />
          <Background />
          <Toaster theme="dark" richColors position="top-right" />
          {children}
        </Providers>
      </body>
    </html>
  );
}
