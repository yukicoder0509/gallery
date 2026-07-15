import { notFound } from "next/navigation";
import { getArtworkById } from "@/lib/artworks";
import { getFolderPath, listFoldersWithPaths } from "@/lib/folders";
import ArtworkDetail from "@/components/ArtworkDetail";

export default async function ArtworkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const artwork = await getArtworkById(id);
  if (!artwork) notFound();

  const folders = await listFoldersWithPaths();
  const folderPath = artwork.folderId ? await getFolderPath(artwork.folderId) : [];

  return <ArtworkDetail artwork={artwork} folders={folders} folderPath={folderPath} />;
}
