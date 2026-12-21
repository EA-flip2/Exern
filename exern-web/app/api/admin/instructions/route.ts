import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

function filesOf(media: { storage_path: string | null; poster_path: string | null }[]) {
  return media.flatMap((item) => [item.storage_path, item.poster_path]).filter((path): path is string => Boolean(path));
}

export async function POST() {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  const { data: maxRow } = await auth.supabase
    .from("instruction_sets")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await auth.supabase
    .from("instruction_sets")
    .insert({
      title: "New instruction set",
      subtitle: "",
      list_style: "numbered",
      sort_order: (maxRow?.sort_order ?? -1) + 1,
      is_published: false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateCms();
  return NextResponse.json({ set: data });
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder" | "steps";
    set?: {
      id: string;
      title?: string;
      subtitle?: string;
      list_style?: "numbered" | "bullets";
      is_published?: boolean;
    };
    order?: string[];
    set_id?: string;
    steps?: { id?: string; text: string }[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const supabase = auth.supabase;

  if (body.action === "reorder" && body.order?.length) {
    for (let i = 0; i < body.order.length; i++) {
      const { error } = await supabase.from("instruction_sets").update({ sort_order: i }).eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "steps" && body.set_id) {
    const { error: clearError } = await supabase.from("instruction_steps").delete().eq("set_id", body.set_id);
    if (clearError) return NextResponse.json({ error: clearError.message }, { status: 500 });
    const rows = (body.steps ?? [])
      .map((step) => ({ text: step.text.trim(), sort_order: 0 }))
      .filter((step) => step.text)
      .map((step, sort_order) => ({ set_id: body.set_id, text: step.text.slice(0, 500), sort_order }));
    let steps: unknown[] = [];
    if (rows.length) {
      const { data, error } = await supabase.from("instruction_steps").insert(rows).select("*");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      steps = data ?? [];
    }
    await supabase
      .from("instruction_sets")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", body.set_id);
    revalidateCms();
    return NextResponse.json({ steps });
  }

  const set = body.set;
  if (!set?.id) return NextResponse.json({ error: "Missing set." }, { status: 400 });
  const fields: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof set.title === "string") fields.title = set.title.trim().slice(0, 120);
  if (typeof set.subtitle === "string") fields.subtitle = set.subtitle.trim().slice(0, 240);
  if (set.list_style === "numbered" || set.list_style === "bullets") fields.list_style = set.list_style;
  if (typeof set.is_published === "boolean") fields.is_published = set.is_published;
  const { data, error } = await supabase.from("instruction_sets").update(fields).eq("id", set.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateCms();
  return NextResponse.json({ set: data });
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
  if (!body.id) return NextResponse.json({ error: "Missing set." }, { status: 400 });

  const { data: media } = await auth.supabase
    .from("instruction_media")
    .select("storage_path, poster_path")
    .eq("set_id", body.id);
  const { error } = await auth.supabase.from("instruction_sets").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const paths = filesOf(media ?? []);
  if (paths.length) await auth.supabase.storage.from("site-media").remove(paths);
  revalidateCms();
  return NextResponse.json({ ok: true });
}
