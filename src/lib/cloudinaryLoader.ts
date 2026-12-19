import type { ImageLoaderProps } from "next/image";

export interface GalleryThumbnailCrop {
  x: number;
  y: number;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
}

/**
 * Builds a non-destructive Cloudinary cropped thumbnail URL for a 4:3 gallery card
 * while keeping the stored original `src` untouched for fullscreen lightbox & SEO.
 */
export function getGalleryThumbnailUrl(
  src: string,
  crop?: GalleryThumbnailCrop | null,
): string {
  if (!src || !crop) return src;
  if (
    !Number.isFinite(crop.x) ||
    !Number.isFinite(crop.y) ||
    !Number.isFinite(crop.width) ||
    !Number.isFinite(crop.height) ||
    crop.width <= 0 ||
    crop.height <= 0
  ) {
    return src;
  }

  if (src.includes("res.cloudinary.com") && src.includes("/image/upload/")) {
    const [prefix, rawRest] = src.split("/image/upload/");
    if (!rawRest) return src;

    // Strip any existing transform segments so re-framing stays clean
    const segments = rawRest.split("/").filter(Boolean);
    const cleanedSegments: string[] = [];
    let passedTransforms = false;
    for (const seg of segments) {
      if (
        !passedTransforms &&
        (seg.includes(",") || /^(c|w|h|q|f|ar|g|x|y)_/.test(seg))
      ) {
        continue;
      }
      passedTransforms = true;
      cleanedSegments.push(seg);
    }

    if (cleanedSegments.length === 0) return src;

    const x = Math.max(0, Math.round(crop.x));
    const y = Math.max(0, Math.round(crop.y));
    const w = Math.max(1, Math.round(crop.width));
    const h = Math.max(1, Math.round(crop.height));

    return `${prefix}/image/upload/c_crop,x_${x},y_${y},w_${w},h_${h}/c_limit,w_960,f_auto,q_auto/${cleanedSegments.join("/")}`;
  }

  return src;
}

/**
 * Fallback focal object-position for non-Cloudinary or legacy gallery images.
 */
export function getGalleryCropObjectPosition(
  src: string,
  crop?: GalleryThumbnailCrop | null,
  fallbackPosition?: string,
): string {
  if (crop && src.includes("res.cloudinary.com") && src.includes("/image/upload/")) {
    return "50% 50%";
  }
  if (crop && crop.imageWidth > 0 && crop.imageHeight > 0) {
    const centerX = ((crop.x + crop.width / 2) / crop.imageWidth) * 100;
    const centerY = ((crop.y + crop.height / 2) / crop.imageHeight) * 100;
    return `${Math.min(100, Math.max(0, centerX)).toFixed(1)}% ${Math.min(100, Math.max(0, centerY)).toFixed(1)}%`;
  }
  return fallbackPosition || "center";
}

/**
 * Serves Cloudinary assets directly from Cloudinary's global CDN with native
 * width/format/quality transforms, bypassing Vercel's /_next/image proxy so
 * crawlers and mobile visitors never hit proxy timeouts or rate limits.
 */
export function cloudinaryImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src) return src;

  if (src.includes("res.cloudinary.com") && src.includes("/image/upload/")) {
    const [prefix, rest] = src.split("/image/upload/");
    if (!rest) return src;

    const firstSegment = rest.split("/")[0] || "";
    const hasTransform =
      firstSegment.includes(",") ||
      /^(c|w|h|q|f|ar|g)_/.test(firstSegment);

    if (hasTransform) {
      return src;
    }

    const q = quality ? `q_${quality}` : "q_auto";
    return `${prefix}/image/upload/f_auto,${q},w_${width}/${rest}`;
  }

  return src;
}
