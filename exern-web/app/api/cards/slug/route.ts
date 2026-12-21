import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeSlug, slugIssues } from "@/lib/cards/slug";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = url.searchParams.get("slug") ?? "";
  const ignore = url.searchParams.get("ignore") ?? "";
  const slug = sanitizeSlug(raw);
  const issue = slugIssues(slug);
  if (issue) return NextResponse.json({ slug, available: false, error: issue });
  const supabase = await createClient();
  const { data: taken } = await supabase.rpc("card_slug_taken", { check_slug: slug });
  let available = !taken;
  if (taken && ignore) {
    const { data } = await supabase.from("cards").select("id").eq("slug", slug).maybeSingle();
    available = data?.id === ignore;
  }
  return NextResponse.json({
    slug,
    available,
    error: available ? "" : "That link name is already taken. Try another.",
  });
}
