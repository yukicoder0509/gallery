import { and, asc, desc, eq, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { db } from "./db";
import { artworks, artworkTags, folders, images, type Tag } from "./schema";
import { getArtworkTags, setArtworkTags } from "./tags";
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

const PAGE_SIZE = 60;

export type ArtworkQuery = {
  folderId?: string;
  tagId?: number;
  excludeHidden?: boolean;
};

export type ArtworkPage = {
  artworks: ArtworkCard[];
  /** Pass back as `cursor` to get the next page; null when there are no more. */
  nextCursor: string | null;
};

/** One page of artworks, newest first. */
export async function listArtworks(
  opts: ArtworkQuery & { cursor?: string },
): Promise<ArtworkPage> {

  let cursorClause;
  if (opts.cursor) {
    const [createdAt, id] = opts.cursor.split("|");
    cursorClause = sql`(${artworks.createdAt}, ${artworks.id}) < (${createdAt}::timestamptz, ${id}::uuid)`;
  }

  let tagArtworkIds: string[] | undefined;
  if (opts.tagId !== undefined) {
    const rows = await db
      .select({ artworkId: artworkTags.artworkId })
      .from(artworkTags)
      .where(eq(artworkTags.tagId, opts.tagId));
    tagArtworkIds = rows.map((r) => r.artworkId);
    if (tagArtworkIds.length === 0) return { artworks: [], nextCursor: null };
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

  const found = await db
    .select({
      id: artworks.id,
      title: artworks.title,
      folderId: artworks.folderId,
      folderName: folders.name,
      createdAt: artworks.createdAt,
      // As text because a JS Date drops Postgres's microseconds, which would
      // make the cursor skip artworks created within the same millisecond.
      cursorTime: sql<string>`${artworks.createdAt}::text`,
    })
    .from(artworks)
    .leftJoin(folders, eq(artworks.folderId, folders.id))
    .where(whereClause)
    .orderBy(desc(artworks.createdAt), desc(artworks.id))
    .limit(PAGE_SIZE + 1); // the extra row tells us whether there's a next page

  if (found.length === 0) return { artworks: [], nextCursor: null };

  const rows = found.slice(0, PAGE_SIZE);
  const last = rows[rows.length - 1];
  const nextCursor =
    found.length > PAGE_SIZE ? `${last.cursorTime}|${last.id}` : null;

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

  return {
    artworks: rows.map((r) => ({
      id: r.id,
      title: r.title,
      folderId: r.folderId,
      folderName: r.folderName,
      createdAt: r.createdAt,
      coverImageId: coverByArtwork.get(r.id) ?? null,
    })),
    nextCursor,
  };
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

/**
 * Creates an artwork from images that were already uploaded, in one
 * transaction, so a partially uploaded artwork never becomes visible.
 * Returns null if any of the images no longer exist.
 */
export async function createArtworkFromImages(input: {
  title: string;
  description?: string;
  sourceUrl?: string;
  sourceType?: string;
  folderId?: string;
  tags: string[];
  imageIds: string[];
}): Promise<{ id: string } | null> {
  const attached = await db
    .select({ artworkId: images.artworkId })
    .from(images)
    .where(inArray(images.id, input.imageIds));
  if (attached.length !== input.imageIds.length) return null;

  // A retry after the response to a successful call was lost.
  const existingId = attached[0].artworkId;
  if (existingId && attached.every((i) => i.artworkId === existingId)) {
    return { id: existingId };
  }

  return db.transaction(async (tx) => {
    const [artwork] = await tx
      .insert(artworks)
      .values({
        title: input.title,
        description: input.description,
        sourceUrl: input.sourceUrl,
        sourceType: input.sourceType,
        folderId: input.folderId ?? null,
      })
      .returning({ id: artworks.id });

    const updated = await tx.execute(sql`
      update ${images} set artwork_id = ${artwork.id}, page_index = t.ord - 1
      from unnest(${sql.param(input.imageIds)}::uuid[]) with ordinality as t(id, ord)
      where ${images.id} = t.id and ${images.artworkId} is null
    `);
    if (updated.rowCount !== input.imageIds.length) {
      throw new Error("Some images are missing or already belong to an artwork");
    }

    await setArtworkTags(artwork.id, input.tags, tx);
    return artwork;
  });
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
