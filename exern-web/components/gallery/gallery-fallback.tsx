"use client";

import { useEffect, useRef } from "react";
import type { GalleryFit, PublicGalleryItem } from "@/lib/gallery";

export function GalleryFallback({
  items,
  active,
  fit,
  onActive,
  onOpen,
}: {
  items: PublicGalleryItem[];
  active: number;
  fit: GalleryFit;
  onActive: (index: number) => void;
  onOpen: (index: number) => void;
}) {
  const trackRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const card = track?.children[active] as HTMLElement | undefined;
    if (!track || !card) return;
    const left = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
    track.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  return (
    <ul
      ref={trackRef}
      className="gallery-fallback"
      onScroll={(event) => {
        const track = event.currentTarget;
        const cards = [...track.children] as HTMLElement[];
        if (!cards.length) return;
        const center = track.scrollLeft + track.clientWidth / 2;
        let nearest = 0;
        let best = Infinity;
        cards.forEach((card, index) => {
          const mid = card.offsetLeft + card.clientWidth / 2;
          const dist = Math.abs(mid - center);
          if (dist < best) {
            best = dist;
            nearest = index;
          }
        });
        if (nearest !== active) onActive(nearest);
      }}
    >
      {items.map((item, index) => (
        <li key={item.id} className="gallery-fallback-card">
          <button type="button" className="gallery-fallback-hit" onClick={() => onOpen(index)}>
            <span className={`gallery-fallback-frame is-${fit}`}>
              <img src={item.src} alt={item.alt || item.caption || "Gallery image"} />
            </span>
            {item.caption ? <span className="gallery-fallback-label">{item.caption}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
