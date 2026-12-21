"use client";

import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { EventBoard } from "@/components/event-board";
import { EventCard, EventDialogPhotos } from "@/components/event-card";
import { Reveal } from "@/components/reveal";
import { events, type ExernEvent } from "@/lib/events";

export function Events({
  items = events,
  title = "Our Events",
  subtitle = "Moments where Exern brought smart connections to life.",
  viewLabel = "View event",
}: {
  items?: ExernEvent[];
  title?: string;
  subtitle?: string;
  viewLabel?: string;
}) {
  const [current, setCurrent] = useState<ExernEvent | null>(null);
  const [shot, setShot] = useState(0);
  const many = items.length > 3;

  function open(item: ExernEvent) {
    setShot(0);
    setCurrent(item);
  }

  return (
    <section className="band events" aria-labelledby="events-heading">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <h2 id="events-heading">{title}</h2>
            <p>{subtitle}</p>
          </div>
          {many ? (
            <EventBoard items={items} onOpen={open} viewLabel={viewLabel} />
          ) : (
            <ul className="event-grid">
              {items.map((item) => (
                <li key={item.id}>
                  <EventCard item={item} onOpen={open} viewLabel={viewLabel} />
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
      <Dialog open={current !== null} title={current?.title ?? "Event"} onClose={() => setCurrent(null)} wide>
        {current ? (
          <div className="stack">
            <EventDialogPhotos item={current} shot={shot} onShot={setShot} />
            <p className="event-meta">
              {current.date} · {current.location}
            </p>
            <p>{current.description}</p>
            <p>{current.details}</p>
          </div>
        ) : null}
      </Dialog>
    </section>
  );
}
