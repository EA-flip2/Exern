"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { AdminCmsData } from "@/lib/cms/admin-bundle";
import type { EventRow, SiteImageRow, SiteTextRow } from "@/lib/cms/types";
import { mediaPublicUrl } from "@/lib/supabase/env";
import { adminForm, adminJson } from "@/components/admin/admin-api";
import {
  BusyButton,
  StatusBadge,
  useAdminFeedback,
  type AdminSavedEvent,
  type ItemSaveState,
} from "@/components/admin/admin-feedback";
import { QuestionsPanel } from "@/components/admin/questions-panel";
import { InstructionsPanel } from "@/components/admin/instructions-panel";
import { GalleryPanel } from "@/components/admin/gallery-panel";

export type AdminTab =
  | "hero"
  | "products"
  | "why"
  | "events"
  | "gallery"
  | "footer"
  | "questions"
  | "instructions"
  | "branding"
  | "text";

type PanelProps = {
  tab: AdminTab;
  device: "desktop" | "mobile";
  data: AdminCmsData;
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
};

const SLIDE_ICONS = ["impression", "profile", "cost", "network"] as const;

const RECOMMENDED: Record<string, string> = {
  "hero.background": "1600 × 900 or wider. Do not upscale a small file.",
  "why.slide.1": "1600 × 900",
  "why.slide.2": "1600 × 900",
  "why.slide.3": "1600 × 900",
  "why.slide.4": "1600 × 900",
  "products.cards.tile": "1200 × 900",
  "products.tags.tile": "1200 × 900",
  "products.cards.gold": "1200 × 750",
  "products.cards.navy": "1200 × 750",
  "products.cards.silver": "1200 × 750",
  "products.tags.carousel": "1200 × 900",
  "branding.logo": "800 × 160",
  "branding.favicon": "32 × 32 ICO or PNG",
};

const DEFAULT_PATH: Record<string, string> = {
  "hero.background:desktop": "hero/desktop-hero-wide.webp",
  "hero.background:mobile": "hero/mobile-hero-portrait.webp",
  "products.cards.tile:shared": "products/shared-card-pocket.jpg",
  "products.tags.tile:desktop": "products/desktop-tags.jpg",
  "products.tags.tile:mobile": "products/mobile-tags-mobile.jpg",
  "products.cards.gold:shared": "products/shared-card-gold-flat.jpg",
  "products.cards.navy:shared": "products/shared-card-navy.jpg",
  "products.cards.silver:shared": "products/shared-card-silver.jpg",
  "products.tags.carousel:shared:0": "tags/shared-tags-1.jpg",
  "products.tags.carousel:shared:1": "tags/shared-tags-2.jpg",
  "products.tags.carousel:shared:2": "tags/shared-tags-3.jpg",
  "why.slide.1:desktop": "why/desktop-slide-1.webp",
  "why.slide.1:mobile": "why/mobile-slide-1.webp",
  "why.slide.2:desktop": "why/desktop-slide-2.webp",
  "why.slide.2:mobile": "why/mobile-slide-2.webp",
  "why.slide.3:desktop": "why/desktop-slide-3.webp",
  "why.slide.3:mobile": "why/mobile-slide-3.webp",
  "why.slide.4:desktop": "why/desktop-slide-4.webp",
  "why.slide.4:mobile": "why/mobile-slide-4.webp",
  "branding.logo:shared": "branding/shared-logo.png",
  "branding.favicon:shared": "branding/shared-favicon.ico",
  "partners.print-planet:shared": "partners/shared-print-planet.png",
};

function rowsByGroup(rows: SiteTextRow[], groups: string[]) {
  const set = new Set(groups);
  return rows.filter((row) => set.has(row.group_key));
}

function slotImages(images: SiteImageRow[], slotKey: string, device: "desktop" | "mobile") {
  const all = images.filter((item) => item.slot_key === slotKey).sort((a, b) => a.sort_order - b.sort_order);
  const shared = all.filter((item) => item.device === "shared");
  if (shared.length) {
    return { shared: true as const, items: shared };
  }
  const items = all.filter((item) => item.device === device);
  return { shared: false as const, items };
}

