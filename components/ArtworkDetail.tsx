"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ArtworkDetail as ArtworkDetailData } from "@/lib/artworks";
import type { Folder } from "@/lib/schema";
import { deleteArtworkAction, moveArtworkAction } from "@/actions/artwork";

export default function ArtworkDetail({
  artwork,
  folders,
}: {
  artwork: ArtworkDetailData;
  folders: Folder[];
}) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const images = artwork.images;
  const currentImage = images[page];

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0 && page < images.length - 1) setPage(page + 1);
    if (delta > 0 && page > 0) setPage(page - 1);
  }

  async function handleMove(folderId: string) {
    setMoving(true);
    await moveArtworkAction(artwork.id, folderId || null);
    setMoving(false);
    setMenuOpen(false);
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
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {artwork.folderName ?? "Unfiled"}
          </span>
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
                folders={folders}
                currentFolderId={artwork.folderId}
                onMove={handleMove}
                onDelete={handleDelete}
                moving={moving}
                deleting={deleting}
              />
            )}
          </div>
        </div>

        {currentImage ? (
          <div
            className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/images/${currentImage.id}`}
              alt={`${artwork.title} — page ${page + 1} of ${images.length}`}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
            No image
          </div>
        )}

        {images.length > 1 && (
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
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {artwork.title}
        </h1>
        {artwork.description && (
          <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
            {artwork.description}
          </p>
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

        <div className="mt-6 hidden lg:block">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Folder
          </p>
          <FolderPicker
            folders={folders}
            currentFolderId={artwork.folderId}
            onMove={handleMove}
            disabled={moving}
          />

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="mt-4 w-full rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            {deleting ? "Deleting…" : "Delete artwork"}
          </button>
        </div>
      </div>
    </div>
  );
}

function FolderPicker({
  folders,
  currentFolderId,
  onMove,
  disabled,
}: {
  folders: Folder[];
  currentFolderId: string | null;
  onMove: (folderId: string) => void;
  disabled: boolean;
}) {
  return (
    <select
      value={currentFolderId ?? ""}
      disabled={disabled}
      onChange={(e) => onMove(e.target.value)}
      className="w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
    >
      <option value="">Unfiled</option>
      {folders.map((folder) => (
        <option key={folder.id} value={folder.id}>
          {folder.name}
        </option>
      ))}
    </select>
  );
}

function ActionsMenu({
  folders,
  currentFolderId,
  onMove,
  onDelete,
  moving,
  deleting,
}: {
  folders: Folder[];
  currentFolderId: string | null;
  onMove: (folderId: string) => void;
  onDelete: () => void;
  moving: boolean;
  deleting: boolean;
}) {
  return (
    <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Move to folder
      </p>
      <FolderPicker
        folders={folders}
        currentFolderId={currentFolderId}
        onMove={onMove}
        disabled={moving}
      />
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
