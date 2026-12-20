"use server";

import { v2 as cloudinary } from "cloudinary";
import { assertAdmin } from "@/lib/admin";
import {
  extractCloudinaryPublicId,
  deleteCloudinaryAsset,
} from "@/lib/cloudinary";

export { extractCloudinaryPublicId };

export interface UploadImageResult {
  success: boolean;
  url?: string;
  public_id?: string;
  error?: string;
}

export interface SignedUploadParamsResult {
  success: boolean;
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  format?: string;
  error?: string;
}

/**
 * Generates short-lived signed Cloudinary upload parameters for direct browser uploads.
 * Allows uploading HEIC/HEIF and high-res WhatsApp document photos without hitting
 * serverless request body limits, while keeping CLOUDINARY_API_SECRET server-only.
 */
export async function getGalleryUploadSignature(options?: {
  convertToJpg?: boolean;
}): Promise<SignedUploadParamsResult> {
  try {
    await assertAdmin();

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return {
        success: false,
        error: "Cloudinary credentials are not configured on the server.",
      };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "portfolio_cms/gallery";
    const paramsToSign: Record<string, string | number> = {
      folder,
      timestamp,
    };

    if (options?.convertToJpg) {
      paramsToSign.format = "jpg";
    }

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      success: true,
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      format: options?.convertToJpg ? "jpg" : undefined,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to prepare upload.";
    return { success: false, error: message };
  }
}

export async function uploadImage(formData: FormData): Promise<UploadImageResult> {
  try {
    await assertAdmin();
    const file = formData.get("file") as File | null;
    if (!file) throw new Error("No file provided");

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return new Promise((resolve) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "portfolio_cms",
            resource_type: "auto",
          },
          (error, result) => {
            if (error || !result) {
              resolve({ success: false, error: error?.message || "Upload failed" });
            } else {
              resolve({
                success: true,
                url: result.secure_url,
                public_id: result.public_id,
              });
            }
          }
        )
        .end(buffer);
    });
  } catch (error: any) {
    console.error("Upload Error:", error);
    return { success: false, error: error?.message || "Upload failed" };
  }
}

export async function deleteImage(urlOrPublicId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    return await deleteCloudinaryAsset(urlOrPublicId);
  } catch (error: any) {
    console.error("Cloudinary Delete Error:", error);
    return { success: false, error: error?.message || "Delete failed" };
  }
}

export const deleteCloudinaryImage = deleteImage;
