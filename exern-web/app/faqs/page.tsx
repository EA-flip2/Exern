import type { Metadata } from "next";
import { FaqBrowser } from "@/components/faq-browser";
import { SiteFooter } from "@/components/site-footer";
import { getCmsBundle } from "@/lib/cms/content";
import { mapFaqs } from "@/lib/cms/map";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Questions about ExernCards, smart tags and orders.",
};

export default async function FaqsPage() {
  const bundle = await getCmsBundle();
  return (
    <>
      <main id="main" className="faq-page">
        <div className="wrap stack-lg">
          <div className="section-head">
            <h1>Frequently Asked Questions</h1>
            <p>Questions about ExernCards, smart tags and orders.</p>
          </div>
          <FaqBrowser
            items={mapFaqs(bundle)}
            turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