function TextBlock({
  title,
  rows,
  setData,
  onSaved,
}: {
  title: string;
  rows: SiteTextRow[];
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
}) {
  const { setDirty, clearDirty, failed } = useAdminFeedback();
  const [draft, setDraft] = useState(() => Object.fromEntries(rows.map((row) => [row.key, row.value])));
  const [itemState, setItemState] = useState<ItemSaveState>("saved");
  const [saving, setSaving] = useState(false);
  const dirty = rows.some((row) => (draft[row.key] ?? "") !== row.value);
  const persistRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    setItemState(dirty ? "unsaved" : "saved");
  }, [dirty]);

  useEffect(() => {
    if (!dirty) {
      clearDirty(title);
      return;
    }
    setDirty({
      id: title,
      save: () => void persistRef.current(),
      discard: () => setDraft(Object.fromEntries(rows.map((row) => [row.key, row.value]))),
    });
  }, [clearDirty, dirty, rows, setDirty, title]);

  async function persist() {
    setSaving(true);
    setItemState("saving");
    try {
      const updates = rows.map((row) => ({ key: row.key, value: draft[row.key] ?? "" }));
      await adminJson("/api/admin/text", { method: "PATCH", json: { updates } });
      const nextValues = Object.fromEntries(updates.map((item) => [item.key, item.value]));
      setData((prev) => ({
        ...prev,
        textRows: prev.textRows.map((row) =>
          row.key in nextValues ? { ...row, value: nextValues[row.key] } : row,
        ),
      }));
      setItemState("saved");
      clearDirty(title);
      onSaved({ label: `${title} saved`, viewHref: "/" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Check the text and click Save text again.");
    } finally {
      setSaving(false);
    }
  }
  persistRef.current = persist;

  async function save(event: FormEvent) {
    event.preventDefault();
    await persist();
  }

  if (!rows.length) return null;

  return (
    <form className="card admin-panel" onSubmit={save}>
      <div className="admin-panel-head">
        <h2>{title}</h2>
        <StatusBadge state={itemState} />
      </div>
      <div className="admin-fields">
        {rows.map((row) => (
          <label key={row.key} className="field">
            <span>{row.label}</span>
            {row.kind === "longtext" ? (
              <textarea
                rows={4}
                value={draft[row.key] ?? ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, [row.key]: e.target.value }))}
              />
            ) : (
              <input
                type={row.kind === "url" ? "url" : "text"}
                value={draft[row.key] ?? ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, [row.key]: e.target.value }))}
              />
            )}
          </label>
        ))}
      </div>
      <BusyButton type="submit" className="btn btn-primary btn-small" busy={saving} busyLabel="Saving...">
        Save text
      </BusyButton>
    </form>
  );
}

