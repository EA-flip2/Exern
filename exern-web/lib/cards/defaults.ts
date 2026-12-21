import type { CardContent, CardDesign, DraftState } from "@/lib/cards/types";

export const SUMMARY_MAX = 300;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const MAX_CARDS_PER_USER = 20;
export const PUBLISH_HOUR_LIMIT = 12;

export const COLOUR_PRESETS: { name: string; primary: string; secondary: string }[] = [
  { name: "Exern green", primary: "#1CB861", secondary: "#0A2E9E" },
  { name: "Exern navy", primary: "#0A2E9E", secondary: "#1CB861" },
  { name: "Forest mint", primary: "#0C6B38", secondary: "#7EE0B0" },
  { name: "Night gold", primary: "#05091D", secondary: "#D4B45A" },
  { name: "Sky ink", primary: "#2F5FE0", secondary: "#0B1B33" },
  { name: "Leaf paper", primary: "#148A4A", secondary: "#F4F6F5" },
];

export function emptyContent(): CardContent {
  return {
    fullName: "",
    photoUrl: "",
    phones: [{ id: "phone-1", label: "Mobile", value: "" }],
    emails: [{ id: "email-1", label: "Work", value: "" }],
    websites: [{ id: "web-1", label: "Website", value: "" }],
    company: "",
    jobTitle: "",
    summary: "",
    address: {
      street: "",
      postal: "",
      city: "",
      region: "",
      country: "Ghana",
      mapUrl: "",
    },
    socials: [],
    welcomeLogoUrl: "",
    cardName: "",
  };
}

export function defaultDesign(): CardDesign {
  return {
    primary: "#1CB861",
    secondary: "#0A2E9E",
    headerStyle: "gradient",
    buttonShape: "pill",
    mode: "light",
    qr: {
      fg: "#05091D",
      bg: "#FFFFFF",
      dot: "rounded",
      corner: "rounded",
      logo: true,
      logoSize: 0.22,
    },
  };
}

export function emptyDraft(): DraftState {
  return {
    content: emptyContent(),
    design: defaultDesign(),
    slug: "",
    cardId: null,
    step: 1,
    maxStep: 1,
  };
}

export function cryptoRandom() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Math.random().toString(36).slice(2, 10)}`;
}
