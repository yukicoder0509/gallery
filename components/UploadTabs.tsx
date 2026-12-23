"use client";

import { useState } from "react";
import type { FolderWithPath } from "@/lib/folders";
import UploadForm from "@/components/UploadForm";
import BulkUploadForm from "@/components/BulkUploadForm";

const MODES = [
  { id: "single", label: "One artwork" },
  { id: "bulk", label: "Multiple artworks" },
] as const;

export default function UploadTabs(props: {
  folders: FolderWithPath[];
  defaultFolderId?: string;
  tagSuggestions: string[];
}) {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("single");

  return (
    <div>
      <div className="mx-auto mb-4 flex max-w-3xl gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`rounded px-3 py-1.5 text-sm ${
              mode === m.id
                ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      {/* Both stay mounted so switching tabs keeps selections and progress. */}
      <div hidden={mode !== "single"}>
        <UploadForm {...props} />
      </div>
      <div hidden={mode !== "bulk"}>
        <BulkUploadForm {...props} />
      </div>
    </div>
  );
}
