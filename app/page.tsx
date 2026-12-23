import { listArtworks } from "@/lib/artworks";
import GalleryGrid from "@/components/GalleryGrid";

export default async function Home() {
  const [allArtworks, visibleArtworks] = await Promise.all([
    listArtworks({}),
    listArtworks({ excludeHidden: true }),
  ]);

  return <GalleryGrid allArtworks={allArtworks} visibleArtworks={visibleArtworks} />;
}
