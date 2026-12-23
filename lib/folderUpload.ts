// Client-side helpers for bulk upload: turn picked or dropped folders and
// images into one group of images per artwork.

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/** `path` is relative to the selection root, e.g. "Comics/Chapter 1/01.png". */
export type PathedFile = { path: string; file: File };

export type ArtworkGroup = { name: string; files: File[] };

// Numeric collation so "2.png" sorts before "10.png".
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function compareGroups(a: ArtworkGroup, b: ArtworkGroup): number {
  return collator.compare(a.name, b.name);
}

/**
 * Every folder that directly contains images becomes one group named after
 * it, so picking a parent folder yields one group per subfolder. An image
 * outside any folder becomes a group of its own, named after the file.
 */
export function groupIntoArtworks(entries: PathedFile[]): {
  groups: ArtworkGroup[];
  skipped: number;
} {
  const byDir = new Map<string, File[]>();
  const loose: ArtworkGroup[] = [];
  let skipped = 0;

  for (const { path, file } of entries) {
    // .DS_Store, and "._x.jpg" macOS sidecars that only look like images.
    if (file.name.startsWith(".")) continue;
    const dir = path.split("/").filter(Boolean).slice(0, -1).join("/");
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      skipped++;
      continue;
    }
    if (!dir) {
      loose.push({ name: file.name.replace(/\.[^.]+$/, ""), files: [file] });
      continue;
    }
    const files = byDir.get(dir);
    if (files) files.push(file);
    else byDir.set(dir, [file]);
  }

  const groups = [...byDir]
    .sort(([a], [b]) => collator.compare(a, b))
    .map(([dir, files]) => ({
      name: dir.slice(dir.lastIndexOf("/") + 1),
      files: files.sort((a, b) => collator.compare(a.name, b.name)),
    }));

  return { groups: [...groups, ...loose.sort(compareGroups)], skipped };
}

export async function readEntry(entry: FileSystemEntry): Promise<PathedFile[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject),
    );
    return [{ path: entry.fullPath, file }];
  }

  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const result: PathedFile[] = [];
  // readEntries returns at most 100 entries per call; empty means finished.
  while (true) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    );
    if (batch.length === 0) return result;
    for (const child of batch) result.push(...(await readEntry(child)));
  }
}
