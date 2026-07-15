"use client";

import { useEffect, useRef, useState } from "react";

type ReaderImage = { id: string; width: number | null; height: number | null };

function LazyPage({
  image,
  title,
  index,
  total,
}: {
  image: ReaderImage;
  title: string;
  index: number;
  total: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const aspectRatio =
    image.width && image.height ? image.width / image.height : undefined;

  return (
    <div
      ref={ref}
      className="w-full bg-zinc-100 dark:bg-zinc-800"
      style={aspectRatio ? { aspectRatio: String(aspectRatio) } : undefined}
    >
      {visible && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/images/${image.id}`}
          alt={`${title} — page ${index + 1} of ${total}`}
          className="h-full w-full object-contain"
        />
      )}
    </div>
  );
}

export default function VerticalReader({
  images,
  title,
}: {
  images: ReaderImage[];
  title: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      {images.map((img, i) => (
        <LazyPage key={img.id} image={img} title={title} index={i} total={images.length} />
      ))}
    </div>
  );
}
