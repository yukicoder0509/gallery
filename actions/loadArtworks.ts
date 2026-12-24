"use server";

import { listArtworks, type ArtworkPage, type ArtworkQuery } from "@/lib/artworks";

export async function loadArtworks(
  query: ArtworkQuery,
  cursor: string,
): Promise<ArtworkPage> {
  return listArtworks({
    folderId: query.folderId,
    tagId: query.tagId,
    excludeHidden: query.excludeHidden,
    cursor,
  });
}
