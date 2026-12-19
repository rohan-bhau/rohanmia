"use client";

import React, { useState, useTransition, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FolderGit2,
  Plus,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  Star,
  Check,
  X,
  Loader2,
  ArrowUpRight,
  GripVertical,
  ChevronUp,
  ChevronDown,
  UploadCloud,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Eye,
  Layers,
} from "lucide-react";
import { FaGithub } from "react-icons/fa6";
import {
  saveAdminProject,
  removeAdminProject,
  reorderAdminProjects,
  reorderAdminFeaturedProjects,
  saveAdminFeaturedCaseStudy,
  removeAdminFeaturedCaseStudy,
} from "@/actions/adminProjects";
import { uploadImage } from "@/actions/upload";
import { DbProjectRow, DbFeaturedCaseStudyRow } from "@/lib/db/projects";
import { getProjectPalette } from "@/lib/constants/projectPalette";
import { useToast } from "@/components/admin/ui/Toast";
import ConfirmModal from "@/components/admin/ui/ConfirmModal";
import AdminModal from "@/components/admin/ui/AdminModal";
import { useThemeAccent } from "@/components/theme/ThemeProvider";
import TechBadge from "@/components/ui/TechBadge";
import TechAutocompleteInput from "@/components/ui/TechAutocompleteInput";
import FeaturedCaseStudies from "@/components/home/FeaturedCaseStudies";

const CATEGORIES = ["All", "Full Stack", "Frontend", "Backend", "App"] as const;

type ProjectWizardStep = 1 | 2 | 3 | 4 | 5 | 6;

const PROJECT_WIZARD_STEPS: ReadonlyArray<{
  step: ProjectWizardStep;
  label: string;
  subtitle: string;
}> = [
  {
    step: 1,
    label: "Basics",
    subtitle: "Step 1 of 6: Identity, Mockup Visuals, Links & Core Stack",
  },
  {
    step: 2,
    label: "Story",
    subtitle: "Step 2 of 6: Role, Audience, Overview, Motivation & Problem",
  },
  {
    step: 3,
    label: "Features",
    subtitle: "Step 3 of 6: Key Product Features",
  },
  {
    step: 4,
    label: "Architecture",
    subtitle: "Step 4 of 6: Solution, System Layers & Technical Decisions",
  },
  {
    step: 5,
    label: "Challenges",
    subtitle: "Step 5 of 6: Engineering Challenges & Fixes",
  },
  {
    step: 6,
    label: "Outcomes",
    subtitle: "Step 6 of 6: What I Learned & Optional Metrics",
  },
];

function applyPositionPalettes(list: DbProjectRow[]): DbProjectRow[] {
  return list.map((project, index) => {
    const palette = getProjectPalette(index);
    return {
      ...project,
      sort_order: index + 1,
      gradient: palette.value,
      accent_color: palette.accent,
    };
  });
}

function normalizeChallengesList(raw: unknown): Array<{
  title: string;
  description: string;
  resolution: string;
  impact: string;
}> {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const c = (item || {}) as Record<string, unknown>;
    return {
      title: typeof c.title === "string" ? c.title : "",
      description:
        typeof c.description === "string"
          ? c.description
          : typeof c.problem === "string"
            ? c.problem
            : "",
      resolution:
        typeof c.resolution === "string"
          ? c.resolution
          : typeof c.solution === "string"
            ? c.solution
            : "",
      impact: typeof c.impact === "string" ? c.impact : "",
    };
  });
}

function serializeProjectForDiff(
  project: Partial<DbProjectRow> | null,
): string {
  if (!project) return "";
  return JSON.stringify({
    title: project.title ?? "",
    category: project.category ?? "Full Stack",
    year: project.year ?? "",
    tagline: project.tagline ?? "",
    preview_image: project.preview_image ?? "",
    hover_image: project.hover_image ?? "",
    live_url: project.live_url ?? "",
    github_url: project.github_url ?? "",
    client_url: project.client_url ?? "",
    server_url: project.server_url ?? "",
    tech_stack: project.tech_stack ?? [],
    role: project.role ?? "",
    target_audience: project.target_audience ?? "",
    overview: project.overview ?? "",
    why_i_built_this: project.why_i_built_this ?? "",
    problem: project.problem ?? "",
    solution: project.solution ?? "",
    key_features: project.key_features ?? [],
    system_breakdown: project.system_breakdown ?? [],
    technical_decisions: project.technical_decisions ?? [],
    challenges: normalizeChallengesList(project.challenges),
    metrics: project.metrics ?? [],
    what_i_learned: project.what_i_learned ?? [],
  });
}

type TechIconMetaMap = Record<
  string,
  { iconSlug?: string; brandColor?: string }
>;

interface AdminProjectsManagerProps {
  initialProjects: DbProjectRow[];
  initialFeatured?: DbFeaturedCaseStudyRow[];
  initialTechIconMap?: TechIconMetaMap;
}

interface ProjectRepeaterField {
  key: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  techPicker?: boolean;
}

