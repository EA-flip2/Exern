import { FOOTER_FAQ_LIMIT } from "@/lib/faq";
import type { CmsBundle } from "@/lib/cms/types";
import { parseVideoLink, type PublicInstructionSet } from "@/lib/instructions";
import { imageFor, imagesFor, pictureSources, srcOf, t } from "@/lib/cms/content";
import type { ExernEvent } from "@/lib/events";
import type { SocialId, SocialLink } from "@/lib/site";

const socialMeta: Record<
  string,
  { label: string; glow: string; glow2?: string }
> = {
  instagram: {
    label: "Instagram",
    glow: "rgba(225, 48, 108, 0.55)",
    glow2: "rgba(131, 58, 180, 0.4)",
  },
  linkedin: { label: "LinkedIn", glow: "rgba(10, 102, 194, 0.55)" },
  tiktok: {
    label: "TikTok",
    glow: "rgba(254, 44, 85, 0.5)",
    glow2: "rgba(37, 244, 238, 0.5)",
  },
  whatsapp: { label: "WhatsApp", glow: "rgba(37, 211, 102, 0.55)" },
  website: { label: "Website", glow: "rgba(10, 46, 158, 0.45)" },
  facebook: { label: "Facebook", glow: "rgba(8, 102, 255, 0.45)" },
  x: { label: "X", glow: "rgba(0, 0, 0, 0.35)" },
  email: { label: "Email", glow: "rgba(10, 46, 158, 0.45)" },
  phone: { label: "Phone", glow: "rgba(28, 184, 97, 0.45)" },
};

export function mapSite(bundle: CmsBundle) {
  return {
    name: t(bundle, "site.name", "Exern Group"),
    tagline: t(bundle, "site.tagline", "Powering Smart Digital Experiences"),
    taglineHighlight: t(bundle, "site.tagline_highlight", "Smart Digital"),
    support: t(bundle, "site.support"),
    phone: t(bundle, "site.phone", "026 564 6738"),
    phoneTel: t(bundle, "site.phone_tel", "+233265646738"),
    email: t(bundle, "site.email", "support@exerngroup.com"),
    location: t(bundle, "site.location", "Ghana"),
    whatsapp: t(bundle, "site.whatsapp", "233265646738"),
    explore: t(bundle, "cta.explore", "Explore"),
    enquire: t(bundle, "cta.enquire", "Enquire Now"),
    eventsTitle: t(bundle, "events.title", "Our Events"),
    eventsSubtitle: t(bundle, "events.subtitle"),
    eventsView: t(bundle, "events.view", "View event"),
    galleryTitle: t(bundle, "gallery.title", "Gallery & Reviews"),
    gallerySubtitle: t(bundle, "gallery.subtitle", "Moments and kind words from our customers."),
    faqTitle: t(bundle, "faq.title", "Frequently Asked Questions"),
    partnersTitle: t(bundle, "partners.title", "Our Partners & Sponsors"),
    contactTitle: t(bundle, "contact.title", "Connect with us"),
    legalRights: t(bundle, "legal.rights", "© 2026 Exern Group. All rights reserved."),
    tabs: {
      products: t(bundle, "tabs.products", "Our Products"),
      why: t(bundle, "tabs.why", "Why Exern"),
      action: t(bundle, "tabs.action", "See It in Action"),
    },
    products: {
      cardsTitle: t(bundle, "products.cards.title", "ExernCards"),
      cardsDescription: t(bundle, "products.cards.description"),
      tagsTitle: t(bundle, "products.tags.title", "Smart Exern Tags"),
      tagsDescription: t(bundle, "products.tags.description"),
      viewAll: t(bundle, "products.view_all", "View all"),
      noteTitle: t(bundle, "products.note.title", "Make It Yours"),
      noteBody: t(bundle, "products.note.body"),
      noteCta: t(bundle, "products.note.cta"),
    },
  };
}

export function mapHero(bundle: CmsBundle) {
  return pictureSources(bundle, "hero.background");
}

export function mapLogo(bundle: CmsBundle) {
  const logo = imageFor(bundle, "branding.logo", "shared");
  return {
    src: logo ? srcOf(logo.storage_path, logo.updated_at) : "/images/logo.png",
    alt: logo?.alt || "Exern Group",
  };
}

export function mapWhy(bundle: CmsBundle) {
  return bundle.slides.map((slide, index) => {
    const slot = `why.slide.${index + 1}`;
    const pics = pictureSources(bundle, slot);
    return {
      id: slide.icon || slide.id,
      title: slide.headline,
      highlight: slide.highlight_text,
      body: slide.body,
      image: pics.desktop || pics.mobile,
      webp: pics.desktop || pics.mobile,
      mobile: pics.mobile || pics.desktop,
      desktop: pics.desktop || pics.mobile,
      alt: pics.alt,
    };
  });
}

