import { notFound } from "next/navigation";
import { listArtworks } from "@/lib/artworks";
import { getFolderPath, getFolderWithSubfolders } from "@/lib/folders";
import FolderView from "@/components/FolderView";

export default async function FolderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { folder, subfolders } = await getFolderWithSubfolders(id);
  if (!folder) notFound();

  const path = await getFolderPath(id);
  const firstPage = await listArtworks({ folderId: id });

  return (
    <FolderView
      folder={folder}
      path={path}
      subfolders={subfolders}
      firstPage={firstPage}
    />
  );
}