function ProjectRepeater({
  title,
  itemLabel,
  items,
  fields,
  maxItems,
  techIconMap = {},
  onChange,
}: {
  title: string;
  itemLabel?: string;
  items: Record<string, unknown>[];
  fields: ProjectRepeaterField[];
  maxItems?: number;
  techIconMap?: TechIconMetaMap;
  onChange: (items: Record<string, unknown>[]) => void;
}) {
  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
          {title}
          <span className="ml-2 text-neutral-500">({items.length})</span>
        </span>
        {maxItems === undefined || items.length < maxItems ? (
          <button
            type="button"
            onClick={() =>
              onChange([
                ...items,
                Object.fromEntries(
                  fields.map((field) => [
                    field.key,
                    field.techPicker ? [] : "",
                  ]),
                ),
              ])
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-mono text-white transition-colors cursor-pointer"
          >
            <Plus size={13} /> Add {itemLabel || title}
          </button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.015] text-center">
          <p className="text-xs font-mono text-neutral-500">
            No {title.toLowerCase()} added yet. Click &ldquo;Add{" "}
            {itemLabel || title}&rdquo; above.
          </p>
        </div>
      ) : null}
      {items.map((item, index) => (
        <div
          key={index}
          className="space-y-3.5 p-5 rounded-2xl bg-white/[0.025] border border-white/[0.09]"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              {itemLabel || title} #{index + 1}
            </span>
            <button
              type="button"
              onClick={() =>
                onChange(items.filter((_, itemIndex) => itemIndex !== index))
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <X size={12} /> Remove
            </button>
          </div>
          {fields.map((field) => {
            const value = item[field.key];
            const stringValue = typeof value === "string" ? value : "";
            const arrayValue = Array.isArray(value)
              ? value.filter((entry): entry is string => typeof entry === "string")
              : [];
            const controlClass =
              "w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 leading-relaxed transition-colors font-sans";
            const handleStringChange = (nextValue: string) => {
              const updated = [...items];
              updated[index] = {
                ...item,
                [field.key]: nextValue,
              };
              onChange(updated);
            };
            const handleArrayChange = (nextItems: string[]) => {
              const updated = [...items];
              updated[index] = {
                ...item,
                [field.key]: nextItems,
              };
              onChange(updated);
            };

            if (field.techPicker) {
              return (
                <div
                  key={field.key}
                  className="space-y-2 text-xs font-mono text-neutral-300"
                >
                  <span className="block">{field.label}</span>
                  <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-black/40 border border-white/[0.1] min-h-[48px] items-center">
                    {arrayValue.length === 0 ? (
                      <span className="text-xs text-neutral-500 font-mono italic">
                        No technologies added yet. Pick from database below.
                      </span>
                    ) : (
                      arrayValue.map((tech, techIdx) => {
                        const meta = techIconMap[tech.toLowerCase().trim()];
                        return (
                          <div
                            key={`${tech}-${techIdx}`}
                            className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/[0.1]"
                          >
                            <TechBadge
                              name={tech}
                              iconSlug={meta?.iconSlug}
                              brandColor={meta?.brandColor}
                              size="sm"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleArrayChange(
                                  arrayValue.filter((_, i) => i !== techIdx),
                                )
                              }
                              className="text-neutral-400 hover:text-rose-400 p-0.5 cursor-pointer transition-colors"
                              title={`Remove ${tech}`}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <TechAutocompleteInput
                    onAddTech={(tech) => {
                      if (tech && !arrayValue.includes(tech)) {
                        handleArrayChange([...arrayValue, tech]);
                      }
                    }}
                    placeholder={
                      field.placeholder ||
                      "Type tech name (e.g. Next.js, PostgreSQL, Socket.io)..."
                    }
                  />
                </div>
              );
            }

            return (
              <label
                key={field.key}
                className="block space-y-1.5 text-xs font-mono text-neutral-300"
              >
                <span>{field.label}</span>
                {field.multiline ? (
                  <textarea
                    rows={4}
                    value={stringValue}
                    placeholder={field.placeholder}
                    onChange={(event) => handleStringChange(event.target.value)}
                    className={`${controlClass} min-h-[112px] overflow-y-auto resize-y [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`}
                  />
                ) : (
                  <input
                    type="text"
                    value={stringValue}
                    placeholder={field.placeholder}
                    onChange={(event) => handleStringChange(event.target.value)}
                    className={controlClass}
                  />
                )}
              </label>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function AdminProjectsManager({
  initialProjects,
  initialFeatured = [],
  initialTechIconMap = {},
}: AdminProjectsManagerProps) {
  const { currentTheme } = useThemeAccent();
  const { showToast } = useToast();

  // Active Tab
  const [activeTab, setActiveTab] = useState<"featured" | "projects">(
    "featured",
  );

  // Instantaneous 0ms initial states (strictly position-based palettes)
  const [projects, setProjects] = useState<DbProjectRow[]>(() =>
    applyPositionPalettes(initialProjects),
  );
  const [featuredList, setFeaturedList] =
    useState<DbFeaturedCaseStudyRow[]>(initialFeatured);
  const featuredProjects = React.useMemo(
    () =>
      projects
        .filter((project) => project.featured)
        .sort(
          (left, right) => left.featured_sort_order - right.featured_sort_order,
        ),
    [projects],
  );

  // Filter & Search states for regular projects
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // 6-Step Project Wizard Modal State
  const [projectModalStep, setProjectModalStep] =
    useState<ProjectWizardStep>(1);
  const [editingProject, setEditingProject] =
    useState<Partial<DbProjectRow> | null>(null);
  const [initialProjectSnapshot, setInitialProjectSnapshot] = useState("");
  const [showClientRepoInput, setShowClientRepoInput] = useState(false);
  const [showServerRepoInput, setShowServerRepoInput] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(
    null,
  );

  const isEditProjectMode = Boolean(editingProject?.id);
  const hasUnsavedProjectChanges = React.useMemo(() => {
    if (!isEditProjectMode || !editingProject) return false;
    return serializeProjectForDiff(editingProject) !== initialProjectSnapshot;
  }, [isEditProjectMode, editingProject, initialProjectSnapshot]);

  // Featured Case Study Modal State
  const [editingFeatured, setEditingFeatured] =
    useState<Partial<DbFeaturedCaseStudyRow> | null>(null);
  const [deletingFeaturedId, setDeletingFeaturedId] = useState<string | null>(
    null,
  );

  // Image Upload States
  const [uploadingProjMain, setUploadingProjMain] = useState(false);
  const [uploadingProjHover, setUploadingProjHover] = useState(false);
  const [uploadingFeatMain, setUploadingFeatMain] = useState(false);
  const [uploadingFeatHover, setUploadingFeatHover] = useState(false);

  const projMainFileInputRef = useRef<HTMLInputElement>(null);
  const projHoverFileInputRef = useRef<HTMLInputElement>(null);
  const featMainFileInputRef = useRef<HTMLInputElement>(null);
  const featHoverFileInputRef = useRef<HTMLInputElement>(null);

  // Drag and drop states for Featured Case Studies
  const [draggedFeatIdx, setDraggedFeatIdx] = useState<number | null>(null);
  const [dragOverFeatIdx, setDragOverFeatIdx] = useState<number | null>(null);

  // Drag and drop states for Regular Projects
  const [draggedProjIdx, setDraggedProjIdx] = useState<number | null>(null);
  const [dragOverProjIdx, setDragOverProjIdx] = useState<number | null>(null);

  const [isPending, startTransition] = useTransition();

  // Filtered regular projects
  const filteredProjects = React.useMemo(() => {
    return projects.filter((p) => {
      const matchCat =
        selectedCategory === "All" || p.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.tagline?.toLowerCase().includes(q) ||
        p.tech_stack?.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [projects, selectedCategory, searchQuery]);

  // Staggered columns for Studio Engine matching Surface Canvas layout
  const col1StudioProjects = React.useMemo(() => {
    return filteredProjects.filter((_, i) => i % 2 === 0);
  }, [filteredProjects]);

  const col2StudioProjects = React.useMemo(() => {
    return filteredProjects.filter((_, i) => i % 2 === 1);
  }, [filteredProjects]);

  // Mapped featured list for FeaturedCaseStudies component (strictly position-based palette)
  const mappedFeatured = React.useMemo(() => {
    return featuredProjects.map((project, index) => {
      const palette = getProjectPalette(index);
      return {
        id: project.id,
        slug: project.slug,
        title: project.title,
        tagline: project.tagline,
        category: project.category as any,
        featured: true,
        role: project.role || "",
        year: project.year || "",
        targetAudience: project.target_audience || "",
        overview: project.overview || "",
        problem: project.problem || "",
        solution: project.solution || "",
        gradient: palette.value,
        accentColor: palette.accent,
        previewImage: project.preview_image,
        hoverImage: project.hover_image,
        githubUrl: project.github_url,
        clientUrl: project.client_url,
        serverUrl: project.server_url,
        liveUrl: project.live_url,
        techStack: project.tech_stack || [],
        architecture: {
          frontend: project.architecture?.frontend || [],
          backend: project.architecture?.backend || [],
          database: project.architecture?.database || [],
          infrastructure: project.architecture?.infrastructure || [],
        },
        systemBreakdown: project.system_breakdown || [],
        challenges: project.challenges || [],
        technicalDecisions: project.technical_decisions || [],
        keyFeatures: project.key_features || [],
        metrics: project.metrics || [],
      };
    });
  }, [featuredProjects]);

  // =========================================================================
  // IMAGE UPLOAD HANDLERS (Cloudinary, Protected Link)
  // =========================================================================
  const handleUploadProjectMain = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProjMain(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadImage(formData);
      if (res.success && res.url) {
        setEditingProject((prev) =>
          prev ? { ...prev, preview_image: res.url } : prev,
        );
        showToast("Main thumbnail uploaded successfully!", "success");
      } else {
        showToast(res.error || "Failed to upload image", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Error uploading image", "error");
    } finally {
      setUploadingProjMain(false);
      if (projMainFileInputRef.current) projMainFileInputRef.current.value = "";
    }
  };

  const handleUploadProjectHover = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProjHover(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadImage(formData);
      if (res.success && res.url) {
        setEditingProject((prev) =>
          prev ? { ...prev, hover_image: res.url } : prev,
        );
        showToast("Hover reveal image uploaded successfully!", "success");
      } else {
        showToast(res.error || "Failed to upload image", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Error uploading image", "error");
    } finally {
      setUploadingProjHover(false);
      if (projHoverFileInputRef.current)
        projHoverFileInputRef.current.value = "";
    }
  };

  const handleUploadFeaturedMain = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFeatMain(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadImage(formData);
      if (res.success && res.url) {
        setEditingFeatured((prev) =>
          prev ? { ...prev, preview_image: res.url } : prev,
        );
        showToast("Main thumbnail uploaded successfully!", "success");
      } else {
        showToast(res.error || "Failed to upload thumbnail", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Error uploading image", "error");
    } finally {
      setUploadingFeatMain(false);
      if (featMainFileInputRef.current) featMainFileInputRef.current.value = "";
    }
  };

  const handleUploadFeaturedHover = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFeatHover(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadImage(formData);
      if (res.success && res.url) {
        setEditingFeatured((prev) =>
          prev ? { ...prev, hover_image: res.url } : prev,
        );
        showToast("Hover reveal image uploaded successfully!", "success");
      } else {
        showToast(res.error || "Failed to upload hover reveal image", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Error uploading image", "error");
    } finally {
      setUploadingFeatHover(false);
      if (featHoverFileInputRef.current)
        featHoverFileInputRef.current.value = "";
    }
  };

  // =========================================================================
  // REGULAR PROJECT HANDLERS (6-Step Wizard Validation & 0ms Optimistic Save)
  // =========================================================================
  const validateProjectStep = (
    step: ProjectWizardStep,
    strictAllFields: boolean,
  ): string | null => {
    if (!editingProject) return "No project selected.";

    if (step === 1) {
      if (!editingProject.title?.trim()) return "Project title is required.";
      if (!editingProject.category?.trim()) return "Project category is required.";
      if (strictAllFields && !editingProject.year?.trim()) {
        return "Project year is required.";
      }
      if (!editingProject.tagline?.trim()) return "Project tagline is required.";
      if (!editingProject.preview_image?.trim()) {
        return "Upload Screen 1 (Main Thumbnail) before continuing.";
      }
      if (strictAllFields) {
        const hasAnyLink = Boolean(
          editingProject.live_url?.trim() ||
            editingProject.github_url?.trim() ||
            editingProject.client_url?.trim() ||
            editingProject.server_url?.trim(),
        );
        if (!hasAnyLink) {
          return "Add at least one link (Live Demo or GitHub Repository).";
        }
        if (
          !Array.isArray(editingProject.tech_stack) ||
          editingProject.tech_stack.length === 0
        ) {
          return "Add at least one technology to the Core Tech Stack.";
        }
      }
      return null;
    }

    if (step === 2) {
      if (strictAllFields && !editingProject.role?.trim()) {
        return "Your role in this project is required.";
      }
      if (strictAllFields && !editingProject.target_audience?.trim()) {
        return "Built For (Target Audience) is required.";
      }
      if (!editingProject.overview?.trim()) {
        return "Project overview is required.";
      }
      if (strictAllFields && !editingProject.why_i_built_this?.trim()) {
        return "Why I Built This is required.";
      }
      if (!editingProject.problem?.trim()) {
        return "The Core Problem statement is required.";
      }
      return null;
    }

    if (step === 3 && strictAllFields) {
      const features = Array.isArray(editingProject.key_features)
        ? editingProject.key_features
        : [];
      const validFeatures = features.filter(
        (f) => f?.title?.trim() && f?.description?.trim(),
      );
      if (validFeatures.length === 0) {
        return "Add at least one Key Feature with both a title and description.";
      }
      return null;
    }

    if (step === 4) {
      if (!editingProject.solution?.trim()) {
        return "The Solution (How It Works) is required.";
      }
      if (strictAllFields) {
        const layers = Array.isArray(editingProject.system_breakdown)
          ? editingProject.system_breakdown
          : [];
        const validLayers = layers.filter(
          (l) =>
            l?.layer?.trim() &&
            l?.description?.trim() &&
            Array.isArray(l?.technologies) &&
            l.technologies.length > 0,
        );
        if (validLayers.length === 0) {
          return "Add at least one System Layer with name, responsibility, and technologies.";
        }
        const decisions = Array.isArray(editingProject.technical_decisions)
          ? editingProject.technical_decisions
          : [];
        const validDecisions = decisions.filter(
          (d) =>
            d?.decision?.trim() &&
            d?.rationale?.trim() &&
            d?.tradeoff?.trim(),
        );
        if (validDecisions.length === 0) {
          return "Add at least one Technical Decision with decision, rationale, and tradeoff.";
        }
      }
      return null;
    }

    if (step === 5 && strictAllFields) {
      const challenges = normalizeChallengesList(editingProject.challenges);
      const validChallenges = challenges.filter(
        (c) =>
          c.title.trim() &&
          c.description.trim() &&
          c.resolution.trim() &&
          c.impact.trim(),
      );
      if (validChallenges.length === 0) {
        return "Add at least one Challenge with title, problem, fix, and outcome.";
      }
      return null;
    }

    if (step === 6 && strictAllFields) {
      const lessons = (editingProject.what_i_learned || [])
        .map((line) => line.trim())
        .filter(Boolean);
      if (lessons.length === 0) {
        return "Add at least one takeaway under What I Learned.";
      }
      const metrics = Array.isArray(editingProject.metrics)
        ? editingProject.metrics
        : [];
      const hasIncompleteMetric = metrics.some((m) => {
        const hasLabel = Boolean(m?.label?.trim());
        const hasValue = Boolean(m?.value?.trim());
        return hasLabel !== hasValue;
      });
      if (hasIncompleteMetric) {
        return "Complete both label and value for added metrics, or remove incomplete rows.";
      }
      return null;
    }

    return null;
  };

  const handleGoToProjectStep = (targetStep: ProjectWizardStep) => {
    if (isEditProjectMode || targetStep <= projectModalStep) {
      setProjectModalStep(targetStep);
      return;
    }
    for (
      let step = projectModalStep;
      step < targetStep;
      step = (step + 1) as ProjectWizardStep
    ) {
      const err = validateProjectStep(step, true);
      if (err) {
        setProjectModalStep(step);
        showToast(err, "error");
        return;
      }
    }
    setProjectModalStep(targetStep);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    const isNew = !editingProject.id;
    if (!isNew && !hasUnsavedProjectChanges) {
      return;
    }

    const stepsToValidate: ProjectWizardStep[] = isNew
      ? [1, 2, 3, 4, 5, 6]
      : [1, 2, 4];

    for (const step of stepsToValidate) {
      const err = validateProjectStep(step, isNew);
      if (err) {
        setProjectModalStep(step);
        showToast(err, "error");
        return;
      }
    }

    const projId = editingProject.id || `proj_${Date.now()}`;
    const slug =
      editingProject.slug?.trim() ||
      editingProject
        .title!.trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    const projectIndex = isNew
      ? projects.length
      : projects.findIndex((project) => project.id === editingProject.id);
    const palette = getProjectPalette(Math.max(projectIndex, 0));

    const cleanedLessons = (editingProject.what_i_learned || [])
      .map((line) => line.trim())
      .filter(Boolean);

    const cleanedFeatures = (editingProject.key_features || []).filter(
      (f: any) => f?.title?.trim() || f?.description?.trim(),
    );
    const cleanedLayers = (editingProject.system_breakdown || []).filter(
      (l: any) => l?.layer?.trim() || l?.description?.trim(),
    );
    const cleanedDecisions = (editingProject.technical_decisions || []).filter(
      (d: any) =>
        d?.decision?.trim() || d?.rationale?.trim() || d?.tradeoff?.trim(),
    );
    const cleanedChallenges = normalizeChallengesList(
      editingProject.challenges,
    ).filter(
      (c) =>
        c.title.trim() ||
        c.description.trim() ||
        c.resolution.trim() ||
        c.impact.trim(),
    );
    const cleanedMetrics = (editingProject.metrics || []).filter(
      (m: any) => m?.label?.trim() || m?.value?.trim(),
    );

    const savedData: DbProjectRow = {
      id: projId,
      slug,
      title: editingProject.title!.trim(),
      tagline: editingProject.tagline?.trim() || "",
      category: editingProject.category || "Full Stack",
      featured: Boolean(editingProject.featured),
      featured_sort_order: editingProject.featured_sort_order || 0,
      role: editingProject.role?.trim() || "",
      year: editingProject.year?.trim() || "",
      target_audience: editingProject.target_audience?.trim() || "",
      why_i_built_this: editingProject.why_i_built_this?.trim() || "",
      overview: editingProject.overview?.trim() || "",
      problem: editingProject.problem?.trim() || "",
      solution: editingProject.solution?.trim() || "",
      gradient: palette.value,
      accent_color: palette.accent,
      preview_image: editingProject.preview_image || "",
      hover_image: editingProject.hover_image || "",
      github_url: editingProject.github_url?.trim() || "",
      client_url: editingProject.client_url?.trim() || "",
      server_url: editingProject.server_url?.trim() || "",
      live_url: editingProject.live_url?.trim() || "",
      tech_stack: editingProject.tech_stack || [],
      architecture: editingProject.architecture || {
        frontend: [],
        backend: [],
        database: [],
        infrastructure: [],
      },
      system_breakdown: cleanedLayers,
      challenges: cleanedChallenges,
      technical_decisions: cleanedDecisions,
      key_features: cleanedFeatures,
      metrics: cleanedMetrics,
      directory_tree: editingProject.directory_tree || "",
      code_snippet: editingProject.code_snippet || {},
      backend_architecture: editingProject.backend_architecture || {},
      what_i_learned: cleanedLessons,
      sort_order:
        editingProject.sort_order ?? (isNew ? projects.length + 1 : 1),
      created_at: editingProject.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // 0ms Optimistic UI update with strict position-based palette
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === projId);
      const nextList =
        idx !== -1
          ? prev.map((item, i) => (i === idx ? savedData : item))
          : [...prev, savedData];
      return applyPositionPalettes(nextList);
    });

    showToast(
      isNew ? "Project created successfully." : "Project updated successfully.",
      "success",
    );
    setEditingProject(null);
    setInitialProjectSnapshot("");
    setProjectModalStep(1);

    // Persist in background
    startTransition(async () => {
      await saveAdminProject(savedData);
    });
  };

  const confirmDeleteProject = async () => {
    if (!deletingProjectId) return;
    const targetId = deletingProjectId;
    setDeletingProjectId(null);
    const remainingFeaturedIds = new Map(
      featuredProjects
        .filter((project) => project.id !== targetId)
        .map((project, index) => [project.id, index + 1]),
    );

    // 0ms Optimistic UI removal + instant position-based recoloring
    setProjects((prev) =>
      applyPositionPalettes(
        prev
          .filter((project) => project.id !== targetId)
          .map((project) =>
            remainingFeaturedIds.has(project.id)
              ? {
                  ...project,
                  featured_sort_order: remainingFeaturedIds.get(project.id)!,
                }
              : project,
          ),
      ),
    );
    showToast("Project deleted successfully.", "success");

    startTransition(async () => {
      await removeAdminProject(targetId);
    });
  };

  // Move Project Up/Down (0ms Optimistic + Instant Position-Based Recoloring)
  const handleMoveProject = async (id: string, direction: "up" | "down") => {
    const curIdx = projects.findIndex((p) => p.id === id);
    if (curIdx === -1) return;
    const targetIdx = direction === "up" ? curIdx - 1 : curIdx + 1;
    if (targetIdx < 0 || targetIdx >= projects.length) return;

    const reordered = [...projects];
    const [moved] = reordered.splice(curIdx, 1);
    reordered.splice(targetIdx, 0, moved);
    const withPalettes = applyPositionPalettes(reordered);

    // 0ms Optimistic UI
    setProjects(withPalettes);

    const ids = withPalettes.map((p) => p.id);
    startTransition(async () => {
      await reorderAdminProjects(ids);
    });
  };

  // Drop Project (0ms Optimistic + Instant Position-Based Recoloring)
  const handleDropProject = (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    if (draggedProjIdx === null || draggedProjIdx === dropIdx) {
      setDraggedProjIdx(null);
      setDragOverProjIdx(null);
      return;
    }

    const reordered = [...projects];
    const [moved] = reordered.splice(draggedProjIdx, 1);
    reordered.splice(dropIdx, 0, moved);
    const withPalettes = applyPositionPalettes(reordered);

    setProjects(withPalettes);
    setDraggedProjIdx(null);
    setDragOverProjIdx(null);

    const ids = withPalettes.map((p) => p.id);
    startTransition(async () => {
      await reorderAdminProjects(ids);
    });
  };

  // =========================================================================
  // FEATURED CASE STUDIES HANDLERS (0ms Optimistic)
  // =========================================================================
  const handleSaveFeatured = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFeatured?.title?.trim()) {
      showToast("Title is required.", "error");
      return;
    }
    if (!editingFeatured?.tagline?.trim()) {
      showToast("Tagline is required for featured card.", "error");
      return;
    }
    if (!editingFeatured?.overview?.trim()) {
      showToast("Overview is required.", "error");
      return;
    }

    const featId = editingFeatured.id || `fcs_${Date.now()}`;
    const slug =
      editingFeatured.slug?.trim() ||
      editingFeatured
        .title!.trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const savedData: DbFeaturedCaseStudyRow = {
      id: featId,
      slug,
      title: editingFeatured.title!.trim(),
      tagline: editingFeatured.tagline!.trim(),
      overview: editingFeatured.overview!.trim(),
      category: editingFeatured.category || "Full Stack",
      year: editingFeatured.year || "2026",
      preview_image: editingFeatured.preview_image || "",
      hover_image: editingFeatured.hover_image || "",
      gradient:
        editingFeatured.gradient ||
        "linear-gradient(135deg, #182848 0%, #4b6cb7 100%)",
      accent_color: editingFeatured.accent_color || "#6366f1",
      key_features: editingFeatured.key_features || [],
      tech_stack: editingFeatured.tech_stack || [],
      live_url: editingFeatured.live_url?.trim() || "",
      github_url: editingFeatured.github_url?.trim() || "",
      client_url: editingFeatured.client_url?.trim() || "",
      server_url: editingFeatured.server_url?.trim() || "",
      sort_order: editingFeatured.sort_order ?? 0,
    };

    // 0ms Optimistic update
    setFeaturedList((prev) => {
      const idx = prev.findIndex((f) => f.id === featId);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = savedData;
        return updated;
      }
      return [...prev, savedData];
    });

    showToast(
      editingFeatured.id
        ? "Featured Case Study updated."
        : "Featured Case Study created.",
      "success",
    );
    setEditingFeatured(null);

    startTransition(async () => {
      await saveAdminFeaturedCaseStudy(savedData);
    });
  };

  const confirmDeleteFeatured = async () => {
    if (!deletingFeaturedId) return;
    const targetId = deletingFeaturedId;
    setDeletingFeaturedId(null);

    setFeaturedList((prev) => prev.filter((f) => f.id !== targetId));
    showToast("Featured Case Study removed.", "success");

    startTransition(async () => {
      await removeAdminFeaturedCaseStudy(targetId);
    });
  };

  const saveFeaturedOrder = (orderedProjects: DbProjectRow[]) => {
    const normalized = orderedProjects.map((project, index) => {
      const palette = getProjectPalette(index);
      return {
        ...project,
        featured: true,
        featured_sort_order: index + 1,
        gradient: palette.value,
        accent_color: palette.accent,
      };
    });
    const featuredById = new Map(
      normalized.map((project) => [project.id, project]),
    );

    setProjects((current) =>
      current.map((project) => {
        const reorderedProject = featuredById.get(project.id);
        if (reorderedProject) return reorderedProject;
        return project.featured
          ? { ...project, featured: false, featured_sort_order: 0 }
          : project;
      }),
    );

    startTransition(async () => {
      const result = await reorderAdminFeaturedProjects(
        normalized.map((project) => project.id),
      );
      if (!result.success) {
        showToast(
          result.error || "Could not update featured project order.",
          "error",
        );
      }
    });
  };

  const handleToggleFeatured = (id: string) => {
    const project = projects.find((entry) => entry.id === id);
    if (!project) return;
    const ordered = project.featured
      ? featuredProjects.filter((entry) => entry.id !== id)
      : [...featuredProjects, project];
    saveFeaturedOrder(ordered);
  };

  // Move Featured Up/Down (0ms Optimistic)
  const handleMoveFeatured = (id: string, direction: "up" | "down") => {
    const curIdx = featuredProjects.findIndex((project) => project.id === id);
    if (curIdx === -1) return;
    const targetIdx = direction === "up" ? curIdx - 1 : curIdx + 1;
    if (targetIdx < 0 || targetIdx >= featuredProjects.length) return;

    const reordered = [...featuredProjects];
    const [moved] = reordered.splice(curIdx, 1);
    reordered.splice(targetIdx, 0, moved);
    saveFeaturedOrder(reordered);
  };

  const handleDropFeatured = (sourceIdx: number, targetIdx: number) => {
    if (sourceIdx === targetIdx) return;
    const reordered = [...featuredProjects];
    const [moved] = reordered.splice(sourceIdx, 1);
    if (!moved) return;
    reordered.splice(targetIdx, 0, moved);
    saveFeaturedOrder(reordered);
  };

  const startNewProject = () => {
    const defaultPalette = getProjectPalette(projects.length);
    setEditingProject({
      title: "",
      tagline: "",
      category: "Full Stack",
      year: String(new Date().getFullYear()),
      role: "Solo Full-Stack Developer",
      target_audience: "",
      overview: "",
      why_i_built_this: "",
      problem: "",
      solution: "",
      gradient: defaultPalette.value,
      accent_color: defaultPalette.accent,
      preview_image: "",
      hover_image: "",
      live_url: "",
      github_url: "",
      client_url: "",
      server_url: "",
      tech_stack: [],
      key_features: [{ title: "", description: "" }],
      system_breakdown: [{ layer: "", description: "", technologies: [] }],
      technical_decisions: [{ decision: "", rationale: "", tradeoff: "" }],
      challenges: [{ title: "", description: "", resolution: "", impact: "" }],
      metrics: [],
      what_i_learned: [""],
    });
    setInitialProjectSnapshot("");
    setShowClientRepoInput(false);
    setShowServerRepoInput(false);
    setProjectModalStep(1);
  };

  const openProjectEditor = (project: DbProjectRow) => {
    const existingLessons = Array.isArray(project.what_i_learned)
      ? project.what_i_learned
      : [];
    const normalizedProject: Partial<DbProjectRow> = {
      ...project,
      challenges: normalizeChallengesList(project.challenges),
      what_i_learned: existingLessons.length > 0 ? existingLessons : [""],
    };
    setEditingProject(normalizedProject);
    setInitialProjectSnapshot(serializeProjectForDiff(normalizedProject));
    setShowClientRepoInput(Boolean(project.client_url));
    setShowServerRepoInput(Boolean(project.server_url));
    setProjectModalStep(1);
  };

  return (
    <div className="space-y-8 max-w-6xl px-4 sm:px-8 pt-4 sm:pt-6 pb-24 animate-in fade-in duration-200">
      {/* Top Header (Compact & Tight) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1">
          <span className="font-mono text-xs uppercase tracking-widest text-neutral-400">
            SELECTED WORKS & ARCHITECTURE
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-normal text-white tracking-tight">
            Projects &{" "}
            <span
              className="font-serif italic font-normal text-transparent bg-clip-text"
              style={{
                backgroundImage: `linear-gradient(135deg, #ffffff 40%, ${currentTheme.primary} 100%)`,
              }}
            >
              Systems
            </span>
          </h1>
          <p className="text-xs text-neutral-400 font-mono">
            {featuredProjects.length} Homepage Featured Case Study(s) &bull;{" "}
            {projects.length} Total Projects in PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <Link
            href="/projects"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-mono text-neutral-300 hover:text-white border border-white/[0.08] transition-colors"
          >
            <span>Public View</span>
            <ArrowUpRight size={12} />
          </Link>

          <button
            onClick={startNewProject}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white hover:bg-neutral-200 text-black font-semibold text-[11px] sm:text-xs tracking-tight transition-all shadow-md cursor-pointer"
          >
            <Plus size={14} />
            <span>+ Add Project</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB SELECTOR: Featured Case Studies vs All Projects
         ========================================================================= */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#0c0e14] border border-white/[0.08] w-full sm:w-fit">
        <button
          onClick={() => setActiveTab("featured")}
          style={
            activeTab === "featured"
              ? {
                  backgroundColor: `${currentTheme.primary}20`,
                  borderColor: `${currentTheme.primary}40`,
                  color: "#ffffff",
                  boxShadow: `0 0 12px ${currentTheme.glow}`,
                }
              : undefined
          }
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-mono transition-all border cursor-pointer ${
            activeTab === "featured"
              ? "font-medium"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <Sparkles
            size={12}
            style={
              activeTab === "featured"
                ? { color: currentTheme.primary }
                : undefined
            }
          />
          <span>
            Featured<span className="hidden sm:inline"> Case Studies</span>
          </span>
          <span className="px-1.5 py-0.2 rounded-md bg-white/[0.06] text-[10px] text-neutral-400 font-mono">
            {featuredProjects.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("projects")}
          style={
            activeTab === "projects"
              ? {
                  backgroundColor: `${currentTheme.primary}20`,
                  borderColor: `${currentTheme.primary}40`,
                  color: "#ffffff",
                  boxShadow: `0 0 12px ${currentTheme.glow}`,
                }
              : undefined
          }
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-mono transition-all border cursor-pointer ${
            activeTab === "projects"
              ? "font-medium"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <FolderGit2
            size={12}
            style={
              activeTab === "projects"
                ? { color: currentTheme.primary }
                : undefined
            }
          />
          <span>All Projects</span>
          <span className="px-1.5 py-0.2 rounded-md bg-white/[0.06] text-[10px] text-neutral-400 font-mono">
            {projects.length}
          </span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: FEATURED CASE STUDIES (Homepage Curated Showcase with Public Design)
         ========================================================================= */}
      {activeTab === "featured" && (
        <section className="space-y-4 animate-in fade-in duration-200">
          <FeaturedCaseStudies
            initialProjects={mappedFeatured}
            isAdmin={true}
            compact={true}
            onEdit={(proj) => {
              const project = projects.find((entry) => entry.id === proj.id);
              if (project) openProjectEditor(project);
            }}
            onToggleFeatured={handleToggleFeatured}
            onMove={(id, direction) => handleMoveFeatured(id, direction)}
            onDrop={handleDropFeatured}
          />
        </section>
      )}

      {/* =========================================================================
          TAB 2: ALL PORTFOLIO PROJECTS (Rendered in Exact Surface ProjectCard Style!)
         ========================================================================= */}
      {activeTab === "projects" && (
        <section className="space-y-8 animate-in fade-in duration-200">
          {/* Controls Bar: Category Filter Pills + Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={
                    selectedCategory === cat
                      ? {
                          borderColor: `${currentTheme.primary}50`,
                          backgroundColor: `${currentTheme.primary}15`,
                          color: "#ffffff",
                          boxShadow: `0 0 12px ${currentTheme.glow}`,
                        }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? "font-semibold border"
                      : "text-neutral-400 hover:text-white hover:bg-white/[0.03]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-white/20 focus:outline-none text-xs text-white placeholder:text-neutral-500 font-mono transition-colors"
              />
            </div>
          </div>

          {/* Regular Projects Rendered in Exact Surface Staggered 2-Column Style */}
          {filteredProjects.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-[#0c0e14]/60 border border-white/[0.08] space-y-2">
              <FolderGit2 size={32} className="mx-auto text-neutral-600" />
              <p className="text-sm text-neutral-300 font-medium">
                No projects found
              </p>
              <p className="text-xs text-neutral-500 font-mono">
                {searchQuery
                  ? "Try matching another query"
                  : "Create your first project above"}
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Desktop View: Staggered Columns with Center Dividing Line matching Image 2 */}
              <div className="hidden lg:grid lg:grid-cols-2 lg:gap-16 items-start relative">
                {/* Continuous Center Architectural Dividing Axis Line */}
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2 -top-6 -bottom-6 w-px bg-white/[0.08] pointer-events-none"
                >
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 font-mono text-[9px] text-neutral-500 select-none">
                    90°
                  </div>
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      background: `linear-gradient(180deg, transparent, ${currentTheme.primary}, transparent)`,
                    }}
                  />
                </div>

                {/* Column 1 (Left - Starts at normal height) */}
                <div className="flex flex-col gap-24">
                  {col1StudioProjects.map((p) => {
                    const origIdx = projects.findIndex(
                      (item) => item.id === p.id,
                    );
                    const filtIdx = filteredProjects.findIndex(
                      (item) => item.id === p.id,
                    );
                    return (
                      <AdminStudioProjectCard
                        key={p.id}
                        project={p}
                        originalIndex={origIdx}
                        displayIndex={filtIdx}
                        totalCount={projects.length}
                        column="left"
                        currentTheme={currentTheme}
                        isDragOver={dragOverProjIdx === origIdx}
                        onDragStart={() => setDraggedProjIdx(origIdx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverProjIdx(origIdx);
                        }}
                        onDrop={(e) => handleDropProject(e, origIdx)}
                        onMoveUp={() => handleMoveProject(p.id, "up")}
                        onMoveDown={() => handleMoveProject(p.id, "down")}
                        onToggleFeatured={() => handleToggleFeatured(p.id)}
                        onEdit={() => {
                          openProjectEditor(p);
                        }}
                        onDelete={() => setDeletingProjectId(p.id)}
                      />
                    );
                  })}
                </div>

                {/* Column 2 (Right - Staggered / Shifted down by lg:pt-28 matching Image 2!) */}
                <div className="flex flex-col gap-24 lg:pt-28">
                  {col2StudioProjects.map((p) => {
                    const origIdx = projects.findIndex(
                      (item) => item.id === p.id,
                    );
                    const filtIdx = filteredProjects.findIndex(
                      (item) => item.id === p.id,
                    );
                    return (
                      <AdminStudioProjectCard
                        key={p.id}
                        project={p}
                        originalIndex={origIdx}
                        displayIndex={filtIdx}
                        totalCount={projects.length}
                        column="right"
                        currentTheme={currentTheme}
                        isDragOver={dragOverProjIdx === origIdx}
                        onDragStart={() => setDraggedProjIdx(origIdx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverProjIdx(origIdx);
                        }}
                        onDrop={(e) => handleDropProject(e, origIdx)}
                        onMoveUp={() => handleMoveProject(p.id, "up")}
                        onMoveDown={() => handleMoveProject(p.id, "down")}
                        onToggleFeatured={() => handleToggleFeatured(p.id)}
                        onEdit={() => {
                          openProjectEditor(p);
                        }}
                        onDelete={() => setDeletingProjectId(p.id)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Mobile / Tablet View: Sequential Linear Flow */}
              <div className="flex flex-col gap-20 lg:hidden">
                {filteredProjects.map((p, idx) => {
                  const origIdx = projects.findIndex(
                    (item) => item.id === p.id,
                  );
                  return (
                    <AdminStudioProjectCard
                      key={p.id}
                      project={p}
                      originalIndex={origIdx}
                      displayIndex={idx}
                      totalCount={projects.length}
                      column="left"
                      currentTheme={currentTheme}
                      isDragOver={dragOverProjIdx === origIdx}
                      onDragStart={() => setDraggedProjIdx(origIdx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverProjIdx(origIdx);
                      }}
                      onDrop={(e) => handleDropProject(e, origIdx)}
                      onMoveUp={() => handleMoveProject(p.id, "up")}
                      onMoveDown={() => handleMoveProject(p.id, "down")}
                      onToggleFeatured={() => handleToggleFeatured(p.id)}
                      onEdit={() => {
                        openProjectEditor(p);
                      }}
                      onDelete={() => setDeletingProjectId(p.id)}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* =========================================================================
          MODAL 1: 6-STEP PROJECT & CASE STUDY WIZARD
          Fixed title + Save button + compact horizontal stepper + fixed footer.
         ========================================================================= */}
      <AdminModal
        isOpen={Boolean(editingProject)}
        onClose={() => {
          setEditingProject(null);
          setInitialProjectSnapshot("");
          setProjectModalStep(1);
        }}
        title={
          isEditProjectMode
            ? `Edit Project: ${editingProject?.title || "Untitled"}`
            : "Add New Project"
        }
        headerActions={
          isEditProjectMode ? (
            <button
              type="submit"
              form="project-wizard-form"
              disabled={!hasUnsavedProjectChanges || isPending}
              style={
                hasUnsavedProjectChanges && !isPending
                  ? {
                      backgroundColor: currentTheme.primary,
                      color: currentTheme.contrastText,
                      boxShadow: `0 0 14px ${currentTheme.glow}`,
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-semibold text-xs tracking-tight transition-all ${
                hasUnsavedProjectChanges && !isPending
                  ? "cursor-pointer hover:brightness-110"
                  : "bg-white/[0.05] text-neutral-500 border border-white/[0.08] cursor-not-allowed"
              }`}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Check size={13} />
              )}
              <span>Save Changes</span>
            </button>
          ) : undefined
        }
        stickyHeader={
          editingProject ? (
            <div className="flex items-start justify-between px-0.5">
              {PROJECT_WIZARD_STEPS.map((item, idx) => {
                const isCompleted = item.step < projectModalStep;
                const isActive = item.step === projectModalStep;
                const isLast = idx === PROJECT_WIZARD_STEPS.length - 1;

                return (
                  <React.Fragment key={item.step}>
                    <button
                      type="button"
                      onClick={() => handleGoToProjectStep(item.step)}
                      className="group flex flex-col items-center gap-1 shrink-0 cursor-pointer focus:outline-none"
                      title={
                        isEditProjectMode
                          ? `Jump to ${item.label}`
                          : `Step ${item.step}: ${item.label}`
                      }
                    >
                      <span
                        className="size-6 rounded-full flex items-center justify-center transition-all duration-200"
                        style={
                          isCompleted
                            ? {
                                backgroundColor: currentTheme.primary,
                                boxShadow: `0 0 10px ${currentTheme.glow}`,
                              }
                            : isActive
                              ? {
                                  backgroundColor: "#0c0e14",
                                  border: `2px solid ${currentTheme.primary}`,
                                  boxShadow: `0 0 10px ${currentTheme.glow}`,
                                }
                              : {
                                  backgroundColor: "#0c0e14",
                                  border: "1.5px solid rgba(255,255,255,0.18)",
                                }
                        }
                      >
                        {isCompleted ? (
                          <Check
                            size={12}
                            strokeWidth={2.75}
                            className="text-white"
                          />
                        ) : isActive ? (
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: currentTheme.primary }}
                          />
                        ) : (
                          <span className="size-1.5 rounded-full bg-white/25 group-hover:bg-white/45 transition-colors" />
                        )}
                      </span>

                      <span
                        className={`text-[10px] font-mono tracking-tight leading-none transition-colors ${
                          isActive
                            ? "text-white font-semibold"
                            : isCompleted
                              ? "text-neutral-300 group-hover:text-white"
                              : "text-neutral-500 group-hover:text-neutral-300"
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>

                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className="h-[2px] flex-1 mt-3 mx-1 sm:mx-1.5 rounded-full transition-colors duration-200"
                        style={{
                          backgroundColor: isCompleted
                            ? currentTheme.primary
                            : "rgba(255,255,255,0.12)",
                        }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          ) : undefined
        }
        stickyFooter={
          editingProject ? (
            isEditProjectMode ? (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setInitialProjectSnapshot("");
                    setProjectModalStep(1);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-mono text-neutral-400 hover:text-white hover:bg-white/[0.05] border border-white/[0.08] transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={projectModalStep === 1}
                    onClick={() =>
                      setProjectModalStep(
                        (projectModalStep - 1) as ProjectWizardStep,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-mono text-neutral-200 border border-white/[0.1] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft size={13} />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={projectModalStep === 6}
                    onClick={() =>
                      setProjectModalStep(
                        (projectModalStep + 1) as ProjectWizardStep,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-xs font-mono text-white border border-white/[0.12] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <span>Next</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                {projectModalStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setInitialProjectSnapshot("");
                      setProjectModalStep(1);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-mono text-neutral-400 hover:text-white hover:bg-white/[0.05] border border-white/[0.08] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setProjectModalStep(
                        (projectModalStep - 1) as ProjectWizardStep,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-mono text-neutral-200 border border-white/[0.1] transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>
                      Back: {PROJECT_WIZARD_STEPS[projectModalStep - 2]?.label}
                    </span>
                  </button>
                )}

                {projectModalStep < 6 ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleGoToProjectStep(
                        (projectModalStep + 1) as ProjectWizardStep,
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black font-semibold text-xs tracking-tight transition-all cursor-pointer"
                  >
                    <span>
                      Next: {PROJECT_WIZARD_STEPS[projectModalStep]?.label}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="project-wizard-form"
                    disabled={isPending}
                    style={{
                      backgroundColor: currentTheme.primary,
                      color: currentTheme.contrastText,
                      boxShadow: `0 0 18px ${currentTheme.glow}`,
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2 rounded-xl font-semibold text-xs tracking-tight transition-all cursor-pointer hover:brightness-110 disabled:opacity-50"
                  >
                    {isPending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                    <span>Create Project</span>
                  </button>
                )}
              </div>
            )
          ) : undefined
        }
        maxWidth="max-w-3xl"
      >
        {editingProject && (
          <form
            id="project-wizard-form"
            onSubmit={handleSaveProject}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                (e.target as HTMLElement)?.tagName === "INPUT"
              ) {
                e.preventDefault();
              }
            }}
            className="space-y-5"
          >

            {/* ================= STEP 1: BASICS, VISUALS, LINKS & CORE STACK ================= */}
            {projectModalStep === 1 && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="space-y-1.5 sm:col-span-6">
                    <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                      Project Title *
                    </label>
                    <input
                      type="text"
                      value={editingProject.title || ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          title: e.target.value,
                        })
                      }
                      placeholder="e.g. Vireo"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-4">
                    <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                      Category *
                    </label>
                    <select
                      value={editingProject.category || "Full Stack"}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          category: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 rounded-xl bg-[#0c0e14] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white font-sans"
                    >
                      <option value="Full Stack">Full Stack</option>
                      <option value="Frontend">Frontend</option>
                      <option value="Backend">Backend</option>
                      <option value="App">App</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                      Year *
                    </label>
                    <input
                      type="text"
                      value={editingProject.year || ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          year: e.target.value,
                        })
                      }
                      placeholder="2026"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    Tagline / Short Description *
                  </label>
                  <input
                    type="text"
                    value={editingProject.tagline || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        tagline: e.target.value,
                      })
                    }
                    placeholder="e.g. Real-time collaborative workspace with integrated payments and media pipelines"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans"
                  />
                </div>

                {/* DUAL MOCKUP IMAGES UPLOAD */}
                <div className="space-y-3 p-4 rounded-2xl bg-black/40 border border-white/[0.08]">
                  <span className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-semibold">
                    Product Visuals (Screen 1 &amp; Screen 2 Hover Reveal)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Screen 1 */}
                    <div className="space-y-2.5 p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.08]">
                      <label className="text-xs font-mono text-neutral-300 block font-medium">
                        Screen 1: Main Thumbnail *
                      </label>

                      <div className="relative w-full h-36 rounded-xl overflow-hidden bg-neutral-950 border border-white/10 flex items-center justify-center">
                        {editingProject.preview_image ? (
                          <Image
                            src={editingProject.preview_image}
                            alt="Main Thumbnail"
                            fill
                            className="object-cover object-top"
                          />
                        ) : (
                          <span className="text-xs font-mono text-neutral-500">
                            No thumbnail uploaded
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={uploadingProjMain}
                          onClick={() => projMainFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-mono text-white border border-white/[0.12] transition-all cursor-pointer disabled:opacity-50"
                        >
                          {uploadingProjMain ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <UploadCloud size={14} />
                          )}
                          <span>
                            {editingProject.preview_image
                              ? "Change Image"
                              : "Upload Image"}
                          </span>
                        </button>
                        <input
                          ref={projMainFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadProjectMain}
                          className="hidden"
                        />

                        {editingProject.preview_image && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProject({
                                ...editingProject,
                                preview_image: "",
                              })
                            }
                            className="p-2 text-neutral-400 hover:text-rose-400 cursor-pointer"
                            title="Remove Image"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Screen 2 */}
                    <div className="space-y-2.5 p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.08]">
                      <label className="text-xs font-mono text-neutral-300 block font-medium">
                        Screen 2: Secondary Mockup
                      </label>

                      <div className="relative w-full h-36 rounded-xl overflow-hidden bg-neutral-950 border border-white/10 flex items-center justify-center">
                        {editingProject.hover_image ? (
                          <Image
                            src={editingProject.hover_image}
                            alt="Hover Mockup"
                            fill
                            className="object-cover object-top"
                          />
                        ) : (
                          <span className="text-xs font-mono text-neutral-500">
                            No secondary mockup
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={uploadingProjHover}
                          onClick={() => projHoverFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-mono text-white border border-white/[0.12] transition-all cursor-pointer disabled:opacity-50"
                        >
                          {uploadingProjHover ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <UploadCloud size={14} />
                          )}
                          <span>
                            {editingProject.hover_image
                              ? "Change Mockup"
                              : "Upload Mockup"}
                          </span>
                        </button>
                        <input
                          ref={projHoverFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadProjectHover}
                          className="hidden"
                        />

                        {editingProject.hover_image && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProject({
                                ...editingProject,
                                hover_image: "",
                              })
                            }
                            className="p-2 text-neutral-400 hover:text-rose-400 cursor-pointer"
                            title="Remove Mockup"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Demo URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    value={editingProject.live_url || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        live_url: e.target.value,
                      })
                    }
                    placeholder="https://your-project.vercel.app"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-mono"
                  />
                </div>

                {/* Repositories */}
                <div className="space-y-3 p-4 rounded-2xl bg-black/40 border border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
                      GitHub Repositories
                    </span>

                    <div className="flex items-center gap-2">
                      {!showClientRepoInput && (
                        <button
                          type="button"
                          onClick={() => setShowClientRepoInput(true)}
                          className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-neutral-200 hover:text-white border border-white/[0.1] cursor-pointer"
                        >
                          + Frontend Repo
                        </button>
                      )}
                      {!showServerRepoInput && (
                        <button
                          type="button"
                          onClick={() => setShowServerRepoInput(true)}
                          className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-neutral-200 hover:text-white border border-white/[0.1] cursor-pointer"
                        >
                          + Backend Repo
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-neutral-400 block">
                      Main / Combined GitHub Repo
                    </label>
                    <input
                      type="url"
                      value={editingProject.github_url || ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          github_url: e.target.value,
                        })
                      }
                      placeholder="https://github.com/rohan-mia/..."
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-mono"
                    />
                  </div>

                  {showClientRepoInput && (
                    <div className="space-y-1.5 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono text-neutral-400 block">
                          Client / Frontend Repo URL
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setShowClientRepoInput(false);
                            setEditingProject({
                              ...editingProject,
                              client_url: "",
                            });
                          }}
                          className="text-xs font-mono text-neutral-400 hover:text-rose-400 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="url"
                        value={editingProject.client_url || ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            client_url: e.target.value,
                          })
                        }
                        placeholder="https://github.com/rohan-mia/...-client"
                        className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-mono"
                      />
                    </div>
                  )}

                  {showServerRepoInput && (
                    <div className="space-y-1.5 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono text-neutral-400 block">
                          Server / Backend Repo URL
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setShowServerRepoInput(false);
                            setEditingProject({
                              ...editingProject,
                              server_url: "",
                            });
                          }}
                          className="text-xs font-mono text-neutral-400 hover:text-rose-400 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="url"
                        value={editingProject.server_url || ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            server_url: e.target.value,
                          })
                        }
                        placeholder="https://github.com/rohan-mia/...-server"
                        className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Core Tech Stack */}
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    Core Tech Stack *
                  </label>
                  <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-black/40 border border-white/[0.1] min-h-[52px] items-center">
                    {(() => {
                      const stack = Array.isArray(editingProject.tech_stack)
                        ? editingProject.tech_stack
                        : [];
                      if (stack.length === 0) {
                        return (
                          <span className="text-xs text-neutral-500 font-mono italic">
                            No technologies added yet. Type below to pick.
                          </span>
                        );
                      }
                      return stack.map((tech, idx) => {
                        const meta =
                          initialTechIconMap[tech.toLowerCase().trim()];
                        return (
                          <div
                            key={idx}
                            className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/[0.1]"
                          >
                            <TechBadge
                              name={tech}
                              iconSlug={meta?.iconSlug}
                              brandColor={meta?.brandColor}
                              size="sm"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updated = stack.filter(
                                  (_, i) => i !== idx,
                                );
                                setEditingProject({
                                  ...editingProject,
                                  tech_stack: updated,
                                });
                              }}
                              className="text-neutral-400 hover:text-rose-400 p-0.5 cursor-pointer transition-colors"
                              title={`Remove ${tech}`}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <TechAutocompleteInput
                    onAddTech={(tech) => {
                      const currentStack = Array.isArray(
                        editingProject.tech_stack,
                      )
                        ? editingProject.tech_stack
                        : [];
                      if (tech && !currentStack.includes(tech)) {
                        setEditingProject({
                          ...editingProject,
                          tech_stack: [...currentStack, tech],
                        });
                      }
                    }}
                    placeholder="Type tech name (e.g. Next.js, PostgreSQL, Socket.io)..."
                  />
                </div>
              </div>
            )}

            {/* ================= STEP 2: STORY (ROLE, AUDIENCE, OVERVIEW, WHY, PROBLEM) ================= */}
            {projectModalStep === 2 && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                      Your Role *
                    </label>
                    <input
                      type="text"
                      value={editingProject.role || ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          role: e.target.value,
                        })
                      }
                      placeholder="e.g. Solo Full-Stack Engineer"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                      Built For (Target Audience) *
                    </label>
                    <input
                      type="text"
                      value={editingProject.target_audience || ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          target_audience: e.target.value,
                        })
                      }
                      placeholder="e.g. Engineering teams, product managers"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    Overview * (What the project does)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProject.overview || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        overview: e.target.value,
                      })
                    }
                    placeholder="Clear summary of what this platform does and how it helps users..."
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans leading-relaxed resize-y min-h-[116px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    Why I Built This * (Motivation &amp; Context)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProject.why_i_built_this || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        why_i_built_this: e.target.value,
                      })
                    }
                    placeholder="Explain why you built this project and what gap it fills..."
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans leading-relaxed resize-y min-h-[116px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    The Core Problem * (Pain Point / Bottleneck)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProject.problem || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        problem: e.target.value,
                      })
                    }
                    placeholder="Describe the core technical or workflow problem this project solves..."
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans leading-relaxed resize-y min-h-[116px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  />
                </div>
              </div>
            )}

            {/* ================= STEP 3: KEY FEATURES ================= */}
            {projectModalStep === 3 && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <ProjectRepeater
                  title="Key Features"
                  itemLabel="Feature"
                  items={editingProject.key_features || []}
                  maxItems={8}
                  fields={[
                    {
                      key: "title",
                      label: "Feature Title *",
                      placeholder: "e.g. Atomic Slot Locking",
                    },
                    {
                      key: "description",
                      label: "Feature Description *",
                      placeholder:
                        "Describe what this feature does and why it matters for users.",
                      multiline: true,
                    },
                  ]}
                  onChange={(key_features) =>
                    setEditingProject({ ...editingProject, key_features })
                  }
                />
              </div>
            )}

            {/* ================= STEP 4: ARCHITECTURE (SOLUTION, LAYERS, DECISIONS) ================= */}
            {projectModalStep === 4 && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 block font-medium">
                    The Solution * (How It Works)
                  </label>
                  <textarea
                    rows={5}
                    value={editingProject.solution || ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        solution: e.target.value,
                      })
                    }
                    placeholder="Explain how the architecture and workflows solve the problem end-to-end..."
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans leading-relaxed resize-y min-h-[132px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  />
                </div>

                <ProjectRepeater
                  title="System Layers"
                  itemLabel="Layer"
                  items={editingProject.system_breakdown || []}
                  techIconMap={initialTechIconMap}
                  fields={[
                    {
                      key: "layer",
                      label: "Layer Name *",
                      placeholder:
                        "e.g. Frontend Interface, API & Realtime, Data Layer",
                    },
                    {
                      key: "description",
                      label: "Layer Responsibility *",
                      placeholder: "Explain what this layer handles.",
                      multiline: true,
                    },
                    {
                      key: "technologies",
                      label: "Technologies *",
                      placeholder:
                        "Type tech name (e.g. Next.js, Node.js, PostgreSQL, Socket.io)...",
                      techPicker: true,
                    },
                  ]}
                  onChange={(system_breakdown) =>
                    setEditingProject({
                      ...editingProject,
                      system_breakdown,
                    })
                  }
                />

                <ProjectRepeater
                  title="Key Technical Decisions"
                  itemLabel="Decision"
                  items={editingProject.technical_decisions || []}
                  fields={[
                    {
                      key: "decision",
                      label: "Decision *",
                      placeholder:
                        "e.g. Separate PostgreSQL & MongoDB by domain",
                    },
                    {
                      key: "rationale",
                      label: "Why (Rationale) *",
                      placeholder: "Why this approach was chosen.",
                      multiline: true,
                    },
                    {
                      key: "tradeoff",
                      label: "Tradeoff *",
                      placeholder: "What was gained or sacrificed.",
                      multiline: true,
                    },
                  ]}
                  onChange={(technical_decisions) =>
                    setEditingProject({
                      ...editingProject,
                      technical_decisions,
                    })
                  }
                />
              </div>
            )}

            {/* ================= STEP 5: CHALLENGES & FIXES ================= */}
            {projectModalStep === 5 && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <ProjectRepeater
                  title="Challenges & Fixes"
                  itemLabel="Challenge"
                  items={editingProject.challenges || []}
                  fields={[
                    {
                      key: "title",
                      label: "Challenge Title *",
                      placeholder: "e.g. Simultaneous Checkout Race Condition",
                    },
                    {
                      key: "description",
                      label: "Problem *",
                      placeholder: "What went wrong or risked breaking?",
                      multiline: true,
                    },
                    {
                      key: "resolution",
                      label: "Fix *",
                      placeholder: "How did you engineer the fix?",
                      multiline: true,
                    },
                    {
                      key: "impact",
                      label: "Outcome *",
                      placeholder: "What improved after the fix?",
                      multiline: true,
                    },
                  ]}
                  onChange={(challenges) =>
                    setEditingProject({ ...editingProject, challenges })
                  }
                />
              </div>
            )}

            {/* ================= STEP 6: WHAT I LEARNED & OPTIONAL METRICS ================= */}
            {projectModalStep === 6 && (
              <div className="space-y-7 animate-in fade-in duration-150">
                {/* Primary: Structured What I Learned Takeaways */}
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-neutral-200 font-semibold block">
                        What I Learned *
                      </span>
                      <span className="text-[11px] font-sans text-neutral-500">
                        Key engineering takeaways, reflections, or what you would improve next.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProject({
                          ...editingProject,
                          what_i_learned: [
                            ...(editingProject.what_i_learned || []),
                            "",
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-mono text-white transition-colors cursor-pointer shrink-0"
                    >
                      <Plus size={13} /> Add Takeaway
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(editingProject.what_i_learned &&
                    editingProject.what_i_learned.length > 0
                      ? editingProject.what_i_learned
                      : [""]
                    ).map((lesson, idx, arr) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.09] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border"
                              style={{
                                color: currentTheme.primary,
                                borderColor: `${currentTheme.primary}35`,
                                backgroundColor: `${currentTheme.primary}12`,
                              }}
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                              Takeaway
                            </span>
                          </div>
                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = arr.filter(
                                  (_, itemIdx) => itemIdx !== idx,
                                );
                                setEditingProject({
                                  ...editingProject,
                                  what_i_learned: updated,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <X size={12} /> Remove
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={3}
                          value={lesson}
                          placeholder="e.g. Moving state-critical validation into database transactions eliminated race conditions better than client-side checks."
                          onChange={(e) => {
                            const updated = [...arr];
                            updated[idx] = e.target.value;
                            setEditingProject({
                              ...editingProject,
                              what_i_learned: updated,
                            });
                          }}
                          className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-white/35 focus:outline-none text-sm text-white placeholder:text-neutral-500 font-sans leading-relaxed resize-y min-h-[88px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Secondary: Optional Production Metrics */}
                <div className="pt-5 border-t border-white/[0.08] space-y-2">
                  <p className="text-xs text-neutral-500 font-sans">
                    Optional — only add metrics if this project has real, verifiable numbers. Leave empty to hide the metrics bar on the project page.
                  </p>
                  <ProjectRepeater
                    title="Production Metrics (Optional)"
                    itemLabel="Metric"
                    items={editingProject.metrics || []}
                    fields={[
                      {
                        key: "label",
                        label: "Metric Label",
                        placeholder: "e.g. Booking Conflicts",
                      },
                      {
                        key: "value",
                        label: "Metric Value",
                        placeholder: "e.g. 0%",
                      },
                      {
                        key: "description",
                        label: "Short Context",
                        placeholder: "Brief explanation of this outcome.",
                      },
                    ]}
                    onChange={(metrics) =>
                      setEditingProject({ ...editingProject, metrics })
                    }
                  />
                </div>
              </div>
            )}
          </form>
        )}
      </AdminModal>

      {/* =========================================================================
          MODAL 2: EDIT / CREATE FEATURED CASE STUDY (Empty Placeholders)
         ========================================================================= */}
      <AdminModal
        isOpen={Boolean(editingFeatured)}
        onClose={() => setEditingFeatured(null)}
        title={
          editingFeatured?.id
            ? "Edit Homepage Featured Case Study"
            : "Create Featured Case Study"
        }
        subtitle="Configures the dual-screen mockup & right-side showcase on the Homepage"
        maxWidth="max-w-3xl"
      >
        {editingFeatured && (
          <form onSubmit={handleSaveFeatured} className="space-y-6">
            {/* 1. Identity & Headings */}
            <div className="space-y-4 p-4 rounded-2xl bg-black/40 border border-white/[0.06]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 block font-semibold">
                1. Case Study Identity & Heading
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    Project Title * (1 - 3 Words)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingFeatured.title || ""}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        title: e.target.value,
                      })
                    }
                    placeholder="e.g. Reserva"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-white/30 focus:outline-none text-xs text-white placeholder:text-neutral-600 font-mono font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    Category *
                  </label>
                  <select
                    value={editingFeatured.category || "Full Stack"}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        category: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e14] border border-white/[0.08] focus:border-white/30 focus:outline-none text-xs text-white font-mono"
                  >
                    <option value="Full Stack">Full Stack</option>
                    <option value="Frontend">Frontend</option>
                    <option value="Backend">Backend</option>
                    <option value="App">App</option>
                    <option value="Platform">Platform</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5 sm:col-span-3">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    Card Tagline *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingFeatured.tagline || ""}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        tagline: e.target.value,
                      })
                    }
                    placeholder="e.g. Instant facility booking with atomic concurrency locks"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-white/30 focus:outline-none text-xs text-white placeholder:text-neutral-600 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    Year
                  </label>
                  <input
                    type="text"
                    value={editingFeatured.year || ""}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        year: e.target.value,
                      })
                    }
                    placeholder="2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-white/30 focus:outline-none text-xs text-white placeholder:text-neutral-600 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 2. DUAL SCREEN IMAGES UPLOAD (Protected Links) */}
            <div className="space-y-4 p-4 rounded-2xl bg-black/40 border border-white/[0.06]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 block font-semibold">
                2. Dual Screen Images (Mockup on Hover)
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Screen 1: Main Preview Thumbnail */}
                <div className="space-y-2 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-white block font-medium">
                    Screen 1: Main Preview Thumbnail *
                  </label>

                  <div className="relative w-full h-32 rounded-xl overflow-hidden bg-neutral-950 border border-white/10 flex items-center justify-center">
                    {editingFeatured.preview_image ? (
                      <Image
                        src={editingFeatured.preview_image}
                        alt="Screen 1 Preview"
                        fill
                        className="object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-mono text-neutral-600">
                        No image uploaded
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={uploadingFeatMain}
                      onClick={() => featMainFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-white border border-white/[0.1] transition-all cursor-pointer disabled:opacity-50"
                    >
                      {uploadingFeatMain ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <UploadCloud size={13} />
                      )}
                      <span>
                        {editingFeatured.preview_image
                          ? "Change Screen 1"
                          : "Upload Screen 1"}
                      </span>
                    </button>
                    <input
                      ref={featMainFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadFeaturedMain}
                      className="hidden"
                    />

                    {editingFeatured.preview_image && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingFeatured({
                            ...editingFeatured,
                            preview_image: "",
                          })
                        }
                        className="p-1.5 text-neutral-400 hover:text-rose-400"
                        title="Remove Image"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Screen 2: Hover Reveal Image */}
                <div className="space-y-2 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-white block font-medium">
                    Screen 2: Hover Reveal Mockup (Secondary)
                  </label>

                  <div className="relative w-full h-32 rounded-xl overflow-hidden bg-neutral-950 border border-white/10 flex items-center justify-center">
                    {editingFeatured.hover_image ? (
                      <Image
                        src={editingFeatured.hover_image}
                        alt="Screen 2 Hover Preview"
                        fill
                        className="object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-mono text-neutral-600">
                        No hover mockup uploaded
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={uploadingFeatHover}
                      onClick={() => featHoverFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-mono text-emerald-300 border border-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {uploadingFeatHover ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <UploadCloud size={13} />
                      )}
                      <span>
                        {editingFeatured.hover_image
                          ? "Change Screen 2"
                          : "Upload Screen 2"}
                      </span>
                    </button>
                    <input
                      ref={featHoverFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadFeaturedHover}
                      className="hidden"
                    />

                    {editingFeatured.hover_image && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingFeatured({
                            ...editingFeatured,
                            hover_image: "",
                          })
                        }
                        className="p-1.5 text-neutral-400 hover:text-rose-400"
                        title="Remove Hover Mockup"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. RIGHT-SIDE SHOWCASE CONTENT */}
            <div className="space-y-4 p-4 rounded-2xl bg-black/40 border border-white/[0.06]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 block font-semibold">
                3. Right-Side Viewport Content (Fixed Sticky Column)
              </span>

              {/* Overview */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                  Overview / Summary * (Calibrated: 25 - 35 words)
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingFeatured.overview || ""}
                  onChange={(e) =>
                    setEditingFeatured({
                      ...editingFeatured,
                      overview: e.target.value,
                    })
                  }
                  placeholder="e.g. Reserva is a high-throughput facility reservation platform engineered with Next.js and MongoDB. It addresses concurrency bottlenecks through atomic locks and dynamic pricing."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-white/30 focus:outline-none text-xs text-white placeholder:text-neutral-600 font-mono resize-none"
                />
              </div>

              {/* 4 Key Feature Highlights */}
              <div className="space-y-3">
                <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                  Key Features Highlights (✦ Exactly 4 Points)
                </label>

                <div className="space-y-2.5">
                  {[0, 1, 2, 3].map((fIndex) => {
                    const feat = editingFeatured.key_features?.[fIndex] || {
                      title: "",
                      description: "",
                    };
                    return (
                      <div
                        key={fIndex}
                        className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-2"
                      >
                        <div className="space-y-1 sm:col-span-1">
                          <input
                            type="text"
                            value={feat.title || ""}
                            onChange={(e) => {
                              const updated = [
                                ...(editingFeatured.key_features || []),
                              ];
                              while (updated.length < 4)
                                updated.push({ title: "", description: "" });
                              updated[fIndex] = {
                                ...updated[fIndex],
                                title: e.target.value,
                              };
                              setEditingFeatured({
                                ...editingFeatured,
                                key_features: updated,
                              });
                            }}
                            placeholder={
                              fIndex === 0
                                ? "✦ Point 1 Title"
                                : fIndex === 1
                                  ? "✦ Point 2 Title"
                                  : fIndex === 2
                                    ? "✦ Point 3 Title"
                                    : "✦ Point 4 Title"
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs text-white placeholder:text-neutral-600 font-mono"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <input
                            type="text"
                            value={feat.description || ""}
                            onChange={(e) => {
                              const updated = [
                                ...(editingFeatured.key_features || []),
                              ];
                              while (updated.length < 4)
                                updated.push({ title: "", description: "" });
                              updated[fIndex] = {
                                ...updated[fIndex],
                                description: e.target.value,
                              };
                              setEditingFeatured({
                                ...editingFeatured,
                                key_features: updated,
                              });
                            }}
                            placeholder="Description of the architectural guarantee..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs text-white placeholder:text-neutral-600 font-mono"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tech Stack */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                  Technologies (Target: 8 - 10 Badges)
                </label>
                <div className="flex flex-wrap gap-2 mb-2 p-2 rounded-xl bg-black/40 border border-white/[0.08] min-h-[42px] items-center">
                  {(() => {
                    const stack = Array.isArray(editingFeatured.tech_stack)
                      ? editingFeatured.tech_stack
                      : [];
                    if (stack.length === 0) {
                      return (
                        <span className="text-xs text-neutral-600 font-mono italic">
                          No technologies added yet. Type below to pick.
                        </span>
                      );
                    }
                    return stack.map((tech, idx) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]"
                      >
                        <TechBadge name={tech} size="sm" />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = stack.filter((_, i) => i !== idx);
                            setEditingFeatured({
                              ...editingFeatured,
                              tech_stack: updated,
                            });
                          }}
                          className="text-neutral-400 hover:text-rose-400 p-0.5 cursor-pointer transition-colors"
                          title={`Remove ${tech}`}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ));
                  })()}
                </div>
                <TechAutocompleteInput
                  onAddTech={(tech) => {
                    const currentStack = Array.isArray(
                      editingFeatured.tech_stack,
                    )
                      ? editingFeatured.tech_stack
                      : [];
                    if (tech && !currentStack.includes(tech)) {
                      setEditingFeatured({
                        ...editingFeatured,
                        tech_stack: [...currentStack, tech],
                      });
                    }
                  }}
                  placeholder="Type tech name (e.g. Next.js, PostgreSQL, Docker)..."
                />
              </div>

              {/* External Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    Live Demo URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={editingFeatured.live_url || ""}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        live_url: e.target.value,
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-white placeholder:text-neutral-600 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block font-medium">
                    GitHub URL (All / Main)
                  </label>
                  <input
                    type="url"
                    value={editingFeatured.github_url || ""}
                    onChange={(e) =>
                      setEditingFeatured({
                        ...editingFeatured,
                        github_url: e.target.value,
                      })
                    }
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-white placeholder:text-neutral-600 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Submit Footer */}
            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingFeatured(null)}
                className="px-4 py-2 rounded-xl text-xs font-mono text-neutral-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs tracking-tight transition-all cursor-pointer disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}
                <span>
                  {editingFeatured.id
                    ? "Save Changes"
                    : "Create Featured Case Study"}
                </span>
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Delete Regular Project Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingProjectId)}
        title="Delete Project?"
        description="Are you sure you want to remove this project? This change is permanent and will delete it from Neon PostgreSQL."
        confirmText="Delete Project"
        confirmVariant="danger"
        isLoading={isPending}
        onConfirm={confirmDeleteProject}
        onClose={() => setDeletingProjectId(null)}
      />

      {/* Delete Featured Case Study Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingFeaturedId)}
        title="Remove Featured Case Study?"
        description="This will remove this case study from the homepage interactive showcase in PostgreSQL."
        confirmText="Remove"
        confirmVariant="danger"
        isLoading={isPending}
        onConfirm={confirmDeleteFeatured}
        onClose={() => setDeletingFeaturedId(null)}
      />
    </div>
  );
}

// =========================================================================
// ADMIN STUDIO PROJECT CARD (Exact 100% Surface Look + Admin Controls)
// Left of project name: Drag Handle (hand cursor) + Up/Down Order Buttons
// Right of project name: Edit & Delete buttons
// Center: Architectural Line with Junction Node
// Body: Full Dual-Screen Hover Slab + Circular Exploration Badge
// Footer: Full Tech Badges
// =========================================================================
interface AdminStudioProjectCardProps {
  project: DbProjectRow;
  originalIndex: number;
  displayIndex: number;
  totalCount: number;
  column: "left" | "right";
  currentTheme: any;
  isDragOver: boolean;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleFeatured: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function AdminStudioProjectCard({
  project,
  originalIndex,
  displayIndex,
  totalCount,
  column,
  currentTheme,
  isDragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onMoveUp,
  onMoveDown,
  onToggleFeatured,
  onEdit,
  onDelete,
}: AdminStudioProjectCardProps) {
  const indexNumber = String(displayIndex + 1).padStart(2, "0");
  const cardRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHoveringImage, setIsHoveringImage] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
    setIsHoveringImage(true);
  };

  const handleMouseLeave = () => {
    setIsHoveringImage(false);
  };

  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`group relative flex flex-col space-y-4 pb-8 sm:pb-10 lg:pb-0 transition-all duration-300 rounded-3xl p-1 -m-1 ${
        isDragOver ? "ring-2 ring-indigo-500 bg-indigo-500/10 scale-[1.01]" : ""
      }`}
    >
      {/* 1. Header Bar Above Card (Meta category & Year) */}
      <div className="flex items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-xs font-semibold text-neutral-400 tracking-wider shrink-0">
            {indexNumber}
          </span>
          <div className="h-px w-6 bg-neutral-700 hidden sm:block shrink-0" />
          <span className="font-mono text-xs text-neutral-400 uppercase tracking-widest shrink-0 hidden sm:inline">
            {project.category}
          </span>
          <span className="font-serif text-sm font-medium text-white truncate sm:hidden">
            {project.title}
          </span>
        </div>

        {/* Date / Year Pill */}
        {project.year && (
          <span className="shrink-0 rounded-full px-3.5 py-1 font-mono text-[10px] sm:text-[11px] bg-[#121316] border border-white/10 text-neutral-400 font-medium tracking-wider">
            {project.year}
          </span>
        )}
      </div>

      {/* 2. Project Name Row with Left Order Controls & Right Action Buttons */}
      <div className="flex items-center justify-between gap-3 px-1">
        {/* Left side: Drag Handle & Order Change Buttons + Project Name */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1 bg-[#121316] px-2 py-1 rounded-xl border border-white/10 shadow-sm shrink-0">
            <div
              className="cursor-grab active:cursor-grabbing p-0.5 text-neutral-400 hover:text-white transition-colors"
              title="Drag to reorder"
            >
              <GripVertical size={14} />
            </div>
            <button
              type="button"
              disabled={originalIndex === 0}
              onClick={(e) => {
                e.stopPropagation();
                onMoveUp();
              }}
              className="p-1 text-neutral-400 hover:text-white disabled:opacity-20 hover:bg-white/10 rounded transition-colors cursor-pointer"
              title="Move Up"
            >
              <ChevronUp size={13} />
            </button>
            <button
              type="button"
              disabled={originalIndex === totalCount - 1}
              onClick={(e) => {
                e.stopPropagation();
                onMoveDown();
              }}
              className="p-1 text-neutral-400 hover:text-white disabled:opacity-20 hover:bg-white/10 rounded transition-colors cursor-pointer"
              title="Move Down"
            >
              <ChevronDown size={13} />
            </button>
          </div>

          {/* Project Title */}
          <h2 className="font-serif font-normal text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight leading-tight truncate">
            {project.title}
          </h2>
        </div>

        {/* Right side: Edit & Delete buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleFeatured}
            className={`p-2 rounded-xl border transition-all cursor-pointer shadow-sm active:scale-95 ${
              project.featured
                ? "bg-amber-400/10 text-amber-300 border-amber-400/20 hover:bg-amber-400/20"
                : "bg-white/[0.04] text-neutral-400 border-white/[0.08] hover:text-amber-300 hover:border-amber-400/20"
            }`}
            title={
              project.featured ? "Remove from featured" : "Add to featured"
            }
            aria-label={
              project.featured ? "Remove from featured" : "Add to featured"
            }
          >
            <Star size={13} fill={project.featured ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white text-neutral-200 hover:text-black border border-white/15 transition-all text-xs font-mono font-medium cursor-pointer shadow-sm active:scale-95"
            title="Edit Project"
          >
            <Edit3 size={12} />
            <span className="hidden sm:inline">Edit</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 transition-all cursor-pointer shadow-sm active:scale-95"
            title="Delete Project"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* 3. Architectural Horizontal Line spanning full card width and connecting to the center vertical axis */}
      <div className="relative w-full py-1 pointer-events-none">
        <div className="relative w-full h-px bg-white/[0.08]">
          {/* Column 1 (Left): Extends 32px to the right to meet the center line */}
          {column === "left" && (
            <div className="hidden lg:block absolute right-0 top-0 w-[32px] translate-x-full h-px bg-white/[0.08]">
              {/* Junction Circle Node right on the center vertical line */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 size-2 rounded-full border border-white/40 bg-[#0c0e14] ring-4 ring-[#08090a]" />
            </div>
          )}

          {/* Column 2 (Right): Extends 32px to the left to meet the center line */}
          {column === "right" && (
            <div className="hidden lg:block absolute left-0 top-0 w-[32px] -translate-x-full h-px bg-white/[0.08]">
              {/* Junction Circle Node right on the center vertical line */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 size-2 rounded-full border border-white/40 bg-[#0c0e14] ring-4 ring-[#08090a]" />
            </div>
          )}
        </div>
      </div>

      {/* 4. Interactive Card Slab with Dual-Mockup Reveal & Cursor-Following Circle Badge */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={onEdit}
        className="group/card relative block aspect-[16/11] sm:aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[26px] sm:rounded-[30px] p-1.5 sm:p-2 bg-white/[0.04] border border-white/[0.08] hover:border-white/20 transition-all duration-300 ease-in-out hover:-translate-y-2 shadow-2xl"
      >
        <div className="relative flex size-full flex-col justify-between overflow-hidden rounded-[20px] sm:rounded-[24px] bg-black">
          {/* Full-Bleed Radiant Gradient Canvas (strictly tied to project position) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-0 transition-all duration-500 ease-in-out group-hover/card:scale-105 group-hover/card:brightness-110"
            style={{
              background: getProjectPalette(Math.max(originalIndex, 0)).value,
            }}
          />

          {/* Subtle Contrast Overlay for Typography */}
          <div className="absolute inset-0 z-1 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none" />

          {/* Top Row: Tagline + Right Arrow */}
          <div className="z-10 flex w-full flex-row items-start justify-between gap-6 px-5 py-4 sm:px-6 sm:py-5">
            <h3 className="text-xs sm:text-sm md:text-base font-medium text-white/95 leading-snug max-w-[85%]">
              {project.tagline || project.overview}
            </h3>
            <ArrowRight className="size-5 shrink-0 text-white/90 transition-transform duration-200 ease-out group-hover/card:translate-x-1.5" />
          </div>

          {/* Floating Circle Exploration Badge on Hover */}
          <div
            aria-hidden="true"
            className={`absolute z-30 pointer-events-none select-none transition-all duration-150 ${
              isHoveringImage ? "opacity-100 scale-100" : "opacity-0 scale-50"
            }`}
            style={{
              left: `${mousePos.x}px`,
              top: `${mousePos.y}px`,
              transform: "translate(-50%, -50%)",
              transition:
                "transform 0.06s ease-out, opacity 0.15s ease-out, scale 0.15s ease-out",
            }}
          >
            <div className="relative size-[86px] sm:size-[92px] flex items-center justify-center">
              {/* Outer Fine Dotted Ring */}
              <div className="absolute inset-0 rounded-full border border-dotted border-white/80" />

              {/* Frosted Silver/Grey Annular Disc with Rotating Circular Text */}
              <div className="relative size-[76px] sm:size-[82px] rounded-full bg-[#d6dbe1]/92 backdrop-blur-md border border-white/40 shadow-[0_12px_36px_rgba(0,0,0,0.65)] flex items-center justify-center overflow-hidden">
                <svg
                  className="absolute inset-0 size-full animate-spin-slow pointer-events-none"
                  viewBox="0 0 100 100"
                >
                  <defs>
                    <path
                      id={`circle-path-admin-${project.id}`}
                      d="M 50, 50 m -33.5, 0 a 33.5,33.5 0 1,1 67,0 a 33.5,33.5 0 1,1 -67,0"
                    />
                  </defs>
                  <text className="font-sans text-[8.8px] sm:text-[9.2px] font-black uppercase tracking-[0.24em] fill-black">
                    <textPath
                      href={`#circle-path-admin-${project.id}`}
                      startOffset="0%"
                    >
                      EDIT • OPEN • STUDIO •
                    </textPath>
                  </text>
                </svg>

                {/* Solid Pure White Center Circle (Edit Core) */}
                <div className="relative z-10 size-9 sm:size-10 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] flex items-center justify-center border border-black/[0.08]">
                  <Edit3
                    className="size-4.5 sm:size-5 text-black"
                    strokeWidth={2.4}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Screenshot Platform Area: Dual-Screen Mockup on Hover */}
          <div className="absolute top-14 sm:top-18 md:top-20 right-3.5 left-3.5 sm:right-6 sm:left-6 bottom-0 z-10 flex flex-col items-center">
            <div className="relative w-full h-full flex items-end justify-center">
              {/* Screen 1 (Default Thumbnail / Tilts back to the left on hover) */}
              <div
                className={`w-full h-full rounded-t-xl sm:rounded-t-2xl border-t-2 border-x-2 border-white/40 shadow-[0_20px_50px_rgba(0,0,0,0.65)] overflow-hidden bg-black/90 relative transition-all duration-500 ease-out ${
                  project.hover_image
                    ? "group-hover/card:-rotate-6 group-hover/card:-translate-x-6 sm:group-hover/card:-translate-x-8 group-hover/card:scale-95 group-hover/card:opacity-85"
                    : "group-hover/card:scale-[1.02]"
                }`}
              >
                {project.preview_image ? (
                  <Image
                    src={project.preview_image}
                    alt={project.title}
                    fill
                    className="object-cover object-top transition-transform duration-700 group-hover/card:scale-105"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-neutral-500">
                    No Preview Image
                  </div>
                )}
              </div>

              {/* Screen 2 (Secondary Mockup / Slides up and in front on hover) */}
              {project.hover_image && (
                <div className="absolute inset-0 w-full h-full rounded-t-xl sm:rounded-t-2xl border-t-2 border-x-2 border-white/60 shadow-[0_30px_70px_rgba(0,0,0,0.85)] overflow-hidden bg-black/95 z-20 transition-all duration-500 ease-out opacity-0 translate-y-8 scale-90 pointer-events-none group-hover/card:opacity-100 group-hover/card:translate-y-0 group-hover/card:translate-x-4 sm:group-hover/card:translate-x-7 group-hover/card:rotate-2 group-hover/card:scale-100">
                  <Image
                    src={project.hover_image}
                    alt={`${project.title} Mockup Preview`}
                    fill
                    className="object-cover object-top"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Underneath the Card: Stylized Pill Tech Badges matching Surface */}
      <div className="flex flex-wrap items-center gap-2 pt-1 px-1">
        {(project.tech_stack || []).map((tech) => (
          <TechBadge key={tech} name={tech} />
        ))}
      </div>
    </article>
  );
}
