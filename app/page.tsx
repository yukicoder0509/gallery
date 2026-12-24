import { listArtworks } from "@/lib/artworks";
import GalleryGrid from "@/components/GalleryGrid";

export default async function Home() {
  const [all, visible] = await Promise.all([
    listArtworks({}),
    listArtworks({ excludeHidden: true }),
  ]);

  return <GalleryGrid all={all} visible={visible} query={{}} />;
}
