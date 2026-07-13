import { notFound } from "next/navigation";
import { getFolderPath, listFolderContents } from "@/lib/folders";
import FolderView from "@/components/FolderView";

export default async function FolderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { folder, subfolders, artworks } = await listFolderContents(id);
  if (!folder) notFound();

  const path = await getFolderPath(id);

  return (
    <FolderView
      folder={folder}
      path={path}
      subfolders={subfolders}
      artworks={artworks}
    />
  );
}
