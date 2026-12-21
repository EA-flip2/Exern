import { cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { defaultDesign, emptyContent } from "@/lib/cards/defaults";
import { sanitizeSlug } from "@/lib/cards/slug";
import type { CardContent, CardDesign } from "@/lib/cards/types";

export function cardTag(slug: string) {
  return `card:${sanitizeSlug(slug)}`;
}

export function publicSupabase() {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function loadPublishedCard(slug: string) {
  "use cache";
  cacheTag(cardTag(slug));
  const supabase = publicSupabase();
  const { data } = await supabase
    .from("cards")
    .select("slug, name, content, design, published")
    .eq("slug", sanitizeSlug(slug))
    .eq("published", true)
    .maybeSingle();
  if (!data) return null;
  const content = { ...emptyContent(), ...(data.content as CardContent) };
  const design = {
    ...defaultDesign(),
    ...(data.design as CardDesign),
    qr: { ...defaultDesign().qr, ...(data.design as CardDesign | undefined)?.qr },
  };
  return { slug: data.slug as string, name: data.name as string, content, design };
}
