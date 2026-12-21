"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Dialog } from "@/components/dialog";
import { EnquireButton } from "@/components/enquire";

export type CoverSlide = {
  src: string;
  webp?: string;
  alt: string;
  title?: string;
  description?: string;
  enquire?: string;
};

function place(index: number, current: number, count: number) {
  let delta = index - current;
  if (delta > count / 2) delta -= count;
  if (delta < -count / 2) delta += count;
  return delta;
}

export function CoverCarousel({
  slides,
  label,
}: {
  slides: CoverSlide[];
  label: string;
}) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [hover, setHover] = useState(false);
  const [touching, setTouching] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const suppress = useRef(false);
  const count = slides.length;
  const active = slides[index];

  function go(step: number) {
    setIndex((current) => (current + step + count) % count);
  }

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || hover || touching || open !== null) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 4500);
    return () => window.clearInterval(id);
  }, [hover, touching, open, count]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.pointerType !== "mouse") setTouching(true);
    drag.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") setTouching(false);
    const start = drag.current;
    drag.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      suppress.current = true;
      go(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        suppress.current = false;
      }, 400);
    }
  }

  return (
    <div
      className="coverflow"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          go(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(-1);
        }
      }}
    >
      <div
        className="coverflow-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setTouching(false);
        }}
      >
        {slides.map((slide, slideIndex) => {
          const delta = place(slideIndex, index, count);
          return (
            <button
              key={`${slide.src}-${slideIndex}`}
              type="button"
              className="cover-slide"
              data-pos={delta === 0 ? "0" : delta < 0 ? "-1" : "1"}
              aria-label={`Enlarge photo: ${slide.alt}`}
              aria-hidden={delta !== 0}
              tabIndex={delta === 0 ? 0 : -1}
              onClick={() => {
                if (suppress.current) {
                  suppress.current = false;
                  return;
                }
                setIndex(slideIndex);
                setOpen(slideIndex);
              }}
            >
              <picture>
                {slide.webp ? <source srcSet={slide.webp} type="image/webp" /> : null}
                <img
                  src={slide.src}
                  alt={slide.alt}
                  width={1600}
                  height={1000}
                  loading={slideIndex === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </picture>
            </button>
          );
        })}
        <button type="button" className="cover-arrow cover-prev" aria-label="Previous photo" onClick={() => go(-1)}>
          <span aria-hidden="true">‹</span>
        </button>
        <button type="button" className="cover-arrow cover-next" aria-label="Next photo" onClick={() => go(1)}>
          <span aria-hidden="true">›</span>
        </button>
      </div>
      {active?.title ? (
        <div className="cover-caption">
          <h3>{active.title}</h3>
          {active.description ? <p>{active.description}</p> : null}
          {active.enquire ? (
            <EnquireButton interest={active.title} className="btn btn-primary btn-small">
              {active.enquire}
            </EnquireButton>
          ) : null}
        </div>
      ) : null}
      <div className="cover-dots" role="group" aria-label="Choose a photo">
        {slides.map((slide, slideIndex) => (
          <button
            key={`${slide.src}-${slideIndex}`}
            type="button"
            className="cover-dot"
            aria-label={`Show photo ${slideIndex + 1} of ${count}`}
            aria-current={slideIndex === index ? "true" : undefined}
            onClick={() => setIndex(slideIndex)}
          />
        ))}
      </div>
      <Dialog
        open={open !== null}
        title={open === null ? "Photo" : slides[open].alt}
        onClose={() => setOpen(null)}
        wide
      >
        {open !== null ? (
          <div className="dialog-photo">
            <picture>
              {slides[open].webp ? <source srcSet={slides[open].webp} type="image/webp" /> : null}
              <img src={slides[open].src} alt={slides[open].alt} />
            </picture>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
