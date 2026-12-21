import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";

export async function GET(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  const { error } = await auth.supabase.from("site_text").select("key").limit(1);
  if (error) {
    return NextResponse.json({ live: false, reason: error.message });
  }

  const origin = new URL(request.url).origin;
  try {
    const home = await fetch(`${origin}/`, { cache: "no-store" });
    return NextResponse.json({ live: home.ok, checkedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ live: false, checkedAt: new Date().toISOString() });
  }
}
