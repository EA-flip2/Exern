import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/profile";
  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  const fallback = new URL("/profile", url.origin);
  if (!next.startsWith("/") || next.startsWith("//")) {
    return NextResponse.redirect(fallback);
  }
  const dest = new URL(next, url.origin);
  if (dest.origin !== url.origin) return NextResponse.redirect(fallback);
  return NextResponse.redirect(dest);
}
