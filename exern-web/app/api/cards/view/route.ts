import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeSlug } from "@/lib/cards/slug";

export async function POST(request: Request) {
  let body: { slug?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const slug = sanitizeSlug(body.slug ?? "");
  if (!slug) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = await createClient();
  await supabase.rpc("increment_card_views", { card_slug: slug });
  return NextResponse.json({ ok: true });
}
