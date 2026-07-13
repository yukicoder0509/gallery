import { NextRequest } from "next/server";
import { getImage } from "@/lib/images";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const thumb = request.nextUrl.searchParams.get("thumb") === "1";

  const image = await getImage(id, thumb ? "thumb" : "full");
  if (!image) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
