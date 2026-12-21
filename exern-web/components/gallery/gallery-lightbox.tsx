"use client";

import { useEffect, useRef } from "react";
import { Dialog } from "@/components/dialog";
import type { PublicGalleryItem } from "@/lib/gallery";

export function GalleryLightbox({
  items,
  index,
  fit,
  onClose,
  onPrev,
  onNext,
}: {
  items: PublicGalleryItem[];
  index: number | null;
  fit: "fill" | "whole";
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const open = index !== null && Boolean(items[index ?? -1]);
  const item = index === null ? null : items[index];
  const startX = useRef(0);
  const startY = useRef(0);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrev();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onPrev, onNext]);

  return (
    <Dialog open={open} title={item?.caption || item?.alt || "Gallery image"} onClose={onClose} wide>
      {item ? (
        <div
          className="gallery-lightbox"
          onPointerDown={(event) => {
            startX.current = event.clientX;
            startY.current = event.clientY;
          }}
          onPointerUp={(event) => {
            const dx = event.clientX - startX.current;
            const dy = event.clientY - startY.current;
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
            if (dx > 0) onPrev();
            else onNext();
          }}
        >
          <img
            src={item.srcFull || item.src}
            alt={item.alt || item.caption || "Gallery image"}
            className={fit === "whole" ? "is-whole" : "is-fill"}
          />
          {item.caption ? <p className="gallery-lightbox-caption">{item.caption}</p> : null}
          {items.length > 1 ? (
            <div className="gallery-lightbox-nav">
              <button type="button" className="icon-btn" onClick={onPrev} aria-label="Previous image">
                ‹
              </button>
              <button type="button" className="icon-btn" onClick={onNext} aria-label="Next image">
                ›
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
