"use server";

import { revalidatePath } from "next/cache";
import {
  deleteArtwork,
  getArtworkById,
  updateArtworkFolder,
} from "@/lib/artworks";
import {
  createFolder,
  deleteFolder,
  getFolderPath,
  renameFolder,
} from "@/lib/folders";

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
