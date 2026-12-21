import type { Metadata } from "next";
import { ProductShell } from "@/components/product-shell";
import { CoverCarousel } from "@/components/tag-carousel";
import { NoteCard } from "@/components/tag-note";
import { getCmsBundle, t } from "@/lib/cms/content";
import { mapTagSlides } from "@/lib/cms/map";

export const metadata: Metadata = {
  title: "Smart Exern Tags",
  description: "Tap-to-connect tags for Wi-Fi, social links, payments and more.",
};

export default async function TagsPage() {
  const bundle = await getCmsBundle();
  const title = t(bundle, "products.tags.page_title", "Smart Exern Tags");
  const lede = t(
    bundle,
    "products.tags.description",
    "Tap-to-connect tags for Wi-Fi, social links, payments and more.",
  );
  const slides = mapTagSlides(bundle);
  return (
    <ProductShell title={title} lede={lede}>
      <div className="tags-feature">
        <CoverCarousel
          label="Exern tag photos"
          slides={
            slides.length
              ? slides
              : [
                  {
                    src: "/images/tags/tags-1.jpg",
                    webp: "/images/tags/tags-1.webp",
                    alt: "Four Exern tags on a table for a call, Instagram, TikTok and Wi-Fi",
                  },
                ]
          }
        />
        <NoteCard
          text={t(
            bundle,
            "products.tags.note.body",
            "The symbols, colours and shapes of your Exern tags can all be customised to fit your brand or style.",
          )}
          button={t(bundle, "products.tags.note.cta", "Enquire About Custom Tags")}
          interest="Custom tags"
        />
      </div>
    </ProductShell>
  );
}
