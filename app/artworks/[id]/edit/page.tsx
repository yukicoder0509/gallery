import { notFound } from "next/navigation";
import { getArtworkById } from "@/lib/artworks";
import { listTags } from "@/lib/tags";
import EditArtworkForm from "@/components/EditArtworkForm";

export default async function EditArtworkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const artwork = await getArtworkById(id);
  if (!artwork) notFound();

  const tags = await listTags();

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Edit artwork
      </h1>
      <EditArtworkForm artwork={artwork} tagSuggestions={tags.map((t) => t.name)} />
    </div>
  );
}
