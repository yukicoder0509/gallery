"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { ArtworkCard as ArtworkCardData } from "@/lib/artworks";
import type { Folder } from "@/lib/schema";
import { computeHiddenFolderIds } from "@/lib/folderVisibility";
import { useShowHiddenFolders } from "@/lib/showHiddenFolders";
import ArtworkCard from "@/components/ArtworkCard";

export default function GalleryGrid({
  artworks,
  folders,
}: {
  artworks: ArtworkCardData[];
  folders: Folder[];
}) {
  const [showHidden] = useShowHiddenFolders();

  const visibleArtworks = useMemo(() => {
    if (showHidden) return artworks;
    const hiddenIds = computeHiddenFolderIds(folders);
    return artworks.filter((a) => !a.folderId || !hiddenIds.has(a.folderId));
  }, [artworks, folders, showHidden]);

  if (visibleArtworks.length === 0) {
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {visibleArtworks.map((artwork) => (
        <ArtworkCard key={artwork.id} artwork={artwork} />
      ))}
    </div>
  );
}
