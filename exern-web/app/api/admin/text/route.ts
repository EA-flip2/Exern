import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/cms/api-auth";
import { revalidateCms } from "@/lib/cms/content";

type UpdateItem = { key: string; value: string };

export async function PATCH(request: Request) {
  const { response, auth } = await adminGuard();
  if (response || !auth) return response!;

  let body: { updates?: UpdateItem[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const updates = body.updates?.filter((item) => item.key && typeof item.value === "string");
  if (!updates?.length) {
    return NextResponse.json({ error: "No updates provided." }, { status: 400 });
  }

  const supabase = auth.supabase;
  for (const item of updates) {
    const { error } = await supabase
      .from("site_text")
      .update({ value: item.value })
      .eq("key", item.key);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  revalidateCms();
  return NextResponse.json({ ok: true });
}