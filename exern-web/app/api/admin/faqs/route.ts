import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

export async function POST(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { question?: string; answer?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.question?.trim()) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
  }

  const { data: maxRow } = await auth.supabase
    .from("faqs")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sort_order = (maxRow?.sort_order ?? -1) + 1;
  const { data, error } = await auth.supabase
    .from("faqs")
    .insert({
      question: body.question.trim(),
      answer: body.answer?.trim() ?? "",
      sort_order,
      is_published: true,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateCms();
  return NextResponse.json({ faq: data });
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: {
    action?: "update" | "reorder" | "publish";
    faq?: {
      id: string;
      question?: string;
      answer?: string;
      is_published?: boolean;
      show_in_footer?: boolean;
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
      const { error } = await supabase.from("faqs").update({ sort_order: i }).eq("id", body.order[i]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "publish" && body.id) {
    const { error } = await supabase
      .from("faqs")
      .update({ is_published: Boolean(body.is_published) })
      .eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    revalidateCms();
    return NextResponse.json({ ok: true });
  }

  const faq = body.faq;
  if (!faq?.id) return NextResponse.json({ error: "Missing FAQ." }, { status: 400 });
  const fields: { question?: string; answer?: string; is_published?: boolean; show_in_footer?: boolean } = {};
  if (typeof faq.question === "string") fields.question = faq.question.trim().slice(0, 300);
  if (typeof faq.answer === "string") fields.answer = faq.answer.trim().slice(0, 4000);
  if (typeof faq.is_published === "boolean") fields.is_published = faq.is_published;
  if (typeof faq.show_in_footer === "boolean") fields.show_in_footer = faq.show_in_footer;
  const { error } = await supabase.from("faqs").update(fields).eq("id", faq.id);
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

  const { error } = await auth.supabase.from("faqs").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidateCms();
  return NextResponse.json({ ok: true });
}