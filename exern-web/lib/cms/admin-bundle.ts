import type {
  EventImageRow,
  EventRow,
  FaqQuestionRow,
  FaqRow,
  GalleryItemRow,
  InstructionMediaRow,
  InstructionSetRow,
  InstructionStepRow,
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
  questions: FaqQuestionRow[];
  instructionSets: InstructionSetRow[];
  instructionMedia: InstructionMediaRow[];
  instructionSteps: InstructionStepRow[];
  galleryItems: GalleryItemRow[];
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
    questionsRes,
    setsRes,
    mediaRes,
    stepsRes,
    galleryRes,
  ] = await Promise.all([
    supabase.from("site_text").select("*").order("key"),
    supabase.from("site_images").select("*").order("sort_order"),
    supabase.from("slides").select("*").order("sort_order"),
    supabase.from("events").select("*").order("sort_order"),
    supabase.from("event_images").select("*").order("sort_order"),
    supabase.from("faqs").select("*").order("sort_order"),
    supabase.from("social_links").select("*").order("sort_order"),
    supabase.from("partners").select("*").order("sort_order"),
    supabase
      .from("faq_questions")
      .select(
        "id, public_token, question, name, contact, contact_type, consent, status, answer, answered_at, created_at",
      )
      .order("created_at", { ascending: false }),
    supabase.from("instruction_sets").select("*").order("sort_order"),
    supabase.from("instruction_media").select("*").order("sort_order"),
    supabase.from("instruction_steps").select("*").order("sort_order"),
    supabase.from("gallery_items").select("*").order("sort_order"),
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
    questions: questionsRes.error ? [] : ((questionsRes.data ?? []) as FaqQuestionRow[]),
    instructionSets: setsRes.error ? [] : ((setsRes.data ?? []) as InstructionSetRow[]),
    instructionMedia: mediaRes.error ? [] : ((mediaRes.data ?? []) as InstructionMediaRow[]),
    instructionSteps: stepsRes.error ? [] : ((stepsRes.data ?? []) as InstructionStepRow[]),
    galleryItems: galleryRes.error ? [] : ((galleryRes.data ?? []) as GalleryItemRow[]),
  };
}