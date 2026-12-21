import { eventPhotos, type EventPhoto, type ExernEvent } from "@/lib/events";

function EventPicture({ photo, decorative = false }: { photo: EventPhoto; decorative?: boolean }) {
  return (
    <picture>
      <source srcSet={photo.webp} type="image/webp" />
      <img src={photo.src} alt={decorative ? "" : photo.alt} loading="lazy" decoding="async" />
    </picture>
  );
}

export function EventCard({
  item,
  onOpen,
  viewLabel = "View event",
}: {
  item: ExernEvent;
  onOpen: (item: ExernEvent) => void;
  viewLabel?: string;
}) {
  return (
    <button type="button" className="event-hit" onClick={() => onOpen(item)}>
      {item.cover ? (
        <span className="shot">
          <EventPicture photo={item.cover} />
        </span>
      ) : (
        <span className="ph">
          <span>Cover photo coming soon</span>
          {item.placeholder ? <span className="note">{item.placeholder}</span> : null}
        </span>
      )}
      <span className="event-copy">
        <span className="event-title">{item.title}</span>
        <span className="event-meta">
          {item.date} · {item.location}
        </span>
        <span className="event-summary">{item.summary}</span>
        <span className="event-more">{viewLabel}</span>
      </span>
    </button>
  );
}

export function EventDialogPhotos({
  item,
  shot,
  onShot,
}: {
  item: ExernEvent;
  shot: number;
  onShot: (index: number) => void;
}) {
  const photos = eventPhotos(item);
  const photo = photos[shot];
  return (
    <>
      {photo ? (
        <div className="dialog-photo event-photo">
          <EventPicture photo={photo} />
        </div>
      ) : (
        <div className="ph ph-tall event-photo">
          <p>Cover photo coming soon</p>
          {item.placeholder ? <p className="note">{item.placeholder}</p> : null}
        </div>
      )}
      {photos.length > 1 ? (
        <ul className="thumbs">
          {photos.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                className="thumb"
                aria-label={`Show photo ${index + 1} of ${item.title}`}
                aria-current={index === shot}
                onClick={() => onShot(index)}
              >
                <EventPicture photo={image} decorative />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
