"use client";

import Link from "next/link";
import type { Folder } from "@/lib/schema";

export default function AncestorPopover({
  path,
  onClose,
}: {
  path: Folder[];
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-end bg-black/35"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-4 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <p className="mb-1 text-xs text-zinc-400 dark:text-zinc-500">Location</p>
        <ul>
          <li className="border-b border-zinc-100 dark:border-zinc-800">
            <Link
              href="/"
              onClick={onClose}
              className="block py-2 text-sm text-blue-600 hover:underline dark:text-blue-400"
            >
              Root
            </Link>
          </li>
          {path.map((folder, i) => {
            const isCurrent = i === path.length - 1;
            return (
              <li
                key={folder.id}
                className={
                  isCurrent
                    ? ""
                    : "border-b border-zinc-100 dark:border-zinc-800"
                }
              >
                {isCurrent ? (
                  <span className="block py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {folder.name}
                  </span>
                ) : (
                  <Link
                    href={`/folders/${folder.id}`}
                    onClick={onClose}
                    className="block py-2 text-sm text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {folder.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
