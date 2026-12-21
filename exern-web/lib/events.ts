export type EventPhoto = {
  src: string;
  webp: string;
  alt: string;
};

export type ExernEvent = {
  id: string;
  title: string;
  date: string;
  location: string;
  summary: string;
  description: string;
  details: string;
  cover: EventPhoto | null;
  gallery: EventPhoto[];
  /** Shown until a cover is added under public/images/events/. */
  placeholder?: string;
};

/**
 * Events grid. Edit this list to change every card.
 * Photos live in public/images/events/. Replace both the jpg and the webp to swap a picture.
 * Put extra photos for one event in gallery to show them in the detail view.
 */
export const events: ExernEvent[] = [
  {
    id: "pentecost-business-fair",
    title: "Pentecost Business Fair",
    date: "11–12 December 2026",
    location: "[Location]",
    summary: "Exern bought a table and made sales across the two days.",
    description:
      "Exern bought a table at the Pentecost Business Fair and made sales between 11 and 12 December 2026.",
    details: "[Event details]",
    cover: {
      src: "/images/events/pentecost-business-fair.jpg",
      webp: "/images/events/pentecost-business-fair.webp",
      alt: "Banner for the Pentecost Business Fair and Exhibition",
    },
    gallery: [],
  },
  {
    id: "eddy-tales-stage-plays",
    title: "Eddy Tales Stage Plays",
    date: "19 December 2026",
    location: "[Location]",
    summary: "Exern sponsored the show, then made sales and incredible leads afterwards.",
    description:
      "Exern was a sponsor of the Eddy Tales stage play. After the show, Exern made sales and incredible leads.",
    details: "[Event details]",
    cover: {
      src: "/images/events/eddy-tales-stage-plays.jpg",
      webp: "/images/events/eddy-tales-stage-plays.webp",
      alt: "Eddy Tales stage play poster for When Hearts Collide",
    },
    gallery: [],
  },
  {
    id: "christmas",
    title: "Christmas",
    date: "[Date]",
    location: "[Location]",
    summary: "[Short description of the event]",
    description: "[Full description of the event]",
    details: "[Event details]",
    cover: {
      src: "/images/events/christmas.jpg",
      webp: "/images/events/christmas.webp",
      alt: "Exern December greeting with a Christmas tree and a gift box",
    },
    gallery: [
      {
        src: "/images/events/christmas.jpg",
        webp: "/images/events/christmas.webp",
        alt: "Exern December greeting with a Christmas tree and a gift box",
      },
    ],
  },
];

export function eventPhotos(item: ExernEvent): EventPhoto[] {
  const photos = item.cover ? [item.cover, ...item.gallery] : [...item.gallery];
  const seen = new Set<string>();
  return photos.filter((photo) => {
    if (seen.has(photo.src)) return false;
    seen.add(photo.src);
    return true;
  });
}
