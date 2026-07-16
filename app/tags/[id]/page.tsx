import { notFound } from "next/navigation";
import { listArtworks } from "@/lib/artworks";
import { listAllFolders } from "@/lib/folders";
import { getTag } from "@/lib/tags";
import GalleryGrid from "@/components/GalleryGrid";

export default async function TagArtworksPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tagId = Number(id);
  if (!Number.isInteger(tagId)) notFound();

  const tag = await getTag(tagId);
  if (!tag) notFound();

  const artworks = await listArtworks({ tagId });
  const folders = await listAllFolders();

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        {tag.name}
      </h1>
      {artworks.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No artworks have this tag right now.
        </p>
      ) : (
        <GalleryGrid artworks={artworks} folders={folders} />
      )}
    </div>
  );
}
