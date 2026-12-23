import { and, asc, desc, eq, inArray, isNull, lt, notInArray, or } from "drizzle-orm";
import { db } from "./db";
import { artworks, artworkTags, folders, images, type Tag } from "./schema";
import { getArtworkTags } from "./tags";
import { listAllFolders } from "./folders";
import { computeHiddenFolderIds } from "./folderVisibility";

export type ArtworkCard = {
  id: string;
  title: string;
  folderId: string | null;
  folderName: string | null;
  createdAt: Date | null;
  coverImageId: string | null;
};

export type ArtworkDetail = {
  id: string;
  title: string;
  description: string | null;
  folderId: string | null;
  folderName: string | null;
  sourceUrl: string | null;
  sourceType: string | null;
  createdAt: Date | null;
  importedAt: Date | null;
  images: {
    id: string;
    pageIndex: number | null;
    mimeType: string | null;
    width: number | null;
    height: number | null;
  }[];
  tags: Tag[];
};

const DEFAULT_LIMIT = 30;

export async function listArtworks(opts: {
  folderId?: string;
  tagId?: number;
  limit?: number;
  cursor?: string;
  excludeHidden?: boolean;
}): Promise<ArtworkCard[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;

  let cursorClause;
  if (opts.cursor) {
    const cursorRow = await db
      .select({ createdAt: artworks.createdAt })
      .from(artworks)
      .where(eq(artworks.id, opts.cursor))
      .limit(1);
    const cursorCreatedAt = cursorRow[0]?.createdAt;
    if (cursorCreatedAt) {
      cursorClause = or(
        lt(artworks.createdAt, cursorCreatedAt),
        and(eq(artworks.createdAt, cursorCreatedAt), lt(artworks.id, opts.cursor)),
      );
    }
  }

  let tagArtworkIds: string[] | undefined;
  if (opts.tagId !== undefined) {
    const rows = await db
      .select({ artworkId: artworkTags.artworkId })
      .from(artworkTags)
      .where(eq(artworkTags.tagId, opts.tagId));
    tagArtworkIds = rows.map((r) => r.artworkId);
    if (tagArtworkIds.length === 0) return [];
  }

  // Must happen in the query, not after it: filtering an already-limited page
  // would let recent hidden artworks push visible ones out of the results.
  let visibleClause;
  if (opts.excludeHidden) {
    const hiddenIds = [...computeHiddenFolderIds(await listAllFolders())];
    if (hiddenIds.length > 0) {
      visibleClause = or(
        isNull(artworks.folderId),
        notInArray(artworks.folderId, hiddenIds),
      );
    }
  }

  const whereClause = and(
    opts.folderId !== undefined ? eq(artworks.folderId, opts.folderId) : undefined,
    tagArtworkIds !== undefined ? inArray(artworks.id, tagArtworkIds) : undefined,
    cursorClause,
    visibleClause,
  );

  const rows = await db
    .select({
      id: artworks.id,
      title: artworks.title,
      folderId: artworks.folderId,
      folderName: folders.name,
      createdAt: artworks.createdAt,
    })
    .from(artworks)
    .leftJoin(folders, eq(artworks.folderId, folders.id))
    .where(whereClause)
    .orderBy(desc(artworks.createdAt), desc(artworks.id))
    .limit(limit);

  if (rows.length === 0) return [];

  const covers = await db
    .select({ id: images.id, artworkId: images.artworkId })
    .from(images)
    .where(
      and(
        eq(images.pageIndex, 0),
        inArray(
          images.artworkId,
          rows.map((r) => r.id),
        ),
      ),
    );
  const coverByArtwork = new Map(covers.map((c) => [c.artworkId, c.id]));

  return rows.map((r) => ({
    ...r,
    coverImageId: coverByArtwork.get(r.id) ?? null,
  }));
}

export async function getArtworkById(id: string): Promise<ArtworkDetail | null> {
  const rows = await db
    .select({
      id: artworks.id,
      title: artworks.title,
      description: artworks.description,
      folderId: artworks.folderId,
      folderName: folders.name,
      sourceUrl: artworks.sourceUrl,
      sourceType: artworks.sourceType,
      createdAt: artworks.createdAt,
      importedAt: artworks.importedAt,
    })
    .from(artworks)
    .leftJoin(folders, eq(artworks.folderId, folders.id))
    .where(eq(artworks.id, id))
    .limit(1);

  const artwork = rows[0];
  if (!artwork) return null;

  const artworkImages = await db
    .select({
      id: images.id,
      pageIndex: images.pageIndex,
      mimeType: images.mimeType,
      width: images.width,
      height: images.height,
    })
    .from(images)
    .where(eq(images.artworkId, id))
    .orderBy(asc(images.pageIndex));

  const artworkTagList = await getArtworkTags(id);

  return { ...artwork, images: artworkImages, tags: artworkTagList };
}

export async function createArtwork(input: {
  title: string;
  description?: string;
  sourceUrl?: string;
  sourceType?: string;
  folderId?: string;
}): Promise<{ id: string }> {
  const [row] = await db
    .insert(artworks)
    .values({
      title: input.title,
      description: input.description,
      sourceUrl: input.sourceUrl,
      sourceType: input.sourceType,
      folderId: input.folderId ?? null,
    })
    .returning({ id: artworks.id });

  return row;
}

export async function updateArtworkFolder(
  id: string,
  folderId: string | null,
): Promise<void> {
  await db.update(artworks).set({ folderId }).where(eq(artworks.id, id));
}

export async function updateArtworkMetadata(
  id: string,
  input: {
    title: string;
    description?: string;
    sourceUrl?: string;
    sourceType?: string;
  },
): Promise<void> {
  await db
    .update(artworks)
    .set({
      title: input.title,
      description: input.description ?? null,
      sourceUrl: input.sourceUrl ?? null,
      sourceType: input.sourceType ?? null,
    })
    .where(eq(artworks.id, id));
}

export async function deleteArtwork(id: string): Promise<void> {
  await db.delete(artworks).where(eq(artworks.id, id));
}
