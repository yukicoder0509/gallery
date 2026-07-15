"use client";

import { useEffect, useRef, useState } from "react";

const TAP_THRESHOLD_PX = 10;
const TAP_MAX_MS = 400;
const DOUBLE_TAP_MS = 280;
const DOUBLE_TAP_DIST = 30;
const DRAG_ADVANCE_FRACTION = 0.2;
const RUBBER_BAND_RESISTANCE = 0.35;
const MAX_RUBBER_BAND_PX = 80;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2;

type ReaderImage = { id: string; width: number | null; height: number | null };

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function clampPan(value: number, scale: number, size: number) {
  const max = ((scale - 1) * size) / 2;
  return clamp(value, -max, max);
}

export default function HorizontalReader({
  images,
  page,
  onPageChange,
  onMiddleTap,
  title,
}: {
  images: ReaderImage[];
  page: number;
  onPageChange: (page: number) => void;
  onMiddleTap: () => void;
  title: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const [dragPx, setDragPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [lastPage, setLastPage] = useState(page);
  if (page !== lastPage) {
    setLastPage(page);
    setZoomScale(1);
    setPanX(0);
    setPanY(0);
  }

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{ startDist: number; startScale: number } | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    panStartX: number;
    panStartY: number;
    mode: "none" | "drag" | "pan";
  } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const pendingTapRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const active = document.activeElement;
      if (active && ["INPUT", "TEXTAREA"].includes(active.tagName)) return;
      if (e.key === "ArrowLeft" && page > 0) onPageChange(page - 1);
      else if (e.key === "ArrowRight" && page < images.length - 1) onPageChange(page + 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, images.length, onPageChange]);

  function runTapZone(clientX: number) {
    if (zoomScale > 1) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = clientX - rect.left;
    if (relX < rect.width / 3) {
      if (page > 0) onPageChange(page - 1);
    } else if (relX > (rect.width * 2) / 3) {
      if (page < images.length - 1) onPageChange(page + 1);
    } else {
      onMiddleTap();
    }
  }

  function handleTouchTap(clientX: number, clientY: number) {
    const now = Date.now();
    const last = lastTapRef.current;
    const isDoubleTap =
      last !== null &&
      now - last.time < DOUBLE_TAP_MS &&
      distance({ x: clientX, y: clientY }, last) < DOUBLE_TAP_DIST;

    if (isDoubleTap) {
      if (pendingTapRef.current) {
        clearTimeout(pendingTapRef.current);
        pendingTapRef.current = null;
      }
      lastTapRef.current = null;
      setZoomScale((s) => (s > 1 ? 1 : DOUBLE_TAP_ZOOM));
      setPanX(0);
      setPanY(0);
      return;
    }

    lastTapRef.current = { time: now, x: clientX, y: clientY };
    pendingTapRef.current = setTimeout(() => {
      pendingTapRef.current = null;
      runTapZone(clientX);
    }, DOUBLE_TAP_MS);
  }

  function handlePointerDown(e: React.PointerEvent) {
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // pointer capture unsupported or pointerId not eligible; continue tracking anyway
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startTime: Date.now(),
        panStartX: panX,
        panStartY: panY,
        mode: e.pointerType === "mouse" ? "none" : zoomScale > 1 ? "pan" : "drag",
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchStateRef.current = {
        startDist: distance(pts[0], pts[1]),
        startScale: zoomScale,
      };
      dragStateRef.current = null;
      setIsDragging(false);
      setDragPx(0);
    }
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = distance(pts[0], pts[1]);
      const rawScale =
        pinchStateRef.current.startScale * (dist / pinchStateRef.current.startDist);
      setZoomScale(clamp(rawScale, MIN_ZOOM, MAX_ZOOM));
      return;
    }

    const drag = dragStateRef.current;
    if (!drag || drag.mode === "none") return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.mode === "pan") {
      setPanX(clampPan(drag.panStartX + dx, zoomScale, containerWidth));
      setPanY(clampPan(drag.panStartY + dy, zoomScale, containerWidth));
      return;
    }

    const atFirstEdge = page === 0 && dx > 0;
    const atLastEdge = page === images.length - 1 && dx < 0;
    const rubberDx =
      atFirstEdge || atLastEdge
        ? clamp(dx * RUBBER_BAND_RESISTANCE, -MAX_RUBBER_BAND_PX, MAX_RUBBER_BAND_PX)
        : dx;
    setIsDragging(true);
    setDragPx(rubberDx);
  }

  function handlePointerUp(e: React.PointerEvent) {
    pointersRef.current.delete(e.pointerId);
    try {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {
      // pointer capture already released
    }

    if (pointersRef.current.size >= 1) {
      pinchStateRef.current = null;
      return;
    }

    pinchStateRef.current = null;
    if (zoomScale < 1.05 && zoomScale !== 1) {
      setZoomScale(1);
      setPanX(0);
      setPanY(0);
    }

    const drag = dragStateRef.current;
    dragStateRef.current = null;
    if (!drag) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const dist = Math.hypot(dx, dy);
    const duration = Date.now() - drag.startTime;
    const isTap = dist < TAP_THRESHOLD_PX && duration < TAP_MAX_MS;

    if (drag.mode === "drag") {
      setIsDragging(false);
      setDragPx(0);
      if (!isTap) {
        const threshold = containerWidth * DRAG_ADVANCE_FRACTION;
        if (dx <= -threshold && page < images.length - 1) onPageChange(page + 1);
        else if (dx >= threshold && page > 0) onPageChange(page - 1);
        return;
      }
    } else if (drag.mode === "pan" && !isTap) {
      return;
    }

    if (isTap) {
      if (e.pointerType === "mouse") runTapZone(e.clientX);
      else handleTouchTap(e.clientX, e.clientY);
    }
  }

  const trackTranslate = -(page * containerWidth) + dragPx;

  return (
    <div
      ref={containerRef}
      className="relative aspect-square w-full touch-pan-y overscroll-x-none overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        className="flex h-full"
        style={{
          width: `${images.length * 100}%`,
          transform: `translateX(${trackTranslate}px)`,
          transition: isDragging ? "none" : "transform 200ms ease-out",
        }}
      >
        {images.map((img, i) => (
          <div
            key={img.id}
            className="h-full shrink-0 overflow-hidden"
            style={{ width: `${100 / images.length}%` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/images/${img.id}`}
              alt={`${title} — page ${i + 1} of ${images.length}`}
              draggable={false}
              className="h-full w-full select-none object-contain"
              style={
                i === page
                  ? {
                      transform: `translate(${panX}px, ${panY}px) scale(${zoomScale})`,
                      transformOrigin: "center",
                      transition: isDragging ? "none" : "transform 200ms ease-out",
                    }
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
