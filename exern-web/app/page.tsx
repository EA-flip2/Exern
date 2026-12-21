import { Events } from "@/components/events";
import { GallerySection } from "@/components/gallery/gallery-section";
import { Hero } from "@/components/hero";
import { SiteFooter } from "@/components/site-footer";
import { HomeTabs } from "@/components/home-tabs";
import { getCmsBundle } from "@/lib/cms/content";
import { mapGallery } from "@/lib/gallery";
import {
  mapEvents,
  mapHero,
  mapInstructionSets,
  mapProductEntries,
  mapSite,
  mapWhy,
} from "@/lib/cms/map";

export default async function HomePage() {
  const bundle = await getCmsBundle();
  const copy = mapSite(bundle);
  const hero = mapHero(bundle);

  return (
    <>
      <main id="main">
        <Hero
          desktop={hero.desktop || undefined}
          mobile={hero.mobile || undefined}
          alt={hero.alt || undefined}
          slogan={copy.tagline}
          highlight={copy.taglineHighlight}
          explore={copy.explore}
        />
        <HomeTabs
          labels={copy.tabs}
          products={mapProductEntries(bundle)}
          viewAll={copy.products.viewAll}
          why={mapWhy(bundle)}
          instructionSets={mapInstructionSets(bundle)}
        />
        <Events
          items={mapEvents(bundle)}
          title={copy.eventsTitle}
          subtitle={copy.eventsSubtitle}
          viewLabel={copy.eventsView}
        />
        <GallerySection gallery={mapGallery(bundle)} />
      </main>
      <SiteFooter />
    </>
  );
}
