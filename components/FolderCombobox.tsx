"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FolderWithPath } from "@/lib/folders";
import { useShowHiddenFolders } from "@/lib/showHiddenFolders";

const UNFILED_LABEL = "Unfiled";
const MAX_LABEL_CHARS = 20;

function truncatePathFront(segments: string[], maxChars: number): string {
  const full = segments.join(" / ");
  if (full.length <= maxChars) return full;
  for (let start = 1; start < segments.length; start++) {
    const candidate = "… / " + segments.slice(start).join(" / ");
    if (candidate.length <= maxChars) return candidate;
  }
  return "… / " + segments[segments.length - 1];
}

type Option = { id: string | null; segments: string[] };

export default function FolderCombobox({
  folders,
  value,
  onChange,
  name,
  disabled,
}: {
  folders: FolderWithPath[];
  value: string | null;
  onChange: (folderId: string | null) => void;
  name?: string;
  disabled?: boolean;
}) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const filterInputRef = useRef<HTMLInputElement | null>(null);
  const [showHidden] = useShowHiddenFolders();

  const options: Option[] = useMemo(
    () => [
      { id: null, segments: [UNFILED_LABEL] },
      ...folders
        .filter((f) => showHidden || !f.hidden || f.id === value)
        .map((f) => ({ id: f.id, segments: f.pathSegments })),
    ],
    [folders, value, showHidden],
  );

  const filteredOptions = useMemo(() => {
    if (!filter.trim()) return options;
    const needle = filter.toLowerCase();
    return options.filter((o) =>
      o.segments.join(" / ").toLowerCase().includes(needle),
    );
  }, [options, filter]);

  const selected = options.find((o) => o.id === value) ?? options[0];

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setFilter("");
      setActiveIndex(0);
    }
  }

  useEffect(() => {
    if (open) filterInputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function selectOption(option: Option) {
    onChange(option.id);
    setOpen(false);
  }

  function handleFilterKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = filteredOptions[activeIndex];
      if (option) selectOption(option);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded border border-zinc-300 bg-white px-3 py-2 text-left text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <span className="overflow-hidden whitespace-nowrap">
          {truncatePathFront(selected.segments, MAX_LABEL_CHARS)}
        </span>
        <span className="shrink-0 text-zinc-400" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <input
            ref={filterInputRef}
            type="text"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleFilterKeyDown}
            placeholder="Filter folders…"
            className="w-full border-b border-zinc-200 px-3 py-2 text-sm outline-none dark:border-zinc-800 dark:bg-zinc-900"
          />
          <ul id={listboxId} role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length === 0 && (
              <li className="px-3 py-2 text-sm text-zinc-400">No matches</li>
            )}
            {filteredOptions.map((option, i) => (
              <li
                key={option.id ?? ""}
                role="option"
                aria-selected={option.id === value}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => selectOption(option)}
                className={`cursor-pointer overflow-hidden px-3 py-2 text-sm whitespace-nowrap ${
                  i === activeIndex
                    ? "bg-blue-50 dark:bg-blue-950"
                    : ""
                } ${
                  option.id === value
                    ? "font-medium text-blue-700 dark:text-blue-400"
                    : "text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {truncatePathFront(option.segments, MAX_LABEL_CHARS)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
