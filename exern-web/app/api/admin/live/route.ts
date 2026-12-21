import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { adminGuard } from "@/lib/cms/api-auth";
import { getSupabaseAnonKey, getSupabaseUrl, supabaseConfigured } from "@/lib/supabase/env";

function publicClient() {
  return createSupabaseClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function missingReason(kind: string) {
  if (kind === "instruction") {
    return "The set is Hidden, or it is not published. Tick Published and Save, or click Show.";
  }
  return "The public site cannot see this change yet. Check it is published, then try Save again.";
}

export async function GET(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") ?? "";
  const id = url.searchParams.get("id") ?? "";
  const expect = url.searchParams.get("expect") === "absent" ? "absent" : "visible";
  const title = url.searchParams.get("title") ?? "";

  if (!supabaseConfigured()) {
    return NextResponse.json({
      live: false,
      reason: "This server is missing the public Supabase URL or anon key.",
    });
  }

  const supabase = publicClient();

  if (kind === "instruction" && id) {
    const { data, error } = await supabase
      .from("instruction_sets")
      .select("id, title, is_published")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      return NextResponse.json({
        live: false,
        reason: "Could not read the public instruction tables with the anon key.",
      });
    }
    const visible = Boolean(data);
    if (expect === "absent") {
      return NextResponse.json({
        live: !visible,
        reason: visible
          ? "This set is still published, so the public site can still see it. Click Hide, or untick Published and Save."
          : undefined,
        checkedAt: new Date().toISOString(),
      });
    }
    if (!visible) {
      return NextResponse.json({
        live: false,
        reason: missingReason(kind),
        checkedAt: new Date().toISOString(),
      });
    }
    return NextResponse.json({ live: true, title: data?.title ?? title, checkedAt: new Date().toISOString() });
  }

  const { error } = await supabase.from("site_text").select("key").limit(1);
  if (error) {
    return NextResponse.json({ live: false, reason: error.message });
  }

  const origin = new URL(request.url).origin;
  try {
    const home = await fetch(`${origin}/`, { cache: "no-store" });
    return NextResponse.json({ live: home.ok, checkedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({
      live: false,
      reason: "Could not load the homepage to confirm the change.",
      checkedAt: new Date().toISOString(),
    });
  }
}
