"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type UIEvent,
} from "react";
import { events, type ExernEvent } from "@/lib/events";
import { EventCard } from "@/components/event-card";

const PAGE = 3;

function useMedia(query: string, serverSnapshot: boolean) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverSnapshot,
  );
}

function pagesOf(items: readonly ExernEvent[]) {
  const pages: ExernEvent[][] = [];
  for (let index = 0; index < items.length; index += PAGE) {
    pages.push(items.slice(index, index + PAGE));
  }
  return pages;
}

export function EventBoard({
  onOpen,
  items = events,
  viewLabel = "View event",
}: {
  onOpen: (item: ExernEvent) => void;
  items?: readonly ExernEvent[];
  viewLabel?: string;
}) {
  const wide = useMedia("(min-width: 900px)", false);
  const reduce = useMedia("(prefers-reduced-motion: reduce)", false);
  if (wide) return <EventCarousel items={items} onOpen={onOpen} reduce={reduce} viewLabel={viewLabel} />;
  return <EventColumn items={items} onOpen={onOpen} viewLabel={viewLabel} />;
}

function EventCarousel({
  onOpen,
  reduce,
  items,
  viewLabel,
}: {
  onOpen: (item: ExernEvent) => void;
  reduce: boolean;
  items: readonly ExernEvent[];
  viewLabel: string;
}) {
  const pages = pagesOf(items);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const suppress = useRef(false);

  useEffect(() => {
    if (reduce || paused || pages.length < 2) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setPage((current) => (current + 1) % pages.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [reduce, paused, pages.length]);

  function go(next: number) {
    setPage((next + pages.length) % pages.length);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(page + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(page - 1);
    }
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    suppress.current = true;
    go(page + (dx < 0 ? 1 : -1));
    window.setTimeout(() => {
      suppress.current = false;
    }, 400);
  }

  function open(item: ExernEvent) {
    if (suppress.current) {
      suppress.current = false;
      return;
    }
    onOpen(item);
  }

  return (
    <div
      className="event-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Events"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onPointerDown={(event) => {
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={onPointerUp}
    >
      <div className="event-window">
        <div className="event-track" style={{ transform: `translateX(-${page * 100}%)` }}>
          {pages.map((group, index) => (
            <ul
              className="event-page"
              key={group.map((item) => item.id).join("-")}
              aria-hidden={index === page ? undefined : true}
              inert={index !== page}
            >
              {group.map((item) => (
                <li key={item.id}>
                  <EventCard item={item} onOpen={onOpen} viewLabel={viewLabel} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <div className="event-carousel-controls">
        <button type="button" className="icon-btn" onClick={() => go(page - 1)} aria-label="Previous events">
          <span aria-hidden="true">←</span>
        </button>
        <div className="dots" role="group" aria-label="Event pages">
          {pages.map((group, index) => (
            <button
              key={group[0]?.id ?? index}
              type="button"
              aria-label={`Show events page ${index + 1}`}
              aria-current={index === page ? "true" : undefined}
              onClick={() => setPage(index)}
            />
          ))}
        </div>
        <button type="button" className="icon-btn" onClick={() => go(page + 1)} aria-label="Next events">
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

function EventColumn({
  onOpen,
  items,
  viewLabel,
}: {
  onOpen: (item: ExernEvent) => void;
  items: readonly ExernEvent[];
  viewLabel: string;
}) {
  const [more, setMore] = useState(true);

  function onScroll(event: UIEvent<HTMLUListElement>) {
    const list = event.currentTarget;
    const atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 12;
    setMore(!atEnd);
  }

  return (
    <div className="event-column">
      <ul className="event-scroll" onScroll={onScroll}>
        {items.map((item) => (
          <li key={item.id}>
            <EventCard item={item} onOpen={onOpen} viewLabel={viewLabel} />
          </li>
        ))}
      </ul>
      <span className="event-fade event-fade-top" aria-hidden="true" />
      <span className="event-fade event-fade-bottom" aria-hidden="true" />
      {more ? <p className="event-scroll-hint">Scroll for more</p> : null}
    </div>
  );
}
