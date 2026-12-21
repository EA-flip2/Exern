import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder";
    slide?: {
      id: string;
      headline?: string;
      highlight_text?: string;
      body?: string;
      icon?: string;
    };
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
      const id = body.order[i];
      const { error } = await supabase.from("slides").update({ sort_order: i }).eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  const slide = body.slide;
  if (!slide?.id) {
    return NextResponse.json({ error: "Missing slide." }, { status: 400 });
  }

  const { id, ...fields } = slide;
  const { error } = await supabase.from("slides").update(fields).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidateCms();
  return NextResponse.json({ ok: true });
}