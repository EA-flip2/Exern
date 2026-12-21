import { z } from "zod";
import { SUMMARY_MAX } from "@/lib/cards/defaults";
import { slugIssues } from "@/lib/cards/slug";

const labeled = z.object({
  id: z.string().min(1).max(80),
  label: z.string().trim().max(40).default(""),
  value: z.string().trim().max(200).default(""),
});

const social = z.object({
  id: z.string().min(1).max(80),
  platform: z.enum([
    "instagram",
    "linkedin",
    "tiktok",
    "whatsapp",
    "facebook",
    "x",
    "youtube",
    "snapchat",
    "telegram",
    "github",
    "custom",
  ]),
  value: z.string().trim().max(300).default(""),
  label: z.string().trim().max(40).optional(),
});

export const contentSchema = z.object({
  fullName: z.string().trim().min(1, "Please enter your full name.").max(80),
  photoUrl: z
    .string()
    .max(800)
    .optional()
    .default("")
    .refine((value) => !value || /^https?:\/\//i.test(value), "Upload the photo before publishing."),
  phones: z.array(labeled).max(8).default([]),
  emails: z.array(labeled).max(8).default([]),
  websites: z.array(labeled).max(8).default([]),
  company: z.string().trim().max(80).default(""),
  jobTitle: z.string().trim().max(80).default(""),
  summary: z.string().trim().max(SUMMARY_MAX).default(""),
  address: z
    .object({
      street: z.string().trim().max(120).default(""),
      postal: z.string().trim().max(20).default(""),
      city: z.string().trim().max(80).default(""),
      region: z.string().trim().max(80).default(""),
      country: z.string().trim().max(80).default("Ghana"),
      mapUrl: z.string().trim().max(400).default(""),
    })
    .default({
      street: "",
      postal: "",
      city: "",
      region: "",
      country: "Ghana",
      mapUrl: "",
    }),
  socials: z.array(social).max(16).default([]),
  welcomeLogoUrl: z
    .string()
    .max(800)
    .optional()
    .default("")
    .refine((value) => !value || /^https?:\/\//i.test(value), "Upload the welcome logo before publishing."),
  cardName: z.string().trim().max(80).default(""),
});

export const designSchema = z.object({
  primary: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a valid colour."),
  secondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a valid colour."),
  headerStyle: z.enum(["solid", "gradient"]),
  buttonShape: z.enum(["rounded", "pill"]),
  mode: z.enum(["light", "dark"]),
  qr: z.object({
    fg: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    bg: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    dot: z.enum(["square", "rounded", "dots"]),
    corner: z.enum(["square", "rounded"]),
    logo: z.boolean(),
    logoSize: z.number().min(0.12).max(0.28),
  }),
});

export const slugSchema = z.string().superRefine((value, ctx) => {
  const issue = slugIssues(value);
  if (issue) ctx.addIssue({ code: "custom", message: issue });
});

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidPhone(value: string) {
  const digits = value.replace(/[^\d]/g, "");
  return digits.length >= 7 && digits.length <= 15 && /^[+()\d\s.-]+$/.test(value);
}

export function isValidUrl(value: string) {
  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateContentFields(content: z.infer<typeof contentSchema>) {
  const errors: Record<string, string> = {};
  if (!content.fullName.trim()) errors.fullName = "Please enter your full name.";
  content.emails.forEach((item, index) => {
    if (item.value && !isValidEmail(item.value)) {
      errors[`email-${index}`] = "That email does not look right. Check the spelling.";
    }
  });
  content.phones.forEach((item, index) => {
    if (item.value && !isValidPhone(item.value)) {
      errors[`phone-${index}`] = "Enter a phone number with 7 to 15 digits.";
    }
  });
  content.websites.forEach((item, index) => {
    if (item.value && !isValidUrl(item.value)) {
      errors[`website-${index}`] = "Enter a website such as example.com.";
    }
  });
  if (content.address.mapUrl && !isValidUrl(content.address.mapUrl)) {
    errors.mapUrl = "Enter a full map link starting with https://";
  }
  return errors;
}
