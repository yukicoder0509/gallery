"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Tag } from "@/lib/schema";
import { deleteTagAction, renameTagAction } from "@/actions/tags";

export default function TagManager({
  tags,
}: {
  tags: (Tag & { artworkCount: number })[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function handleRename(tag: Tag) {
    const name = prompt("Rename tag", tag.name);
    if (!name?.trim() || name.trim() === tag.name) return;
    setBusyId(tag.id);
    const result = await renameTagAction(tag.id, name.trim());
    setBusyId(null);
    if ("error" in result) {
      alert(result.error);
      return;
    }
    router.refresh();
  }

  async function handleDelete(tag: Tag) {
    if (
      !confirm(`Delete tag "${tag.name}"? This removes it from every artwork that has it.`)
    )
      return;
    setBusyId(tag.id);
    await deleteTagAction(tag.id);
    setBusyId(null);
    router.refresh();
  }

  if (tags.length === 0) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        No tags yet — add some from an artwork&apos;s detail page or the upload form.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {tags.map((tag) => (
        <li key={tag.id} className="flex items-center justify-between py-2.5">
          <Link
            href={`/tags/${tag.id}`}
            className="flex items-center gap-2 text-sm text-blue-700 hover:underline dark:text-blue-400"
          >
            {tag.name}
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              {tag.artworkCount}
            </span>
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => handleRename(tag)}
              disabled={busyId === tag.id}
              className="rounded border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Rename
            </button>
            <button
              onClick={() => handleDelete(tag)}
              disabled={busyId === tag.id}
              className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
