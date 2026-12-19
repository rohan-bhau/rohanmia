"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { cloudinaryImageLoader } from "@/lib/cloudinaryLoader";
import {
  Check,
  Copy,
  ArrowUpRight,
  Maximize2,
  X,
  Globe,
  Briefcase,
  Users,
  Layout,
  Server,
  Database,
  Cloud,
} from "lucide-react";
import { FaGithub } from "react-icons/fa6";
import { useThemeAccent } from "@/components/theme/ThemeProvider";
import type { CaseStudy } from "@/data/projects";
import {
  getIconForTech,
  resolveReadableIconColor,
} from "@/components/ui/TechBadge";

interface CaseStudyClientProps {
  project: CaseStudy;
  prevProject: CaseStudy | null;
  nextProject: CaseStudy | null;
  techIconMap?: Record<string, { iconSlug?: string; brandColor?: string }>;
}

function getLayerIcon(layerName: string) {
  const lower = (layerName || "").toLowerCase();
  if (
    lower.includes("front") ||
    lower.includes("client") ||
    lower.includes("ui") ||
    lower.includes("present") ||
    lower.includes("product")
  ) {
    return Layout;
  }
  if (
    lower.includes("data") ||
    lower.includes("db") ||
    lower.includes("persist") ||
    lower.includes("storage")
  ) {
    return Database;
  }
  if (
    lower.includes("infra") ||
    lower.includes("cloud") ||
    lower.includes("deploy") ||
    lower.includes("edge") ||
    lower.includes("cdn") ||
    lower.includes("devops")
  ) {
    return Cloud;
  }
  return Server;
}

