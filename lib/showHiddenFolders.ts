"use client";

import { useSyncExternalStore } from "react";

// Deliberately in memory only: survives client-side navigation, but every
// fresh page load starts with hidden folders hidden.
let showHidden = false;
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): boolean {
  return showHidden;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useShowHiddenFolders(): [boolean, (next: boolean) => void] {
  const show = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setShow(next: boolean) {
    showHidden = next;
    listeners.forEach((listener) => listener());
  }

  return [show, setShow];
}
