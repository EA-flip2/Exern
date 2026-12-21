import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildVCard } from "@/lib/cards/vcf";
import type { CardContent } from "@/lib/cards/types";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("cards")
    .select("content, name, published")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "This card is not available." }, { status: 404 });
  const vcf = buildVCard(data.content as CardContent);
  const filename = `${(data.name || slug).replace(/[^\w.-]+/g, "-")}.vcf`;
  return new NextResponse(vcf, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
