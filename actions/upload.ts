"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createArtwork, deleteArtwork } from "@/lib/artworks";
import { insertImage } from "@/lib/images";
import { setArtworkTags } from "@/lib/tags";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function uploadArtwork(
  formData: FormData,
): Promise<{ artworkId: string } | { error: string }> {
  const files = formData.getAll("files").filter((f): f is File => f instanceof File);
  const title = formData.get("title");
  const description = formData.get("description");
  const sourceUrl = formData.get("sourceUrl");
  const sourceType = formData.get("sourceType");
  const folderId = formData.get("folderId");
  const tagNames = formData.getAll("tags").filter((v): v is string => typeof v === "string");

  if (typeof title !== "string" || title.trim().length === 0) {
    return { error: "Title is required." };
  }

  if (files.length === 0) {
    return { error: "Select at least one image file." };
  }

  for (const file of files) {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return { error: `Unsupported file type: ${file.type || file.name}` };
    }
  }

  const { id: artworkId } = await createArtwork({
    title: title.trim(),
    description: typeof description === "string" && description.trim() ? description.trim() : undefined,
    sourceUrl: typeof sourceUrl === "string" && sourceUrl.trim() ? sourceUrl.trim() : undefined,
    sourceType: typeof sourceType === "string" && sourceType.trim() ? sourceType.trim() : undefined,
    folderId: typeof folderId === "string" && folderId ? folderId : undefined,
  });

  try {
    for (let pageIndex = 0; pageIndex < files.length; pageIndex++) {
      const file = files[pageIndex];
      const data = Buffer.from(await file.arrayBuffer());
      const metadata = await sharp(data).metadata();

      await insertImage({
        artworkId,
        pageIndex,
        data,
        mimeType: file.type,
        width: metadata.width ?? 0,
        height: metadata.height ?? 0,
        fileSize: data.byteLength,
      });
    }

    if (tagNames.length > 0) {
      await setArtworkTags(artworkId, tagNames);
    }
  } catch (err) {
    // Don't leave a half-uploaded artwork behind; a retry would duplicate it.
    console.error("Upload failed:", err);
    await deleteArtwork(artworkId);
    return { error: "Upload failed. One of the images may be corrupted." };
  }

  revalidatePath("/");
  if (typeof folderId === "string" && folderId) {
    revalidatePath(`/folders/${folderId}`);
  }

  return { artworkId };
}
