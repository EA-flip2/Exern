import type {
  EventImageRow,
  EventRow,
  FaqRow,
  PartnerRow,
  SiteImageRow,
  SiteTextRow,
  SlideRow,
  SocialRow,
} from "@/lib/cms/types";
import { createClient } from "@/lib/supabase/server";

export type AdminCmsData = {
  textRows: SiteTextRow[];
  images: SiteImageRow[];
  slides: SlideRow[];
  events: EventRow[];
  eventImages: EventImageRow[];
  faqs: FaqRow[];
  social: SocialRow[];
  partners: PartnerRow[];
};

export async function fetchAdminCmsData(): Promise<AdminCmsData | null> {
  const supabase = await createClient();
  const [
    textRes,
    imagesRes,
    slidesRes,
    eventsRes,
    eventImagesRes,
    faqsRes,
    socialRes,
    partnersRes,
  ] = await Promise.all([
    supabase.from("site_text").select("*").order("key"),
    supabase.from("site_images").select("*").order("sort_order"),
    supabase.from("slides").select("*").order("sort_order"),
    supabase.from("events").select("*").order("sort_order"),
    supabase.from("event_images").select("*").order("sort_order"),
    supabase.from("faqs").select("*").order("sort_order"),
    supabase.from("social_links").select("*").order("sort_order"),
    supabase.from("partners").select("*").order("sort_order"),
  ]);

  if (
    textRes.error ||
    imagesRes.error ||
    slidesRes.error ||
    eventsRes.error ||
    eventImagesRes.error ||
    faqsRes.error ||
    socialRes.error ||
    partnersRes.error
  ) {
    console.error("Admin CMS fetch error");
    return null;
  }

  return {
    textRows: (textRes.data ?? []) as SiteTextRow[],
    images: (imagesRes.data ?? []) as SiteImageRow[],
    slides: (slidesRes.data ?? []) as SlideRow[],
    events: (eventsRes.data ?? []) as EventRow[],
    eventImages: (eventImagesRes.data ?? []) as EventImageRow[],
    faqs: (faqsRes.data ?? []) as FaqRow[],
    social: (socialRes.data ?? []) as SocialRow[],
    partners: (partnersRes.data ?? []) as PartnerRow[],
  };
}