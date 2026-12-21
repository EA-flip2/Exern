"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Reveal } from "@/components/reveal";
import { GalleryFallback } from "@/components/gallery/gallery-fallback";
import { GalleryLightbox } from "@/components/gallery/gallery-lightbox";
import { GALLERY_BREAKPOINT, type PublicGalleryItem } from "@/lib/gallery";

type CircularGalleryHandle = {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
};

function webglSupported() {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const CircularGallery = dynamic(() => import("@/components/gallery/CircularGallery"), {
  ssr: false,
  loading: () => <div className="gallery-placeholder" aria-hidden="true" />,
});

type GalleryCopy = {
  title: string;
  subtitle: string;
  fit: "fill" | "whole";
  desktop: PublicGalleryItem[];
  mobile: PublicGalleryItem[];
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useMobileGallery() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(GALLERY_BREAKPOINT);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(GALLERY_BREAKPOINT).matches,
    () => false,
  );
}

export function GallerySection({ gallery }: { gallery: GalleryCopy }) {
  const mobile = useMobileGallery();
  const items = useMemo(() => {
    if (mobile) return gallery.mobile.length ? gallery.mobile : gallery.desktop;
    return gallery.desktop.length ? gallery.desktop : gallery.mobile;
  }, [gallery.desktop, gallery.mobile, mobile]);

  const [mode, setMode] = useState<"pending" | "webgl" | "fallback">("pending");
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const handleRef = useRef<CircularGalleryHandle | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ok = webglSupported() && !prefersReducedMotion();
    setMode(ok ? "webgl" : "fallback");
  }, [items, mobile]);

  useEffect(() => {
    setActive(0);
    setLightbox(null);
  }, [items]);

  const cards = useMemo(
    () => items.map((item) => ({ image: item.src, text: item.caption })),
    [items],
  );

  const goTo = useCallback(
    (index: number) => {
      if (!items.length) return;
      const next = ((index % items.length) + items.length) % items.length;
      setActive(next);
      handleRef.current?.goTo(next);
    },
    [items.length],
  );

  const prev = useCallback(() => {
    const next = (active - 1 + items.length) % items.length;
    setActive(next);
    handleRef.current?.prev();
    setLightbox((open) => (open === null ? null : next));
  }, [active, items.length]);

  const next = useCallback(() => {
    const nextIndex = (active + 1) % items.length;
    setActive(nextIndex);
    handleRef.current?.next();
    setLightbox((open) => (open === null ? null : nextIndex));
  }, [active, items.length]);

  if (!items.length) return null;

  const many = items.length > 1;

  return (
    <section id="gallery" className="band gallery" aria-labelledby="gallery-heading">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <h2 id="gallery-heading">{gallery.title}</h2>
            {gallery.subtitle ? <p>{gallery.subtitle}</p> : null}
          </div>
          <div
            ref={regionRef}
            className="gallery-frame"
            role="region"
            aria-roledescription="carousel"
            aria-label="Gallery and reviews"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                prev();
              }
              if (event.key === "ArrowRight") {
                event.preventDefault();
                next();
              }
            }}
          >
            <div className="gallery-stage">
              {mode === "webgl" ? (
                <CircularGallery
                  items={cards}
                  bend={mobile ? 2 : 3}
                  fit={gallery.fit}
                  galleryRef={handleRef}
                  onActiveChange={setActive}
                  onItemClick={setLightbox}
                  onFatal={() => setMode("fallback")}
                />
              ) : mode === "fallback" ? (
                <GalleryFallback
                  items={items}
                  active={active}
                  fit={gallery.fit}
                  onActive={setActive}
                  onOpen={setLightbox}
                />
              ) : (
                <div className="gallery-placeholder" aria-hidden="true" />
              )}
              {many ? (
                <>
                  <button
                    type="button"
                    className="gallery-arrow gallery-arrow--prev"
                    aria-label="Previous image"
                    onClick={prev}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="gallery-arrow gallery-arrow--next"
                    aria-label="Next image"
                    onClick={next}
                  >
                    ›
                  </button>
                </>
              ) : null}
            </div>
            {many ? (
              <div className="gallery-dots" role="tablist" aria-label="Gallery images">
                {items.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={index === active}
                    aria-label={`Show image ${index + 1}`}
                    className={index === active ? "is-active" : undefined}
                    onClick={() => goTo(index)}
                  />
                ))}
              </div>
            ) : null}
            <p className="sr-only" aria-live="polite">
              Image {active + 1} of {items.length}
            </p>
            <ul className="sr-only">
              {items.map((item) => (
                <li key={item.id}>
                  {item.alt || "Gallery image"}
                  {item.caption ? ` — ${item.caption}` : ""}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
      <GalleryLightbox
        items={items}
        index={lightbox}
        fit={gallery.fit}
        onClose={() => setLightbox(null)}
        onPrev={prev}
        onNext={next}
      />
    </section>
  );
}
