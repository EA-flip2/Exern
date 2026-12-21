import type { SocialPlatform } from "@/lib/cards/types";

export const SOCIAL_OPTIONS: {
  id: SocialPlatform;
  label: string;
  color: string;
  placeholder: string;
}[] = [
  { id: "instagram", label: "Instagram", color: "#E1306C", placeholder: "username or profile link" },
  { id: "linkedin", label: "LinkedIn", color: "#0A66C2", placeholder: "profile link or username" },
  { id: "tiktok", label: "TikTok", color: "#111111", placeholder: "@username" },
  { id: "whatsapp", label: "WhatsApp", color: "#25D366", placeholder: "phone number with country code" },
  { id: "facebook", label: "Facebook", color: "#1877F2", placeholder: "page or profile" },
  { id: "x", label: "X", color: "#111111", placeholder: "@username" },
  { id: "youtube", label: "YouTube", color: "#FF0000", placeholder: "channel or @handle" },
  { id: "snapchat", label: "Snapchat", color: "#FFFC00", placeholder: "username" },
  { id: "telegram", label: "Telegram", color: "#229ED9", placeholder: "@username" },
  { id: "github", label: "GitHub", color: "#24292F", placeholder: "username" },
  { id: "custom", label: "Custom link", color: "#0A2E9E", placeholder: "https://" },
];
