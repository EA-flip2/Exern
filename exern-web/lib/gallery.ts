import type { CmsBundle, GalleryDevice, GalleryItemRow } from "@/lib/cms/types";
import { mediaPublicUrl } from "@/lib/supabase/env";

export const GALLERY_MAX = 6;
export const GALLERY_CAPTION_MAX = 40;
export const GALLERY_RECOMMENDED_WIDTH = 1050;
export const GALLERY_RECOMMENDED_HEIGHT = 1350;
export const GALLERY_BREAKPOINT = "(max-width: 768px)";

export type GalleryFit = "fill" | "whole";

export type PublicGalleryItem = {
  id: string;
  src: string;
  srcFull: string;
  alt: string;
  caption: string;
};

export function galleryThumbPath(storagePath: string) {
  if (!storagePath || storagePath.includes("-1280.")) return storagePath;
  return storagePath.replace(/(\.[a-z0-9]+)$/i, "-1280$1");
}

export function galleryFilePaths(storagePath: string) {
  const thumb = galleryThumbPath(storagePath);
  return thumb === storagePath ? [storagePath] : [storagePath, thumb];
}

export function parseGalleryFit(value: string | undefined | null): GalleryFit {
  return value === "whole" ? "whole" : "fill";
}

export function mapGallery(bundle: CmsBundle) {
  const items = [...(bundle.galleryItems ?? [])]
    .filter((item) => item.is_visible && item.storage_path)
    .sort((a, b) => a.sort_order - b.sort_order);

  function forDevice(device: GalleryDevice): PublicGalleryItem[] {
    return items.filter((item) => item.device === device).map(toPublicItem);
  }

  return {
    title: bundle.text["gallery.title"] || "Gallery & Reviews",
    subtitle: bundle.text["gallery.subtitle"] ?? "Moments and kind words from our customers.",
    fit: parseGalleryFit(bundle.text["gallery.fit"]),
    desktop: forDevice("desktop"),
    mobile: forDevice("mobile"),
  };
}

function toPublicItem(item: GalleryItemRow): PublicGalleryItem {
  const version = item.updated_at ?? item.created_at;
  return {
    id: item.id,
    src: mediaPublicUrl(galleryThumbPath(item.storage_path), version),
    srcFull: mediaPublicUrl(item.storage_path, version),
    alt: item.alt,
    caption: item.caption,
  };
}
