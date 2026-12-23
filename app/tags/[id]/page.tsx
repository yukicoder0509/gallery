import { notFound } from "next/navigation";
import { listArtworks } from "@/lib/artworks";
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

  const [allArtworks, visibleArtworks] = await Promise.all([
    listArtworks({ tagId }),
    listArtworks({ tagId, excludeHidden: true }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        {tag.name}
      </h1>
      {allArtworks.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No artworks have this tag right now.
        </p>
      ) : (
        <GalleryGrid allArtworks={allArtworks} visibleArtworks={visibleArtworks} />
      )}
    </div>
  );
}
