"use server";

import { revalidatePath } from "next/cache";
import { deleteTag, renameTag } from "@/lib/tags";

function isUniqueViolation(err: unknown): boolean {
  const cause = err instanceof Error ? err.cause : undefined;
  return (
    !!cause &&
    typeof cause === "object" &&
    "code" in cause &&
    cause.code === "23505"
  );
}

export async function renameTagAction(
  id: number,
  name: string,
): Promise<{ ok: true } | { error: string }> {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Tag name can't be empty." };

  try {
    await renameTag(id, trimmed);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { error: `A tag named "${trimmed}" already exists.` };
    }
    throw err;
  }

  revalidatePath("/tags");
  revalidatePath("/tags/[id]", "page");
  revalidatePath("/artworks/[id]", "page");
  return { ok: true };
}

export async function deleteTagAction(id: number): Promise<void> {
  await deleteTag(id);

  revalidatePath("/tags");
  revalidatePath("/artworks/[id]", "page");
}
