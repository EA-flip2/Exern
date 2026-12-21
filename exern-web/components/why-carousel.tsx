"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { WhyIcon } from "@/components/icons";
import { whySlides, type WhyId } from "@/lib/why";

const TITLE_MS = 40;
const BODY_MS = 26;

function useReducedMotion() {
  return useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

function Marked({ text, count, mark }: { text: string; count: number; mark: string }) {
  const shown = text.slice(0, count);
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0 || count <= at) return <>{shown}</>;
  const end = at + mark.length;
  return (
    <>
      {shown.slice(0, at)}
      <span className="why-key">{shown.slice(at, Math.min(count, end))}</span>
      {count > end ? shown.slice(end) : null}
    </>
  );
}

function TypedCopy({
  title,
  body,
  mark,
  onDone,
}: {
  title: string;
  body: string;
  mark: string;
  onDone: () => void;
}) {
  const reduce = useReducedMotion();
  const [titleCount, setTitleCount] = useState(0);
  const [bodyCount, setBodyCount] = useState(0);
  const [phase, setPhase] = useState<"title" | "body" | "hold" | "fade" | "done">("title");

  useEffect(() => {
    if (reduce) return;
    let titleI = 0;
    let bodyI = 0;
    let timer = 0;
    const step = () => {
      if (titleI < title.length) {
        titleI += 1;
        setTitleCount(titleI);
        timer = window.setTimeout(step, TITLE_MS);
        return;
      }
      if (bodyI < body.length) {
        if (bodyI === 0) setPhase("body");
        bodyI += 1;
        setBodyCount(bodyI);
        timer = window.setTimeout(step, BODY_MS);
        return;
      }
      setPhase("hold");
      timer = window.setTimeout(() => {
        setPhase("fade");
        timer = window.setTimeout(() => {
          setPhase("done");
          onDone();
        }, 420);
      }, 1500);
    };
    timer = window.setTimeout(step, TITLE_MS);
    return () => window.clearTimeout(timer);
  }, [reduce, title, body, onDone]);

  const titleCaret = phase === "title";
  const bodyCaret = phase === "body" || phase === "hold" || phase === "fade";

  return (
    <>
      <h3>
        <span className="sr-only">{title}</span>
        <span className="why-measure" aria-hidden="true">
          <span className="why-ghost">
            <Marked text={title} count={title.length} mark={mark} />
            <span className="why-caret-gap" />
          </span>
          <span className="why-typed">
            <Marked text={title} count={reduce ? title.length : titleCount} mark={mark} />
            {titleCaret ? (
              <span className="why-caret" />
            ) : (
              <span className="why-caret-gap" />
            )}
          </span>
        </span>
      </h3>
      <p className="why-body">
        <span className="sr-only">{body}</span>
        <span className="why-measure" aria-hidden="true">
          <span className="why-ghost">
            <Marked text={body} count={body.length} mark="" />
            <span className="why-caret-gap" />
          </span>
          <span className="why-typed">
            <Marked text={body} count={reduce ? body.length : bodyCount} mark="" />
            {bodyCaret ? (
              <span className={phase === "fade" ? "why-caret is-out" : "why-caret"} />
            ) : (
              <span className="why-caret-gap" />
            )}
          </span>
        </span>
      </p>
    </>
  );
}

export function WhyCarousel({
  slides = whySlides,
}: {
  slides?: ReadonlyArray<{
    id: string;
    title: string;
    highlight: string;
    body: string;
    image: string;
    webp: string;
    mobile?: string;
    desktop?: string;
    textColor?: "white" | "dark";
    shade?: number;
  }>;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [typingDone, setTypingDone] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const finishTyping = useCallback(() => setTypingDone(true), []);
  const slide = slides[index];

  useEffect(() => {
    if (paused) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !typingDone) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        if (document.hidden) {
          wait();
          return;
        }
        setTypingDone(false);
        setIndex((current) => (current + 1) % slides.length);
      }, 3000);
    };
    wait();
    return () => window.clearTimeout(timer);
  }, [paused, typingDone, index]);

  function go(step: number) {
    setTypingDone(false);
    setIndex((current) => (current + step + slides.length) % slides.length);
  }

  return (
    <section
      className="why"
      aria-roledescription="carousel"
      aria-label="Why Exern"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onPointerDown={(event) => {
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        if (!start.current) return;
        const dx = event.clientX - start.current.x;
        const dy = event.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
        go(dx < 0 ? 1 : -1);
      }}
    >
      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {slides.length}: {slide.title}
      </p>
      <div className="why-slide" key={slide.id}>
        <picture className="why-bg">
          <source media="(max-width: 768px)" srcSet={slide.mobile || slide.webp} />
          <source srcSet={slide.webp} type="image/webp" />
          <img
            src={slide.desktop || slide.image}
            alt=""
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        </picture>
        <div
          className={slide.textColor === "dark" ? "why-copy is-dark-text" : "why-copy"}
          style={
            typeof slide.shade === "number"
              ? ({ "--why-glass-extra": String(Math.min(0.4, Math.max(0, slide.shade / 100))) } as React.CSSProperties)
              : undefined
          }
        >
          <div className="why-icon" aria-hidden="true">
            <WhyIcon id={slide.id as WhyId} />
          </div>
          <p className="kicker">
            {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </p>
          <TypedCopy
            key={slide.id}
            title={slide.title}
            body={slide.body}
            mark={slide.highlight}
            onDone={finishTyping}
          />
        </div>
      </div>
      <div className="why-controls">
        <button type="button" className="icon-btn icon-btn-light" onClick={() => go(-1)} aria-label="Previous slide">
          <span aria-hidden="true">←</span>
        </button>
        <div className="dots" role="group" aria-label="Slides">
          {slides.map((item, dot) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show slide ${dot + 1}: ${item.title}`}
              aria-current={dot === index ? "true" : undefined}
              onClick={() => {
                if (dot === index) return;
                setTypingDone(false);
                setIndex(dot);
              }}
            />
          ))}
        </div>
        <button type="button" className="icon-btn icon-btn-light" onClick={() => go(1)} aria-label="Next slide">
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