export function mapEvents(bundle: CmsBundle): ExernEvent[] {
  return bundle.events.map((item) => {
    const gallery = bundle.eventImages
      .filter((photo) => photo.event_id === item.id)
      .map((photo) => ({
        src: srcOf(photo.storage_path, photo.sort_order ? String(photo.sort_order) : item.updated_at),
        webp: srcOf(photo.storage_path, photo.sort_order ? String(photo.sort_order) : item.updated_at),
        alt: item.title,
      }));
    const cover = item.cover_path
      ? {
          src: srcOf(item.cover_path, item.updated_at),
          webp: srcOf(item.cover_path, item.updated_at),
          alt: item.title,
        }
      : null;
    return {
      id: item.id,
      title: item.title,
      date: item.date_label,
      location: item.location,
      summary: item.summary || item.description,
      description: item.description,
      details: item.details,
      cover,
      gallery,
    };
  });
}

export function mapFaqs(bundle: CmsBundle) {
  return bundle.faqs.map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
  }));
}

export function mapFooterFaqs(bundle: CmsBundle) {
  const flagged = bundle.faqs.filter((item) => item.show_in_footer);
  const source = flagged.length > 0 ? flagged : bundle.faqs;
  return source.slice(0, FOOTER_FAQ_LIMIT).map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
  }));
}

export function mapPartners(bundle: CmsBundle) {
  return bundle.partners.map((item) => ({
    name: item.name,
    href: item.url || "#",
    logo: item.logo_path ? srcOf(item.logo_path, String(item.sort_order)) : undefined,
  }));
}

export function mapSocial(bundle: CmsBundle): SocialLink[] {
  return bundle.social.map((item) => {
    const meta = socialMeta[item.platform] ?? {
      label: item.platform,
      glow: "rgba(10, 46, 158, 0.45)",
    };
    return {
      id: item.platform as SocialId,
      label: meta.label,
      href: item.url,
      glow: meta.glow,
      glow2: meta.glow2,
    };
  });
}

export function mapProductEntries(bundle: CmsBundle) {
  const cards = pictureSources(bundle, "products.cards.tile");
  const tags = pictureSources(bundle, "products.tags.tile");
  const copy = mapSite(bundle).products;
  return [
    {
      href: "/products/cards",
      group: copy.cardsTitle,
      title: copy.cardsTitle,
      description: copy.cardsDescription,
      image: {
        src: cards.desktop || cards.mobile || "/images/products/card-pocket.jpg",
        alt: cards.alt,
      },
    },
    {
      href: "/products/tags",
      group: copy.tagsTitle,
      title: copy.tagsTitle,
      description: copy.tagsDescription,
      image: {
        mobile: tags.mobile || tags.desktop || "/images/products/tags-mobile.jpg",
        desktop: tags.desktop || tags.mobile || "/images/products/tags.jpg",
        alt: tags.alt,
      },
    },
  ];
}

export function mapCardSlides(bundle: CmsBundle) {
  return (["gold", "navy", "silver"] as const).map((id) => {
    const img = imageFor(bundle, `products.cards.${id}`, "shared");
    const names = {
      gold: "Gold ExernCard",
      navy: "Navy ExernCard",
      silver: "Silver ExernCard",
    };
    const descriptions = {
      gold: "A metal NFC card that opens your profile with a single tap.",
      navy: "A deep navy card for a sharp, quiet first impression.",
      silver: "A brushed silver card that shares who you are, instantly.",
    };
    return {
      src: img ? srcOf(img.storage_path, img.updated_at) : `/images/products/card-${id === "gold" ? "gold-flat" : id}.jpg`,
      alt: img?.alt || names[id],
      title: t(bundle, `products.cards.${id}.title`, names[id]),
      description: t(bundle, `products.cards.${id}.description`, descriptions[id]),
      enquire: t(bundle, "products.cards.enquire", "Enquire"),
    };
  });
}

export function mapInstructionSets(bundle: CmsBundle): PublicInstructionSet[] {
  const sets = bundle.instructionSets ?? [];
  const media = bundle.instructionMedia ?? [];
  const steps = bundle.instructionSteps ?? [];
  return sets.map((set) => ({
    id: set.id,
    title: set.title,
    subtitle: set.subtitle,
    listStyle: set.list_style,
    media: media
      .filter((item) => item.set_id === set.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        kind: item.kind,
        src: item.storage_path ? srcOf(item.storage_path, set.updated_at) : "",
        poster: item.poster_path ? srcOf(item.poster_path, set.updated_at) : "",
        alt: item.alt,
        caption: item.caption,
        embedUrl: item.kind === "video_link" && item.video_url ? parseVideoLink(item.video_url)?.embedUrl ?? "" : "",
      })),
    steps: steps
      .filter((item) => item.set_id === set.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({ id: item.id, text: item.text })),
  }));
}

export function mapTagSlides(bundle: CmsBundle) {
  return imagesFor(bundle, "products.tags.carousel")
    .filter((item) => item.device === "shared")
    .map((item) => ({
      src: srcOf(item.storage_path, item.updated_at),
      alt: item.alt,
    }));
}
