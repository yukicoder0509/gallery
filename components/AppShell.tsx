"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import type { Folder } from "@/lib/schema";
import { createFolderAction } from "@/actions/artwork";
import { computeHiddenFolderIds } from "@/lib/folderVisibility";
import { useShowHiddenFolders } from "@/lib/showHiddenFolders";
import FolderTree from "./FolderTree";

export default function AppShell({
  folders,
  children,
}: {
  folders: Folder[];
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const params = useParams<{ id?: string }>();
  // [id] is also used by /artworks and /tags, so check the route too.
  const currentFolderId = pathname?.startsWith("/folders/") ? params?.id : undefined;
  const uploadHref = currentFolderId
    ? `/artworks/upload?folderId=${currentFolderId}`
    : "/artworks/upload";
  const [showHidden, setShowHidden] = useShowHiddenFolders();

  const visibleFolders = useMemo(() => {
    if (showHidden) return folders;
    const hiddenIds = computeHiddenFolderIds(folders);
    return folders.filter((f) => !hiddenIds.has(f.id));
  }, [folders, showHidden]);

  async function handleNewFolder() {
    const name = prompt("New folder name");
    if (!name?.trim()) return;
    await createFolderAction(name.trim(), null);
    setDrawerOpen(false);
    router.refresh();
  }

  return (
    <div className="flex flex-1 lg:flex-row">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 p-4 lg:block dark:border-zinc-800">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Folders
          </span>
          <div className="flex gap-2">
            <button
              onClick={handleNewFolder}
              className="rounded border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              New
            </button>
            <Link
              href={uploadHref}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Upload
            </Link>
          </div>
        </div>
        <ShowHiddenToggle checked={showHidden} onChange={setShowHidden} />
        <TagsLink active={pathname?.startsWith("/tags") ?? false} />
        <FolderTree folders={visibleFolders} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Close folders"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[80vw] overflow-y-auto bg-white p-4 shadow-xl dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Folders
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleNewFolder}
                  className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  New
                </button>
                <button
                  aria-label="Close folders"
                  className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  onClick={() => setDrawerOpen(false)}
                >
                  <CloseIcon />
                </button>
              </div>
            </div>
            <ShowHiddenToggle checked={showHidden} onChange={setShowHidden} />
            <TagsLink
              active={pathname?.startsWith("/tags") ?? false}
              onClick={() => setDrawerOpen(false)}
            />
            <FolderTree folders={visibleFolders} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col">
        {/* Mobile top bar — home only; subpages use their own back-arrow header */}
        {isHome && (
          <header className="flex items-center justify-between border-b border-zinc-200 p-3 lg:hidden dark:border-zinc-800">
            <button
              aria-label="Open folders"
              className="rounded p-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </button>
            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              My gallery
            </span>
            <span className="w-7" />
          </header>
        )}

        <main className="relative flex-1 p-3 lg:p-6">
          {children}

          {/* Mobile floating action button — home and folder pages */}
          {(isHome || currentFolderId) && (
            <Link
              href={uploadHref}
              aria-label="Upload artwork"
              className="fixed bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 lg:hidden"
            >
              <PlusIcon />
            </Link>
          )}
        </main>
      </div>
    </div>
  );
}

function ShowHiddenToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="mb-3 flex w-full items-center justify-between rounded bg-zinc-100 px-2.5 py-1.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
    >
      <span>Show hidden folders</span>
      <span
        className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${
          checked ? "bg-blue-600" : "bg-zinc-300 dark:bg-zinc-600"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${
            checked ? "translate-x-3" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

function TagsLink({
  active,
  onClick,
}: {
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href="/tags"
      onClick={onClick}
      className={`mb-3 flex items-center gap-2 border-b border-zinc-200 pb-3 text-xs dark:border-zinc-800 ${
        active
          ? "font-medium text-blue-700 dark:text-blue-400"
          : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      }`}
    >
      Manage tags
    </Link>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="6" x2="20" y2="6" strokeLinecap="round" />
      <line x1="4" y1="12" x2="20" y2="12" strokeLinecap="round" />
      <line x1="4" y1="18" x2="20" y2="18" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="5" y1="5" x2="19" y2="19" strokeLinecap="round" />
      <line x1="19" y1="5" x2="5" y2="19" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
      <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
    </svg>
  );
}
