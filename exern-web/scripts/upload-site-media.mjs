import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv(file) {
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
  return env;
}

const fileEnv = loadEnv(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || fileEnv.NEXT_PUBLIC_SUPABASE_URL || "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || fileEnv.SUPABASE_SERVICE_ROLE_KEY || "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || fileEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!url || !serviceKey) {
  console.error("Missing Supabase URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const key = serviceKey;
console.log("using service role:", true);

const hostOk = new URL(url).hostname === "vcxtssekgcpumgxyvhle.supabase.co";
console.log("host matches project:", hostOk);

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const files = [
  ["public/images/hero-wide.webp", "hero/desktop-hero-wide.webp", "image/webp"],
  ["public/images/hero-portrait.webp", "hero/mobile-hero-portrait.webp", "image/webp"],
  ["public/images/products/card-pocket.jpg", "products/shared-card-pocket.jpg", "image/jpeg"],
  ["public/images/products/tags.jpg", "products/desktop-tags.jpg", "image/jpeg"],
  ["public/images/products/tags-mobile.jpg", "products/mobile-tags-mobile.jpg", "image/jpeg"],
  ["public/images/products/card-gold-flat.jpg", "products/shared-card-gold-flat.jpg", "image/jpeg"],
  ["public/images/products/card-navy.jpg", "products/shared-card-navy.jpg", "image/jpeg"],
  ["public/images/products/card-silver.jpg", "products/shared-card-silver.jpg", "image/jpeg"],
  ["public/images/tags/tags-1.jpg", "tags/shared-tags-1.jpg", "image/jpeg"],
  ["public/images/tags/tags-2.jpg", "tags/shared-tags-2.jpg", "image/jpeg"],
  ["public/images/tags/tags-3.jpg", "tags/shared-tags-3.jpg", "image/jpeg"],
  ["public/images/why/slide-1.webp", "why/desktop-slide-1.webp", "image/webp"],
  ["public/images/why/slide-1.webp", "why/mobile-slide-1.webp", "image/webp"],
  ["public/images/why/slide-2.webp", "why/desktop-slide-2.webp", "image/webp"],
  ["public/images/why/slide-2.webp", "why/mobile-slide-2.webp", "image/webp"],
  ["public/images/why/slide-3.webp", "why/desktop-slide-3.webp", "image/webp"],
  ["public/images/why/slide-3.webp", "why/mobile-slide-3.webp", "image/webp"],
  ["public/images/why/slide-4.webp", "why/desktop-slide-4.webp", "image/webp"],
  ["public/images/why/slide-4.webp", "why/mobile-slide-4.webp", "image/webp"],
  ["public/images/logo.png", "branding/shared-logo.png", "image/png"],
  ["public/images/partners/print-planet.png", "partners/shared-print-planet.png", "image/png"],
  ["public/images/events/pentecost-business-fair.webp", "events/shared-pentecost-business-fair.webp", "image/webp"],
  ["public/images/events/eddy-tales-stage-plays.webp", "events/shared-eddy-tales-stage-plays.webp", "image/webp"],
  ["public/images/events/christmas.webp", "events/shared-christmas.webp", "image/webp"],
  ["app/favicon.ico", "branding/shared-favicon.ico", "image/x-icon"],
];

let uploaded = 0;
for (const [local, remote, type] of files) {
  if (!fs.existsSync(local)) {
    console.error("missing file", local);
    process.exitCode = 1;
    continue;
  }
  const body = fs.readFileSync(local);
  const { error } = await supabase.storage.from("site-media").upload(remote, body, {
    contentType: type,
    upsert: true,
  });
  if (error) {
    console.error("upload failed", remote, error.message);
    process.exitCode = 1;
    continue;
  }
  uploaded += 1;
  console.log("uploaded", remote, body.length);
}

console.log("uploaded count", uploaded);

if (anonKey) {
  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const write = await anon.from("site_text").insert({
    key: "hack.attempt",
    group_key: "hack",
    label: "nope",
    value: "nope",
    kind: "text",
  });
  const storage = await anon.storage.from("site-media").upload(
    "hero/anon-should-fail.txt",
    Buffer.from("nope"),
    { contentType: "text/plain", upsert: true },
  );
  console.log("anon table write blocked:", Boolean(write.error));
  console.log("anon storage write blocked:", Boolean(storage.error));
}

const hero = await fetch(`${url}/storage/v1/object/public/site-media/hero/desktop-hero-wide.webp`);
console.log("public hero status", hero.status, "bytes", (await hero.arrayBuffer()).byteLength);
