import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

export async function POST(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    title?: string;
    date_label?: string;
    location?: string;
    summary?: string;
    description?: string;
    details?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.title?.trim()) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }

  const { data: maxRow } = await auth.supabase
    .from("events")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sort_order = (maxRow?.sort_order ?? -1) + 1;
  const { data, error } = await auth.supabase
    .from("events")
    .insert({
      title: body.title.trim(),
      date_label: body.date_label?.trim() ?? "",
      location: body.location?.trim() ?? "",
      summary: body.summary?.trim() ?? "",
      description: body.description?.trim() ?? "",
      details: body.details?.trim() ?? "",
      cover_path: null,
      sort_order,
      is_published: false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateCms();
  return NextResponse.json({ event: data });
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder" | "publish" | "delete_image" | "reorder_images";
    image_id?: string;
    event_id?: string;
    image_order?: string[];
    event?: {
      id: string;
      title?: string;
      date_label?: string;
      location?: string;
      summary?: string;
      description?: string;
      details?: string;
      cover_path?: string | null;
      is_published?: boolean;
    };
    order?: string[];
    id?: string;
    is_published?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const supabase = auth.supabase;

  if (body.action === "reorder" && body.order?.length) {
    for (let i = 0; i < body.order.length; i++) {
      const { error } = await supabase.from("events").update({ sort_order: i }).eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_image" && body.image_id) {
    const { data: row } = await supabase
      .from("event_images")
      .select("storage_path")
      .eq("id", body.image_id)
      .maybeSingle();
    const { error } = await supabase.from("event_images").delete().eq("id", body.image_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (row?.storage_path) {
      await supabase.storage.from("site-media").remove([row.storage_path]);
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reorder_images" && body.image_order?.length) {
    for (let i = 0; i < body.image_order.length; i++) {
      const { error } = await supabase
        .from("event_images")
        .update({ sort_order: i })
        .eq("id", body.image_order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "publish" && body.id) {
    const { error } = await supabase
      .from("events")
      .update({ is_published: Boolean(body.is_published) })
      .eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  const event = body.event;
  if (!event?.id) return NextResponse.json({ error: "Missing event." }, { status: 400 });
  const { id, ...fields } = event;
  const { error } = await supabase.from("events").update(fields).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidateCms();
  return NextResponse.json({ ok: true });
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
  if (!body.id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const { error } = await auth.supabase.from("events").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidateCms();
  return NextResponse.json({ ok: true });
}