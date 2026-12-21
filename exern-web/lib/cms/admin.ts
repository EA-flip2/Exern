import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, reason: "signed-out" as const, supabase, user: null };

  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return { ok: false as const, reason: "not-authorised" as const, supabase, user };
  }

  return { ok: true as const, reason: null, supabase, user };
}
