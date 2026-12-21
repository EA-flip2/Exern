import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/admin";

export async function adminGuard() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    const status = auth.reason === "signed-out" ? 401 : 403;
    const message = auth.reason === "signed-out" ? "Not signed in." : "Not authorised.";
    return { response: NextResponse.json({ error: message }, { status }), auth: null };
  }
  return { response: null, auth };
}

export function cmsRevalidated() {
  return NextResponse.json({ ok: true });
}