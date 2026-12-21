import type { Metadata } from "next";
import { ProductShell } from "@/components/product-shell";
import { CoverCarousel } from "@/components/tag-carousel";
import { NoteCard } from "@/components/tag-note";
import { getCmsBundle, t } from "@/lib/cms/content";
import { mapCardSlides } from "@/lib/cms/map";

export const metadata: Metadata = {
  title: "ExernCards",
  description: "Smart NFC cards that share who you are with one tap.",
};

export default async function CardsPage() {
  const bundle = await getCmsBundle();
  const title = t(bundle, "products.cards.page_title", "ExernCards");
  const lede = t(
    bundle,
    "products.cards.description",
    "Smart NFC cards that share who you are with one tap.",
  );
  return (
    <ProductShell title={title} lede={lede}>
      <div className="tags-feature">
        <CoverCarousel label="Exern card photos" slides={mapCardSlides(bundle)} />
        <NoteCard
          text={t(
            bundle,
            "products.cards.note.body",
            "Want something unique? You can request custom Exern cards with your own design, colours and finish.",
          )}
          button={t(bundle, "products.cards.note.cta", "Enquire About Custom Cards")}
          interest="Custom cards"
        />
      </div>
    </ProductShell>
  );
}
