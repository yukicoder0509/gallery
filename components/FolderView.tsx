"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Folder } from "@/lib/schema";
import type { ArtworkCard as ArtworkCardData } from "@/lib/artworks";
import ArtworkCard from "@/components/ArtworkCard";
import {
  createFolderAction,
  deleteFolderAction,
  renameFolderAction,
  setFolderHiddenAction,
} from "@/actions/artwork";
import { useShowHiddenFolders } from "@/lib/showHiddenFolders";

export default function FolderView({
  folder,
  path,
  subfolders,
  artworks,
}: {
  folder: Folder;
  path: Folder[];
  subfolders: Folder[];
  artworks: ArtworkCardData[];
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showHidden] = useShowHiddenFolders();

  const visibleSubfolders = showHidden
    ? subfolders
    : subfolders.filter((s) => !s.hidden);

  async function handleNewSubfolder() {
    const name = prompt("New folder name");
    if (!name?.trim()) return;
    setBusy(true);
    await createFolderAction(name.trim(), folder.id);
    setBusy(false);
    setMenuOpen(false);
    router.refresh();
  }

  async function handleRename() {
    const name = prompt("Rename folder", folder.name);
    if (!name?.trim() || name === folder.name) return;
    setBusy(true);
    await renameFolderAction(folder.id, name.trim());
    setBusy(false);
    setMenuOpen(false);
    router.refresh();
  }

  async function handleToggleHidden() {
    setBusy(true);
    await setFolderHiddenAction(folder.id, !folder.hidden);
    setBusy(false);
    setMenuOpen(false);
    router.refresh();
  }

  async function handleDelete() {
    const nonEmpty = subfolders.length > 0 || artworks.length > 0;
    const message = nonEmpty
      ? `Delete "${folder.name}"? Subfolders will be deleted too and artworks inside will become unfiled.`
      : `Delete "${folder.name}"?`;
    if (!confirm(message)) return;
    setBusy(true);
    await deleteFolderAction(folder.id);
    const parent = path.length > 1 ? path[path.length - 2] : null;
    router.push(parent ? `/folders/${parent.id}` : "/");
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            aria-label="Back"
            onClick={() => router.back()}
            className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ←
          </button>
          {/* Mobile: single-level label */}
          <span className="text-sm font-medium text-zinc-900 lg:hidden dark:text-zinc-100">
            {folder.name}
          </span>
          {/* Desktop: full breadcrumb path */}
          <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-sm lg:flex">
            <Link href="/" className="text-zinc-500 hover:underline dark:text-zinc-400">
              My gallery
            </Link>
            {path.map((f) => (
              <span key={f.id} className="flex items-center gap-1">
                <span className="text-zinc-400">/</span>
                <Link
                  href={`/folders/${f.id}`}
                  className="text-zinc-700 hover:underline dark:text-zinc-300"
                >
                  {f.name}
                </Link>
              </span>
            ))}
          </nav>
        </div>

        {/* Mobile overflow menu */}
        <div className="relative lg:hidden">
          <button
            aria-label="Folder actions"
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="absolute right-0 z-10 mt-1 w-48 rounded-lg border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
              <MenuButton onClick={handleNewSubfolder} disabled={busy}>
                New subfolder
              </MenuButton>
              <MenuButton onClick={handleRename} disabled={busy}>
                Rename
              </MenuButton>
              <MenuButton onClick={handleToggleHidden} disabled={busy}>
                <span className="flex items-center gap-2">
                  {folder.hidden ? <EyeOffIcon /> : <EyeIcon />}
                  {folder.hidden ? "Unhide folder" : "Hide folder"}
                </span>
              </MenuButton>
              <MenuButton onClick={handleDelete} disabled={busy} danger>
                Delete folder
              </MenuButton>
            </div>
          )}
        </div>

        {/* Desktop inline actions */}
        <div className="hidden gap-2 lg:flex">
          <button
            onClick={handleNewSubfolder}
            disabled={busy}
            className="rounded border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            New subfolder
          </button>
          <button
            onClick={handleRename}
            disabled={busy}
            className="rounded border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Rename
          </button>
          <button
            onClick={handleToggleHidden}
            disabled={busy}
            className="flex items-center gap-1.5 rounded border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {folder.hidden ? <EyeOffIcon /> : <EyeIcon />}
            {folder.hidden ? "Unhide" : "Hide"}
          </button>
          <button
            onClick={handleDelete}
            disabled={busy}
            className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            Delete
          </button>
        </div>
      </div>

      {visibleSubfolders.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {visibleSubfolders.map((sub) => (
            <Link
              key={sub.id}
              href={`/folders/${sub.id}`}
              className={`flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs ${
                sub.hidden
                  ? "border border-dashed border-zinc-300 text-zinc-400 dark:border-zinc-700 dark:text-zinc-500"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:hover:bg-blue-900"
              }`}
            >
              {sub.hidden ? "🙈" : "📁"} {sub.name}
            </Link>
          ))}
        </div>
      )}

      {artworks.length === 0 && visibleSubfolders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">
            This folder is empty.
          </p>
          <Link
            href={`/artworks/upload?folderId=${folder.id}`}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Upload an artwork here
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {artworks.map((artwork) => (
            <ArtworkCard key={artwork.id} artwork={artwork} />
          ))}
        </div>
      )}
    </div>
  );
}

function EyeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="shrink-0"
    >
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="shrink-0"
    >
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" />
      <line x1="3" y1="3" x2="21" y2="21" strokeLinecap="round" />
    </svg>
  );
}

function MenuButton({
  onClick,
  disabled,
  danger,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`block w-full rounded px-2.5 py-1.5 text-left text-sm ${
        danger
          ? "text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
          : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}
