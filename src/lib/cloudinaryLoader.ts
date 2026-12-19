import type { ImageLoaderProps } from "next/image";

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
