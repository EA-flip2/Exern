import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder";
    image?: { id: string; alt?: string; sort_order?: number; storage_path?: string };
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
        .from("site_images")
        .update({ sort_order: i })
        .eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  const image = body.image;
  if (!image?.id) return NextResponse.json({ error: "Missing image." }, { status: 400 });
  const { id, ...fields } = image;
  const { data, error } = await supabase
    .from("site_images")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidateCms();
  return NextResponse.json({ image: data });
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

  const { data: row } = await auth.supabase
    .from("site_images")
    .select("storage_path")
    .eq("id", body.id)
    .maybeSingle();

  const { error } = await auth.supabase.from("site_images").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (row?.storage_path && !row.storage_path.startsWith("/")) {
    await auth.supabase.storage.from("site-media").remove([row.storage_path]);
  }

  revalidateCms();
  return NextResponse.json({ ok: true });
}