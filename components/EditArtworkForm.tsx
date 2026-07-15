"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ArtworkDetail as ArtworkDetailData } from "@/lib/artworks";
import { updateArtworkMetadataAction } from "@/actions/artwork";
import TagList from "@/components/TagList";

type EditState = { ok: true } | { error: string } | null;

export default function EditArtworkForm({
  artwork,
  tagSuggestions,
}: {
  artwork: ArtworkDetailData;
  tagSuggestions: string[];
}) {
  const router = useRouter();
  const [tags, setTags] = useState<string[]>(artwork.tags.map((t) => t.name));

  const [state, formAction, pending] = useActionState<EditState, FormData>(
    async (_prevState, formData) => {
      const result = await updateArtworkMetadataAction(formData);
      if ("ok" in result) {
        router.push(`/artworks/${artwork.id}`);
      }
      return result;
    },
    null,
  );

  const error = state && "error" in state ? state.error : null;

  return (
    <form
      action={formAction}
      className="mx-auto flex max-w-2xl flex-col gap-3"
    >
      <input type="hidden" name="artworkId" value={artwork.id} />

      <div>
        <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
          Title (required)
        </label>
        <input
          name="title"
          required
          defaultValue={artwork.title}
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
          Description
        </label>
        <textarea
          name="description"
          rows={3}
          defaultValue={artwork.description ?? ""}
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
          Source URL
        </label>
        <input
          name="sourceUrl"
          type="url"
          defaultValue={artwork.sourceUrl ?? ""}
          placeholder="https://…"
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
          Source type
        </label>
        <input
          name="sourceType"
          defaultValue={artwork.sourceType ?? ""}
          placeholder="e.g. pixiv, twitter"
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
          Tags
        </label>
        <TagList name="tags" tags={tags} onChange={setTags} suggestions={tagSuggestions} />
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="mt-2 flex gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <Link
          href={`/artworks/${artwork.id}`}
          className="flex-1 rounded border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
