import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cardTag } from "@/lib/cards/public";
import { contentSchema, designSchema } from "@/lib/cards/schema";
import { MAX_CARDS_PER_USER, PUBLISH_HOUR_LIMIT } from "@/lib/cards/defaults";
import { sanitizeSlug, slugIssues } from "@/lib/cards/slug";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Please sign in to continue." }, { status: 401 }), supabase, user: null };
  return { response: null, supabase, user };
}

export async function GET() {
  const { response, supabase, user } = await requireUser();
  if (response || !user) return response!;
  const { data, error } = await supabase
    .from("cards")
    .select("id, owner_id, slug, name, content, design, published, view_count, created_at, updated_at")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Could not load your cards." }, { status: 500 });
  return NextResponse.json({ cards: data ?? [] });
}

export async function POST(request: Request) {
  const { response, supabase, user } = await requireUser();
  if (response || !user) return response!;

  let body: { content?: unknown; design?: unknown; slug?: string; name?: string; id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "That save could not be read." }, { status: 400 });
  }

  const content = contentSchema.safeParse(body.content);
  const design = designSchema.safeParse(body.design);
  if (!content.success) {
    return NextResponse.json({ error: content.error.issues[0]?.message ?? "Please check the card details." }, { status: 400 });
  }
  if (!design.success) {
    return NextResponse.json({ error: design.error.issues[0]?.message ?? "Please check the design options." }, { status: 400 });
  }

  const slug = sanitizeSlug(body.slug || content.data.fullName);
  if (slugIssues(slug)) {
    return NextResponse.json({ error: slugIssues(slug) }, { status: 400 });
  }

  const { count } = await supabase
    .from("cards")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id);
  if ((count ?? 0) >= MAX_CARDS_PER_USER && !body.id) {
    return NextResponse.json({ error: "You have reached the maximum of 20 cards on this account." }, { status: 429 });
  }

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count: recent } = await supabase
    .from("cards")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .gte("updated_at", hourAgo);
  if ((recent ?? 0) >= PUBLISH_HOUR_LIMIT) {
    return NextResponse.json({ error: "Please wait a little before publishing more cards." }, { status: 429 });
  }

  async function uniqueSlug(base: string, ignoreId?: string) {
    let next = base;
    for (let i = 2; i < 50; i++) {
      const { data: taken } = await supabase.rpc("card_slug_taken", { check_slug: next });
      if (!taken) return next;
      if (ignoreId) {
        const { data: row } = await supabase.from("cards").select("id").eq("slug", next).maybeSingle();
        if (row?.id === ignoreId) return next;
      }
      next = `${base.slice(0, 36)}-${i}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  const name = (body.name || content.data.cardName || content.data.fullName).slice(0, 80);
  const now = new Date().toISOString();

  if (body.id) {
    const finalSlug = await uniqueSlug(slug, body.id);
    const { data, error } = await supabase
      .from("cards")
      .update({
        slug: finalSlug,
        name,
        content: content.data,
        design: design.data,
        published: true,
        updated_at: now,
      })
      .eq("id", body.id)
      .eq("owner_id", user.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: "Could not update this card." }, { status: 500 });
    revalidateTag(cardTag(data.slug), { expire: 0 });
    return NextResponse.json({ card: data });
  }

  const finalSlug = await uniqueSlug(slug);
  const { data, error } = await supabase
    .from("cards")
    .insert({
      owner_id: user.id,
      slug: finalSlug,
      name,
      content: content.data,
      design: design.data,
      published: true,
    })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "That link name is already taken. Try another." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not publish this card." }, { status: 500 });
  }
  await supabase.from("profiles").upsert({ id: user.id, display_name: content.data.fullName, updated_at: now });
  revalidateTag(cardTag(data.slug), { expire: 0 });
  return NextResponse.json({ card: data });
}
