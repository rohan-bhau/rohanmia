"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  UploadCloud,
  Check,
  ZoomIn,
  ZoomOut,
  Loader2,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import AdminModal from "@/components/admin/ui/AdminModal";
import { useThemeAccent } from "@/components/theme/ThemeProvider";
import { deleteImage, getGalleryUploadSignature } from "@/actions/upload";
import type { GalleryThumbnailCrop } from "@/lib/cloudinaryLoader";

const SUPPORTED_EXTENSION_RE = /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i;
const HEIC_EXTENSION_RE = /\.(heic|heif)$/i;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const CARD_ASPECT = 4 / 3;

interface GalleryFrameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (result: {
    url: string;
    crop: GalleryThumbnailCrop;
  }) => void;
  initialImageUrl?: string;
  initialCrop?: GalleryThumbnailCrop | null;
  title?: string;
  subtitle?: string;
}

function isSupportedPhotoFile(file: File): boolean {
  if (file.type && file.type.startsWith("image/")) return true;
  return SUPPORTED_EXTENSION_RE.test(file.name);
}

function isHeicFile(file: File): boolean {
  const lowerType = (file.type || "").toLowerCase();
  return (
    lowerType === "image/heic" ||
    lowerType === "image/heif" ||
    HEIC_EXTENSION_RE.test(file.name)
  );
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function getBaseRenderSize(
  viewportW: number,
  viewportH: number,
  naturalW: number,
  naturalH: number,
): { baseW: number; baseH: number } {
  if (viewportW <= 0 || viewportH <= 0 || naturalW <= 0 || naturalH <= 0) {
    return { baseW: viewportW, baseH: viewportH };
  }
  const imgAspect = naturalW / naturalH;
  if (imgAspect > CARD_ASPECT) {
    return {
      baseH: viewportH,
      baseW: viewportH * imgAspect,
    };
  }
  return {
    baseW: viewportW,
    baseH: viewportW / imgAspect,
  };
}

function computeClampedPan(
  nextX: number,
  nextY: number,
  targetZoom: number,
  natSize: { w: number; h: number } | null,
  vpSize: { w: number; h: number },
): { x: number; y: number } {
  if (!natSize) return { x: 0, y: 0 };
  const { baseW, baseH } = getBaseRenderSize(vpSize.w, vpSize.h, natSize.w, natSize.h);
  const renderedW = baseW * targetZoom;
  const renderedH = baseH * targetZoom;
  const maxPanX = Math.max(0, (renderedW - vpSize.w) / 2);
  const maxPanY = Math.max(0, (renderedH - vpSize.h) / 2);
  return {
    x: clamp(nextX, -maxPanX, maxPanX),
    y: clamp(nextY, -maxPanY, maxPanY),
  };
}

function restoreCropTransform(
  crop: GalleryThumbnailCrop,
  natSize: { w: number; h: number },
  vpSize: { w: number; h: number },
): { zoom: number; pan: { x: number; y: number } } {
  const { baseW, baseH } = getBaseRenderSize(vpSize.w, vpSize.h, natSize.w, natSize.h);
  if (crop.width <= 0 || crop.height <= 0 || baseW <= 0 || baseH <= 0) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }

  const zoomFromW = (vpSize.w / baseW) * (natSize.w / crop.width);
  const zoomFromH = (vpSize.h / baseH) * (natSize.h / crop.height);
  const restoredZoom = clamp((zoomFromW + zoomFromH) / 2, 1, 3);

  const renderedW = baseW * restoredZoom;
  const renderedH = baseH * restoredZoom;
  const imgLeft = -(crop.x / natSize.w) * renderedW;
  const imgTop = -(crop.y / natSize.h) * renderedH;
  const rawPanX = imgLeft - (vpSize.w - renderedW) / 2;
  const rawPanY = imgTop - (vpSize.h - renderedH) / 2;

  return {
    zoom: restoredZoom,
    pan: computeClampedPan(rawPanX, rawPanY, restoredZoom, natSize, vpSize),
  };
}

