import { eq } from "drizzle-orm";
import { db } from "./db";
import { folders, type Folder } from "./schema";
import { computeHiddenFolderIds } from "./folderVisibility";

export async function getFolderWithSubfolders(
  folderId: string,
): Promise<{ folder: Folder | null; subfolders: Folder[] }> {
  const [folder] = await db
    .select()
    .from(folders)
    .where(eq(folders.id, folderId))
    .limit(1);
  const subfolders = await db
    .select()
    .from(folders)
    .where(eq(folders.parentId, folderId));

  return { folder: folder ?? null, subfolders };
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
