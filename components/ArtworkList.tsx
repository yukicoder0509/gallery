"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ArtworkPage, ArtworkQuery } from "@/lib/artworks";
import { loadArtworks } from "@/actions/loadArtworks";
import ArtworkCard from "@/components/ArtworkCard";

// What has been loaded so far, keyed by the server-rendered first page.
// Going Back reuses that same object from the router cache, so the full list
// (and scroll position) is restored. Any fresh render, such as after an edit
// or delete, is a new object and starts over, so this never goes stale.
const loaded = new WeakMap<ArtworkPage, ArtworkPage>();
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

async function loadNext(firstPage: ArtworkPage, query: ArtworkQuery) {
  const cursor = (loaded.get(firstPage) ?? firstPage).nextCursor;
  if (!cursor) return;
  const next = await loadArtworks(query, cursor);
  const current = loaded.get(firstPage) ?? firstPage;
  if (current.nextCursor !== cursor) return; // an overlapping load got here first
  loaded.set(firstPage, {
    artworks: [...current.artworks, ...next.artworks],
    nextCursor: next.nextCursor,
  });
  listeners.forEach((listener) => listener());
}

/** Artwork grid that appends further pages as the user scrolls. */
export default function ArtworkList({
  firstPage,
  query,
}: {
  firstPage: ArtworkPage;
  query: ArtworkQuery;
}) {
  const { artworks, nextCursor } = useSyncExternalStore(
    subscribe,
    () => loaded.get(firstPage) ?? firstPage,
    () => firstPage,
  );

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {artworks.map((artwork) => (
          <ArtworkCard key={artwork.id} artwork={artwork} />
        ))}
      </div>
      {nextCursor && (
        // Keyed so each page gets a fresh observer, which fires right away if
        // the page just added wasn't tall enough to push this out of range.
        <LoadMore key={nextCursor} load={() => loadNext(firstPage, query)} />
      )}
    </div>
  );
}

function LoadMore({ load }: { load: () => Promise<void> }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const run = useCallback(async () => {
    setFailed(false);
    try {
      await loadRef.current();
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        run();
      },
      { rootMargin: "800px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [run]);

  return (
    <div
      ref={ref}
      role="status"
      className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400"
    >
      {failed ? (
        <button type="button" onClick={run} className="hover:underline">
          Couldn&apos;t load more. Try again
        </button>
      ) : (
        "Loading…"
      )}
    </div>
  );
}
