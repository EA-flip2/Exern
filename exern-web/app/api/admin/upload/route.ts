import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { bumpInstructionSet, jsonAfterCmsWrite, revalidateCms } from "@/lib/cms/content";
import {
  detectImageKind,
  prepareGalleryUpload,
  prepareUploadBuffer,
  storageObjectPath,
} from "@/lib/cms/upload-media";
import { detectVideoKind, VIDEO_MAX_BYTES } from "@/lib/instructions";
import { galleryFilePaths, GALLERY_CAPTION_MAX, GALLERY_MAX } from "@/lib/gallery";

const SLOT_MIN: Record<string, { width: number; height: number }> = {
  "hero.background": { width: 1200, height: 800 },
  "why.slide.1": { width: 1200, height: 800 },
  "why.slide.2": { width: 1200, height: 800 },
  "why.slide.3": { width: 1200, height: 800 },
  "why.slide.4": { width: 1200, height: 800 },
  "products.cards.tile": { width: 800, height: 800 },
  "products.tags.tile": { width: 800, height: 800 },
  "products.cards.gold": { width: 800, height: 500 },
  "products.cards.navy": { width: 800, height: 500 },
  "products.cards.silver": { width: 800, height: 500 },
  "products.tags.carousel": { width: 800, height: 800 },
  "branding.logo": { width: 400, height: 80 },
};

