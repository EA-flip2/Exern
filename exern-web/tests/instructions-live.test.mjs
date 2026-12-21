import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const service = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

assert.ok(url && anon, "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.");

const pub = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = service
  ? createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

const stamp = Date.now();
const title = `E2E live set ${stamp}`;
let setId = "";
let serviceOk = false;

async function serviceCanWrite() {
  if (!admin) return false;
  const { error } = await admin.from("instruction_sets").select("id").limit(1);
  return !error;
}

after(async () => {
  if (serviceOk && setId && admin) await admin.from("instruction_sets").delete().eq("id", setId);
});

test("public anon SELECT returns published sets and hides unpublished ones", async () => {
  const { data, error } = await pub
    .from("instruction_sets")
    .select("id, title, is_published")
    .order("sort_order");
  assert.equal(error, null, error?.message);
  assert.ok(Array.isArray(data));
  assert.ok(
    data.every((row) => row.is_published === true),
    "anon must only see published instruction sets",
  );
  const unpublished = data.find((row) => /qr codes/i.test(row.title ?? ""));
  assert.equal(unpublished, undefined, "the hidden QR Codes set must not be visible to anon");
});

test("create / edit / hide / delete through the same tables the public tab reads", async (t) => {
  serviceOk = await serviceCanWrite();
  if (!serviceOk) {
    t.skip("SUPABASE_SERVICE_ROLE_KEY is missing or unregistered; public-read checks still ran.");
    return;
  }

  const { data: created, error: createError } = await admin
    .from("instruction_sets")
    .insert({
      title,
      subtitle: "Automated live check",
      list_style: "numbered",
      sort_order: 90,
      is_published: true,
    })
    .select("id")
    .single();
  assert.equal(createError, null, createError?.message);
  setId = created.id;

  const { error: mediaError } = await admin.from("instruction_media").insert({
    set_id: setId,
    kind: "image",
    storage_path: "instructions/e2e-placeholder.webp",
    alt: "E2E image",
    sort_order: 0,
  });
  assert.equal(mediaError, null, mediaError?.message);

  const { error: stepsError } = await admin.from("instruction_steps").insert([
    { set_id: setId, text: "Tap the card", sort_order: 0 },
    { set_id: setId, text: "Wait for the profile", sort_order: 1 },
    { set_id: setId, text: "Save the contact", sort_order: 2 },
  ]);
  assert.equal(stepsError, null, stepsError?.message);

  const { data: seen } = await pub.from("instruction_sets").select("id, title").eq("id", setId).maybeSingle();
  assert.ok(seen, "anon SELECT should return the new published set");
  assert.equal(seen.title, title);

  const { error: editError } = await admin
    .from("instruction_steps")
    .update({ text: "Edited live step" })
    .eq("set_id", setId)
    .eq("sort_order", 1);
  assert.equal(editError, null, editError?.message);
  const { data: edited } = await pub
    .from("instruction_steps")
    .select("text")
    .eq("set_id", setId)
    .eq("sort_order", 1)
    .maybeSingle();
  assert.equal(edited?.text, "Edited live step");

  const { error: hideError } = await admin.from("instruction_sets").update({ is_published: false }).eq("id", setId);
  assert.equal(hideError, null, hideError?.message);
  const { data: hidden } = await pub.from("instruction_sets").select("id").eq("id", setId).maybeSingle();
  assert.equal(hidden, null, "anon must not see unpublished sets");

  const { error: showError } = await admin.from("instruction_sets").update({ is_published: true }).eq("id", setId);
  assert.equal(showError, null, showError?.message);
  const { error: stepDeleteError } = await admin
    .from("instruction_steps")
    .delete()
    .eq("set_id", setId)
    .eq("sort_order", 2);
  assert.equal(stepDeleteError, null, stepDeleteError?.message);
  const { data: remaining } = await pub.from("instruction_steps").select("id").eq("set_id", setId);
  assert.equal(remaining?.length, 2);

  const { error: deleteError } = await admin.from("instruction_sets").delete().eq("id", setId);
  assert.equal(deleteError, null, deleteError?.message);
  const { data: gone } = await pub.from("instruction_sets").select("id").eq("id", setId).maybeSingle();
  assert.equal(gone, null);
  setId = "";
});