export default function CaseStudyClient({
  project,
  nextProject,
  techIconMap = {},
}: CaseStudyClientProps) {
  const { currentTheme } = useThemeAccent();
  const resolveTechIcon = (techName: string) => {
    const dbMeta = techIconMap[techName.toLowerCase().trim()];
    const iconData = getIconForTech(techName, dbMeta?.iconSlug);
    return {
      Icon: iconData.icon,
      color: resolveReadableIconColor(dbMeta?.brandColor, iconData.color),
    };
  };
  const [copied, setCopied] = useState(false);
  const [nextBtnHovered, setNextBtnHovered] = useState(false);
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);

  // Angled dual-image auto-switch & drag/swipe state
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const dragStartX = useRef<number | null>(null);

  // Reacts live to the site ColorSwitcher so background & accents shift together
  const accent = currentTheme.primary;
  const hasSecondaryImage = Boolean(
    project.hoverImage && project.hoverImage !== project.previewImage,
  );
  const displayLiveHost = project.liveUrl
    ?.replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  const clientRepo = project.clientUrl || project.githubUrl || "";
  const serverRepo = project.serverUrl || "";
  const hasSeparateRepos = Boolean(
    clientRepo && serverRepo && clientRepo !== serverRepo,
  );

  const copyUrl = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomedSrc(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!hasSecondaryImage || isPaused || isDragging || zoomedSrc) return;

    const interval = setInterval(() => {
      setActiveImageIndex((prev) => (prev === 0 ? 1 : 0));
    }, 2800);

    return () => clearInterval(interval);
  }, [hasSecondaryImage, isPaused, isDragging, zoomedSrc]);

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (!hasSecondaryImage) return;
    const clientX =
      "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    dragStartX.current = clientX;
    setIsDragging(true);
    setDragOffset(0);
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || dragStartX.current === null) return;
    const clientX =
      "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const diff = clientX - dragStartX.current;
    setDragOffset(Math.max(-130, Math.min(130, diff)));
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    if (Math.abs(dragOffset) > 40) {
      setActiveImageIndex((prev) => (prev === 0 ? 1 : 0));
    }
    setIsDragging(false);
    setDragOffset(0);
    dragStartX.current = null;
  };

  const validFeatures = (project.keyFeatures || []).filter(
    (f) => f?.title?.trim() || f?.description?.trim(),
  );
  const validChallenges = (project.challenges || []).filter(
    (c) =>
      c?.title?.trim() ||
      c?.description?.trim() ||
      c?.resolution?.trim(),
  );
  const hasWhySection = Boolean(
    project.whyIBuiltThis?.trim() ||
      project.overview?.trim() ||
      project.problem?.trim(),
  );
  const hasFeaturesSection = validFeatures.length > 0;
  const hasHowItWorksSection = Boolean(
    project.solution?.trim() ||
      (project.systemBreakdown || []).length > 0 ||
      (project.technicalDecisions || []).length > 0,
  );
  const hasChallengesSection = validChallenges.length > 0;
  const hasOutcomesSection = Boolean(
    (project.metrics || []).length > 0 ||
      (project.whatILearned || []).length > 0,
  );

  let sectionCounter = 0;
  const nextSectionNum = () => String(++sectionCounter).padStart(2, "0");

  const whyNum = hasWhySection ? nextSectionNum() : "";
  const featuresNum = hasFeaturesSection ? nextSectionNum() : "";
  const howNum = hasHowItWorksSection ? nextSectionNum() : "";
  const challengesNum = hasChallengesSection ? nextSectionNum() : "";
  const outcomesNum = hasOutcomesSection ? nextSectionNum() : "";

  const activeImageSrc =
    activeImageIndex === 1 && project.hoverImage
      ? project.hoverImage
      : project.previewImage;

  return (
    <article
      className="pt-28 md:pt-36 pb-16 min-h-screen relative overflow-x-clip"
      style={{ backgroundColor: "#05070c" }}
    >
      {/* ================================================================ */}
      {/* THEME-REACTIVE CINEMATIC STUDIO BACKGROUND                       */}
      {/* Shifts smoothly across all layers when the site color changes    */}
      {/* ================================================================ */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Layer 1: Deep Space Ink Base + Theme Vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-all duration-1000 ease-out"
          style={{
            background: `radial-gradient(ellipse 130% 75% at 50% -8%, ${accent}24 0%, ${accent}0c 40%, transparent 72%), radial-gradient(ellipse 90% 60% at 85% 105%, ${accent}16 0%, ${accent}07 46%, transparent 70%)`,
          }}
        />

        {/* Layer 2: Soft Top-to-Bottom Theme Ribbon Wash */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[520px] transition-all duration-1000 ease-out"
          style={{
            background: `linear-gradient(180deg, ${accent}1f 0%, ${accent}0a 42%, transparent 100%)`,
          }}
        />

        {/* Layer 3: Asymmetric Organic Atmospheric Pools (Full-Scroll Depth) */}
        <div
          aria-hidden="true"
          className="absolute transition-all duration-1000 ease-out"
          style={{
            top: "-6%",
            right: "2%",
            width: "52vw",
            height: "52vw",
            maxWidth: "680px",
            maxHeight: "680px",
            background: `radial-gradient(ellipse at 45% 40%, ${accent}28 0%, ${accent}0d 45%, transparent 74%)`,
            filter: "blur(78px)",
            transform: "rotate(-14deg)",
            borderRadius: "58% 42% 52% 48% / 44% 56% 44% 56%",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute transition-all duration-1000 ease-out"
          style={{
            top: "30%",
            left: "-8%",
            width: "44vw",
            height: "44vw",
            maxWidth: "560px",
            maxHeight: "560px",
            background: `radial-gradient(ellipse at 50% 50%, ${accent}1c 0%, ${accent}08 48%, transparent 74%)`,
            filter: "blur(90px)",
            borderRadius: "46% 54% 42% 58% / 54% 42% 58% 46%",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute transition-all duration-1000 ease-out"
          style={{
            bottom: "8%",
            right: "-6%",
            width: "40vw",
            height: "40vw",
            maxWidth: "520px",
            maxHeight: "520px",
            background: `radial-gradient(ellipse at 50% 50%, ${accent}1d 0%, ${accent}09 52%, transparent 76%)`,
            filter: "blur(92px)",
            borderRadius: "54% 46% 58% 42% / 42% 58% 46% 54%",
          }}
        />

        {/* Layer 4: Subtle Engineering Crosshair Micro-Pattern (Vignette Masked) */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-[0.22]"
          style={{
            maskImage:
              "radial-gradient(ellipse 85% 65% at 50% 22%, rgba(0,0,0,0.9) 15%, rgba(0,0,0,0.35) 55%, transparent 88%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 85% 65% at 50% 22%, rgba(0,0,0,0.9) 15%, rgba(0,0,0,0.35) 55%, transparent 88%)",
          }}
        >
          <defs>
            <pattern
              id="case-study-crosshairs"
              width="52"
              height="52"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M26 23v6M23 26h6"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#case-study-crosshairs)" />
        </svg>

        {/* Layer 5: Desaturated Cinematic Film Grain */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-[0.036]"
          style={{ mixBlendMode: "screen" }}
        >
          <filter id="case-study-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.72"
              numOctaves="4"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#case-study-grain)" />
        </svg>

        {/* Layer 6: Crisp Top Horizon Shimmer */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[82%] max-w-5xl h-px opacity-65 transition-all duration-1000 ease-out"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
          }}
        />
      </div>

      <div className="container mx-auto max-w-5xl px-4 sm:px-6 relative z-10 space-y-14 sm:space-y-16">
        {/* ============================================================== */}
        {/* PART 1: BREADCRUMB + COPY LINK + TITLE + DESCRIPTION + ACTIONS */}
        {/* ============================================================== */}
        <header className="space-y-7">
          {/* Top Row: Breadcrumb (Left) + Copy Link (Right) */}
          <div className="flex items-center justify-between gap-4">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 font-mono text-xs text-neutral-400"
            >
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <span className="text-neutral-600">/</span>
              <Link
                href="/projects"
                className="hover:text-white transition-colors"
              >
                Projects
              </Link>
              <span className="text-neutral-600">/</span>
              <span className="text-neutral-200 font-medium">
                {project.title}
              </span>
            </nav>

            <button
              type="button"
              onClick={copyUrl}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.09] text-xs font-mono text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              {copied ? (
                <Check size={12} className="text-emerald-400" />
              ) : (
                <Copy size={12} />
              )}
              <span>{copied ? "Copied Link" : "Copy Link"}</span>
            </button>
          </div>

          {/* Quiet Meta + Sculptural Title + Grounded Tagline */}
          <div className="space-y-4 pt-1">
            <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-widest text-neutral-400">
              <span style={{ color: accent }}>{project.category}</span>
              {project.year && (
                <>
                  <span className="text-neutral-600">/</span>
                  <span>{project.year}</span>
                </>
              )}
            </div>

            <h1 className="font-serif text-5xl sm:text-7xl md:text-8xl text-white tracking-normal font-normal leading-[1.03]">
              {project.title}
            </h1>

            <p className="text-base sm:text-lg text-neutral-300/90 max-w-3xl font-light leading-relaxed">
              {project.tagline}
            </p>
          </div>

          {/* Organized Action Links Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white hover:bg-neutral-200 text-zinc-950 font-semibold text-xs sm:text-sm tracking-tight transition-colors group"
              >
                <Globe size={15} style={{ color: accent }} className="shrink-0" />
                <span>Visit Live</span>
                {displayLiveHost && (
                  <span className="hidden sm:inline font-mono text-[11px] font-normal text-zinc-600">
                    {displayLiveHost}
                  </span>
                )}
                <ArrowUpRight
                  size={14}
                  className="shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </a>
            )}

            {hasSeparateRepos ? (
              <>
                <a
                  href={clientRepo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.1] hover:border-white/25 text-xs sm:text-sm font-mono text-neutral-200 hover:text-white transition-colors group"
                >
                  <FaGithub size={15} className="text-white" />
                  <span>Client Repo</span>
                  <ArrowUpRight
                    size={13}
                    className="text-neutral-500 group-hover:text-white transition-colors"
                  />
                </a>
                <a
                  href={serverRepo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.1] hover:border-white/25 text-xs sm:text-sm font-mono text-neutral-200 hover:text-white transition-colors group"
                >
                  <FaGithub size={15} className="text-white" />
                  <span>Server Repo</span>
                  <ArrowUpRight
                    size={13}
                    className="text-neutral-500 group-hover:text-white transition-colors"
                  />
                </a>
              </>
            ) : (
              (clientRepo || serverRepo) && (
                <a
                  href={clientRepo || serverRepo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.1] hover:border-white/25 text-xs sm:text-sm font-mono text-neutral-200 hover:text-white transition-colors group"
                >
                  <FaGithub size={15} className="text-white" />
                  <span>Source Code</span>
                  <ArrowUpRight
                    size={13}
                    className="text-neutral-500 group-hover:text-white transition-colors"
                  />
                </a>
              )
            )}
          </div>
        </header>

        {/* ============================================================== */}
        {/* PART 2: OPEN EDITORIAL LEDGER — ROLE, BUILT FOR & CORE STACK   */}
        {/* ============================================================== */}
        <section className="border-y border-white/[0.09] divide-y divide-white/[0.08]">
          {/* Role & Built For */}
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
            <div className="py-5 sm:pr-8 flex items-start gap-3">
              <Briefcase
                size={16}
                style={{ color: accent }}
                className="shrink-0 mt-0.5"
              />
              <div className="space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 block">
                  Role
                </span>
                <p className="text-sm sm:text-base text-white font-medium">
                  {project.role || "Full-Stack Engineer"}
                </p>
              </div>
            </div>

            <div className="py-5 sm:pl-8 flex items-start gap-3">
              <Users
                size={16}
                style={{ color: accent }}
                className="shrink-0 mt-0.5"
              />
              <div className="space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 block">
                  Built For
                </span>
                <p className="text-sm sm:text-base text-neutral-200 font-normal">
                  {project.targetAudience || "End users and production teams"}
                </p>
              </div>
            </div>
          </div>

          {/* Bigger, Clean Core Stack (Logo + Name) */}
          {project.techStack.length > 0 && (
            <div className="py-6 space-y-3.5">
              <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 block">
                Core Stack
              </span>
              <div className="flex flex-wrap gap-2.5">
                {project.techStack.map((tech) => {
                  const { Icon: BrandIcon, color: iconColor } =
                    resolveTechIcon(tech);

                  return (
                    <div
                      key={tech}
                      className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/20 transition-colors"
                    >
                      <BrandIcon
                        size={19}
                        style={{ color: iconColor }}
                        className="shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-medium text-neutral-200 tracking-tight">
                        {tech}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* ============================================================== */}
        {/* PART 3: FRAMELESS ANGLED DUAL-IMAGE AUTO & DRAG SHOWCASE       */}
        {/* ============================================================== */}
        <section
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            setIsPaused(false);
            handleDragEnd();
          }}
          className="relative py-2 select-none"
        >
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full flex items-center justify-center">
            <div
              onMouseDown={handleDragStart}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onTouchStart={handleDragStart}
              onTouchMove={handleDragMove}
              onTouchEnd={handleDragEnd}
              className={`relative w-full h-full flex items-center justify-center perspective-[1200px] ${
                hasSecondaryImage
                  ? isDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : ""
              }`}
            >
              {/* Screen 0 */}
              <div
                onClick={() => {
                  if (hasSecondaryImage && activeImageIndex !== 0) {
                    setActiveImageIndex(0);
                  }
                }}
                className={`absolute w-[92%] sm:w-[88%] h-[92%] rounded-2xl border overflow-hidden bg-[#0a0c12] transition-all duration-500 ease-out ${
                  activeImageIndex === 0
                    ? "z-20 rotate-[1.2deg] translate-x-2 sm:translate-x-5 translate-y-0 scale-100 opacity-100 border-white/25 shadow-[0_32px_80px_rgba(0,0,0,0.85)]"
                    : "z-10 -rotate-[2.8deg] -translate-x-3 sm:-translate-x-7 translate-y-3 scale-[0.95] opacity-60 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)] cursor-pointer hover:opacity-80"
                }`}
                style={{
                  transform: isDragging
                    ? activeImageIndex === 0
                      ? `translateX(${20 + dragOffset * 0.45}px) rotate(1.2deg)`
                      : `translateX(${-28 + dragOffset * 0.45}px) translateY(12px) rotate(-2.8deg) scale(0.95)`
                    : undefined,
                }}
              >
                <Image
                  loader={cloudinaryImageLoader}
                  src={project.previewImage}
                  alt={project.title}
                  fill
                  priority
                  className="object-cover object-top"
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  draggable={false}
                />
              </div>

              {/* Screen 1 */}
              {hasSecondaryImage && project.hoverImage && (
                <div
                  onClick={() => {
                    if (activeImageIndex !== 1) {
                      setActiveImageIndex(1);
                    }
                  }}
                  className={`absolute w-[92%] sm:w-[88%] h-[92%] rounded-2xl border overflow-hidden bg-[#0a0c12] transition-all duration-500 ease-out ${
                    activeImageIndex === 1
                      ? "z-20 rotate-[1.2deg] translate-x-2 sm:translate-x-5 translate-y-0 scale-100 opacity-100 border-white/25 shadow-[0_32px_80px_rgba(0,0,0,0.85)]"
                      : "z-10 -rotate-[2.8deg] -translate-x-3 sm:-translate-x-7 translate-y-3 scale-[0.95] opacity-60 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)] cursor-pointer hover:opacity-80"
                  }`}
                  style={{
                    transform: isDragging
                      ? activeImageIndex === 1
                        ? `translateX(${20 + dragOffset * 0.45}px) rotate(1.2deg)`
                        : `translateX(${-28 + dragOffset * 0.45}px) translateY(12px) rotate(-2.8deg) scale(0.95)`
                      : undefined,
                  }}
                >
                  <Image
                    loader={cloudinaryImageLoader}
                    src={project.hoverImage}
                    alt={`${project.title} Secondary View`}
                    fill
                    className="object-cover object-top"
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    draggable={false}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Quiet Minimal Switcher & Expand Row */}
          <div className="mt-5 flex items-center justify-between gap-4 px-1">
            <div className="flex items-center gap-2">
              {hasSecondaryImage && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveImageIndex(0)}
                    className={`px-3 py-1 rounded-full font-mono text-[11px] border transition-colors cursor-pointer ${
                      activeImageIndex === 0
                        ? "text-white bg-white/[0.07]"
                        : "text-neutral-500 border-transparent hover:text-neutral-200"
                    }`}
                    style={
                      activeImageIndex === 0
                        ? { borderColor: `${accent}70` }
                        : undefined
                    }
                  >
                    01 Primary
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImageIndex(1)}
                    className={`px-3 py-1 rounded-full font-mono text-[11px] border transition-colors cursor-pointer ${
                      activeImageIndex === 1
                        ? "text-white bg-white/[0.07]"
                        : "text-neutral-500 border-transparent hover:text-neutral-200"
                    }`}
                    style={
                      activeImageIndex === 1
                        ? { borderColor: `${accent}70` }
                        : undefined
                    }
                  >
                    02 Secondary
                  </button>
                  <span className="hidden sm:inline font-mono text-[11px] text-neutral-600 pl-1">
                    Drag or click to switch
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setZoomedSrc(activeImageSrc)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.09] font-mono text-[11px] text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 size={11} />
              <span>Expand</span>
            </button>
          </div>
        </section>

        {/* ============================================================== */}
        {/* PART 4: CLEAN, GROUNDED EDITORIAL SECTIONS (ZERO CARD-SOUP)    */}
        {/* ============================================================== */}

        {/* SECTION 01: Why I Built This */}
        {hasWhySection && (
          <section className="flex flex-col md:flex-row items-stretch py-14 sm:py-16 border-t border-white/[0.08]">
            <div className="md:w-[250px] lg:w-[270px] shrink-0 md:pr-8 mb-6 md:mb-0">
              <div className="md:sticky md:top-28 space-y-2">
                <span
                  className="font-mono text-xs font-semibold tracking-widest block"
                  style={{ color: accent }}
                >
                  {whyNum}
                </span>
                <h2 className="font-serif font-normal text-3xl text-white tracking-tight leading-tight">
                  Why I Built This
                </h2>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden md:block w-px bg-white/[0.08] shrink-0 self-stretch"
            />

            <div className="flex-1 md:pl-10 space-y-6">
              {project.overview && (
                <p className="text-sm sm:text-base text-neutral-200 font-light leading-relaxed">
                  {project.overview}
                </p>
              )}

              {project.whyIBuiltThis &&
                project.whyIBuiltThis !== project.overview && (
                  <p className="text-sm sm:text-base text-neutral-300 font-light leading-relaxed whitespace-pre-line">
                    {project.whyIBuiltThis}
                  </p>
                )}

              {project.problem && (
                <div
                  className="pl-5 py-1 border-l-2 space-y-1.5"
                  style={{ borderLeftColor: accent }}
                >
                  <span
                    className="font-mono text-[11px] uppercase tracking-widest block"
                    style={{ color: accent }}
                  >
                    The Core Problem
                  </span>
                  <p className="text-sm sm:text-base text-neutral-300 leading-relaxed font-light">
                    {project.problem}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 02: Key Features */}
        {hasFeaturesSection && (
          <section className="flex flex-col md:flex-row items-stretch py-14 sm:py-16 border-t border-white/[0.08]">
            <div className="md:w-[250px] lg:w-[270px] shrink-0 md:pr-8 mb-6 md:mb-0">
              <div className="md:sticky md:top-28 space-y-2">
                <span
                  className="font-mono text-xs font-semibold tracking-widest block"
                  style={{ color: accent }}
                >
                  {featuresNum}
                </span>
                <h2 className="font-serif font-normal text-3xl text-white tracking-tight leading-tight">
                  Key Features
                </h2>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden md:block w-px bg-white/[0.08] shrink-0 self-stretch"
            />

            <div className="flex-1 md:pl-10 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7">
              {validFeatures.map((feature, index) => (
                <article
                  key={`${feature.title}-${index}`}
                  className="pt-4 border-t border-white/[0.09] space-y-2"
                >
                  <span
                    className="font-mono text-[11px] tracking-widest block"
                    style={{ color: accent }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {feature.title && (
                    <h3 className="text-base font-medium text-white leading-snug">
                      {feature.title}
                    </h3>
                  )}
                  {feature.description && (
                    <p className="text-sm text-neutral-400 leading-relaxed font-light">
                      {feature.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 03: How It Works (Clean Rows + Tech Logos — No Code/Tree) */}
        {hasHowItWorksSection && (
          <section className="flex flex-col md:flex-row items-stretch py-14 sm:py-16 border-t border-white/[0.08]">
            <div className="md:w-[250px] lg:w-[270px] shrink-0 md:pr-8 mb-6 md:mb-0">
              <div className="md:sticky md:top-28 space-y-2">
                <span
                  className="font-mono text-xs font-semibold tracking-widest block"
                  style={{ color: accent }}
                >
                  {howNum}
                </span>
                <h2 className="font-serif font-normal text-3xl text-white tracking-tight leading-tight">
                  How It Works
                </h2>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden md:block w-px bg-white/[0.08] shrink-0 self-stretch"
            />

            <div className="flex-1 md:pl-10 space-y-10">
              {project.solution && (
                <p className="text-sm sm:text-base text-neutral-200 font-light leading-relaxed whitespace-pre-line">
                  {project.solution}
                </p>
              )}

              {/* System Layers as Clean Horizontal Hairline Rows */}
              {(project.systemBreakdown || []).length > 0 && (
                <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {project.systemBreakdown.map((layer, idx) => {
                    const LayerIcon = getLayerIcon(layer.layer);
                    return (
                      <div
                        key={idx}
                        className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-5 items-start"
                      >
                        <div className="sm:col-span-4 flex items-center gap-2.5">
                          <LayerIcon
                            size={15}
                            style={{ color: accent }}
                            className="shrink-0"
                          />
                          <h3 className="text-sm font-medium text-white">
                            {layer.layer}
                          </h3>
                        </div>

                        <div className="sm:col-span-8 space-y-3">
                          <p className="text-sm text-neutral-400 leading-relaxed font-light">
                            {layer.description}
                          </p>
                          {Array.isArray(layer.technologies) &&
                            layer.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {layer.technologies.map((t) => {
                                  const { Icon: TechLogo, color: logoColor } =
                                    resolveTechIcon(t);
                                  return (
                                    <span
                                      key={t}
                                      className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-white/[0.03] text-neutral-200 border border-white/[0.07]"
                                    >
                                      <TechLogo
                                        size={13}
                                        style={{ color: logoColor }}
                                        className="shrink-0"
                                      />
                                      <span>{t}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Technical Decisions */}
              {(project.technicalDecisions || []).length > 0 && (
                <div className="space-y-5">
                  <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 block">
                    Key Decisions &amp; Tradeoffs
                  </span>
                  <div className="space-y-6">
                    {project.technicalDecisions.map((dec, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <h3 className="text-base font-medium text-white">
                          {dec.decision}
                        </h3>
                        <p className="text-sm text-neutral-300 font-light leading-relaxed">
                          {dec.rationale}
                        </p>
                        {dec.tradeoff && (
                          <p className="text-xs font-mono text-neutral-500 pt-0.5">
                            <span className="text-neutral-400">Tradeoff: </span>
                            {dec.tradeoff}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 04: Challenges & Fixes */}
        {hasChallengesSection && (
          <section className="flex flex-col md:flex-row items-stretch py-14 sm:py-16 border-t border-white/[0.08]">
            <div className="md:w-[250px] lg:w-[270px] shrink-0 md:pr-8 mb-6 md:mb-0">
              <div className="md:sticky md:top-28 space-y-2">
                <span
                  className="font-mono text-xs font-semibold tracking-widest block"
                  style={{ color: accent }}
                >
                  {challengesNum}
                </span>
                <h2 className="font-serif font-normal text-3xl text-white tracking-tight leading-tight">
                  Challenges
                </h2>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden md:block w-px bg-white/[0.08] shrink-0 self-stretch"
            />

            <div className="flex-1 md:pl-10 divide-y divide-white/[0.08]">
              {validChallenges.map((c, idx) => (
                <div
                  key={idx}
                  className={`${idx === 0 ? "pb-7" : "py-7"} space-y-3`}
                >
                  <h3 className="text-base font-medium text-white">
                    {c.title}
                  </h3>
                  {c.description && (
                    <p className="text-sm text-neutral-400 font-light leading-relaxed">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 mr-2">
                        Problem
                      </span>
                      {c.description}
                    </p>
                  )}
                  {c.resolution && (
                    <p className="text-sm text-neutral-200 font-light leading-relaxed">
                      <span
                        className="font-mono text-[11px] uppercase tracking-wider mr-2"
                        style={{ color: accent }}
                      >
                        Fix
                      </span>
                      {c.resolution}
                    </p>
                  )}
                  {c.impact && (
                    <p className="text-xs font-mono text-neutral-400 pt-1">
                      <span className="text-neutral-500 uppercase mr-2">
                        Outcome
                      </span>
                      {c.impact}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 05: Outcomes & What I Learned */}
        {hasOutcomesSection && (
          <section className="flex flex-col md:flex-row items-stretch py-14 sm:py-16 border-t border-white/[0.08]">
            <div className="md:w-[250px] lg:w-[270px] shrink-0 md:pr-8 mb-6 md:mb-0">
              <div className="md:sticky md:top-28 space-y-2">
                <span
                  className="font-mono text-xs font-semibold tracking-widest block"
                  style={{ color: accent }}
                >
                  {outcomesNum}
                </span>
                <h2 className="font-serif font-normal text-3xl text-white tracking-tight leading-tight">
                  What I Learned
                </h2>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden md:block w-px bg-white/[0.08] shrink-0 self-stretch"
            />

            <div className="flex-1 md:pl-10 space-y-8">
              {(project.metrics || []).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] border-y border-white/[0.08]">
                  {project.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className={`py-5 ${idx > 0 ? "sm:pl-6" : ""} ${idx < project.metrics.length - 1 ? "sm:pr-6" : ""} space-y-1`}
                    >
                      <div className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
                        {metric.value}
                      </div>
                      <span
                        className="text-[11px] font-mono uppercase tracking-wider block"
                        style={{ color: accent }}
                      >
                        {metric.label}
                      </span>
                      {metric.description && (
                        <p className="text-xs text-neutral-500 leading-relaxed pt-0.5">
                          {metric.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {project.whatILearned && project.whatILearned.length > 0 && (
                <div className="space-y-4">
                  {(project.metrics || []).length > 0 && (
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 block">
                      Key Takeaways
                    </span>
                  )}
                  <ol className="divide-y divide-white/[0.08]">
                    {project.whatILearned.map((lesson, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-4 sm:gap-5 py-5 first:pt-0 last:pb-0"
                      >
                        <span
                          className="font-mono text-[11px] font-semibold tracking-wider px-2.5 py-1 rounded-lg border shrink-0 mt-0.5"
                          style={{
                            color: accent,
                            borderColor: `${accent}35`,
                            backgroundColor: `${accent}10`,
                          }}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p className="text-sm sm:text-[15.5px] text-neutral-200 leading-[1.8] font-light">
                          {lesson}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* PART 5: EXISTING "UP NEXT" EDITORIAL TRANSITION (NO EXTRA CTA) */}
        {/* ============================================================== */}
        {nextProject && (
          <section className="py-20 sm:py-28 border-t border-white/[0.08] text-center space-y-6 sm:space-y-8 select-none">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <div className="w-16 sm:w-28 h-px bg-gradient-to-r from-transparent to-neutral-700" />
              <svg
                width="28"
                height="14"
                viewBox="0 0 28 14"
                fill="none"
                className="text-neutral-500"
              >
                <path
                  d="M1 7h15c3 0 4.5-5 7.5-5s2.5 1.5 2.5 3-1.5 3-3 3-5-2.5-5-5 1.5-4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-mono text-[11px] sm:text-xs tracking-[0.28em] uppercase text-neutral-400 font-medium">
                Up Next
              </span>
              <svg
                width="28"
                height="14"
                viewBox="0 0 28 14"
                fill="none"
                className="text-neutral-500 scale-x-[-1]"
              >
                <path
                  d="M1 7h15c3 0 4.5-5 7.5-5s2.5 1.5 2.5 3-1.5 3-3 3-5-2.5-5-5 1.5-4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              <div className="w-16 sm:w-28 h-px bg-gradient-to-l from-transparent to-neutral-700" />
            </div>

            <div className="space-y-4">
              <Link
                href={`/projects/${nextProject.slug}`}
                className="inline-block group"
              >
                <h2 className="font-serif text-5xl sm:text-7xl md:text-8xl font-normal text-white tracking-normal group-hover:text-neutral-200 transition-colors duration-300">
                  {nextProject.title}
                </h2>
              </Link>

              <p className="text-sm sm:text-base md:text-lg text-neutral-400 font-light max-w-xl mx-auto leading-relaxed px-4">
                {nextProject.tagline}
              </p>
            </div>

            <div className="pt-2">
              <Link
                href={`/projects/${nextProject.slug}`}
                onMouseEnter={() => setNextBtnHovered(true)}
                onMouseLeave={() => setNextBtnHovered(false)}
                className="inline-flex items-center gap-3.5 group cursor-pointer"
              >
                <span
                  className="font-mono text-xs uppercase tracking-[0.24em] transition-colors duration-300"
                  style={{
                    color: nextBtnHovered ? accent : "#a3a3a3",
                  }}
                >
                  {nextProject.category}
                </span>

                <div
                  className={`size-10 sm:size-11 rounded-full border flex items-center justify-center transition-all duration-300 ${
                    nextBtnHovered ? "scale-110" : ""
                  }`}
                  style={{
                    borderColor: nextBtnHovered ? accent : `${accent}60`,
                    backgroundColor: nextBtnHovered
                      ? `${accent}18`
                      : "rgba(255, 255, 255, 0.02)",
                    color: nextBtnHovered ? accent : "#e5e7eb",
                  }}
                >
                  <ArrowUpRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{
                      color: nextBtnHovered ? accent : "#e5e7eb",
                    }}
                  />
                </div>
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Image Expand Modal */}
      {zoomedSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomedSrc(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedSrc(null)}
            aria-label="Close expanded preview"
            className="fixed top-5 right-5 z-50 size-11 rounded-full bg-zinc-900 border border-white/20 text-white flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
          >
            <X size={20} />
          </button>
          <div
            className="relative max-w-6xl w-full max-h-[85vh] aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              loader={cloudinaryImageLoader}
              src={zoomedSrc}
              alt={`${project.title} full screen preview`}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>
        </div>
      )}
    </article>
  );
}
