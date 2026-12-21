import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cardTag } from "@/lib/cards/public";
import { contentSchema, designSchema } from "@/lib/cards/schema";
import { sanitizeSlug, slugIssues } from "@/lib/cards/slug";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });

  let body: { content?: unknown; design?: unknown; slug?: string; name?: string; published?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "That save could not be read." }, { status: 400 });
  }

  const fields: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.content) {
    const parsed = contentSchema.safeParse(body.content);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the card details." }, { status: 400 });
    }
    fields.content = parsed.data;
    if (!body.name) fields.name = parsed.data.cardName || parsed.data.fullName;
  }
  if (body.design) {
    const parsed = designSchema.safeParse(body.design);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the design options." }, { status: 400 });
    }
    fields.design = parsed.data;
  }
  if (typeof body.published === "boolean") fields.published = body.published;
  if (typeof body.name === "string") fields.name = body.name.slice(0, 80);
  if (typeof body.slug === "string") {
    const slug = sanitizeSlug(body.slug);
    const issue = slugIssues(slug);
    if (issue) return NextResponse.json({ error: issue }, { status: 400 });
    fields.slug = slug;
  }

  const { data, error } = await supabase
    .from("cards")
    .update(fields)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "That link name is already taken. Try another." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not save this card." }, { status: 500 });
  }
  revalidateTag(cardTag(data.slug), { expire: 0 });
  return NextResponse.json({ card: data });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
  const { data: existing } = await supabase.from("cards").select("slug").eq("id", id).eq("owner_id", user.id).maybeSingle();
  const { error } = await supabase.from("cards").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete this card." }, { status: 500 });
  if (existing?.slug) revalidateTag(cardTag(existing.slug), { expire: 0 });
  return NextResponse.json({ ok: true });
}