function ImageSlotBlock({
  title,
  slotKey,
  groupKey,
  device,
  images,
  setData,
  onSaved,
  multi = false,
}: {
  title: string;
  slotKey: string;
  groupKey: string;
  device: "desktop" | "mobile";
  images: SiteImageRow[];
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
  multi?: boolean;
}) {
  const { failed, confirm } = useAdminFeedback();
  const slot = slotImages(images, slotKey, device);
  const deviceLabel = slot.shared ? "" : device === "desktop" ? " (Desktop)" : " (Mobile)";
  const [itemState, setItemState] = useState<ItemSaveState>("saved");
  const [busy, setBusy] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);

  async function upload(file: File, existing?: SiteImageRow, sortOrder = 0) {
    setBusy(true);
    setItemState("saving");
    setUploadName(file.name);
    setUploadPercent(0);
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", "site_image");
    form.set("slot_key", slotKey);
    form.set("group_key", groupKey);
    form.set("device", existing?.device ?? (slot.shared ? "shared" : device));
    form.set("folder", groupKey);
    form.set("sort_order", String(existing?.sort_order ?? sortOrder));
    if (existing) form.set("image_id", existing.id);
    if (existing?.alt) form.set("alt", existing.alt);

    try {
      const result = await adminForm<{ image: SiteImageRow; warning?: string }>(
        "/api/admin/upload",
        form,
        "POST",
        (percent) => setUploadPercent(percent),
      );
      setData((prev) => {
        const rest = prev.images.filter((item) => item.id !== result.image.id);
        return { ...prev, images: [...rest, result.image] };
      });
      setItemState("saved");
      setUploadPercent(100);
      onSaved({ label: `${title}${deviceLabel} saved`, viewHref: "/" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Choose a JPG, PNG or WebP under 10MB and try Replace again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetImage(image: SiteImageRow) {
    const ok = await confirm(
      "Reset this image?",
      `Reset “${title}${deviceLabel}” to the default file? The current upload will be replaced.`,
      "Reset",
    );
    if (!ok) return;
    const key = `${image.slot_key}:${image.device}${image.slot_key.endsWith("carousel") ? `:${image.sort_order}` : ""}`;
    const storage_path = DEFAULT_PATH[key];
    if (!storage_path) {
      setItemState("failed");
      failed("No default file is stored for this slot.", "Upload a new image instead.");
      return;
    }
    setBusy(true);
    setItemState("saving");
    try {
      const result = await adminJson<{ image: SiteImageRow }>("/api/admin/images", {
        method: "PATCH",
        json: { image: { id: image.id, storage_path } },
      });
      setData((prev) => ({
        ...prev,
        images: prev.images.map((item) => (item.id === result.image.id ? result.image : item)),
      }));
      setItemState("saved");
      onSaved({ label: `${title}${deviceLabel} reset to default`, viewHref: "/" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Reset again, or upload a new file.");
    } finally {
      setBusy(false);
    }
  }

  async function moveImage(image: SiteImageRow, direction: -1 | 1) {
    const ordered = [...slot.items].sort((a, b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex((item) => item.id === image.id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= ordered.length) return;
    const swap = [...ordered];
    const [row] = swap.splice(index, 1);
    swap.splice(next, 0, row);
    setBusy(true);
    setItemState("saving");
    try {
      await adminJson("/api/admin/images", {
        method: "PATCH",
        json: { action: "reorder", order: swap.map((item) => item.id) },
      });
      setData((prev) => ({
        ...prev,
        images: prev.images.map((item) => {
          const at = swap.findIndex((row) => row.id === item.id);
          return at < 0 ? item : { ...item, sort_order: at };
        }),
      }));
      setItemState("saved");
      onSaved({ label: `${title} order saved`, viewHref: "/" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Move up or Move down again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAlt(image: SiteImageRow, alt: string) {
    setItemState("saving");
    try {
      const result = await adminJson<{ image: SiteImageRow }>("/api/admin/images", {
        method: "PATCH",
        json: { image: { id: image.id, alt } },
      });
      setData((prev) => ({
        ...prev,
        images: prev.images.map((item) => (item.id === result.image.id ? result.image : item)),
      }));
      setItemState("saved");
      onSaved({ label: `${title} alt text saved`, viewHref: "/" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Edit the alt text and click outside the box to save again.");
    }
  }

  async function removeImage(image: SiteImageRow) {
    const ok = await confirm(
      "Remove this image?",
      `Remove this image from “${title}”? It will leave the live carousel.`,
      "Remove",
    );
    if (!ok) return;
    setBusy(true);
    setItemState("saving");
    try {
      await adminJson("/api/admin/images", { method: "DELETE", json: { id: image.id } });
      setData((prev) => ({
        ...prev,
        images: prev.images.filter((item) => item.id !== image.id),
      }));
      setItemState("saved");
      onSaved({
        label: `${title} image removed`,
        viewHref: "/",
        undo: async () => {
          failed("This image cannot be restored automatically. Please upload it again.");
        },
      });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Remove again.");
    } finally {
      setBusy(false);
    }
  }

  const visible = multi ? slot.items : slot.items.slice(0, 1);

  return (
    <section className="card admin-panel">
      <div className="admin-panel-head">
        <h2>{title}</h2>
        <StatusBadge state={itemState} />
        {slot.shared ? <span className="admin-badge">Shared by desktop and mobile</span> : null}
      </div>
      {RECOMMENDED[slotKey] ? (
        <p className="admin-muted">Recommended size: {RECOMMENDED[slotKey]}</p>
      ) : null}
      {uploadPercent !== null ? (
        <div className="admin-progress">
          <p className="admin-muted">
            {busy ? `Uploading ${uploadName}… ${uploadPercent}%` : `${uploadName} uploaded.`}
          </p>
          <div className="admin-progress-bar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadPercent}>
            <span style={{ width: `${uploadPercent}%` }} />
          </div>
        </div>
      ) : null}
      {visible.map((image) => (
        <article key={image.id} className="admin-image-row">
          {image.storage_path ? (
            <img src={mediaPublicUrl(image.storage_path)} alt="" className="admin-thumb" />
          ) : (
            <p className="admin-media-label">No image yet</p>
          )}
          <div className="admin-image-meta">
            <label className="field">
              <span>Alt text</span>
              <input
                type="text"
                defaultValue={image.alt}
                onBlur={(e) => void saveAlt(image, e.target.value)}
              />
            </label>
            <div className="admin-actions">
              <label className={`btn btn-line btn-small${busy ? " is-disabled" : ""}`}>
                {image.storage_path ? "Replace again" : "Replace"}
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file, image);
                    e.target.value = "";
                  }}
                />
              </label>
              <BusyButton className="btn btn-line btn-small" busy={busy} busyLabel="Working..." onClick={() => void resetImage(image)}>
                Reset
              </BusyButton>
              {multi ? (
                <>
                  <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void moveImage(image, -1)}>
                    Move up
                  </BusyButton>
                  <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void moveImage(image, 1)}>
                    Move down
                  </BusyButton>
                  <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void removeImage(image)}>
                    Remove
                  </BusyButton>
                </>
              ) : null}
            </div>
          </div>
        </article>
      ))}
      {multi && slot.items.length === 0 ? (
        <label className="btn btn-line btn-small">
          Add image
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file, undefined, slot.items.length);
              e.target.value = "";
            }}
          />
        </label>
      ) : null}
      {!multi && visible.length === 0 ? (
        <label className="btn btn-primary btn-small">
          Upload image
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
      ) : null}
    </section>
  );
}

function WhyPanel({ data, device, setData, onSaved }: Omit<PanelProps, "tab">) {
  const { failed } = useAdminFeedback();
  const [slideState, setSlideState] = useState<ItemSaveState>("saved");

  async function saveSlide(slide: (typeof data.slides)[number], patch: Partial<(typeof data.slides)[number]>) {
    setSlideState("saving");
    try {
      await adminJson("/api/admin/slides", {
        method: "PATCH",
        json: { slide: { ...slide, ...patch, id: slide.id } },
      });
      setData((prev) => ({
        ...prev,
        slides: prev.slides.map((item) => (item.id === slide.id ? { ...item, ...patch } : item)),
      }));
      setSlideState("saved");
      onSaved({ label: `${slide.headline || "Why Exern slide"} saved`, viewHref: "/#content" });
    } catch (error) {
      setSlideState("failed");
      failed(error, "Edit the slide text and leave the field to save again.");
    }
  }

  return (
    <div className="admin-stack">
      <TextBlock
        title="Why Exern tab labels"
        rows={rowsByGroup(data.textRows, ["tabs"])}
        setData={setData}
        onSaved={onSaved}
      />
      {data.slides.map((slide, index) => (
        <section key={slide.id} className="card admin-panel">
          <div className="admin-panel-head">
            <h2>Slide {index + 1}</h2>
            <StatusBadge state={slideState} />
          </div>
          <div className="admin-fields">
            <label className="field">
              <span>Headline</span>
              <input
                type="text"
                defaultValue={slide.headline}
                onBlur={(e) => void saveSlide(slide, { headline: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Highlight</span>
              <input
                type="text"
                defaultValue={slide.highlight_text}
                onBlur={(e) => void saveSlide(slide, { highlight_text: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Body</span>
              <textarea
                rows={3}
                defaultValue={slide.body}
                onBlur={(e) => void saveSlide(slide, { body: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Icon</span>
              <select
                defaultValue={slide.icon}
                onChange={(e) => void saveSlide(slide, { icon: e.target.value })}
              >
                {SLIDE_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <ImageSlotBlock
            title={`Slide ${index + 1} background`}
            slotKey={`why.slide.${index + 1}`}
            groupKey="why"
            device={device}
            images={data.images}
            setData={setData}
            onSaved={onSaved}
          />
        </section>
      ))}
    </div>
  );
}

function EventsPanel({ data, setData, onSaved }: Omit<PanelProps, "tab" | "device">) {
  const { failed, confirm } = useAdminFeedback();
  const [itemState, setItemState] = useState<ItemSaveState>("saved");
  const [busy, setBusy] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState("");

  async function createEvent(event: FormEvent) {
    event.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    setItemState("saving");
    try {
      const result = await adminJson<{ event: EventRow }>("/api/admin/events", {
        method: "POST",
        json: { title: newTitle.trim() },
      });
      setData((prev) => ({ ...prev, events: [...prev.events, result.event] }));
      setNewTitle("");
      setItemState("saved");
      onSaved({ label: `Event “${result.event.title}” added`, viewHref: "/#content" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Type a title and click Add event again.");
    } finally {
      setBusy(false);
    }
  }

  async function patchEvent(event: EventRow, patch: Partial<EventRow>) {
    setItemState("saving");
    try {
      await adminJson("/api/admin/events", {
        method: "PATCH",
        json: { event: { id: event.id, ...patch } },
      });
      setData((prev) => ({
        ...prev,
        events: prev.events.map((item) => (item.id === event.id ? { ...item, ...patch } : item)),
      }));
      setItemState("saved");
      onSaved({ label: `Event “${patch.title ?? event.title}” saved`, viewHref: "/#content" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Edit the field and click outside it to save again.");
    }
  }

  async function togglePublish(event: EventRow) {
    const next = !event.is_published;
    setBusy(true);
    setItemState("saving");
    try {
      await adminJson("/api/admin/events", {
        method: "PATCH",
        json: { action: "publish", id: event.id, is_published: next },
      });
      setData((prev) => ({
        ...prev,
        events: prev.events.map((item) =>
          item.id === event.id ? { ...item, is_published: next } : item,
        ),
      }));
      setItemState("saved");
      onSaved({
        label: next ? `Event “${event.title}” published` : `Event “${event.title}” hidden`,
        viewHref: "/#content",
        undo: async () => {
          await adminJson("/api/admin/events", {
            method: "PATCH",
            json: { action: "publish", id: event.id, is_published: event.is_published },
          });
          setData((prev) => ({
            ...prev,
            events: prev.events.map((item) =>
              item.id === event.id ? { ...item, is_published: event.is_published } : item,
            ),
          }));
        },
      });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Publish or Unpublish again.");
    } finally {
      setBusy(false);
    }
  }

  async function moveEvents(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= data.events.length) return;
    const order = data.events.map((item) => item.id);
    const [id] = order.splice(index, 1);
    order.splice(next, 0, id);
    setBusy(true);
    setItemState("saving");
    try {
      await adminJson("/api/admin/events", { method: "PATCH", json: { action: "reorder", order } });
      setData((prev) => ({
        ...prev,
        events: order.map((eventId, sort_order) => {
          const item = prev.events.find((row) => row.id === eventId)!;
          return { ...item, sort_order };
        }),
      }));
      setItemState("saved");
      onSaved({ label: "Event order saved", viewHref: "/#content" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Move up or Move down again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEvent(event: EventRow) {
    const ok = await confirm(
      `Delete “${event.title}”?`,
      `This removes the event, its cover and gallery from the live site.`,
      "Delete event",
    );
    if (!ok) return;
    setBusy(true);
    setItemState("saving");
    try {
      await adminJson("/api/admin/events", { method: "DELETE", json: { id: event.id } });
      setData((prev) => ({
        ...prev,
        events: prev.events.filter((item) => item.id !== event.id),
        eventImages: prev.eventImages.filter((item) => item.event_id !== event.id),
      }));
      setItemState("saved");
      onSaved({
        label: `Event “${event.title}” deleted`,
        viewHref: "/#content",
        undo: async () => {
          const result = await adminJson<{ event: EventRow }>("/api/admin/events", {
            method: "POST",
            json: {
              title: event.title,
              date_label: event.date_label,
              location: event.location,
              summary: event.summary,
              description: event.description,
              details: event.details,
            },
          });
          setData((prev) => ({ ...prev, events: [...prev.events, result.event] }));
        },
      });
    } catch (error) {
      setItemState("failed");
      failed(error, "Try Delete again.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadCover(eventId: string, file: File) {
    setBusy(true);
    setItemState("saving");
    setUploadName(file.name);
    setUploadPercent(0);
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", "event_cover");
    form.set("event_id", eventId);
    form.set("folder", "events");
    try {
      const result = await adminForm<{ event: EventRow }>(
        "/api/admin/upload",
        form,
        "POST",
        (percent) => setUploadPercent(percent),
      );
      setData((prev) => ({
        ...prev,
        events: prev.events.map((item) => (item.id === eventId ? result.event : item)),
      }));
      setItemState("saved");
      setUploadPercent(100);
      onSaved({ label: "Event cover saved", viewHref: "/#content" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Choose a JPG, PNG or WebP under 10MB and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadGallery(eventId: string, file: File) {
    setBusy(true);
    setItemState("saving");
    setUploadName(file.name);
    setUploadPercent(0);
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", "event_image");
    form.set("event_id", eventId);
    form.set("folder", "events");
    try {
      const result = await adminForm<{ event_image: (typeof data.eventImages)[number] }>(
        "/api/admin/upload",
        form,
        "POST",
        (percent) => setUploadPercent(percent),
      );
      setData((prev) => ({ ...prev, eventImages: [...prev.eventImages, result.event_image] }));
      setItemState("saved");
      setUploadPercent(100);
      onSaved({ label: "Event gallery image added", viewHref: "/#content" });
    } catch (error) {
      setItemState("failed");
      failed(error, "Choose a JPG, PNG or WebP under 10MB and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-stack">
      <TextBlock
        title="Events section"
        rows={rowsByGroup(data.textRows, ["events"])}
        setData={setData}
        onSaved={onSaved}
      />
      <form className="card admin-panel" onSubmit={createEvent}>
        <h2>New event</h2>
        <label className="field">
          <span>Title</span>
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        </label>
        <BusyButton type="submit" className="btn btn-primary btn-small" busy={busy} busyLabel="Adding...">
          Add event
        </BusyButton>
      </form>
      {uploadPercent !== null ? (
        <div className="admin-progress">
          <p className="admin-muted">
            {busy ? `Uploading ${uploadName}… ${uploadPercent}%` : `${uploadName} uploaded.`}
          </p>
          <div className="admin-progress-bar">
            <span style={{ width: `${uploadPercent}%` }} />
          </div>
        </div>
      ) : null}
      {data.events.map((event, eventIndex) => {
        const gallery = data.eventImages
          .filter((item) => item.event_id === event.id)
          .sort((a, b) => a.sort_order - b.sort_order);
        return (
          <section key={event.id} className="card admin-panel">
            <div className="admin-panel-head">
              <h2>{event.title}</h2>
              <StatusBadge state={itemState} />
              <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void togglePublish(event)}>
                {event.is_published ? "Unpublish" : "Publish"}
              </BusyButton>
            </div>
            <div className="admin-fields">
              <label className="field">
                <span>Title</span>
                <input
                  type="text"
                  defaultValue={event.title}
                  onBlur={(e) => void patchEvent(event, { title: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Date</span>
                <input
                  type="text"
                  defaultValue={event.date_label}
                  onBlur={(e) => void patchEvent(event, { date_label: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Location</span>
                <input
                  type="text"
                  defaultValue={event.location}
                  onBlur={(e) => void patchEvent(event, { location: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Card summary</span>
                <textarea
                  rows={2}
                  defaultValue={event.summary}
                  onBlur={(e) => void patchEvent(event, { summary: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  rows={3}
                  defaultValue={event.description}
                  onBlur={(e) => void patchEvent(event, { description: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Details</span>
                <textarea
                  rows={3}
                  defaultValue={event.details}
                  onBlur={(e) => void patchEvent(event, { details: e.target.value })}
                />
              </label>
            </div>
            <div className="admin-image-row">
              {event.cover_path ? (
                <img src={mediaPublicUrl(event.cover_path)} alt="" className="admin-thumb" />
              ) : (
                <p className="admin-media-label">No cover yet</p>
              )}
              <div className="admin-image-meta">
                <label className="btn btn-line btn-small">
                  {event.cover_path ? "Replace cover" : "Upload cover"}
                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void uploadCover(event.id, file);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="admin-gallery">
              <h3>Gallery</h3>
              <div className="admin-gallery-grid">
                {gallery.map((image) => (
                  <figure key={image.id}>
                    <img src={mediaPublicUrl(image.storage_path)} alt="" className="admin-thumb" />
                    <button
                      type="button"
                      className="btn btn-line btn-small"
                      onClick={() =>
                        void adminJson("/api/admin/events", {
                          method: "PATCH",
                          json: { action: "delete_image", image_id: image.id },
                        }).then(() => {
                          setData((prev) => ({
                            ...prev,
                            eventImages: prev.eventImages.filter((item) => item.id !== image.id),
                          }));
                          onSaved();
                        })
                      }
                    >
                      Remove
                    </button>
                  </figure>
                ))}
              </div>
              <label className="btn btn-line btn-small">
                Add gallery image
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadGallery(event.id, file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="admin-actions">
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={eventIndex === 0}
                onClick={() => void moveEvents(eventIndex, -1)}
              >
                Move up
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={eventIndex === data.events.length - 1}
                onClick={() => void moveEvents(eventIndex, 1)}
              >
                Move down
              </button>
              <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void removeEvent(event)}>
                Delete
              </BusyButton>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function FooterPanel({ data, setData, onSaved }: Omit<PanelProps, "tab" | "device">) {
  const { failed, confirm } = useAdminFeedback();
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [partnerName, setPartnerName] = useState("");

  async function moveRows(
    url: string,
    ids: string[],
    index: number,
    direction: -1 | 1,
    apply: (order: string[]) => void,
    label: string,
  ) {
    const next = index + direction;
    if (next < 0 || next >= ids.length) return;
    const order = [...ids];
    const [id] = order.splice(index, 1);
    order.splice(next, 0, id);
    try {
      await adminJson(url, { method: "PATCH", json: { action: "reorder", order } });
      apply(order);
      onSaved({ label, viewHref: "/" });
    } catch (error) {
      failed(error, "Try Move up or Move down again.");
    }
  }

  return (
    <div className="admin-stack">
      <TextBlock
        title="Footer and contact"
        rows={rowsByGroup(data.textRows, ["footer", "contact", "action"])}
        setData={setData}
        onSaved={onSaved}
      />
      <section className="card admin-panel">
        <h2>Social links</h2>
        {data.social.map((link, linkIndex) => (
          <div key={link.id} className="admin-fields">
            <label className="field">
              <span>{link.platform}</span>
              <input
                type="url"
                defaultValue={link.url}
                onBlur={(e) =>
                  void adminJson("/api/admin/social", {
                    method: "PATCH",
                    json: { link: { id: link.id, url: e.target.value } },
                  }).then(() => onSaved())
                }
              />
            </label>
            <label className="field admin-inline-check">
              <input
                type="checkbox"
                defaultChecked={link.is_visible}
                onChange={(e) =>
                  void adminJson("/api/admin/social", {
                    method: "PATCH",
                    json: { link: { id: link.id, is_visible: e.target.checked } },
                  }).then(() => {
                    setData((prev) => ({
                      ...prev,
                      social: prev.social.map((item) =>
                        item.id === link.id ? { ...item, is_visible: e.target.checked } : item,
                      ),
                    }));
                    onSaved();
                  })
                }
              />
              <span>Visible on site</span>
            </label>
            <div className="admin-actions">
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={linkIndex === 0}
                onClick={() =>
                  void moveRows(
                    "/api/admin/social",
                    data.social.map((item) => item.id),
                    linkIndex,
                    -1,
                    (order) =>
                      setData((prev) => ({
                        ...prev,
                        social: order.map((id, sort_order) => ({
                          ...prev.social.find((item) => item.id === id)!,
                          sort_order,
                        })),
                      })),
                    "Social link order saved",
                  )
                }
              >
                Move up
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={linkIndex === data.social.length - 1}
                onClick={() =>
                  void moveRows(
                    "/api/admin/social",
                    data.social.map((item) => item.id),
                    linkIndex,
                    1,
                    (order) =>
                      setData((prev) => ({
                        ...prev,
                        social: order.map((id, sort_order) => ({
                          ...prev.social.find((item) => item.id === id)!,
                          sort_order,
                        })),
                      })),
                    "Social link order saved",
                  )
                }
              >
                Move down
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="card admin-panel">
        <h2>FAQs</h2>
        {data.faqs.map((faq, faqIndex) => (
          <article key={faq.id} className="admin-faq">
            <label className="field">
              <span>Question</span>
              <input
                type="text"
                defaultValue={faq.question}
                onBlur={(e) =>
                  void adminJson("/api/admin/faqs", {
                    method: "PATCH",
                    json: { faq: { id: faq.id, question: e.target.value } },
                  })
                }
              />
            </label>
            <label className="field">
              <span>Answer</span>
              <textarea
                rows={3}
                defaultValue={faq.answer}
                onBlur={(e) =>
                  void adminJson("/api/admin/faqs", {
                    method: "PATCH",
                    json: { faq: { id: faq.id, answer: e.target.value } },
                  }).then(() => onSaved())
                }
              />
            </label>
            <label className="field admin-inline-check">
              <input
                type="checkbox"
                checked={Boolean(faq.show_in_footer)}
                onChange={(e) =>
                  void adminJson("/api/admin/faqs", {
                    method: "PATCH",
                    json: { faq: { id: faq.id, show_in_footer: e.target.checked } },
                  }).then(() => {
                    setData((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((item) =>
                        item.id === faq.id ? { ...item, show_in_footer: e.target.checked } : item,
                      ),
                    }));
                    onSaved();
                  })
                }
              />
              <span>Show in footer</span>
            </label>
            <div className="admin-inline-actions">
              <button
                type="button"
                className="btn btn-line btn-small"
                onClick={() =>
                  void adminJson("/api/admin/faqs", {
                    method: "PATCH",
                    json: { action: "publish", id: faq.id, is_published: !faq.is_published },
                  }).then(() => {
                    setData((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((item) =>
                        item.id === faq.id ? { ...item, is_published: !item.is_published } : item,
                      ),
                    }));
                    onSaved();
                  })
                }
              >
                {faq.is_published ? "Unpublish" : "Publish"}
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                onClick={() => {
                  void (async () => {
                    const ok = await confirm(
                      `Delete “${faq.question}”?`,
                      "This FAQ will leave the live site. You can Undo for a few seconds.",
                      "Delete FAQ",
                    );
                    if (!ok) return;
                    try {
                      await adminJson("/api/admin/faqs", { method: "DELETE", json: { id: faq.id } });
                      setData((prev) => ({ ...prev, faqs: prev.faqs.filter((item) => item.id !== faq.id) }));
                      onSaved({
                        label: `FAQ “${faq.question}” deleted`,
                        viewHref: "/faqs",
                        undo: async () => {
                          const result = await adminJson<{ faq: (typeof data.faqs)[number] }>("/api/admin/faqs", {
                            method: "POST",
                            json: { question: faq.question, answer: faq.answer },
                          });
                          setData((prev) => ({ ...prev, faqs: [...prev.faqs, result.faq] }));
                        },
                      });
                    } catch (error) {
                      failed(error, "Try Delete again.");
                    }
                  })();
                }}
              >
                Delete
              </button>
              <span>Order</span>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={faqIndex === 0}
                onClick={() =>
                  void moveRows(
                    "/api/admin/faqs",
                    data.faqs.map((item) => item.id),
                    faqIndex,
                    -1,
                    (order) =>
                      setData((prev) => ({
                        ...prev,
                        faqs: order.map((id, sort_order) => ({
                          ...prev.faqs.find((item) => item.id === id)!,
                          sort_order,
                        })),
                      })),
                    "FAQ order saved",
                  )
                }
              >
                Move up
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={faqIndex === data.faqs.length - 1}
                onClick={() =>
                  void moveRows(
                    "/api/admin/faqs",
                    data.faqs.map((item) => item.id),
                    faqIndex,
                    1,
                    (order) =>
                      setData((prev) => ({
                        ...prev,
                        faqs: order.map((id, sort_order) => ({
                          ...prev.faqs.find((item) => item.id === id)!,
                          sort_order,
                        })),
                      })),
                    "FAQ order saved",
                  )
                }
              >
                Move down
              </button>
            </div>
          </article>
        ))}
        <form
          className="admin-fields"
          onSubmit={(e) => {
            e.preventDefault();
            void adminJson<{ faq: (typeof data.faqs)[number] }>("/api/admin/faqs", {
              method: "POST",
              json: { question: faqQ, answer: faqA },
            }).then((result) => {
              setData((prev) => ({ ...prev, faqs: [...prev.faqs, result.faq] }));
              setFaqQ("");
              setFaqA("");
              onSaved();
            });
          }}
        >
          <label className="field">
            <span>New question</span>
            <input value={faqQ} onChange={(e) => setFaqQ(e.target.value)} />
          </label>
          <label className="field">
            <span>Answer</span>
            <textarea rows={2} value={faqA} onChange={(e) => setFaqA(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary btn-small">
            Add FAQ
          </button>
        </form>
      </section>
      <section className="card admin-panel">
        <h2>Partners</h2>
        {data.partners.map((partner) => (
          <article key={partner.id} className="admin-partner">
            <label className="field">
              <span>Name</span>
              <input
                type="text"
                defaultValue={partner.name}
                onBlur={(e) =>
                  void adminJson("/api/admin/partners", {
                    method: "PATCH",
                    json: { partner: { id: partner.id, name: e.target.value } },
                  })
                }
              />
            </label>
            <label className="field">
              <span>URL</span>
              <input
                type="url"
                defaultValue={partner.url}
                onBlur={(e) =>
                  void adminJson("/api/admin/partners", {
                    method: "PATCH",
                    json: { partner: { id: partner.id, url: e.target.value } },
                  }).then(() => onSaved())
                }
              />
            </label>
            <div className="admin-image-row">
              {partner.logo_path ? (
                <img src={mediaPublicUrl(partner.logo_path)} alt="" className="admin-thumb" />
              ) : (
                <p className="admin-media-label">No logo yet</p>
              )}
              <div className="admin-image-meta">
                <label className="btn btn-line btn-small">
                  Upload logo
                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const form = new FormData();
                      form.set("file", file);
                      form.set("purpose", "partner_logo");
                      form.set("partner_id", partner.id);
                      form.set("folder", "partners");
                      void adminForm<{ partner: (typeof data.partners)[number] }>("/api/admin/upload", form).then(
                        (result) => {
                          setData((prev) => ({
                            ...prev,
                            partners: prev.partners.map((item) =>
                              item.id === partner.id ? result.partner : item,
                            ),
                          }));
                          onSaved();
                        },
                      );
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-line btn-small"
              onClick={() => {
                void (async () => {
                  const ok = await confirm(
                    `Delete partner “${partner.name}”?`,
                    "The partner will leave the live footer. You can Undo for a few seconds.",
                    "Delete partner",
                  );
                  if (!ok) return;
                  try {
                    await adminJson("/api/admin/partners", { method: "DELETE", json: { id: partner.id } });
                    setData((prev) => ({
                      ...prev,
                      partners: prev.partners.filter((item) => item.id !== partner.id),
                    }));
                    onSaved({
                      label: `Partner “${partner.name}” deleted`,
                      viewHref: "/",
                      undo: async () => {
                        const result = await adminJson<{ partner: (typeof data.partners)[number] }>(
                          "/api/admin/partners",
                          { method: "POST", json: { name: partner.name } },
                        );
                        setData((prev) => ({ ...prev, partners: [...prev.partners, result.partner] }));
                      },
                    });
                  } catch (error) {
                    failed(error, "Try Delete partner again.");
                  }
                })();
              }}
            >
              Delete partner
            </button>
          </article>
        ))}
        <form
          className="admin-fields"
          onSubmit={(e) => {
            e.preventDefault();
            if (!partnerName.trim()) return;
            void adminJson<{ partner: (typeof data.partners)[number] }>("/api/admin/partners", {
              method: "POST",
              json: { name: partnerName },
            }).then((result) => {
              setData((prev) => ({ ...prev, partners: [...prev.partners, result.partner] }));
              setPartnerName("");
              onSaved();
            });
          }}
        >
          <label className="field">
            <span>New partner name</span>
            <input value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary btn-small">
            Add partner
          </button>
        </form>
      </section>
    </div>
  );
}

export function AdminPanels({ tab, device, data, setData, onSaved }: PanelProps) {
  const [query, setQuery] = useState("");
  const textRows = useMemo(() => {
    if (!query.trim()) return data.textRows;
    const q = query.toLowerCase();
    return data.textRows.filter(
      (row) =>
        row.key.toLowerCase().includes(q) ||
        row.label.toLowerCase().includes(q) ||
        row.value.toLowerCase().includes(q),
    );
  }, [data.textRows, query]);
  const grouped = useMemo(() => {
    const map = new Map<string, SiteTextRow[]>();
    for (const row of textRows) {
      const list = map.get(row.group_key) ?? [];
      list.push(row);
      map.set(row.group_key, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [textRows]);

  if (tab === "hero") {
    return (
      <div className="admin-stack">
        <TextBlock
          title="Hero copy"
          rows={rowsByGroup(data.textRows, ["hero", "header"])}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Hero background"
          slotKey="hero.background"
          groupKey="hero"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
      </div>
    );
  }

  if (tab === "products") {
    return (
      <div className="admin-stack">
        <TextBlock
          title="Products copy"
          rows={rowsByGroup(data.textRows, ["products", "tabs"])}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="ExernCards tile"
          slotKey="products.cards.tile"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Smart Tags tile"
          slotKey="products.tags.tile"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Card finishes"
          slotKey="products.cards.gold"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Navy card"
          slotKey="products.cards.navy"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Silver card"
          slotKey="products.cards.silver"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Tags carousel"
          slotKey="products.tags.carousel"
          groupKey="products"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
          multi
        />
      </div>
    );
  }

  if (tab === "why") {
    return <WhyPanel data={data} device={device} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "events") {
    return <EventsPanel data={data} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "gallery") {
    return <GalleryPanel data={data} device={device} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "footer") {
    return <FooterPanel data={data} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "questions") {
    return <QuestionsPanel data={data} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "instructions") {
    return <InstructionsPanel data={data} setData={setData} onSaved={onSaved} />;
  }

  if (tab === "branding") {
    return (
      <div className="admin-stack">
        <TextBlock
          title="Branding"
          rows={rowsByGroup(data.textRows, ["branding"])}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Site logo"
          slotKey="branding.logo"
          groupKey="branding"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
        <ImageSlotBlock
          title="Favicon"
          slotKey="branding.favicon"
          groupKey="branding"
          device={device}
          images={data.images}
          setData={setData}
          onSaved={onSaved}
        />
      </div>
    );
  }

  return (
    <div className="admin-stack">
      <section className="card admin-panel">
        <h2>All site text</h2>
        <label className="field">
          <span>Search</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by key or label" />
        </label>
      </section>
      {grouped.map(([group, rows]) => (
        <TextBlock key={group} title={group} rows={rows} setData={setData} onSaved={onSaved} />
      ))}
    </div>
  );
}