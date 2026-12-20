"use server";

import { assertAdmin } from "@/lib/admin";
import {
  getGalleryPhotosDb,
  insertGalleryPhotoDb,
  updateGalleryPhotoDb,
  deleteGalleryPhotoDb,
  updateGalleryPhotosOrderDb,
  DbGalleryPhotoRow,
} from "@/lib/db/gallery";
import { revalidatePath, updateTag } from "next/cache";
import { getCachedGalleryPhotos, PUBLIC_DATA_TAGS } from "@/lib/publicData";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import type { GalleryThumbnailCrop } from "@/lib/cloudinaryLoader";

/**
 * Public Server Action to fetch gallery images from PostgreSQL
 */
export async function getGalleryImages(): Promise<DbGalleryPhotoRow[]> {
  try {
    return await getCachedGalleryPhotos();
  } catch (err) {
    console.error("getGalleryImages error:", err);
    return [];
  }
}

export async function fetchAdminGallery(): Promise<{
  success: boolean;
  photos?: DbGalleryPhotoRow[];
  error?: string;
}> {
  try {
    await assertAdmin();
    const photos = await getGalleryPhotosDb();
    return { success: true, photos };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function saveAdminGalleryPhoto(data: {
  id?: string;
  src: string;
  title: string;
  category: string;
  caption?: string;
  date?: string;
  position?: string;
  thumbnail_crop?: GalleryThumbnailCrop | null;
  sort_order?: number;
}): Promise<{ success: boolean; photo?: DbGalleryPhotoRow; error?: string }> {
  try {
    await assertAdmin();
    if (!data.src?.trim() || !data.title?.trim()) {
      return { success: false, error: "Photo URL and Title are required." };
    }

    let photo: DbGalleryPhotoRow;
    if (data.id) {
      // Find existing photo to check if image URL was replaced
      const existingPhotos = await getGalleryPhotosDb();
      const existingPhoto = existingPhotos.find((p) => p.id === data.id);

      const updated = await updateGalleryPhotoDb(data.id, data);
      if (!updated)
        return { success: false, error: "Photo not found to update." };
      photo = updated;

      // If photo src changed, delete the old image from Cloudinary
      if (existingPhoto?.src && existingPhoto.src !== data.src) {
        await deleteCloudinaryAsset(existingPhoto.src);
      }
    } else {
      photo = await insertGalleryPhotoDb(data);
    }

    updateTag(PUBLIC_DATA_TAGS.gallery);
    revalidatePath("/gallery");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return { success: true, photo };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function removeAdminGalleryPhoto(
  id: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    // 1. Atomically delete and retrieve the deleted photo row
    const deletedPhoto = await deleteGalleryPhotoDb(id);
    if (!deletedPhoto) return { success: false, error: "Failed to delete photo or photo not found." };

    // 2. Permanently delete from Cloudinary
    if (deletedPhoto.src) {
      await deleteCloudinaryAsset(deletedPhoto.src);
    }

    updateTag(PUBLIC_DATA_TAGS.gallery);
    revalidatePath("/gallery");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function reorderAdminGalleryPhotos(
  orderedIds: string[],
): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    if (!orderedIds || orderedIds.length === 0) return { success: true };
    await updateGalleryPhotosOrderDb(orderedIds);

    updateTag(PUBLIC_DATA_TAGS.gallery);
    revalidatePath("/gallery");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchAdminGalleryCategories(): Promise<{
  success: boolean;
  categories: string[];
  error?: string;
}> {
  try {
    const { getGalleryCategoriesDb } = await import("@/lib/db/gallery");
    const categories = await getGalleryCategoriesDb();
    return { success: true, categories };
  } catch (err: any) {
    return {
      success: false,
      categories: ["Personal", "Travel", "Work", "Moments"],
      error: err.message,
    };
  }
}

export async function createAdminGalleryCategory(
  name: string,
): Promise<{ success: boolean; category?: string; error?: string }> {
  try {
    await assertAdmin();
    const cleanName = name.trim();
    if (!cleanName)
      return { success: false, error: "Category name cannot be empty." };

    const { insertGalleryCategoryDb } = await import("@/lib/db/gallery");
    const cat = await insertGalleryCategoryDb(cleanName);

    revalidatePath("/gallery");
    revalidatePath("/");
    return { success: true, category: cat };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
