"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { FolderWithPath } from "@/lib/folders";
import { ALLOWED_MIME_TYPES } from "@/lib/folderUpload";
import { uploadInParts, useWarnBeforeClose } from "@/lib/uploadInParts";
import FolderCombobox from "@/components/FolderCombobox";
import ProgressBar from "@/components/ProgressBar";
import TagList from "@/components/TagList";

export default function UploadForm({
  folders,
  defaultFolderId,
  tagSuggestions,
}: {
  folders: FolderWithPath[];
  defaultFolderId?: string;
  tagSuggestions: string[];
}) {
  const router = useRouter();
  const [rejectedFiles, setRejectedFiles] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId ?? null);
  const [tags, setTags] = useState<string[]>([]);

  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // Confirmed image ids, so a retry continues where it stopped.
  const imageIdsRef = useRef<string[]>([]);

  useWarnBeforeClose(pending);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setError("Select at least one image file.");
      return;
    }
    const fields = new FormData(e.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "");
    if (!text("title").trim()) {
      setError("Title is required.");
      return;
    }

    setPending(true);
    setError(null);
    const result = await uploadInParts(
      selectedFiles,
      {
        title: text("title"),
        description: text("description"),
        sourceUrl: text("sourceUrl"),
        sourceType: text("sourceType"),
        folderId: folderId ?? undefined,
        tags,
      },
      imageIdsRef.current,
      setSaved,
    );
    setPending(false);
    if ("error" in result) setError(result.error);
    else router.push(`/artworks/${result.artworkId}`);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const rejected = files
      .filter((f) => !ALLOWED_MIME_TYPES.has(f.type))
      .map((f) => f.name);
    setRejectedFiles(rejected);
    setSelectedFiles(files.filter((f) => ALLOWED_MIME_TYPES.has(f.type)));
    imageIdsRef.current = [];
    setSaved(0);
    setError(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex max-w-3xl flex-col gap-4 lg:grid lg:grid-cols-[3fr_2fr] lg:gap-8"
    >
      <div>
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 text-sm text-zinc-500 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400">
          <span>
            {selectedFiles.length > 0
              ? `${selectedFiles.length} file(s) selected`
              : "Tap to choose photos"}
          </span>
          <input
            type="file"
            name="files"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            required
            disabled={pending}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {rejectedFiles.map((name) => (
          <p key={name} className="mt-1 text-xs text-red-600 dark:text-red-400">
            {name} — unsupported file type
          </p>
        ))}

        {selectedFiles.length > 0 && (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {selectedFiles.map((file, i) => (
              <div
                key={i}
                className="aspect-square overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
            Title (required)
          </label>
          <input
            name="title"
            required
            placeholder="Untitled sketch"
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
            placeholder="e.g. pixiv, twitter"
            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
            Folder
          </label>
          <FolderCombobox
            name="folderId"
            folders={folders}
            value={folderId}
            onChange={setFolderId}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
            Tags
          </label>
          <TagList name="tags" tags={tags} onChange={setTags} suggestions={tagSuggestions} />
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <div className="sticky bottom-0 -mx-3 mt-2 border-t border-zinc-200 bg-white p-3 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 dark:border-zinc-800 dark:bg-zinc-950">
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {pending ? "Uploading…" : "Save artwork"}
          </button>
          {pending && (
            <div className="mt-2">
              <ProgressBar value={saved} max={selectedFiles.length} label="Upload progress" />
              <p className="mt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {saved} of {selectedFiles.length} image(s) uploaded
              </p>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