function GalleryFrameModalContent({
  onClose,
  onConfirm,
  initialImageUrl = "",
  initialCrop = null,
  title = "Upload & Frame Gallery Photo",
  subtitle = "Full original is saved for fullscreen view. Drag and zoom to set the 4:3 card preview.",
}: Omit<GalleryFrameModalProps, "isOpen">) {
  const { currentTheme } = useThemeAccent();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const [imageUrl, setImageUrl] = useState<string>(initialImageUrl);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: 440,
    h: 330,
  });
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragOriginRef = useRef<{ pointerX: number; pointerY: number; panX: number; panY: number } | null>(null);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Track newly uploaded URLs in this modal session so cancelling does not leave orphans
  const sessionUploadsRef = useRef<string[]>([]);
  const restoredInitialCropRef = useRef<boolean>(false);

  // Measure the 4:3 viewfinder responsively via ResizeObserver callback
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [imageUrl]);

  const effectivePan = computeClampedPan(
    pan.x,
    pan.y,
    zoom,
    naturalSize,
    viewportSize,
  );

  const cleanupUnusedUploads = useCallback(async (keepUrl?: string) => {
    const toDelete = sessionUploadsRef.current.filter((url) => url !== keepUrl);
    sessionUploadsRef.current = keepUrl ? [keepUrl] : [];
    await Promise.all(toDelete.map((url) => deleteImage(url).catch(() => null)));
  }, []);

  const handleModalClose = () => {
    void cleanupUnusedUploads(initialImageUrl || undefined);
    onClose();
  };

  const handleImageLoaded = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

    const nat = { w: img.naturalWidth, h: img.naturalHeight };
    setNaturalSize(nat);

    const vpEl = viewportRef.current;
    const rect = vpEl?.getBoundingClientRect();
    const vp =
      rect && rect.width > 0 && rect.height > 0
        ? { w: rect.width, h: rect.height }
        : viewportSize;

    if (initialCrop && imageUrl === initialImageUrl && !restoredInitialCropRef.current) {
      const restored = restoreCropTransform(initialCrop, nat, vp);
      setZoom(restored.zoom);
      setPan(restored.pan);
      restoredInitialCropRef.current = true;
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!isSupportedPhotoFile(file)) {
      setErrorMsg(
        "Unsupported file type. Select a JPG, JPEG, PNG, WebP, AVIF, or HEIC/HEIF photo.",
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg("Photo exceeds the 25MB limit. Please choose a smaller file.");
      return;
    }

    setErrorMsg(null);
    setIsUploading(true);
    const heic = isHeicFile(file);
    setUploadStatus(
      heic
        ? "Converting HEIC and uploading full original to Cloudinary..."
        : "Uploading full original to Cloudinary...",
    );

    try {
      const sig = await getGalleryUploadSignature({ convertToJpg: heic });
      if (
        !sig.success ||
        !sig.cloudName ||
        !sig.apiKey ||
        !sig.signature ||
        !sig.timestamp ||
        !sig.folder
      ) {
        throw new Error(sig.error || "Could not sign Cloudinary upload request.");
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder);
      if (sig.format) {
        formData.append("format", sig.format);
      }

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      const uploadJson = (await uploadRes.json()) as {
        secure_url?: string;
        width?: number;
        height?: number;
        error?: { message?: string };
      };

      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error(
          uploadJson.error?.message || "Cloudinary rejected the uploaded image.",
        );
      }

      sessionUploadsRef.current.push(uploadJson.secure_url);
      restoredInitialCropRef.current = true;
      setImageUrl(uploadJson.secure_url);
      if (uploadJson.width && uploadJson.height) {
        setNaturalSize({ w: uploadJson.width, h: uploadJson.height });
      } else {
        setNaturalSize(null);
      }
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to upload photograph.";
      setErrorMsg(message);
    } finally {
      setIsUploading(false);
      setUploadStatus("");
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      panX: effectivePan.x,
      panY: effectivePan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || !naturalSize) return;
    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;
    setPan(
      computeClampedPan(
        dragOriginRef.current.panX + dx,
        dragOriginRef.current.panY + dy,
        zoom,
        naturalSize,
        viewportSize,
      ),
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Pointer capture already released
      }
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = clamp(nextZoom, 1, 3);
    setZoom(clampedZoom);
    setPan(
      computeClampedPan(effectivePan.x, effectivePan.y, clampedZoom, naturalSize, viewportSize),
    );
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    handleZoomChange(zoom + delta);
  };

  const handleConfirmFrame = async () => {
    if (!imageUrl || !naturalSize) {
      setErrorMsg("Wait for the photograph to finish loading before saving.");
      return;
    }

    const { baseW, baseH } = getBaseRenderSize(
      viewportSize.w,
      viewportSize.h,
      naturalSize.w,
      naturalSize.h,
    );
    const renderedW = baseW * zoom;
    const renderedH = baseH * zoom;
    const imgLeft = (viewportSize.w - renderedW) / 2 + effectivePan.x;
    const imgTop = (viewportSize.h - renderedH) / 2 + effectivePan.y;

    const scaleX = naturalSize.w / renderedW;
    const scaleY = naturalSize.h / renderedH;

    const cropX = clamp(Math.round(-imgLeft * scaleX), 0, Math.max(0, naturalSize.w - 1));
    const cropY = clamp(Math.round(-imgTop * scaleY), 0, Math.max(0, naturalSize.h - 1));
    const cropW = clamp(Math.round(viewportSize.w * scaleX), 1, naturalSize.w - cropX);
    const cropH = clamp(Math.round(viewportSize.h * scaleY), 1, naturalSize.h - cropY);

    await cleanupUnusedUploads(imageUrl);

    onConfirm({
      url: imageUrl,
      crop: {
        x: cropX,
        y: cropY,
        width: cropW,
        height: cropH,
        imageWidth: naturalSize.w,
        imageHeight: naturalSize.h,
      },
    });
  };

  const renderDims = naturalSize
    ? (() => {
        const { baseW, baseH } = getBaseRenderSize(
          viewportSize.w,
          viewportSize.h,
          naturalSize.w,
          naturalSize.h,
        );
        const w = baseW * zoom;
        const h = baseH * zoom;
        return {
          width: w,
          height: h,
          left: (viewportSize.w - w) / 2 + effectivePan.x,
          top: (viewportSize.h - h) / 2 + effectivePan.y,
        };
      })()
    : null;

  return (
    <AdminModal
      isOpen={true}
      onClose={handleModalClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-mono">
            {errorMsg}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.heic,.heif,.jpg,.jpeg,.png,.webp,.avif"
          className="hidden"
          onChange={handleFileChange}
        />

        {isUploading ? (
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-12 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2
              size={28}
              className="animate-spin"
              style={{ color: currentTheme.primary }}
            />
            <span className="text-xs font-semibold text-white">
              {uploadStatus || "Uploading photograph..."}
            </span>
            <span className="text-[11px] font-mono text-neutral-400">
              Full original resolution is preserved for lightbox &amp; SEO
            </span>
          </div>
        ) : !imageUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-white/15 hover:border-white/35 rounded-3xl p-10 flex flex-col items-center justify-center gap-3 cursor-pointer bg-white/[0.02] hover:bg-white/[0.04] transition-all group"
          >
            <div
              className="p-4 rounded-2xl bg-white/[0.04] group-hover:scale-110 transition-transform"
              style={{ color: currentTheme.primary }}
            >
              <UploadCloud size={32} />
            </div>
            <div className="text-center">
              <span className="text-xs font-semibold text-white block">
                Click to browse photograph
              </span>
              <span className="text-[11px] font-mono text-neutral-400 mt-1 block">
                JPG, JPEG, PNG, WebP, HEIC/HEIF (WhatsApp Docs supported) up to 25MB
              </span>
            </div>
          </button>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center">
              {/* Interactive 4:3 Card Preview Viewfinder */}
              <div
                ref={viewportRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                className={`relative w-full max-w-[440px] aspect-[4/3] rounded-2xl overflow-hidden bg-black border-2 select-none touch-none ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
                style={{ borderColor: currentTheme.primary }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Gallery card frame preview"
                  draggable={false}
                  onLoad={handleImageLoaded}
                  onError={() => {
                    setErrorMsg("Failed to load image preview from Cloudinary.");
                  }}
                  style={
                    renderDims
                      ? {
                          position: "absolute",
                          width: `${renderDims.width}px`,
                          height: `${renderDims.height}px`,
                          left: `${renderDims.left}px`,
                          top: `${renderDims.top}px`,
                          maxWidth: "none",
                          pointerEvents: "none",
                        }
                      : {
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          pointerEvents: "none",
                        }
                  }
                />

                {/* Rule-of-Thirds Composition Grid Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                </div>

                {!naturalSize && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <Loader2 size={22} className="animate-spin text-white" />
                  </div>
                )}
              </div>

              <span className="text-[11px] font-mono text-neutral-400 mt-2.5 text-center">
                Drag to position &bull; Card shows this exact 4:3 frame &bull; Click opens full original
              </span>
            </div>

            {/* Zoom Control */}
            <div className="flex items-center gap-3 px-1">
              <label htmlFor="gallery-frame-zoom" className="sr-only">
                Preview zoom
              </label>
              <ZoomOut size={14} className="text-neutral-500 shrink-0" />
              <input
                id="gallery-frame-zoom"
                type="range"
                min="1"
                max="3"
                step="0.02"
                value={zoom}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                className="w-full accent-white py-1 cursor-pointer"
              />
              <ZoomIn size={14} className="text-neutral-500 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Reset zoom and position"
                aria-label="Reset zoom and position"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
              >
                <RotateCcw size={13} />
              </button>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-neutral-400 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                <RefreshCw size={12} />
                <span>Upload a different photograph</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleModalClose}
            disabled={isUploading}
            className="px-4 py-2 rounded-xl text-xs font-mono text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>

          {imageUrl && !isUploading && (
            <button
              type="button"
              onClick={handleConfirmFrame}
              disabled={!naturalSize}
              style={{
                backgroundColor: currentTheme.primary,
                color: currentTheme.contrastText,
                boxShadow: `0 0 20px ${currentTheme.glow}`,
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs tracking-tight transition-all cursor-pointer disabled:opacity-50"
            >
              <Check size={14} />
              <span>Apply 4:3 Card Frame</span>
            </button>
          )}
        </div>
      </div>
    </AdminModal>
  );
}

export default function GalleryFrameModal({
  isOpen,
  initialImageUrl = "",
  initialCrop = null,
  ...rest
}: GalleryFrameModalProps) {
  if (!isOpen) return null;

  const instanceKey = `${initialImageUrl}|${initialCrop ? `${initialCrop.x},${initialCrop.y},${initialCrop.width},${initialCrop.height}` : "none"}`;

  return (
    <GalleryFrameModalContent
      key={instanceKey}
      initialImageUrl={initialImageUrl}
      initialCrop={initialCrop}
      {...rest}
    />
  );
}
