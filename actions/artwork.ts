"use server";

import { revalidatePath } from "next/cache";
import {
  deleteArtwork,
  getArtworkById,
  updateArtworkFolder,
  updateArtworkMetadata,
} from "@/lib/artworks";
import {
  createFolder,
  deleteFolder,
  getFolderPath,
  renameFolder,
  setFolderHidden,
} from "@/lib/folders";
import { setArtworkTags } from "@/lib/tags";

export async function moveArtworkAction(
  artworkId: string,
  folderId: string | null,
): Promise<void> {
  const artwork = await getArtworkById(artworkId);
  await updateArtworkFolder(artworkId, folderId);

  revalidatePath("/");
  revalidatePath(`/artworks/${artworkId}`);
  if (artwork?.folderId) revalidatePath(`/folders/${artwork.folderId}`);
  if (folderId) revalidatePath(`/folders/${folderId}`);
}

export async function updateArtworkMetadataAction(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const artworkId = formData.get("artworkId");
  const title = formData.get("title");
  const description = formData.get("description");
  const sourceUrl = formData.get("sourceUrl");
  const sourceType = formData.get("sourceType");
  const tagNames = formData.getAll("tags").filter((v): v is string => typeof v === "string");

  if (typeof artworkId !== "string" || !artworkId) {
    return { error: "Missing artwork id." };
  }
  if (typeof title !== "string" || title.trim().length === 0) {
    return { error: "Title is required." };
  }

  await updateArtworkMetadata(artworkId, {
    title: title.trim(),
    description: typeof description === "string" && description.trim() ? description.trim() : undefined,
    sourceUrl: typeof sourceUrl === "string" && sourceUrl.trim() ? sourceUrl.trim() : undefined,
    sourceType: typeof sourceType === "string" && sourceType.trim() ? sourceType.trim() : undefined,
  });
  await setArtworkTags(artworkId, tagNames);

  revalidatePath(`/artworks/${artworkId}`);
  revalidatePath("/");

  return { ok: true };
}

export async function setArtworkTagsAction(
  artworkId: string,
  tagNames: string[],
): Promise<void> {
  await setArtworkTags(artworkId, tagNames);
  revalidatePath(`/artworks/${artworkId}`);
}

export async function setFolderHiddenAction(id: string, hidden: boolean): Promise<void> {
  await setFolderHidden(id, hidden);

  revalidatePath("/", "layout");
  revalidatePath(`/folders/${id}`);
}

export async function deleteArtworkAction(artworkId: string): Promise<void> {
  const artwork = await getArtworkById(artworkId);
  await deleteArtwork(artworkId);

  revalidatePath("/");
  if (artwork?.folderId) revalidatePath(`/folders/${artwork.folderId}`);
}

export async function createFolderAction(
  name: string,
  parentId: string | null,
): Promise<{ id: string }> {
  const result = await createFolder(name, parentId);

  revalidatePath("/");
  if (parentId) revalidatePath(`/folders/${parentId}`);

  return result;
}

export async function renameFolderAction(id: string, name: string): Promise<void> {
  await renameFolder(id, name);

  revalidatePath("/");
  revalidatePath(`/folders/${id}`);
}

export async function deleteFolderAction(id: string): Promise<void> {
  const path = await getFolderPath(id);
  const parentId = path.length > 1 ? path[path.length - 2].id : null;
  await deleteFolder(id);

  revalidatePath("/");
  if (parentId) revalidatePath(`/folders/${parentId}`);
}
