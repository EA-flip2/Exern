/**
 * Site-wide contact details.
 * WhatsApp must be digits only, with the country code and no plus sign.
 */
export const site = {
  name: "Exern Group",
  tagline: "Powering Smart Digital Experiences",
  support:
    "NFC business cards, smart tags and tap-to-connect solutions for the way you work.",
  phone: "026 564 6738",
  phoneTel: "+233265646738",
  email: "support@exerngroup.com",
  location: "Ghana",
  whatsapp: "233265646738",
  /** Flip to true after adding public/videos/how-to.mp4 */
  videoReady: false,
  videoSrc: "/videos/how-to.mp4",
  videoPoster: "/images/products/card-pocket.jpg",
};

export const socialPlatforms = [
  "instagram",
  "linkedin",
  "tiktok",
  "whatsapp",
  "website",
  "email",
  "phone",
  "facebook",
  "x",
] as const;

export type SocialId = (typeof socialPlatforms)[number];

export type SocialLink = {
  id: SocialId;
  label: string;
  href: string;
  /** Soft glow on the white tile. */
  glow: string;
  glow2?: string;
};

/** Add one line to show another platform. An empty href stays hidden. */
export const socialLinks: SocialLink[] = [
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/exern_group",
    glow: "rgba(225, 48, 108, 0.55)",
    glow2: "rgba(131, 58, 180, 0.4)",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/exern-group/",
    glow: "rgba(10, 102, 194, 0.55)",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "https://www.tiktok.com/@exerngroup",
    glow: "rgba(254, 44, 85, 0.5)",
    glow2: "rgba(37, 244, 238, 0.5)",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: "https://wa.me/233265646738",
    glow: "rgba(37, 211, 102, 0.55)",
  },
  {
    id: "website",
    label: "Website",
    href: "https://exerngroup.com/",
    glow: "rgba(10, 46, 158, 0.45)",
  },
];

export function whatsappLink(message: string, number = site.whatsapp) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export const whatsappIsPlaceholder = site.whatsapp === "233000000000";
