import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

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
const url = fileEnv.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = fileEnv.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = fileEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const sb = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const source = fs.readFileSync("public/images/hero-wide.webp");
const body = await sharp(source).rotate().webp({ quality: 90 }).toBuffer();
const path = `hero/verify-${Date.now()}.webp`;

const upload = await sb.storage.from("site-media").upload(path, body, {
  contentType: "image/webp",
  upsert: false,
});
console.log("service upload", upload.error ? upload.error.message : "ok");

const { data: row, error: rowError } = await sb
  .from("site_images")
  .select("id, storage_path, device")
  .eq("slot_key", "hero.background")
  .eq("device", "desktop")
  .maybeSingle();
console.log("desktop hero row", rowError?.message || row?.id);

if (row?.id && !upload.error) {
  const previous = row.storage_path;
  const { error: updateError } = await sb
    .from("site_images")
    .update({ storage_path: path })
    .eq("id", row.id);
  console.log("metadata update", updateError ? updateError.message : "ok");

  const publicRes = await fetch(`${url}/storage/v1/object/public/site-media/${path}`);
  console.log("public fetch", publicRes.status, (await publicRes.arrayBuffer()).byteLength);

  // restore seeded path and remove verify object
  await sb.from("site_images").update({ storage_path: previous }).eq("id", row.id);
  await sb.storage.from("site-media").remove([path]);
  console.log("restored seed path");
}

const anon = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anonUpload = await anon.storage.from("site-media").upload(`hero/anon-${Date.now()}.webp`, body, {
  contentType: "image/webp",
  upsert: false,
});
console.log("anon upload blocked", Boolean(anonUpload.error));

const hero = await fetch(`${url}/storage/v1/object/public/site-media/hero/desktop-hero-wide.webp`);
console.log("seeded hero", hero.status);
