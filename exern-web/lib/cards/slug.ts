const RESERVED = new Set([
  "admin",
  "api",
  "auth",
  "c",
  "card",
  "cards",
  "create",
  "dashboard",
  "exern",
  "faqs",
  "gallery",
  "help",
  "home",
  "login",
  "logout",
  "me",
  "new",
  "profile",
  "products",
  "publish",
  "settings",
  "signup",
  "static",
  "www",
]);

export function slugifyName(name: string) {
  const base = name
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return base || "card";
}

export function sanitizeSlug(raw: string) {
  return slugifyName(raw);
}

export function slugIssues(slug: string) {
  if (slug.length < 3) return "Use at least 3 letters or numbers in the link name.";
  if (slug.length > 40) return "Keep the link name to 40 characters or fewer.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use lowercase letters, numbers and hyphens only.";
  }
  if (RESERVED.has(slug)) return "That link name is reserved. Please choose another.";
  return "";
}

export function isReservedSlug(slug: string) {
  return RESERVED.has(slug);
}
