"use client";

import { useEffect, useRef } from "react";
import type { GalleryFit } from "@/lib/gallery";
import {
  expandGalleryItems,
  GalleryCore,
  type GalleryCard,
} from "@/components/gallery/circular-gallery-core";

export type CircularGalleryHandle = {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
};

export type CircularGalleryProps = {
  items: GalleryCard[];
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  fit?: GalleryFit;
  cardScale?: number;
  className?: string;
  onActiveChange?: (index: number) => void;
  onItemClick?: (index: number) => void;
  onFatal?: () => void;
  galleryRef?: React.MutableRefObject<CircularGalleryHandle | null>;
};

export function CircularGallery({
  items,
  bend = 3,
  textColor = "#0B1B33",
  borderRadius = 0.08,
  font = "bold 26px Inter",
  scrollSpeed = 2,
  scrollEase = 0.05,
  fit = "fill",
  cardScale = 1,
  className = "",
  onActiveChange,
  onItemClick,
  onFatal,
  galleryRef,
}: CircularGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<GalleryCore | null>(null);
  const itemsKey = items.map((item) => `${item.image}|${item.text}`).join("||");
  const activeRef = useRef(onActiveChange);
  const clickRef = useRef(onItemClick);
  const fatalRef = useRef(onFatal);

  useEffect(() => {
    activeRef.current = onActiveChange;
    clickRef.current = onItemClick;
    fatalRef.current = onFatal;
  }, [onActiveChange, onItemClick, onFatal]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || !items.length) return;
    let cancelled = false;
    let core: GalleryCore | null = null;

    async function start() {
      try {
        await document.fonts.ready;
      } catch {
        /* Inter may already be on the page */
      }
      if (cancelled || !containerRef.current) return;
      const expanded = expandGalleryItems(items);
      try {
        core = new GalleryCore(containerRef.current, {
          items: expanded,
          realCount: items.length,
          bend,
          textColor,
          borderRadius,
          font,
          scrollSpeed,
          scrollEase,
          fit,
          cardScale,
          onActiveChange: (index) => activeRef.current?.(index),
          onClick: (index) => clickRef.current?.(index),
          onFatal: () => fatalRef.current?.(),
        });
        coreRef.current = core;
        if (galleryRef) {
          galleryRef.current = {
            next: () => core?.next(),
            prev: () => core?.prev(),
            goTo: (index) => core?.goTo(index),
          };
        }
      } catch {
        fatalRef.current?.();
      }
    }

    start().catch(() => fatalRef.current?.());
    return () => {
      cancelled = true;
      core?.destroy();
      coreRef.current = null;
      if (galleryRef) galleryRef.current = null;
    };
  }, [itemsKey, bend, textColor, borderRadius, font, scrollSpeed, scrollEase, fit, cardScale, items, galleryRef]);

  return (
    <div
      className={`gallery-canvas-host${className ? ` ${className}` : ""}`}
      ref={containerRef}
    />
  );
}

export default CircularGallery;
