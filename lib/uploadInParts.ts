"use client";

import { useEffect } from "react";
import { finishUpload, uploadImage } from "@/actions/upload";

type Details = Omit<Parameters<typeof finishUpload>[0], "imageIds">;

/**
 * Uploads images one request at a time, then creates the artwork from them.
 *
 * `imageIds` collects the ids the server confirmed. Pass the same array again
 * to resume a failed upload where it stopped. `onProgress` therefore reports
 * images actually saved, not merely sent.
 */
export async function uploadInParts(
  files: File[],
  details: Details,
  imageIds: string[],
  onProgress: (saved: number) => void,
): Promise<{ artworkId: string } | { error: string }> {
  try {
    while (imageIds.length < files.length) {
      const formData = new FormData();
      formData.set("file", files[imageIds.length]);
      const result = await uploadImage(formData);
      if ("error" in result) return result;
      imageIds.push(result.imageId);
      onProgress(imageIds.length);
    }

    const result = await finishUpload({ ...details, imageIds });
    if ("error" in result && result.imagesMissing) {
      imageIds.length = 0;
      onProgress(0);
    }
    return result;
  } catch {
    return {
      error: `Connection problem after ${imageIds.length} of ${files.length} image(s). Try again to continue.`,
    };
  }
}

/** Asks before the tab is closed while `active`. */
export function useWarnBeforeClose(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