export async function POST(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  const purpose = String(form.get("purpose") ?? "site_image");
  const buffer = Buffer.from(await file.arrayBuffer());

  if (purpose === "instruction_video") {
    if (buffer.length > VIDEO_MAX_BYTES) {
      return NextResponse.json({ error: "Video files must be 50 MB or smaller." }, { status: 400 });
    }
    const videoKind = detectVideoKind(buffer);
    if (!videoKind) {
      return NextResponse.json({ error: "Use an MP4 or WebM video file." }, { status: 400 });
    }
    const set_id = String(form.get("set_id") ?? "");
    if (!set_id) {
      return NextResponse.json({ error: "Missing instruction set." }, { status: 400 });
    }
    const storage_path = storageObjectPath("instructions", videoKind);
    const supabase = auth.supabase;
    const { error: uploadError } = await supabase.storage.from("site-media").upload(storage_path, buffer, {
      contentType: videoKind === "webm" ? "video/webm" : "video/mp4",
      upsert: false,
    });
    if (uploadError) {
      return NextResponse.json({ error: uploadError.message || "Could not store the file." }, { status: 500 });
    }
    const { data: maxRow } = await supabase
      .from("instruction_media")
      .select("sort_order")
      .eq("set_id", set_id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("instruction_media")
      .insert({
        set_id,
        kind: "video",
        storage_path,
        alt: String(form.get("alt") ?? "").trim(),
        caption: String(form.get("caption") ?? "").trim(),
        sort_order: (maxRow?.sort_order ?? -1) + 1,
      })
      .select("*")
      .single();
    if (error) {
      await supabase.storage.from("site-media").remove([storage_path]);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await bumpInstructionSet(supabase, set_id);
    return jsonAfterCmsWrite({ media: data, storage_path });
  }

  if (purpose === "gallery_image") {
    const kind = detectImageKind(buffer);
    let prepared;
    try {
      prepared = await prepareGalleryUpload(buffer, kind);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not process file.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const device = String(form.get("device") ?? "");
    if (device !== "desktop" && device !== "mobile") {
      return NextResponse.json({ error: "Choose Desktop or Mobile." }, { status: 400 });
    }
    const sort_order = Number(form.get("sort_order") ?? 0);
    if (!Number.isInteger(sort_order) || sort_order < 0 || sort_order > 5) {
      return NextResponse.json({ error: "That gallery slot is not available." }, { status: 400 });
    }
    const itemId = form.get("item_id") ? String(form.get("item_id")) : "";
    const alt = String(form.get("alt") ?? "").trim();
    const caption = String(form.get("caption") ?? "").trim().slice(0, GALLERY_CAPTION_MAX);
    const supabase = auth.supabase;
    const storage_path = storageObjectPath("gallery", prepared.extension);
    const thumb_path = storage_path.replace(/(\.[a-z0-9]+)$/i, "-1280$1");

    const { error: uploadError } = await supabase.storage.from("site-media").upload(storage_path, prepared.body, {
      contentType: prepared.contentType,
      upsert: false,
    });
    if (uploadError) {
      return NextResponse.json({ error: uploadError.message || "Could not store the file." }, { status: 500 });
    }
    const { error: thumbError } = await supabase.storage.from("site-media").upload(thumb_path, prepared.thumb, {
      contentType: prepared.contentType,
      upsert: false,
    });
    if (thumbError) {
      await supabase.storage.from("site-media").remove([storage_path]);
      return NextResponse.json({ error: thumbError.message || "Could not store the 1280px file." }, { status: 500 });
    }

    async function rollbackGallery() {
      await supabase.storage.from("site-media").remove([storage_path, thumb_path]);
    }

    if (itemId) {
      const { data: existing } = await supabase
        .from("gallery_items")
        .select("storage_path")
        .eq("id", itemId)
        .maybeSingle();
      const { data, error } = await supabase
        .from("gallery_items")
        .update({
          storage_path,
          alt: alt || undefined,
          caption: caption || undefined,
          updated_at: new Date().toISOString(),
        })
        .eq("id", itemId)
        .select("*")
        .single();
      if (error) {
        await rollbackGallery();
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (existing?.storage_path && existing.storage_path !== storage_path) {
        const { data: stillUsed } = await supabase
          .from("gallery_items")
          .select("id")
          .eq("storage_path", existing.storage_path)
          .neq("id", itemId)
          .limit(1);
        if (!stillUsed?.length) {
          await supabase.storage.from("site-media").remove(galleryFilePaths(existing.storage_path));
        }
      }
      revalidateCms();
      return NextResponse.json({ item: data, storage_path, warning: prepared.warning });
    }

    const { data: existingRows } = await supabase.from("gallery_items").select("id").eq("device", device);
    if ((existingRows?.length ?? 0) >= GALLERY_MAX) {
      await rollbackGallery();
      return NextResponse.json(
        { error: "You have reached the maximum of 6 images. Remove one to add another." },
        { status: 400 },
      );
    }

    const { data: taken } = await supabase
      .from("gallery_items")
      .select("id")
      .eq("device", device)
      .eq("sort_order", sort_order)
      .maybeSingle();
    if (taken) {
      await rollbackGallery();
      return NextResponse.json({ error: "That gallery slot is already filled. Replace or remove it first." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("gallery_items")
      .insert({
        device,
        storage_path,
        alt,
        caption,
        sort_order,
        is_visible: true,
      })
      .select("*")
      .single();
    if (error) {
      await rollbackGallery();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ item: data, storage_path, warning: prepared.warning });
  }

  const kind = detectImageKind(buffer);
  const slot_key = String(form.get("slot_key") ?? "");
  const mins = SLOT_MIN[slot_key];
  const allowIco = purpose === "site_image" && slot_key === "branding.favicon";

  let prepared;
  try {
    prepared = await prepareUploadBuffer(buffer, kind, {
      minWidth: mins?.width,
      minHeight: mins?.height,
      allowIco,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not process file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const folder = String(form.get("folder") ?? "uploads");
  const storage_path = storageObjectPath(folder, prepared.extension);
  const supabase = auth.supabase;

  const { error: uploadError } = await supabase.storage
    .from("site-media")
    .upload(storage_path, prepared.body, {
      contentType: prepared.contentType,
      upsert: false,
    });
  if (uploadError) {
    return NextResponse.json(
      { error: uploadError.message || "Could not store the file." },
      { status: 500 },
    );
  }

  async function rollbackUpload() {
    await supabase.storage.from("site-media").remove([storage_path]);
  }

  const alt = String(form.get("alt") ?? "").trim();
  const imageId = form.get("image_id") ? String(form.get("image_id")) : null;
  const warning = prepared.warning;

  if (purpose === "site_image") {
    const group_key = String(form.get("group_key") ?? "");
    const device = String(form.get("device") ?? "shared") as "desktop" | "mobile" | "shared";
    const sort_order = Number(form.get("sort_order") ?? 0);

    if (!slot_key || !group_key) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing slot metadata." }, { status: 400 });
    }

    if (imageId) {
      const { data: existing } = await supabase
        .from("site_images")
        .select("storage_path")
        .eq("id", imageId)
        .maybeSingle();

      const { data, error } = await supabase
        .from("site_images")
        .update({ storage_path, alt: alt || undefined, updated_at: new Date().toISOString() })
        .eq("id", imageId)
        .select("*")
        .single();

      if (error) {
        await rollbackUpload();
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (existing?.storage_path && existing.storage_path !== storage_path) {
        await supabase.storage.from("site-media").remove([existing.storage_path]);
      }
      revalidateCms();
      return NextResponse.json({ image: data, storage_path, warning });
    }

    const { data, error } = await supabase
      .from("site_images")
      .insert({
        slot_key,
        group_key,
        device,
        storage_path,
        alt,
        sort_order,
      })
      .select("*")
      .single();

    if (error) {
      await rollbackUpload();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ image: data, storage_path, warning });
  }

  if (purpose === "event_cover") {
    const event_id = String(form.get("event_id") ?? "");
    if (!event_id) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing event_id." }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("events")
      .select("cover_path")
      .eq("id", event_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from("events")
      .update({ cover_path: storage_path, updated_at: new Date().toISOString() })
      .eq("id", event_id)
      .select("*")
      .single();

    if (error) {
      await rollbackUpload();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (existing?.cover_path && existing.cover_path !== storage_path) {
      await supabase.storage.from("site-media").remove([existing.cover_path]);
    }
    revalidateCms();
    return NextResponse.json({ event: data, storage_path, warning });
  }

  if (purpose === "event_image") {
    const event_id = String(form.get("event_id") ?? "");
    if (!event_id) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing event_id." }, { status: 400 });
    }

    const { data: maxRow } = await supabase
      .from("event_images")
      .select("sort_order")
      .eq("event_id", event_id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const sort_order = (maxRow?.sort_order ?? -1) + 1;
    const { data, error } = await supabase
      .from("event_images")
      .insert({ event_id, storage_path, sort_order })
      .select("*")
      .single();

    if (error) {
      await rollbackUpload();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ event_image: data, storage_path, warning });
  }

  if (purpose === "partner_logo") {
    const partner_id = String(form.get("partner_id") ?? "");
    if (!partner_id) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing partner_id." }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("partners")
      .select("logo_path")
      .eq("id", partner_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from("partners")
      .update({ logo_path: storage_path })
      .eq("id", partner_id)
      .select("*")
      .single();

    if (error) {
      await rollbackUpload();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (existing?.logo_path && existing.logo_path !== storage_path) {
      await supabase.storage.from("site-media").remove([existing.logo_path]);
    }
    revalidateCms();
    return NextResponse.json({ partner: data, storage_path, warning });
  }

  if (purpose === "instruction_image" || purpose === "instruction_poster") {
    const set_id = String(form.get("set_id") ?? "");
    const media_id = form.get("media_id") ? String(form.get("media_id")) : "";
    if (purpose === "instruction_image" && !set_id) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing instruction set." }, { status: 400 });
    }
    if (purpose === "instruction_poster" && !media_id) {
      await rollbackUpload();
      return NextResponse.json({ error: "Missing media item." }, { status: 400 });
    }

    if (purpose === "instruction_poster") {
      const { data: existing } = await supabase
        .from("instruction_media")
        .select("poster_path, set_id")
        .eq("id", media_id)
        .maybeSingle();
      const { data, error } = await supabase
        .from("instruction_media")
        .update({ poster_path: storage_path })
        .eq("id", media_id)
        .select("*")
        .single();
      if (error) {
        await rollbackUpload();
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (existing?.poster_path && existing.poster_path !== storage_path) {
        await supabase.storage.from("site-media").remove([existing.poster_path]);
      }
      await bumpInstructionSet(supabase, existing?.set_id ?? data?.set_id);
      return jsonAfterCmsWrite({ media: data, storage_path, warning });
    }

    const { data: maxRow } = await supabase
      .from("instruction_media")
      .select("sort_order")
      .eq("set_id", set_id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("instruction_media")
      .insert({
        set_id,
        kind: "image",
        storage_path,
        alt: alt,
        caption: String(form.get("caption") ?? "").trim(),
        sort_order: (maxRow?.sort_order ?? -1) + 1,
      })
      .select("*")
      .single();
    if (error) {
      await rollbackUpload();
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await bumpInstructionSet(supabase, set_id);
    return jsonAfterCmsWrite({ media: data, storage_path, warning });
  }

  await rollbackUpload();
  return NextResponse.json({ error: "Unknown purpose." }, { status: 400 });
}
