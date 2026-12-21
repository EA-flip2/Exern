import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";
import type { GalleryDevice, GalleryItemRow } from "@/lib/cms/types";
import { galleryFilePaths, GALLERY_CAPTION_MAX, GALLERY_MAX } from "@/lib/gallery";

function isDevice(value: unknown): value is GalleryDevice {
  return value === "desktop" || value === "mobile";
}

type AdminClient = NonNullable<Awaited<ReturnType<typeof adminGuard>>["auth"]>["supabase"];

async function unusedGalleryPaths(supabase: AdminClient, paths: string[]) {
  const { data } = await supabase.from("gallery_items").select("storage_path");
  const used = new Set((data ?? []).map((row) => row.storage_path as string));
  return paths.filter((path) => {
    const base = path.replace(/-1280(\.[^.]+)$/i, "$1");
    return !used.has(path) && !used.has(base);
  });
}

export async function POST(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "restore" | "copy" | "purge";
    item?: Partial<GalleryItemRow>;
    from?: GalleryDevice;
    to?: GalleryDevice;
    paths?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const supabase = auth.supabase;

  if (body.action === "purge" && body.paths?.length) {
    const leftover = await unusedGalleryPaths(supabase, body.paths);
    if (leftover.length) await supabase.storage.from("site-media").remove(leftover);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "restore" && body.item?.storage_path && isDevice(body.item.device)) {
    const { data: countRows } = await supabase
      .from("gallery_items")
      .select("id")
      .eq("device", body.item.device);
    if ((countRows?.length ?? 0) >= GALLERY_MAX) {
      return NextResponse.json(
        { error: "You have reached the maximum of 6 images. Remove one to add another." },
        { status: 400 },
      );
    }
    const caption = String(body.item.caption ?? "").slice(0, GALLERY_CAPTION_MAX);
    const { data, error } = await supabase
      .from("gallery_items")
      .insert({
        id: body.item.id,
        device: body.item.device,
        storage_path: body.item.storage_path,
        alt: body.item.alt ?? "",
        caption,
        sort_order: body.item.sort_order ?? 0,
        is_visible: body.item.is_visible ?? true,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    revalidateCms();
    return NextResponse.json({ item: data });
  }

  if (body.action === "copy" && isDevice(body.from) && isDevice(body.to) && body.from !== body.to) {
    const { data: source, error: sourceError } = await supabase
      .from("gallery_items")
      .select("*")
      .eq("device", body.from)
      .order("sort_order");
    if (sourceError) return NextResponse.json({ error: sourceError.message }, { status: 500 });

    const { data: existing } = await supabase.from("gallery_items").select("id, storage_path").eq("device", body.to);
    const removeIds = (existing ?? []).map((row) => row.id);
    const oldPaths = (existing ?? []).flatMap((row) => galleryFilePaths(row.storage_path));
    if (removeIds.length) {
      const { error: delError } = await supabase.from("gallery_items").delete().in("id", removeIds);
      if (delError) return NextResponse.json({ error: delError.message }, { status: 500 });
    }

    const copies: GalleryItemRow[] = [];
    for (const row of source ?? []) {
      const stamp = Date.now();
      const rand = Math.random().toString(36).slice(2, 8);
      const nextPath = `gallery/${stamp}-${rand}.webp`;
      const nextThumb = `gallery/${stamp}-${rand}-1280.webp`;
      const { error: copyError } = await supabase.storage.from("site-media").copy(row.storage_path, nextPath);
      const thumbSrc = galleryFilePaths(row.storage_path)[1];
      if (thumbSrc) {
        await supabase.storage.from("site-media").copy(thumbSrc, nextThumb);
      }
      const storage_path = copyError ? row.storage_path : nextPath;
      const { data, error } = await supabase
        .from("gallery_items")
        .insert({
          device: body.to,
          storage_path,
          alt: row.alt,
          caption: row.caption,
          sort_order: row.sort_order,
          is_visible: row.is_visible,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      copies.push(data as GalleryItemRow);
    }

    revalidateCms();
    return NextResponse.json({ items: copies, oldPaths });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder" | "visibility";
    item?: { id: string; alt?: string; caption?: string; is_visible?: boolean };
    order?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const supabase = auth.supabase;

  if (body.action === "reorder" && body.order?.length) {
    for (let i = 0; i < body.order.length; i++) {
      const { error } = await supabase
        .from("gallery_items")
        .update({ sort_order: i, updated_at: new Date().toISOString() })
        .eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  const item = body.item;
  if (!item?.id) return NextResponse.json({ error: "Missing image." }, { status: 400 });
  const fields: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof item.alt === "string") fields.alt = item.alt;
  if (typeof item.caption === "string") fields.caption = item.caption.slice(0, GALLERY_CAPTION_MAX);
  if (typeof item.is_visible === "boolean") fields.is_visible = item.is_visible;

  const { data, error } = await supabase.from("gallery_items").update(fields).eq("id", item.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateCms();
  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { id?: string; purge?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const { data: row } = await auth.supabase
    .from("gallery_items")
    .select("*")
    .eq("id", body.id)
    .maybeSingle();

  const { error } = await auth.supabase.from("gallery_items").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const paths = row?.storage_path ? galleryFilePaths(row.storage_path) : [];
  if (body.purge && paths.length) {
    const leftover = await unusedGalleryPaths(auth.supabase, paths);
    if (leftover.length) await auth.supabase.storage.from("site-media").remove(leftover);
  }

  revalidateCms();
  return NextResponse.json({ ok: true, item: row, paths });
}
