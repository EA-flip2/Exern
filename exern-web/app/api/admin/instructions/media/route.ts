import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { bumpInstructionSet, jsonAfterCmsWrite } from "@/lib/cms/content";
import { parseVideoLink } from "@/lib/instructions";

export async function POST(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { set_id?: string; video_url?: string; alt?: string; caption?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.set_id) return NextResponse.json({ error: "Missing instruction set." }, { status: 400 });
  const parsed = parseVideoLink(body.video_url ?? "");
  if (!parsed) {
    return NextResponse.json({ error: "Use a YouTube or Vimeo link." }, { status: 400 });
  }

  const { data: maxRow } = await auth.supabase
    .from("instruction_media")
    .select("sort_order")
    .eq("set_id", body.set_id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await auth.supabase
    .from("instruction_media")
    .insert({
      set_id: body.set_id,
      kind: "video_link",
      video_url: body.video_url?.trim(),
      alt: (body.alt ?? "").trim().slice(0, 160),
      caption: (body.caption ?? "").trim().slice(0, 240),
      sort_order: (maxRow?.sort_order ?? -1) + 1,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await bumpInstructionSet(auth.supabase, body.set_id);
  return jsonAfterCmsWrite({ media: data });
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder";
    media?: { id: string; alt?: string; caption?: string; video_url?: string };
    order?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (body.action === "reorder" && body.order?.length) {
    for (let i = 0; i < body.order.length; i++) {
      const { error } = await auth.supabase
        .from("instruction_media")
        .update({ sort_order: i })
        .eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return jsonAfterCmsWrite({ ok: true });
  }

  const media = body.media;
  if (!media?.id) return NextResponse.json({ error: "Missing media." }, { status: 400 });
  const fields: Record<string, string> = {};
  if (typeof media.alt === "string") fields.alt = media.alt.trim().slice(0, 160);
  if (typeof media.caption === "string") fields.caption = media.caption.trim().slice(0, 240);
  if (typeof media.video_url === "string") {
    const parsed = parseVideoLink(media.video_url);
    if (!parsed) return NextResponse.json({ error: "Use a YouTube or Vimeo link." }, { status: 400 });
    fields.video_url = media.video_url.trim();
  }
  const { data, error } = await auth.supabase
    .from("instruction_media")
    .update(fields)
    .eq("id", media.id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (data?.set_id) await bumpInstructionSet(auth.supabase, data.set_id as string);
  return jsonAfterCmsWrite({ media: data });
}

export async function DELETE(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Missing media." }, { status: 400 });

  const { data: row } = await auth.supabase
    .from("instruction_media")
    .select("set_id, storage_path, poster_path")
    .eq("id", body.id)
    .maybeSingle();
  const { error } = await auth.supabase.from("instruction_media").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const paths = [row?.storage_path, row?.poster_path].filter((path): path is string => Boolean(path));
  if (paths.length) await auth.supabase.storage.from("site-media").remove(paths);
  if (row?.set_id) await bumpInstructionSet(auth.supabase, row.set_id);
  return jsonAfterCmsWrite({ ok: true });
}
