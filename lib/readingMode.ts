"use client";

import { useSyncExternalStore } from "react";

export type ReadingMode = "horizontal" | "vertical";

const STORAGE_KEY = "gallery:reading-mode";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): ReadingMode {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "horizontal" || stored === "vertical" ? stored : "horizontal";
}

function getServerSnapshot(): ReadingMode {
  return "horizontal";
}

export function useReadingMode(): [ReadingMode, (mode: ReadingMode) => void] {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function updateMode(next: ReadingMode) {
    localStorage.setItem(STORAGE_KEY, next);
    listeners.forEach((listener) => listener());
  }

  return [mode, updateMode];
}
