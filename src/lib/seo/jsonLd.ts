import { DbSeoSettingsRow } from "@/lib/db/seo";

/**
 * Escapes HTML opening characters to prevent XSS injection inside <script type="application/ld+json">
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function collectValidSocials(
  profiles: string[] | undefined,
  baseUrl: string
): string[] {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  let baseHostname = "";
  if (cleanBase) {
    try {
      baseHostname = new URL(cleanBase).hostname.toLowerCase();
    } catch {
      // Ignore parse failure on base URL
    }
  }

  return Array.from(new Set(profiles || []))
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((url): url is string => {
      if (!url) return false;
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return false;
        }
        const host = parsed.hostname.toLowerCase();
        if (baseHostname && host === baseHostname) {
          return false;
        }
        return true;
      } catch {
        return false;
      }
    });
}

function buildProfileImageObjects(
  seo: DbSeoSettingsRow,
  cleanBase: string
) {
  const urls = Array.from(
    new Set(
      [
        seo.profile_image_url,
        seo.profile_image_variants?.square_1x1,
        seo.profile_image_variants?.photo_4x3,
        seo.profile_image_variants?.landscape_16x9,
      ].filter((u): u is string => Boolean(u && u.trim()))
    )
  );

  if (urls.length === 0) return undefined;

  const caption = seo.profile_image_caption || seo.profile_image_alt || undefined;
  const description = seo.profile_image_alt || undefined;
  const name = seo.profile_image_title || seo.primary_name || undefined;
  const owner = seo.primary_name || "Md Rohan Mia";
  const year = new Date().getFullYear();
  const licenseFields = {
    creditText: owner,
    copyrightNotice: `© ${year} ${owner}. All rights reserved.`,
    ...(cleanBase
      ? {
          license: `${cleanBase}/links`,
          acquireLicensePage: `${cleanBase}/contact`,
        }
      : {}),
  };

  if (urls.length === 1) {
    return {
      "@type": "ImageObject",
      ...(cleanBase ? { "@id": `${cleanBase}#profile-image` } : {}),
      url: urls[0],
      contentUrl: urls[0],
      name,
      caption,
      description,
      representativeOfPage: true,
      ...(cleanBase
        ? {
            author: { "@id": `${cleanBase}#person` },
            creator: { "@id": `${cleanBase}#person` },
            about: { "@id": `${cleanBase}#person` },
          }
        : {}),
      ...licenseFields,
    };
  }

  return urls.map((url, idx) => ({
    "@type": "ImageObject",
    ...(cleanBase && idx === 0 ? { "@id": `${cleanBase}#profile-image` } : {}),
    url,
    contentUrl: url,
    name,
    caption,
    description,
    ...(idx === 0 ? { representativeOfPage: true } : {}),
    ...(cleanBase
      ? {
          author: { "@id": `${cleanBase}#person` },
          creator: { "@id": `${cleanBase}#person` },
          about: { "@id": `${cleanBase}#person` },
        }
      : {}),
    ...licenseFields,
  }));
}

export interface PersonEnrichmentOptions {
  extraSkills?: string[];
  extraSocials?: string[];
  contactEmail?: string;
}

export function generatePersonJsonLd(
  seo: DbSeoSettingsRow,
  baseUrl: string,
  options?: PersonEnrichmentOptions
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const validSocials = collectValidSocials(
    [...(seo.social_profiles || []), ...(options?.extraSocials || [])],
    cleanBase
  );

  const mergedSkills = Array.from(
    new Set([...(seo.skills || []), ...(options?.extraSkills || [])])
  ).filter(Boolean);

  const primaryTitle = seo.professional_title?.trim() || undefined;
  const locationParts = [seo.location_locality, seo.location_country]
    .filter(Boolean)
    .join(", ");
  const disambiguation = seo.primary_name
    ? `${seo.primary_name}${seo.nickname ? ` (${seo.nickname})` : ""}${
        primaryTitle ? `, ${primaryTitle}` : ""
      }${locationParts ? ` based in ${locationParts}` : ""}.`
    : undefined;

  const cleanEmail = options?.contactEmail
    ? options.contactEmail.replace(/^mailto:/i, "").trim()
    : "";

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}#person`,
          url: cleanBase,
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `${cleanBase}/`,
          },
        }
      : {}),
    name: seo.primary_name || undefined,
    alternateName: seo.alternate_names?.length ? seo.alternate_names : undefined,
    additionalName: seo.nickname || undefined,
    image: buildProfileImageObjects(seo, cleanBase),
    jobTitle: primaryTitle,
    disambiguatingDescription: disambiguation,
    hasOccupation: primaryTitle
      ? {
          "@type": "Occupation",
          name: primaryTitle,
          occupationLocation: seo.location_country
            ? {
                "@type": "Country",
                name: seo.location_country,
              }
            : undefined,
          skills: mergedSkills.length ? mergedSkills.join(", ") : undefined,
        }
      : undefined,
    description:
      seo.detailed_bio || seo.short_bio || seo.default_meta_description || undefined,
    ...(cleanEmail ? { email: `mailto:${cleanEmail}` } : {}),
    nationality: seo.location_country
      ? {
          "@type": "Country",
          name: seo.location_country,
        }
      : undefined,
    address:
      seo.location_locality || seo.location_country
        ? {
            "@type": "PostalAddress",
            addressLocality: seo.location_locality || undefined,
            addressCountry: seo.location_country || undefined,
          }
        : undefined,
    homeLocation:
      seo.location_locality || seo.location_country
        ? {
            "@type": "Place",
            name: locationParts,
            address: {
              "@type": "PostalAddress",
              addressLocality: seo.location_locality || undefined,
              addressCountry: seo.location_country || undefined,
            },
          }
        : undefined,
    knowsAbout: mergedSkills.length ? mergedSkills : undefined,
    sameAs: validSocials.length > 0 ? validSocials : undefined,
  };
}

export function generateWebSiteJsonLd(seo: DbSeoSettingsRow, baseUrl: string) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    ...(cleanBase ? { "@id": `${cleanBase}#website`, url: `${cleanBase}/` } : {}),
    name: seo.primary_name || "Md Rohan Mia",
    alternateName: seo.alternate_names?.length
      ? seo.alternate_names.slice(0, 4)
      : ["Rohan Mia", "Rohan Bhau"],
    description: seo.default_meta_description || undefined,
    author: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    publisher: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    about: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    inLanguage: "en-US",
  };
}

export function generateFaqJsonLd(
  seo: DbSeoSettingsRow,
  projects: Array<{ title: string; slug: string; tagline?: string | null; featured?: boolean }>,
  skills: string[],
  baseUrl: string,
  contactEmail?: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const name = seo.primary_name || "Md Rohan Mia";
  const aliases = Array.isArray(seo.alternate_names) ? seo.alternate_names : [];
  const role = seo.professional_title || "Full Stack Software Engineer";
  const location = [seo.location_locality, seo.location_country]
    .filter(Boolean)
    .join(", ");

  const topProjects = projects
    .filter((p) => p.title)
    .slice(0, 4);
  const topSkills = Array.from(new Set([...(seo.skills || []), ...skills]))
    .filter(Boolean)
    .slice(0, 14);
  const socials = collectValidSocials(seo.social_profiles, cleanBase);
  const cleanEmail = contactEmail ? contactEmail.replace(/^mailto:/i, "").trim() : "";

  const qaItems: Array<{ q: string; a: string }> = [
    {
      q: `Who is ${name}?`,
      a:
        seo.detailed_bio?.trim() ||
        `${name}${aliases.length > 0 ? ` (also known as ${aliases.slice(0, 3).join(", ")})` : ""} is a ${role} based in ${location || "Dhaka, Bangladesh"}. ${seo.short_bio || ""}`.trim(),
    },
    {
      q: `Who is Rohan Bhau?`,
      a: `Rohan Bhau (rohan-bhau) is the online alias and developer handle of ${name}, a ${role} from ${location || "Dhaka, Bangladesh"} specializing in Next.js, React, TypeScript, Node.js, PostgreSQL, and MongoDB.`,
    },
    {
      q: `Where is ${name} based?`,
      a: `${name} is based in Tejgaon, ${location || "Dhaka, Bangladesh"}, building full-stack web applications and collaborating remotely with clients and engineering teams worldwide.`,
    },
    {
      q: `What technologies does ${name} work with?`,
      a: topSkills.length > 0
        ? `${name} specializes in full-stack JavaScript and TypeScript engineering, including ${topSkills.join(", ")}.`
        : seo.short_bio || `${name} is a ${role}.`,
    },
    ...(topProjects.length > 0
      ? [
          {
            q: `What are ${name}'s featured software projects?`,
            a: `Featured full-stack projects built by ${name} include ${topProjects
              .map((p) => `${p.title}${p.tagline ? ` (${p.tagline})` : ""}`)
              .join("; ")}. Full case studies are available at ${cleanBase}/projects.`,
          },
        ]
      : []),
    {
      q: `How can I contact ${name} or verify his official profiles?`,
      a: `You can reach ${name} or schedule a call at ${cleanBase}/contact${
        cleanEmail ? ` or email ${cleanEmail}` : ""
      }.${
        socials.length > 0
          ? ` Official profiles include ${socials.slice(0, 5).join(", ")}, and more at ${cleanBase}/links.`
          : ""
      }`,
    },
  ];

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(cleanBase ? { "@id": `${cleanBase}#faq` } : {}),
    mainEntity: qaItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function generateBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => {
      const normalized = item.path === "/" ? "" : item.path.startsWith("/") ? item.path : `/${item.path}`;
      return {
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        item: cleanBase ? `${cleanBase}${normalized || "/"}` : item.path,
      };
    }),
  };
}

export function generateProfilePageJsonLd(
  seo: DbSeoSettingsRow,
  baseUrl: string,
  dateModified?: string,
  pageImages: string[] = []
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const validSocials = collectValidSocials(seo.social_profiles, cleanBase);

  const allImages = Array.from(
    new Set([
      ...(seo.profile_image_url ? [seo.profile_image_url] : []),
      ...(seo.profile_image_variants?.square_1x1 ? [seo.profile_image_variants.square_1x1] : []),
      ...(seo.profile_image_variants?.photo_4x3 ? [seo.profile_image_variants.photo_4x3] : []),
      ...(seo.profile_image_variants?.landscape_16x9 ? [seo.profile_image_variants.landscape_16x9] : []),
      ...pageImages,
    ])
  ).filter(Boolean);

  const primaryTitle = seo.professional_title?.trim() || undefined;
  const locationParts = [seo.location_locality, seo.location_country]
    .filter(Boolean)
    .join(", ");
  const disambiguation = seo.primary_name
    ? `${seo.primary_name}${seo.nickname ? ` (${seo.nickname})` : ""}${
        primaryTitle ? `, ${primaryTitle}` : ""
      }${locationParts ? ` based in ${locationParts}` : ""}.`
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}/about#profilepage`,
          url: `${cleanBase}/about`,
        }
      : {}),
    name: seo.primary_name
      ? `About ${seo.primary_name}${seo.nickname ? ` (${seo.nickname})` : ""}`
      : undefined,
    description: seo.detailed_bio || seo.short_bio || undefined,
    dateModified: dateModified || seo.updated_at || undefined,
    mainEntity: {
      "@type": "Person",
      ...(cleanBase ? { "@id": `${cleanBase}#person`, url: cleanBase } : {}),
      name: seo.primary_name || undefined,
      alternateName: seo.alternate_names?.length ? seo.alternate_names : undefined,
      jobTitle: primaryTitle,
      disambiguatingDescription: disambiguation,
      description: seo.detailed_bio || seo.short_bio || undefined,
      image: seo.profile_image_url || undefined,
      sameAs: validSocials.length > 0 ? validSocials : undefined,
    },
    primaryImageOfPage:
      cleanBase && seo.profile_image_url
        ? {
            "@id": `${cleanBase}#profile-image`,
          }
        : undefined,
    image: allImages.length > 0 ? allImages : undefined,
  };
}

export function generateImageGalleryJsonLd(
  photos: Array<{ src: string; title: string; category?: string; caption?: string }>,
  baseUrl: string,
  authorName?: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const galleryUrl = cleanBase ? `${cleanBase}/gallery` : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    ...(galleryUrl ? { "@id": `${galleryUrl}#gallery`, url: galleryUrl } : {}),
    name: authorName ? `Visual Archive & Photos — ${authorName}` : "Visual Archive & Photos",
    description: authorName
      ? `Curated visual chronicle of personal photos, milestones, travels, and workspaces by ${authorName}.`
      : "Curated visual chronicle of personal photos, milestones, travels, and workspaces.",
    author: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    about: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    image: photos.map((photo, index) => {
      const fullSrc = photo.src.startsWith("http")
        ? photo.src
        : cleanBase
        ? `${cleanBase}${photo.src}`
        : photo.src;

      const owner = authorName || "Md Rohan Mia";
      const year = new Date().getFullYear();

      return {
        "@type": "ImageObject",
        position: index + 1,
        contentUrl: fullSrc,
        url: fullSrc,
        name: authorName ? `${photo.title} — ${authorName}` : photo.title,
        caption: photo.caption || `${photo.title}${authorName ? ` — ${authorName}` : ""}`,
        description:
          photo.caption ||
          `${photo.title} (${photo.category || "Moment"})${authorName ? ` by ${authorName}` : ""}`,
        creditText: owner,
        copyrightNotice: `© ${year} ${owner}. All rights reserved.`,
        ...(cleanBase
          ? {
              license: `${cleanBase}/links`,
              acquireLicensePage: `${cleanBase}/contact`,
              author: { "@id": `${cleanBase}#person` },
              creator: { "@id": `${cleanBase}#person` },
              about: { "@id": `${cleanBase}#person` },
            }
          : {}),
      };
    }),
  };
}

export function generateProjectJsonLd(
  project: {
    slug: string;
    title: string;
    tagline?: string | null;
    overview?: string | null;
    preview_image?: string | null;
    live_url?: string | null;
    github_url?: string | null;
    tech_stack?: string[] | null;
    created_at?: string;
    updated_at?: string;
  },
  seo: DbSeoSettingsRow,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const projectUrl = cleanBase ? `${cleanBase}/projects/${project.slug}` : undefined;
  const imgUrl = project.preview_image || seo.profile_image_url || undefined;

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    ...(projectUrl ? { "@id": `${projectUrl}#software`, url: projectUrl } : {}),
    name: project.title,
    headline: project.tagline || project.title,
    description: project.overview || project.tagline || project.title,
    applicationCategory: "WebApplication",
    operatingSystem: "Web Browser",
    ...(project.live_url ? { sameAs: [project.live_url] } : {}),
    ...(project.github_url ? { codeRepository: project.github_url } : {}),
    image: imgUrl
      ? {
          "@type": "ImageObject",
          url: imgUrl,
          contentUrl: imgUrl,
          name: `${project.title} — Built by ${seo.primary_name || "Md Rohan Mia"}`,
          caption: project.tagline || project.title,
          creditText: seo.primary_name || "Md Rohan Mia",
          copyrightNotice: `© ${new Date().getFullYear()} ${seo.primary_name || "Md Rohan Mia"}. All rights reserved.`,
          ...(cleanBase
            ? {
                license: `${cleanBase}/links`,
                acquireLicensePage: `${cleanBase}/contact`,
                author: { "@id": `${cleanBase}#person` },
                creator: { "@id": `${cleanBase}#person` },
              }
            : {}),
        }
      : undefined,
    author: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    creator: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    publisher: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    keywords: project.tech_stack?.join(", ") || undefined,
    datePublished: project.created_at,
    dateModified: project.updated_at,
  };
}

export function generateProjectsCollectionJsonLd(
  projects: Array<{ slug: string; title: string; tagline?: string | null }>,
  seo: DbSeoSettingsRow,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}/projects#collection`,
          url: `${cleanBase}/projects`,
        }
      : {}),
    name: seo.primary_name
      ? `Engineering Projects & Case Studies by ${seo.primary_name}`
      : undefined,
    description: seo.short_bio || undefined,
    author: cleanBase ? { "@id": `${cleanBase}#person` } : undefined,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((p, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: p.title,
        ...(cleanBase ? { url: `${cleanBase}/projects/${p.slug}` } : {}),
        description: p.tagline || undefined,
      })),
    },
  };
}

export function generateTechStackJsonLd(
  categories: Array<{
    title: string;
    items?: Array<{ name: string; description?: string; docs_url?: string }>;
  }>,
  seo: DbSeoSettingsRow,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const allItems = categories.flatMap((c) => c.items || []);

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}/tech-stack#stack`,
          url: `${cleanBase}/tech-stack`,
        }
      : {}),
    name: `${seo.primary_name || "Md Rohan Mia"} — Technical Stack & Engineering Skills`,
    description: seo.short_bio || undefined,
    numberOfItems: allItems.length,
    itemListElement: allItems.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      description: item.description || undefined,
      ...(item.docs_url ? { url: item.docs_url } : {}),
    })),
  };
}

export function generateLinksPageJsonLd(
  links: Array<{ title: string; href: string; active?: boolean }>,
  seo: DbSeoSettingsRow,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const externalUrls = collectValidSocials(
    [
      ...(seo.social_profiles || []),
      ...links.filter((l) => l.active !== false && l.href?.startsWith("http")).map((l) => l.href),
    ],
    cleanBase
  );

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}/links#links`,
          url: `${cleanBase}/links`,
        }
      : {}),
    name: `Verified Links & Official Profiles — ${seo.primary_name || "Md Rohan Mia"}`,
    mainEntity: {
      "@type": "Person",
      ...(cleanBase ? { "@id": `${cleanBase}#person`, url: cleanBase } : {}),
      name: seo.primary_name || undefined,
      alternateName: seo.alternate_names?.length ? seo.alternate_names : undefined,
      sameAs: externalUrls.length > 0 ? externalUrls : undefined,
    },
  };
}

export function generateContactPageJsonLd(
  seo: DbSeoSettingsRow,
  contactEmail: string,
  baseUrl: string
) {
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";
  const cleanEmail = contactEmail.replace(/^mailto:/i, "").trim();

  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    ...(cleanBase
      ? {
          "@id": `${cleanBase}/contact#contact`,
          url: `${cleanBase}/contact`,
        }
      : {}),
    name: `Contact ${seo.primary_name || "Md Rohan Mia"}`,
    description: `Contact ${seo.primary_name || "Md Rohan Mia"} for full-stack software engineering projects, consulting, or collaborations.`,
    mainEntity: {
      "@type": "Person",
      ...(cleanBase ? { "@id": `${cleanBase}#person`, url: cleanBase } : {}),
      name: seo.primary_name || undefined,
      ...(cleanEmail ? { email: `mailto:${cleanEmail}` } : {}),
    },
  };
}
