"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CardView } from "@/components/profile/card-view";
import type { CardContent, CardDesign } from "@/lib/cards/types";

export function PublicCard({
  slug,
  content,
  design,
}: {
  slug: string;
  content: CardContent;
  design: CardDesign;
}) {
  const [splash, setSplash] = useState(Boolean(content.welcomeLogoUrl));

  useEffect(() => {
    void fetch("/api/cards/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
  }, [slug]);

  useEffect(() => {
    if (!content.welcomeLogoUrl) return;
    const timer = window.setTimeout(() => setSplash(false), 1000);
    return () => window.clearTimeout(timer);
  }, [content.welcomeLogoUrl]);

  return (
    <main id="main" className="pcard-page">
      {splash ? (
        <div className="pcard-splash" aria-hidden="true">
          <img src={content.welcomeLogoUrl} alt="" />
        </div>
      ) : null}
      <CardView content={content} design={design} vcfHref={`/api/cards/vcf/${slug}`} />
      <p className="pcard-own">
        <Link href="/profile">Create your own with Exern</Link>
      </p>
    </main>
  );
}
