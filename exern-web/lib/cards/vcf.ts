import type { CardContent } from "@/lib/cards/types";

function fold(line: string) {
  return line.replace(/\r?\n/g, "\\n");
}

function telType(label: string) {
  const key = label.toLowerCase();
  if (key.includes("work") || key.includes("office")) return "WORK,VOICE";
  if (key.includes("home")) return "HOME,VOICE";
  if (key.includes("fax")) return "FAX";
  return "CELL";
}

export function buildVCard(content: CardContent) {
  const names = content.fullName.trim().split(/\s+/);
  const last = names.length > 1 ? names[names.length - 1] : "";
  const first = names.slice(0, -1).join(" ") || names[0] || "";
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${fold(content.fullName)}`,
    `N:${fold(last)};${fold(first)};;;`,
  ];
  if (content.company) lines.push(`ORG:${fold(content.company)}`);
  if (content.jobTitle) lines.push(`TITLE:${fold(content.jobTitle)}`);
  if (content.summary) lines.push(`NOTE:${fold(content.summary)}`);
  content.phones.filter((item) => item.value).forEach((item) => {
    lines.push(`TEL;TYPE=${telType(item.label)}:${item.value.replace(/\s+/g, "")}`);
  });
  content.emails.filter((item) => item.value).forEach((item) => {
    const type = item.label.toLowerCase().includes("home") || item.label.toLowerCase().includes("personal") ? "HOME" : "WORK";
    lines.push(`EMAIL;TYPE=${type}:${item.value}`);
  });
  content.websites.filter((item) => item.value).forEach((item) => {
    const href = item.value.startsWith("http") ? item.value : `https://${item.value}`;
    lines.push(`URL:${href}`);
  });
  const a = content.address;
  if (a.street || a.city || a.country) {
    lines.push(
      `ADR;TYPE=WORK:;;${fold(a.street)};${fold(a.city)};${fold(a.region)};${fold(a.postal)};${fold(a.country)}`,
    );
  }
  content.socials.filter((item) => item.value).forEach((item) => {
    const href = socialHref(item.platform, item.value);
    if (href) lines.push(`URL:${href}`);
  });
  if (content.photoUrl) lines.push(`PHOTO;VALUE=URI:${content.photoUrl}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function socialHref(platform: string, value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  switch (platform) {
    case "instagram":
      return `https://instagram.com/${trimmed.replace(/^@/, "")}`;
    case "linkedin":
      return trimmed.includes("linkedin.com") ? `https://${trimmed}` : `https://www.linkedin.com/in/${trimmed.replace(/^@/, "")}`;
    case "tiktok":
      return `https://www.tiktok.com/@${trimmed.replace(/^@/, "")}`;
    case "whatsapp": {
      const digits = trimmed.replace(/\D/g, "");
      return digits ? `https://wa.me/${digits}` : "";
    }
    case "facebook":
      return `https://facebook.com/${trimmed.replace(/^@/, "")}`;
    case "x":
      return `https://x.com/${trimmed.replace(/^@/, "")}`;
    case "youtube":
      return trimmed.includes("youtube") ? `https://${trimmed.replace(/^https?:\/\//, "")}` : `https://www.youtube.com/@${trimmed.replace(/^@/, "")}`;
    case "snapchat":
      return `https://www.snapchat.com/add/${trimmed.replace(/^@/, "")}`;
    case "telegram":
      return `https://t.me/${trimmed.replace(/^@/, "")}`;
    case "github":
      return `https://github.com/${trimmed.replace(/^@/, "")}`;
    default:
      return trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
  }
}
