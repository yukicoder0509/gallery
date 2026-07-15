import { listArtworks } from "@/lib/artworks";
import { listAllFolders } from "@/lib/folders";
import GalleryGrid from "@/components/GalleryGrid";

export default async function Home() {
  const artworks = await listArtworks({});
  const folders = await listAllFolders();

  return <GalleryGrid artworks={artworks} folders={folders} />;
}
