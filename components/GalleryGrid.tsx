"use client";

import Link from "next/link";
import type { ArtworkPage, ArtworkQuery } from "@/lib/artworks";
import { useShowHiddenFolders } from "@/lib/showHiddenFolders";
import ArtworkList from "@/components/ArtworkList";

export default function GalleryGrid({
  all,
  visible,
  query,
}: {
  /** Includes artworks in hidden folders; shown when the toggle is on. */
  all: ArtworkPage;
  /** Excludes artworks in hidden folders; shown when the toggle is off. */
  visible: ArtworkPage;
  query: ArtworkQuery;
}) {
  const [showHidden] = useShowHiddenFolders();
  const firstPage = showHidden ? all : visible;

  if (firstPage.artworks.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">Your gallery is empty.</p>
        <Link
          href="/artworks/upload"
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Upload your first artwork
        </Link>
      </div>
    );
  }

  return (
    <ArtworkList firstPage={firstPage} query={{ ...query, excludeHidden: !showHidden }} />
  );
}
