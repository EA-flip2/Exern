import { cacheTag, revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { defaultCmsBundle } from "@/lib/cms/defaults";
import type {
  CmsBundle,
  EventImageRow,
  EventRow,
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
import { getSupabaseAnonKey, getSupabaseUrl, mediaPublicUrl, supabaseConfigured } from "@/lib/supabase/env";

export const CMS_TAG = "cms";

export async function getCmsBundle(): Promise<CmsBundle> {
  "use cache";
  cacheTag(CMS_TAG);
  // Public pages read this bundle. Admin writes call revalidateCms() with the same tag.

  if (!supabaseConfigured()) return defaultCmsBundle();
  try {
    const supabase = createSupabaseClient(getSupabaseUrl(), getSupabaseAnonKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [
      textRes,
      imagesRes,
      slidesRes,
      eventsRes,
      eventImagesRes,
      faqsRes,
      socialRes,
      partnersRes,
      setsRes,
      mediaRes,
      stepsRes,
      galleryRes,
    ] = await Promise.all([
      supabase.from("site_text").select("*"),
      supabase.from("site_images").select("*").order("sort_order"),
      supabase.from("slides").select("*").order("sort_order"),
      supabase.from("events").select("*").order("sort_order"),
      supabase.from("event_images").select("*").order("sort_order"),
      supabase.from("faqs").select("*").order("sort_order"),
      supabase.from("social_links").select("*").order("sort_order"),
      supabase.from("partners").select("*").order("sort_order"),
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
      console.error("CMS fetch error", {
        text: textRes.error,
        images: imagesRes.error,
        slides: slidesRes.error,
        events: eventsRes.error,
        instructions: setsRes.error || mediaRes.error || stepsRes.error,
      });
      return defaultCmsBundle();
    }

    const textRows = (textRes.data ?? []) as SiteTextRow[];
    const text: Record<string, string> = {};
    for (const row of textRows) text[row.key] = row.value;

    return {
      text,
      textRows,
      images: (imagesRes.data ?? []) as SiteImageRow[],
      slides: (slidesRes.data ?? []) as SlideRow[],
      events: ((eventsRes.data ?? []) as EventRow[]).filter((item) => item.is_published),
      eventImages: (eventImagesRes.data ?? []) as EventImageRow[],
      faqs: ((faqsRes.data ?? []) as FaqRow[]).filter((item) => item.is_published),
      social: ((socialRes.data ?? []) as SocialRow[]).filter(
        (item) => item.is_visible && item.url.startsWith("http"),
      ),
      partners: ((partnersRes.data ?? []) as PartnerRow[]).filter((item) => item.is_visible),
      instructionSets: setsRes.error
        ? defaultCmsBundle().instructionSets
        : ((setsRes.data ?? []) as InstructionSetRow[]).filter((item) => item.is_published),
      instructionMedia: setsRes.error
        ? defaultCmsBundle().instructionMedia
        : mediaRes.error
          ? []
          : ((mediaRes.data ?? []) as InstructionMediaRow[]),
      instructionSteps: setsRes.error
        ? defaultCmsBundle().instructionSteps
        : stepsRes.error
          ? []
          : ((stepsRes.data ?? []) as InstructionStepRow[]),
      galleryItems: galleryRes.error
        ? defaultCmsBundle().galleryItems
        : ((galleryRes.data ?? []) as GalleryItemRow[]).filter((item) => item.is_visible),
    };
  } catch (error) {
    console.error("CMS unreachable", error);
    return defaultCmsBundle();
  }
}

/** Drop the public cache as soon as an admin save lands. */
export function revalidateCms() {
  revalidateTag(CMS_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/products/cards");
  revalidatePath("/products/tags");
  revalidatePath("/profile");
  revalidatePath("/faqs");
}

/** Return JSON after a successful write, or a visible error if cache busting fails. */
export function jsonAfterCmsWrite(body: Record<string, unknown>) {
  try {
    revalidateCms();
    return NextResponse.json(body);
  } catch {
    return NextResponse.json(
      { error: "Saved, but the live site could not be refreshed. Try Save again." },
      { status: 500 },
    );
  }
}

export async function bumpInstructionSet(
  supabase: {
    from: (table: string) => {
      update: (values: Record<string, unknown>) => {
        eq: (column: string, value: string) => PromiseLike<unknown>;
      };
    };
  },
  id: string | null | undefined,
) {
  if (!id) return;
  await supabase.from("instruction_sets").update({ updated_at: new Date().toISOString() }).eq("id", id);
}

export function t(bundle: CmsBundle, key: string, fallback = "") {
  return bundle.text[key] ?? fallback;
}

export function imageFor(
  bundle: CmsBundle,
  slotKey: string,
  device: "desktop" | "mobile" | "shared" = "shared",
) {
  const exact = bundle.images.find(
    (item) => item.slot_key === slotKey && item.device === device,
  );
  if (exact) return exact;
  if (device === "mobile") {
    return bundle.images.find(
      (item) => item.slot_key === slotKey && item.device === "desktop",
    );
  }
  return bundle.images.find((item) => item.slot_key === slotKey);
}

export function imagesFor(bundle: CmsBundle, slotKey: string) {
  return bundle.images
    .filter((item) => item.slot_key === slotKey)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function srcOf(path: string | null | undefined, version?: string | null) {
  return mediaPublicUrl(path, version);
}

export function pictureSources(bundle: CmsBundle, slotKey: string) {
  const desktop = imageFor(bundle, slotKey, "desktop");
  const mobile = imageFor(bundle, slotKey, "mobile") ?? desktop;
  return {
    desktop: desktop ? srcOf(desktop.storage_path, desktop.updated_at) : "",
    mobile: mobile ? srcOf(mobile.storage_path, mobile.updated_at) : "",
    alt: desktop?.alt || mobile?.alt || "",
  };
}
