"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createArtworkFromImages } from "@/lib/artworks";
import { deleteAbandonedImages, insertImage } from "@/lib/images";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Stores one image that belongs to no artwork yet. It stays invisible until
 * `finishUpload` attaches it.
 */
export async function uploadImage(
  formData: FormData,
): Promise<{ imageId: string } | { error: string }> {
  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "No image was received." };
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return { error: `${file.name}: unsupported file type.` };
  }

  const data = Buffer.from(await file.arrayBuffer());
  try {
    const metadata = await sharp(data).metadata();
    const { id } = await insertImage({
      data,
      mimeType: file.type,
      width: metadata.width ?? 0,
      height: metadata.height ?? 0,
      fileSize: data.byteLength,
    });
    return { imageId: id };
  } catch (err) {
    console.error(`Upload of ${file.name} failed:`, err);
    return { error: `${file.name} couldn't be saved. It may be corrupted.` };
  }
}

/** Creates the artwork from already uploaded images, in the given order. */
export async function finishUpload(input: {
  title: string;
  description?: string;
  sourceUrl?: string;
  sourceType?: string;
  folderId?: string;
  tags: string[];
  imageIds: string[];
}): Promise<{ artworkId: string } | { error: string; imagesMissing?: true }> {
  const title = input.title.trim();
  if (!title) return { error: "Title is required." };
  if (input.imageIds.length === 0) return { error: "Select at least one image file." };

  const artwork = await createArtworkFromImages({
    title,
    description: input.description?.trim() || undefined,
    sourceUrl: input.sourceUrl?.trim() || undefined,
    sourceType: input.sourceType?.trim() || undefined,
    folderId: input.folderId || undefined,
    tags: input.tags,
    imageIds: input.imageIds,
  });
  if (!artwork) {
    return { error: "The uploaded images have expired. Please try again.", imagesMissing: true };
  }

  await deleteAbandonedImages();

  revalidatePath("/");
  if (input.folderId) revalidatePath(`/folders/${input.folderId}`);

  return { artworkId: artwork.id };
}
