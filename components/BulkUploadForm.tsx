"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { FolderWithPath } from "@/lib/folders";
import {
  ALLOWED_MIME_TYPES,
  compareGroups,
  groupIntoArtworks,
  readEntry,
  type ArtworkGroup,
} from "@/lib/folderUpload";
import { uploadInParts, useWarnBeforeClose } from "@/lib/uploadInParts";
import FolderCombobox from "@/components/FolderCombobox";
import ProgressBar from "@/components/ProgressBar";
import TagList from "@/components/TagList";

type Item = {
  id: string;
  title: string;
  files: File[];
  previewUrl: string;
  /** Images the server has confirmed saving. */
  saved: number;
  status: "ready" | "uploading" | "done" | "error";
  error?: string;
  artworkId?: string;
};

export default function BulkUploadForm({
  folders,
  defaultFolderId,
  tagSuggestions,
}: {
  folders: FolderWithPath[];
  defaultFolderId?: string;
  tagSuggestions: string[];
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId ?? null);
  const [tags, setTags] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  // Confirmed image ids per item, so a retry continues where it stopped.
  const imageIdsRef = useRef(new Map<string, string[]>());
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const pending = items.filter((i) => i.status !== "done");
  const doneCount = items.length - pending.length;
  const hasEmptyTitle = pending.some((i) => !i.title.trim());

  const totalImages = items.reduce((sum, i) => sum + i.files.length, 0);
  const savedImages = items.reduce((sum, i) => sum + i.saved, 0);

  useWarnBeforeClose(uploading);

  function addGroups(groups: ArtworkGroup[], skipped: number) {
    setItems((prev) => [
      ...prev,
      ...groups.map((g) => ({
        // Not crypto.randomUUID(): it's unavailable over plain HTTP on a LAN.
        id: `${Date.now()}-${Math.random()}`,
        title: g.name,
        files: g.files,
        previewUrl: URL.createObjectURL(g.files[0]),
        saved: 0,
        status: "ready" as const,
      })),
    ]);
    if (groups.length === 0) {
      setNotice("No supported images were found (JPEG, PNG, WebP, or GIF).");
    } else if (skipped > 0) {
      setNotice(`Skipped ${skipped} file(s) that aren't supported images.`);
    } else {
      setNotice(null);
    }
  }

  function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const { groups, skipped } = groupIntoArtworks(
      Array.from(e.target.files ?? []).map((file) => ({
        path: file.webkitRelativePath || file.name, // empty for loose images
        file,
      })),
    );
    e.target.value = ""; // let the same selection be picked again
    addGroups(groups, skipped);
  }

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (uploading) return;
    // Entries must be collected before the first await; the browser clears
    // the DataTransfer once the event handler yields.
    const entries = Array.from(e.dataTransfer.items)
      .map((item) => item.webkitGetAsEntry())
      .filter((entry) => entry !== null);

    try {
      // Grouped per dropped folder so two that share a name stay separate.
      const results = [];
      for (const entry of entries) results.push(groupIntoArtworks(await readEntry(entry)));
      addGroups(
        results.flatMap((r) => r.groups).sort(compareGroups),
        results.reduce((sum, r) => sum + r.skipped, 0),
      );
    } catch {
      setNotice("Couldn't read the dropped items. Please try again.");
    }
  }

  function patchItem(id: string, patch: Partial<Item>) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function removeItem(item: Item) {
    URL.revokeObjectURL(item.previewUrl);
    imageIdsRef.current.delete(item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }

  async function handleUpload() {
    setUploading(true);
    setNotice(null);
    for (const item of pending) {
      patchItem(item.id, { status: "uploading", error: undefined });
      const imageIds = imageIdsRef.current.get(item.id) ?? [];
      imageIdsRef.current.set(item.id, imageIds);

      const result = await uploadInParts(
        item.files,
        { title: item.title, folderId: folderId ?? undefined, tags },
        imageIds,
        (saved) => patchItem(item.id, { saved }),
      );
      if ("error" in result) {
        patchItem(item.id, { status: "error", error: result.error });
      } else {
        patchItem(item.id, { status: "done", artworkId: result.artworkId });
      }
    }
    setUploading(false);
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 lg:grid lg:grid-cols-[3fr_2fr] lg:gap-8">
      {/* Drops are handled here even mid-upload (and then ignored), otherwise
          the browser would navigate to the dropped file. */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div
          className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-3 py-5 text-center text-sm text-zinc-500 dark:text-zinc-400 ${
            uploading ? "opacity-50" : ""
          } ${
            dragging
              ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
              : "border-zinc-300 dark:border-zinc-700"
          }`}
        >
          <p>Drag folders and images here</p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { label: "Choose images", ref: imageInputRef },
              { label: "Choose a folder", ref: folderInputRef },
            ].map(({ label, ref }) => (
              <button
                key={label}
                type="button"
                disabled={uploading}
                onClick={() => ref.current?.click()}
                className="rounded border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <input
          ref={imageInputRef}
          type="file"
          accept={[...ALLOWED_MIME_TYPES].join(",")}
          multiple
          onChange={handlePick}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          // Missing from React's types, hence the spread.
          {...{ webkitdirectory: "" }}
          onChange={handlePick}
          className="hidden"
        />

        {notice && (
          <p role="status" className="mt-2 text-xs text-amber-700 dark:text-amber-400">
            {notice}
          </p>
        )}

        <ul className="mt-3 flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded border border-zinc-200 p-2 dark:border-zinc-800"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt=""
                className="h-12 w-12 shrink-0 rounded bg-zinc-100 object-cover dark:bg-zinc-800"
              />
              <div className="min-w-0 flex-1">
                <input
                  aria-label="Artwork title"
                  value={item.title}
                  maxLength={255}
                  disabled={uploading || item.status === "done"}
                  onChange={(e) => patchItem(item.id, { title: e.target.value })}
                  className="w-full rounded border border-zinc-300 px-2 py-1 text-sm disabled:border-transparent disabled:px-0 dark:border-zinc-700 dark:bg-zinc-900"
                />
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {item.status === "uploading" || item.status === "error"
                    ? `${item.saved} of ${item.files.length} image(s) uploaded`
                    : `${item.files.length} image(s)`}
                  {item.status === "error" && (
                    <span className="text-red-600 dark:text-red-400"> · {item.error}</span>
                  )}
                </p>
                {item.status === "uploading" && (
                  <div className="mt-1">
                    <ProgressBar
                      value={item.saved}
                      max={item.files.length}
                      label={`${item.title} upload progress`}
                    />
                  </div>
                )}
              </div>
              {item.status === "done" ? (
                <Link
                  href={`/artworks/${item.artworkId}`}
                  className="shrink-0 text-xs text-blue-700 hover:underline dark:text-blue-400"
                >
                  ✓ View
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={`Remove ${item.title}`}
                  disabled={uploading}
                  onClick={() => removeItem(item)}
                  className="shrink-0 px-2 text-zinc-400 hover:text-zinc-700 disabled:opacity-50 dark:hover:text-zinc-200"
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
            Folder (for all)
          </label>
          <FolderCombobox
            folders={folders}
            value={folderId}
            onChange={setFolderId}
            disabled={uploading}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-400">
            Tags (for all)
          </label>
          <TagList
            tags={tags}
            onChange={setTags}
            suggestions={tagSuggestions}
            disabled={uploading}
          />
        </div>

        {hasEmptyTitle && (
          <p className="text-sm text-red-600 dark:text-red-400">Every artwork needs a title.</p>
        )}

        <button
          type="button"
          onClick={handleUpload}
          disabled={uploading || pending.length === 0 || hasEmptyTitle}
          className="w-full rounded bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {uploading
            ? `Uploading… ${doneCount} of ${items.length} artwork(s) done`
            : pending.length > 0
              ? `Upload ${pending.length} artwork(s)`
              : "Upload"}
        </button>

        {uploading && (
          <div>
            <ProgressBar value={savedImages} max={totalImages} label="Total upload progress" />
            <p className="mt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {savedImages} of {totalImages} images uploaded
            </p>
          </div>
        )}

        {!uploading && doneCount > 0 && (
          <Link
            href={folderId ? `/folders/${folderId}` : "/"}
            className="text-center text-sm text-blue-700 hover:underline dark:text-blue-400"
          >
            {doneCount} uploaded · Go to {folderId ? "folder" : "gallery"}
          </Link>
        )}
      </div>
    </div>
  );
}
