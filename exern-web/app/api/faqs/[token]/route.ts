import { NextResponse } from "next/server";
import { isUuid } from "@/lib/faq-text";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!isUuid(token)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  let supabase;
  try {
    supabase = createServiceClient();
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("faq_questions")
    .select("public_token, question, answer, status")
    .eq("public_token", token)
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Not found." }, { status: 404 });

  return NextResponse.json({
    token: data.public_token,
    question: data.question,
    answer: data.answer,
    status: data.status,
  });
}
