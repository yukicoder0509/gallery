import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "./db";
import { artworks, folders, images, type Folder } from "./schema";
import type { ArtworkCard } from "./artworks";
import { computeHiddenFolderIds } from "./folderVisibility";

export async function listFolderContents(folderId: string | null): Promise<{
  folder: Folder | null;
  subfolders: Folder[];
  artworks: ArtworkCard[];
}> {
  const folder = folderId
    ? (await db.select().from(folders).where(eq(folders.id, folderId)).limit(1))[0] ?? null
    : null;

  const subfolders = await db
    .select()
    .from(folders)
    .where(folderId ? eq(folders.parentId, folderId) : isNull(folders.parentId));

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
    .where(folderId ? eq(artworks.folderId, folderId) : isNull(artworks.folderId))
    .orderBy(desc(artworks.createdAt), desc(artworks.id));

  const covers =
    rows.length > 0
      ? await db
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
          )
      : [];
  const coverByArtwork = new Map(covers.map((c) => [c.artworkId, c.id]));

  const artworkCards: ArtworkCard[] = rows.map((r) => ({
    ...r,
    coverImageId: coverByArtwork.get(r.id) ?? null,
  }));

  return { folder, subfolders, artworks: artworkCards };
}

export async function listAllFolders(): Promise<Folder[]> {
  return db.select().from(folders);
}

export type FolderWithPath = {
  id: string;
  name: string;
  parentId: string | null;
  pathSegments: string[];
  hidden: boolean;
};

export async function listFoldersWithPaths(): Promise<FolderWithPath[]> {
  const all = await listAllFolders();
  const byId = new Map(all.map((f) => [f.id, f]));
  const hiddenIds = computeHiddenFolderIds(all);

  function pathSegments(folder: Folder): string[] {
    const segments: string[] = [];
    let current: Folder | undefined = folder;
    while (current) {
      segments.unshift(current.name);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    return segments;
  }

  return all.map((f) => ({
    id: f.id,
    name: f.name,
    parentId: f.parentId,
    pathSegments: pathSegments(f),
    hidden: hiddenIds.has(f.id),
  }));
}

export async function getFolderPath(folderId: string): Promise<Folder[]> {
  const path: Folder[] = [];
  let currentId: string | null = folderId;

  while (currentId) {
    const row: Folder | undefined = (
      await db.select().from(folders).where(eq(folders.id, currentId)).limit(1)
    )[0];
    if (!row) break;
    path.unshift(row);
    currentId = row.parentId;
  }

  return path;
}

export async function createFolder(
  name: string,
  parentId: string | null,
): Promise<{ id: string }> {
  const [row] = await db
    .insert(folders)
    .values({ name, parentId })
    .returning({ id: folders.id });

  return row;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  await db.update(folders).set({ name }).where(eq(folders.id, id));
}

export async function deleteFolder(id: string): Promise<void> {
  await db.delete(folders).where(eq(folders.id, id));
}

export async function setFolderHidden(id: string, hidden: boolean): Promise<void> {
  await db.update(folders).set({ hidden }).where(eq(folders.id, id));
}
