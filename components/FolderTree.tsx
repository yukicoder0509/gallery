"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Folder } from "@/lib/schema";

function buildChildren(folders: Folder[]): Map<string | null, Folder[]> {
  const byParent = new Map<string | null, Folder[]>();
  for (const folder of folders) {
    const key = folder.parentId;
    const siblings = byParent.get(key) ?? [];
    siblings.push(folder);
    byParent.set(key, siblings);
  }
  return byParent;
}

function FolderNode({
  folder,
  byParent,
  activeFolderId,
  onNavigate,
}: {
  folder: Folder;
  byParent: Map<string | null, Folder[]>;
  activeFolderId: string | null;
  onNavigate?: () => void;
}) {
  const children = byParent.get(folder.id) ?? [];
  const isActive = folder.id === activeFolderId;

  return (
    <li>
      <Link
        href={`/folders/${folder.id}`}
        onClick={onNavigate}
        className={`block rounded px-2 py-1.5 text-sm ${
          isActive
            ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        }`}
      >
        {folder.name}
      </Link>
      {children.length > 0 && (
        <ul className="ml-3 border-l border-zinc-200 pl-2 dark:border-zinc-800">
          {children.map((child) => (
            <FolderNode
              key={child.id}
              folder={child}
              byParent={byParent}
              activeFolderId={activeFolderId}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function FolderTree({
  folders,
  onNavigate,
}: {
  folders: Folder[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const activeFolderId = pathname?.startsWith("/folders/")
    ? pathname.split("/")[2] ?? null
    : null;

  const byParent = buildChildren(folders);
  const roots = byParent.get(null) ?? [];

  return (
    <nav aria-label="Folders">
      <Link
        href="/"
        onClick={onNavigate}
        className={`mb-1 block rounded px-2 py-1.5 text-sm font-medium ${
          pathname === "/"
            ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        }`}
      >
        My gallery
      </Link>
      {roots.length > 0 && (
        <ul>
          {roots.map((folder) => (
            <FolderNode
              key={folder.id}
              folder={folder}
              byParent={byParent}
              activeFolderId={activeFolderId}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      )}
    </nav>
  );
}
