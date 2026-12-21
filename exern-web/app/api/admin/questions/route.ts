import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";
import { cleanText } from "@/lib/faq-text";
import { sendMail, siteOrigin } from "@/lib/mail";
import type { FaqQuestionRow } from "@/lib/cms/types";

const columns =
  "id, public_token, question, name, contact, contact_type, consent, status, answer, answered_at, created_at";

async function notifyVisitor(request: Request, row: FaqQuestionRow, answer: string) {
  if (row.contact_type !== "email" || !row.contact) return false;
  const origin = siteOrigin(request);
  const link = origin ? `${origin}/faqs/question/${row.public_token}` : `/faqs/question/${row.public_token}`;
  const result = await sendMail({
    to: row.contact,
    subject: "Exern Group replied to your question",
    text: `You asked:\n${row.question}\n\nOur reply:\n${answer}\n\nYou can read it here:\n${link}`,
  });
  return result.sent;
}

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { action?: string; id?: string; answer?: string; show_in_footer?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Missing question." }, { status: 400 });

  const supabase = auth.supabase;
  const { data: row, error: readError } = await supabase
    .from("faq_questions")
    .select(columns)
    .eq("id", body.id)
    .maybeSingle();
  if (readError || !row) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  const current = row as FaqQuestionRow;

  if (body.action === "archive") {
    const { data, error } = await supabase
      .from("faq_questions")
      .update({ status: "archived" })
      .eq("id", body.id)
      .select(columns)
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ question: data, emailed: false });
  }

  if (body.action !== "reply" && body.action !== "publish") {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  const answer = cleanText(body.answer, 4000);
  if (!answer) return NextResponse.json({ error: "Write a reply first." }, { status: 400 });

  const status = body.action === "publish" ? "published" : "answered";
  const { data, error } = await supabase
    .from("faq_questions")
    .update({ answer, status, answered_at: new Date().toISOString() })
    .eq("id", body.id)
    .select(columns)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let faq = null;
  if (body.action === "publish") {
    const show = Boolean(body.show_in_footer);
    const { data: existing } = await supabase
      .from("faqs")
      .select("id")
      .eq("question", current.question)
      .limit(1);
    if (existing?.[0]) {
      const { data: updated, error: updateError } = await supabase
        .from("faqs")
        .update({ answer, is_published: true, show_in_footer: show })
        .eq("id", existing[0].id)
        .select("*")
        .single();
      if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
      faq = updated;
    } else {
      const { data: maxRow } = await supabase
        .from("faqs")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      const { data: created, error: insertError } = await supabase
        .from("faqs")
        .insert({
          question: current.question,
          answer,
          sort_order: (maxRow?.sort_order ?? -1) + 1,
          is_published: true,
          show_in_footer: show,
        })
        .select("*")
        .single();
      if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
      faq = created;
    }
    revalidateCms();
    revalidatePath(`/faqs/question/${current.public_token}`);
  } else {
    revalidatePath(`/faqs/question/${current.public_token}`);
  }

  const emailed = await notifyVisitor(request, current, answer);
  return NextResponse.json({ question: data, faq, emailed });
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
  if (!body.id) return NextResponse.json({ error: "Missing question." }, { status: 400 });
  const { error } = await auth.supabase.from("faq_questions").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
