import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PublicCard } from "@/components/profile/public-card";
import { loadPublishedCard } from "@/lib/cards/public";
import "../../profile/profile.css";

function siteOrigin() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://exerngroup.com";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await loadPublishedCard(slug);
  if (!card) {
    return { title: "Card not found", robots: { index: false, follow: false } };
  }
  const title = card.content.fullName || card.name || "Exern digital card";
  const description =
    card.content.summary ||
    [card.content.jobTitle, card.content.company].filter(Boolean).join(" · ") ||
    "Open this Exern digital business card to save contact details.";
  const url = `${siteOrigin()}/c/${card.slug}`;
  const images =
    card.content.photoUrl && /^https?:\/\//i.test(card.content.photoUrl)
      ? [{ url: card.content.photoUrl }]
      : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "profile",
      locale: "en_GH",
      siteName: "Exern Group",
      images,
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: images?.map((item) => item.url),
    },
  };
}

async function PublicCardBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = await loadPublishedCard(slug);
  if (!card) notFound();
  return <PublicCard slug={card.slug} content={card.content} design={card.design} />;
}

export default function PublicCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main id="main" className="pcard-page">
          <p className="note">Opening card...</p>
        </main>
      }
    >
      <PublicCardBody params={params} />
    </Suspense>
  );
}
