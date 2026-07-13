import Link from "next/link";
import type { ArtworkCard as ArtworkCardData } from "@/lib/artworks";

export default function ArtworkCard({ artwork }: { artwork: ArtworkCardData }) {
  return (
    <Link
      href={`/artworks/${artwork.id}`}
      className="block overflow-hidden rounded-lg border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className="aspect-square w-full bg-zinc-100 dark:bg-zinc-800">
        {artwork.coverImageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/images/${artwork.coverImageId}?thumb=1`}
            alt={artwork.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
            No image
          </div>
        )}
      </div>
      <div className="p-2">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {artwork.title}
        </p>
        <span className="mt-1 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
          {artwork.folderName ?? "Unfiled"}
        </span>
      </div>
    </Link>
  );
}
