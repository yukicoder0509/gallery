"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export default function TagList({
  tags,
  onChange,
  suggestions,
  name,
  disabled,
  placeholder = "Add a tag…",
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions: string[];
  name?: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filteredSuggestions = useMemo(() => {
    const needle = input.trim().toLowerCase();
    return suggestions
      .filter((s) => !tags.includes(s))
      .filter((s) => !needle || s.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [suggestions, tags, input]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function addTag(raw: string) {
    const value = raw.trim();
    if (!value || tags.includes(value)) return;
    onChange([...tags, value]);
    setInput("");
  }

  function removeTag(value: string) {
    onChange(tags.filter((t) => t !== value));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && input === "" && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {name &&
        tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} />)}
      <div className="flex flex-wrap items-center gap-1.5 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
        {tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300"
          >
            {tag}
            {!disabled && (
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => removeTag(tag)}
                className="text-blue-400 hover:text-blue-700 dark:text-blue-500 dark:hover:text-blue-200"
              >
                ×
              </button>
            )}
          </span>
        ))}
        <input
          type="text"
          value={input}
          disabled={disabled}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? placeholder : ""}
          className="min-w-[6rem] flex-1 bg-transparent text-sm outline-none disabled:opacity-50"
        />
      </div>

      {open && filteredSuggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1 w-full max-h-40 overflow-y-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
        >
          {filteredSuggestions.map((s) => (
            <li
              key={s}
              role="option"
              aria-selected={false}
              onClick={() => {
                addTag(s);
                setOpen(false);
              }}
              className="cursor-pointer px-3 py-1.5 text-sm text-zinc-700 hover:bg-blue-50 dark:text-zinc-300 dark:hover:bg-blue-950"
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
