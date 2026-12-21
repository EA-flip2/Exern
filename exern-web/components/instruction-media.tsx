"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { Dialog } from "@/components/dialog";
import type { PublicInstructionMedia } from "@/lib/instructions";

function pauseAll(root: HTMLElement | null) {
  if (!root) return;
  root.querySelectorAll("video").forEach((node) => {
    node.pause();
  });
  root.querySelectorAll("iframe").forEach((frame) => {
    const origin = frame.src.includes("vimeo") ? "https://player.vimeo.com" : "https://www.youtube-nocookie.com";
    frame.contentWindow?.postMessage(
      frame.src.includes("vimeo")
        ? JSON.stringify({ method: "pause" })
        : JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
      origin,
    );
  });
}

function Slide({ item, active }: { item: PublicInstructionMedia; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!active) videoRef.current?.pause();
  }, [active]);

  if (item.kind === "image" || (item.kind === "video" && !item.src)) {
    const src = item.src || item.poster;
    if (!src) return null;
    return (
      <Image
        src={src}
        alt={item.alt || "Instruction photo"}
        fill
        sizes="(max-width: 960px) 100vw, 960px"
      />
    );
  }

  if (item.kind === "video_link" && item.embedUrl) {
    return (
      <iframe
        src={item.embedUrl}
        title={item.alt || "Instruction video"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      preload="metadata"
      poster={item.poster || undefined}
      controlsList="nodownload"
      onPlay={(event) => {
        const root = event.currentTarget.closest(".action-media");
        root?.querySelectorAll("video").forEach((node) => {
          if (node !== event.currentTarget) node.pause();
        });
        root?.querySelectorAll("iframe").forEach((frame) => {
          const origin = frame.src.includes("vimeo") ? "https://player.vimeo.com" : "https://www.youtube-nocookie.com";
          frame.contentWindow?.postMessage(
            frame.src.includes("vimeo")
              ? JSON.stringify({ method: "pause" })
              : JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
            origin,
          );
        });
      }}
    >
      <source src={item.src} type={item.src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
    </video>
  );
}

export function InstructionMedia({ items }: { items: PublicInstructionMedia[] }) {
  const visible = items.filter((item) => item.src || item.poster || item.embedUrl);
  const count = visible.length;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const suppress = useRef(false);

  useEffect(() => {
    setIndex(0);
  }, [items]);

  useEffect(() => {
    pauseAll(root.current);
  }, [index]);

  if (count === 0) return null;

  const current = visible[Math.min(index, count - 1)];
  const many = count > 1;
  const currentIsImage = current.kind === "image";

  function go(step: number) {
    setIndex((value) => (value + step + count) % count);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    drag.current = null;
    if (!start || !many) return;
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

  const isImage = current.kind === "image" || (current.kind === "video" && !current.src);

  return (
    <div
      ref={root}
      className="action-media"
      role="region"
      aria-roledescription="carousel"
      aria-label="Instruction media"
      tabIndex={0}
      onKeyDown={(event) => {
        if (!many) return;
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
        className="player"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {visible.map((item, slideIndex) => (
          <div
            key={item.id}
            className="action-slide"
            hidden={slideIndex !== index}
            aria-hidden={slideIndex !== index}
          >
            {item.kind === "image" ? (
              <button
                type="button"
                className="action-slide-hit"
                onClick={() => {
                  if (suppress.current) return;
                  setIndex(slideIndex);
                  setOpen(true);
                }}
              >
                <span className="sr-only">Enlarge photo</span>
                <Slide item={item} active={slideIndex === index} />
              </button>
            ) : (
              <Slide item={item} active={slideIndex === index} />
            )}
          </div>
        ))}
      </div>
      {current.caption ? <p className="action-caption">{current.caption}</p> : null}
      {many ? (
        <div className="action-media-nav">
          <button type="button" className="icon-btn" aria-label="Previous" onClick={() => go(-1)}>
            ‹
          </button>
          <div className="dots">
            {visible.map((item, slideIndex) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show media ${slideIndex + 1}`}
                aria-current={slideIndex === index}
                onClick={() => setIndex(slideIndex)}
              />
            ))}
          </div>
          <button type="button" className="icon-btn" aria-label="Next" onClick={() => go(1)}>
            ›
          </button>
        </div>
      ) : null}
      {currentIsImage && (current.src || current.poster) ? (
        <Dialog open={open} title={current.alt || "Photo"} onClose={() => setOpen(false)} wide>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.src || current.poster} alt={current.alt || "Instruction photo"} />
        </Dialog>
      ) : null}
    </div>
  );
}
