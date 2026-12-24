import { eq, sql } from "drizzle-orm";
import { db } from "./db";
import { tags, artworkTags, type Tag } from "./schema";

export async function listTags(): Promise<Tag[]> {
  return db.select().from(tags).orderBy(tags.name);
}

export async function listTagsWithCounts(): Promise<
  (Tag & { artworkCount: number })[]
> {
  return db
    .select({
      id: tags.id,
      name: tags.name,
      namespace: tags.namespace,
      artworkCount: sql<number>`count(${artworkTags.artworkId})`.mapWith(Number),
    })
    .from(tags)
    .leftJoin(artworkTags, eq(artworkTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(tags.name);
}

export async function getTag(id: number): Promise<Tag | null> {
  const rows = await db.select().from(tags).where(eq(tags.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function renameTag(id: number, name: string): Promise<void> {
  await db.update(tags).set({ name }).where(eq(tags.id, id));
}

export async function deleteTag(id: number): Promise<void> {
  await db.delete(tags).where(eq(tags.id, id));
}

export async function getArtworkTags(artworkId: string): Promise<Tag[]> {
  return db
    .select({ id: tags.id, name: tags.name, namespace: tags.namespace })
    .from(artworkTags)
    .innerJoin(tags, eq(artworkTags.tagId, tags.id))
    .where(eq(artworkTags.artworkId, artworkId))
    .orderBy(tags.name);
}

export async function setArtworkTags(
  artworkId: string,
  tagNames: string[],
  executor: Pick<typeof db, "insert" | "delete"> = db,
): Promise<void> {
  const uniqueNames = Array.from(
    new Set(tagNames.map((name) => name.trim()).filter(Boolean)),
  );

  const tagIds: number[] = [];
  for (const name of uniqueNames) {
    const [row] = await executor
      .insert(tags)
      .values({ name })
      .onConflictDoUpdate({ target: tags.name, set: { name } })
      .returning({ id: tags.id });
    tagIds.push(row.id);
  }

  await executor.delete(artworkTags).where(eq(artworkTags.artworkId, artworkId));
  if (tagIds.length > 0) {
    await executor
      .insert(artworkTags)
      .values(tagIds.map((tagId) => ({ artworkId, tagId })));
  }
}
