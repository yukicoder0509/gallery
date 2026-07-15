import { eq } from "drizzle-orm";
import { db } from "./db";
import { tags, artworkTags, type Tag } from "./schema";

export async function listTags(): Promise<Tag[]> {
  return db.select().from(tags).orderBy(tags.name);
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
): Promise<void> {
  const uniqueNames = Array.from(
    new Set(tagNames.map((name) => name.trim()).filter(Boolean)),
  );

  const tagIds: number[] = [];
  for (const name of uniqueNames) {
    const [row] = await db
      .insert(tags)
      .values({ name })
      .onConflictDoUpdate({ target: tags.name, set: { name } })
      .returning({ id: tags.id });
    tagIds.push(row.id);
  }

  await db.delete(artworkTags).where(eq(artworkTags.artworkId, artworkId));
  if (tagIds.length > 0) {
    await db
      .insert(artworkTags)
      .values(tagIds.map((tagId) => ({ artworkId, tagId })));
  }
}
