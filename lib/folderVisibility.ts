import type { Folder } from "./schema";

type HiddenAwareFolder = Pick<Folder, "id" | "parentId" | "hidden">;

export function computeHiddenFolderIds(folders: HiddenAwareFolder[]): Set<string> {
  const byId = new Map(folders.map((f) => [f.id, f]));

  function isEffectivelyHidden(folder: HiddenAwareFolder): boolean {
    let current: HiddenAwareFolder | undefined = folder;
    while (current) {
      if (current.hidden) return true;
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    return false;
  }

  const hidden = new Set<string>();
  for (const folder of folders) {
    if (isEffectivelyHidden(folder)) hidden.add(folder.id);
  }
  return hidden;
}
