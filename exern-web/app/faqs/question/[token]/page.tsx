import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { SiteFooter } from "@/components/site-footer";
import { isUuid } from "@/lib/faq-text";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your question",
  robots: { index: false, follow: false },
};

export default function QuestionPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <>
      <Suspense
        fallback={
          <main id="main" className="faq-page">
            <div className="wrap">
              <article className="faq-private stack">
                <h1>Your question</h1>
                <p>Loading…</p>
              </article>
            </div>
          </main>
        }
      >
        <QuestionContent params={params} />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function QuestionContent({ params }: { params: Promise<{ token: string }> }) {
  await io();
  const { token } = await params;
  if (!isUuid(token)) notFound();

  let row: { question: string; answer: string | null } | null = null;
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from("faq_questions")
      .select("question, answer")
      .eq("public_token", token)
      .maybeSingle();
    row = data;
  } catch {
    notFound();
  }
  if (!row) notFound();

  return (
    <main id="main" className="faq-page">
      <div className="wrap">
        <article className="faq-private stack">
          <h1>Your question</h1>
          <p>{row.question}</p>
          <h2>{row.answer ? "Reply" : "Waiting for a reply"}</h2>
          {row.answer ? <p>{row.answer}</p> : <p>Waiting for a reply.</p>}
          <p>
            Reference <strong>{token}</strong>
          </p>
          <Link href="/faqs">Back to FAQs</Link>
        </article>
      </div>
    </main>
  );
}
