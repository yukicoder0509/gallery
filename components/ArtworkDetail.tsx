"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ArtworkDetail as ArtworkDetailData } from "@/lib/artworks";
import type { Folder } from "@/lib/schema";
import type { FolderWithPath } from "@/lib/folders";
import { useReadingMode, type ReadingMode } from "@/lib/readingMode";
import {
  deleteArtworkAction,
  moveArtworkAction,
  setArtworkTagsAction,
} from "@/actions/artwork";
import FolderCombobox from "@/components/FolderCombobox";
import AncestorPopover from "@/components/AncestorPopover";
import HorizontalReader from "@/components/reader/HorizontalReader";
import VerticalReader from "@/components/reader/VerticalReader";
import TagList from "@/components/TagList";

export default function ArtworkDetail({
  artwork,
  folders,
  folderPath,
  tagSuggestions,
}: {
  artwork: ArtworkDetailData;
  folders: FolderWithPath[];
  folderPath: Folder[];
  tagSuggestions: string[];
}) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ancestorOpen, setAncestorOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingTags, setSavingTags] = useState(false);
  const [readingMode, setReadingMode] = useReadingMode();
  const [chromeVisible, setChromeVisible] = useState(true);

  const images = artwork.images;
  const currentImage = images[page];
  const chromeOn = readingMode === "vertical" || chromeVisible;

  async function handleMove(folderId: string | null) {
    setMoving(true);
    await moveArtworkAction(artwork.id, folderId);
    setMoving(false);
    setMenuOpen(false);
    router.refresh();
  }

  async function handleTagsChange(tags: string[]) {
    setSavingTags(true);
    await setArtworkTagsAction(artwork.id, tags);
    setSavingTags(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm(`Delete "${artwork.title}"? This can't be undone.`)) return;
    setDeleting(true);
    await deleteArtworkAction(artwork.id);
    router.push(artwork.folderId ? `/folders/${artwork.folderId}` : "/");
  }

  return (
    <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[3fr_2fr] lg:gap-8">
      <div>
        <div className="mb-2 flex items-center justify-between lg:hidden">
          <button
            aria-label="Back"
            onClick={() => router.back()}
            className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ←
          </button>
          {chromeOn ? (
            artwork.folderId ? (
              <button
                onClick={() => setAncestorOpen(true)}
                className="flex items-center gap-0.5 text-xs text-zinc-500 dark:text-zinc-400"
              >
                {artwork.folderName}
                <span aria-hidden="true">⌄</span>
              </button>
            ) : (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Unfiled</span>
            )
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1">
            {images.length > 1 && (
              <ReadingModeToggle mode={readingMode} onChange={setReadingMode} />
            )}
            <div className="relative">
              <button
                aria-label="More actions"
                onClick={() => setMenuOpen((v) => !v)}
                className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                ⋯
              </button>
              {menuOpen && (
                <ActionsMenu
                  artworkId={artwork.id}
                  folders={folders}
                  currentFolderId={artwork.folderId}
                  onMove={handleMove}
                  onDelete={handleDelete}
                  moving={moving}
                  deleting={deleting}
                  tags={artwork.tags.map((t) => t.name)}
                  tagSuggestions={tagSuggestions}
                  onTagsChange={handleTagsChange}
                  savingTags={savingTags}
                />
              )}
            </div>
          </div>
        </div>

        {images.length > 1 && (
          <div className="mb-2 hidden justify-end lg:flex">
            <ReadingModeToggle mode={readingMode} onChange={setReadingMode} />
          </div>
        )}

        {currentImage ? (
          readingMode === "horizontal" ? (
            <HorizontalReader
              images={images}
              page={page}
              onPageChange={setPage}
              onMiddleTap={() => setChromeVisible((v) => !v)}
              title={artwork.title}
            />
          ) : (
            <VerticalReader images={images} title={artwork.title} />
          )
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
            No image
          </div>
        )}

        {readingMode === "horizontal" && images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((img, i) => (
              <button
                key={img.id}
                aria-label={`Page ${i + 1}`}
                onClick={() => setPage(i)}
                className={`h-2 w-2 rounded-full ${
                  i === page ? "bg-blue-600" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 lg:mt-0">
        {chromeOn && (
          <>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {artwork.title}
            </h1>
            {artwork.description && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
                {artwork.description}
              </p>
            )}

            {artwork.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {artwork.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}

            {artwork.sourceUrl && (
              <a
                href={artwork.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 block w-full rounded border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Open source ↗
              </a>
            )}
          </>
        )}

        <div className="mt-6 hidden lg:block">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Folder
          </p>
          <FolderCombobox
            folders={folders}
            value={artwork.folderId}
            onChange={handleMove}
            disabled={moving}
          />

          <p className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Tags
          </p>
          <TagList
            tags={artwork.tags.map((t) => t.name)}
            onChange={handleTagsChange}
            suggestions={tagSuggestions}
            disabled={savingTags}
          />

          <Link
            href={`/artworks/${artwork.id}/edit`}
            className="mt-4 block w-full rounded border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Edit details
          </Link>

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="mt-4 w-full rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            {deleting ? "Deleting…" : "Delete artwork"}
          </button>
        </div>
      </div>

      {ancestorOpen && (
        <AncestorPopover path={folderPath} onClose={() => setAncestorOpen(false)} />
      )}
    </div>
  );
}

function ReadingModeToggle({
  mode,
  onChange,
}: {
  mode: ReadingMode;
  onChange: (mode: ReadingMode) => void;
}) {
  const next = mode === "horizontal" ? "vertical" : "horizontal";
  return (
    <button
      aria-label={`Switch to ${next} mode`}
      onClick={() => onChange(next)}
      className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
    >
      {mode === "horizontal" ? "⇄" : "⇅"}
    </button>
  );
}

function ActionsMenu({
  artworkId,
  folders,
  currentFolderId,
  onMove,
  onDelete,
  moving,
  deleting,
  tags,
  tagSuggestions,
  onTagsChange,
  savingTags,
}: {
  artworkId: string;
  folders: FolderWithPath[];
  currentFolderId: string | null;
  onMove: (folderId: string | null) => void;
  onDelete: () => void;
  moving: boolean;
  deleting: boolean;
  tags: string[];
  tagSuggestions: string[];
  onTagsChange: (tags: string[]) => void;
  savingTags: boolean;
}) {
  return (
    <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Move to folder
      </p>
      <FolderCombobox
        folders={folders}
        value={currentFolderId}
        onChange={onMove}
        disabled={moving}
      />
      <p className="mb-1.5 mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Tags
      </p>
      <TagList
        tags={tags}
        onChange={onTagsChange}
        suggestions={tagSuggestions}
        disabled={savingTags}
      />
      <Link
        href={`/artworks/${artworkId}/edit`}
        className="mt-3 block w-full rounded border border-zinc-300 px-3 py-1.5 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        Edit details
      </Link>
      <button
        onClick={onDelete}
        disabled={deleting}
        className="mt-3 w-full rounded border border-red-300 px-3 py-1.5 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
      >
        {deleting ? "Deleting…" : "Delete artwork"}
      </button>
    </div>
  );
}
