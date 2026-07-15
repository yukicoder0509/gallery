"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "gallery:show-hidden-folders";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "1";
}

function getServerSnapshot(): boolean {
  return false;
}

export function useShowHiddenFolders(): [boolean, (next: boolean) => void] {
  const show = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setShow(next: boolean) {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    listeners.forEach((listener) => listener());
  }

  return [show, setShow];
}
