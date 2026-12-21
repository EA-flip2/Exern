import { Events } from "@/components/events";
import { Hero } from "@/components/hero";
import { SiteFooter } from "@/components/site-footer";
import { HomeTabs } from "@/components/home-tabs";
import { getCmsBundle, t } from "@/lib/cms/content";
import {
  mapEvents,
  mapHero,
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
          steps={[
            t(bundle, "action.step1", "1. Tap your card on a phone"),
            t(bundle, "action.step2", "2. Your profile opens instantly"),
            t(bundle, "action.step3", "3. Save or connect with one touch"),
          ]}
          videoNote={t(
            bundle,
            "action.video_note",
            "Video coming soon. Add the file at public/videos/how-to.mp4, then set videoReady to true in lib/site.ts.",
          )}
        />
        <Events
          items={mapEvents(bundle)}
          title={copy.eventsTitle}
          subtitle={copy.eventsSubtitle}
          viewLabel={copy.eventsView}
        />
      </main>
      <SiteFooter />
    </>
  );
}
