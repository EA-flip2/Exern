/**
 * Upload current public images into the site-media bucket.
 * Uses the anon key while the temporary seed storage policies are open.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ehuezxnursowwfxkgfiq.supabase.co";
const key =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVodWV6eG51cnNvd3dmeGtnZmlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzODUxMDMsImV4cCI6MjExMTk2MTEwM30.3Vf-vl08zbcNEFVYttrBguumYuNMqN8hD8k9qzOJoXc";

const root = path.resolve("public/images");
const uploads = [
  ["hero/desktop-hero-wide.webp", "hero-wide.webp"],
  ["hero/mobile-hero-portrait.webp", "hero-portrait.webp"],
  ["products/shared-card-pocket.jpg", "products/card-pocket.jpg"],
  ["products/desktop-tags.jpg", "products/tags.jpg"],
  ["products/mobile-tags-mobile.jpg", "products/tags-mobile.jpg"],
  ["products/shared-card-gold-flat.jpg", "products/card-gold-flat.jpg"],
  ["products/shared-card-navy.jpg", "products/card-navy.jpg"],
  ["products/shared-card-silver.jpg", "products/card-silver.jpg"],
  ["tags/shared-tags-1.jpg", "tags/tags-1.jpg"],
  ["tags/shared-tags-2.jpg", "tags/tags-2.jpg"],
  ["tags/shared-tags-3.jpg", "tags/tags-3.jpg"],
  ["why/desktop-slide-1.webp", "why/slide-1.webp"],
  ["why/mobile-slide-1.webp", "why/slide-1.webp"],
  ["why/desktop-slide-2.webp", "why/slide-2.webp"],
  ["why/mobile-slide-2.webp", "why/slide-2.webp"],
  ["why/desktop-slide-3.webp", "why/slide-3.webp"],
  ["why/mobile-slide-3.webp", "why/slide-3.webp"],
  ["why/desktop-slide-4.webp", "why/slide-4.webp"],
  ["why/mobile-slide-4.webp", "why/slide-4.webp"],
  ["branding/shared-logo.png", "logo.png"],
  ["partners/shared-print-planet.png", "partners/print-planet.png"],
  ["events/shared-pentecost-business-fair.webp", "events/pentecost-business-fair.webp"],
  ["events/shared-eddy-tales-stage-plays.webp", "events/eddy-tales-stage-plays.webp"],
  ["events/shared-christmas.webp", "events/christmas.webp"],
];

const supabase = createClient(url, key);

function contentType(file) {
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".webp")) return "image/webp";
  if (file.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

let ok = 0;
let fail = 0;
for (const [dest, src] of uploads) {
  const full = path.join(root, src);
  if (!fs.existsSync(full)) {
    console.error("missing", full);
    fail += 1;
    continue;
  }
  const body = fs.readFileSync(full);
  const { error } = await supabase.storage.from("site-media").upload(dest, body, {
    contentType: contentType(dest),
    upsert: true,
  });
  if (error) {
    console.error("fail", dest, error.message);
    fail += 1;
  } else {
    console.log("ok", dest);
    ok += 1;
  }
}
console.log(JSON.stringify({ ok, fail }));
