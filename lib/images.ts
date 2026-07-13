import sharp from "sharp";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { images } from "./schema";

const THUMBNAIL_MAX_DIMENSION = 400;

export async function insertImage(input: {
  artworkId: string;
  pageIndex: number;
  data: Buffer;
  mimeType: string;
  width: number;
  height: number;
  fileSize: number;
}): Promise<{ id: string }> {
  const thumbnail = await generateThumbnail(input.data, input.mimeType);

  const [row] = await db
    .insert(images)
    .values({
      artworkId: input.artworkId,
      pageIndex: input.pageIndex,
      data: input.data,
      thumbnail,
      mimeType: input.mimeType,
      width: input.width,
      height: input.height,
      fileSize: input.fileSize,
    })
    .returning({ id: images.id });

  return row;
}

export async function generateThumbnail(
  data: Buffer,
  mimeType: string,
): Promise<Buffer> {
  const pipeline = sharp(data).resize({
    width: THUMBNAIL_MAX_DIMENSION,
    height: THUMBNAIL_MAX_DIMENSION,
    fit: "inside",
    withoutEnlargement: true,
  });

  switch (mimeType) {
    case "image/jpeg":
      return pipeline.jpeg().toBuffer();
    case "image/png":
      return pipeline.png().toBuffer();
    case "image/webp":
      return pipeline.webp().toBuffer();
    case "image/gif":
      // Sharp only keeps the first frame for a static thumbnail, which is fine here.
      return pipeline.gif().toBuffer();
    default:
      return pipeline.toBuffer();
  }
}

export async function getImage(
  id: string,
  variant: "full" | "thumb",
): Promise<{ data: Buffer; mimeType: string } | null> {
  const rows = await db
    .select({
      data: variant === "thumb" ? images.thumbnail : images.data,
      mimeType: images.mimeType,
    })
    .from(images)
    .where(eq(images.id, id))
    .limit(1);

  const row = rows[0];
  if (!row || !row.data || !row.mimeType) return null;

  return { data: row.data, mimeType: row.mimeType };
}
