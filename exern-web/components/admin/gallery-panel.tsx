"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { AdminCmsData } from "@/lib/cms/admin-bundle";
import type { GalleryDevice, GalleryItemRow, SiteTextRow } from "@/lib/cms/types";
import { mediaPublicUrl } from "@/lib/supabase/env";
import { adminForm, adminJson } from "@/components/admin/admin-api";
import {
  BusyButton,
  StatusBadge,
  useAdminFeedback,
  type AdminSavedEvent,
  type ItemSaveState,
} from "@/components/admin/admin-feedback";
import {
  GALLERY_CAPTION_MAX,
  GALLERY_MAX,
  parseGalleryFit,
  type GalleryFit,
} from "@/lib/gallery";

const ACCEPT = "image/jpeg,image/png,image/webp";

function deviceLabel(device: GalleryDevice) {
  return device === "desktop" ? "Desktop" : "Mobile";
}

function rowsByKeys(rows: SiteTextRow[], keys: string[]) {
  return keys.map((key) => rows.find((row) => row.key === key)).filter(Boolean) as SiteTextRow[];
}

export function GalleryPanel({
  data,
  device,
  setData,
  onSaved,
}: {
  data: AdminCmsData;
  device: GalleryDevice;
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
}) {
  const { failed, confirm } = useAdminFeedback();
  const items = useMemo(
    () =>
      data.galleryItems
        .filter((item) => item.device === device)
        .sort((a, b) => a.sort_order - b.sort_order),
    [data.galleryItems, device],
  );
  const used = items.length;
  const slots = Array.from({ length: GALLERY_MAX }, (_, index) => items.find((item) => item.sort_order === index) ?? null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ name: string; percent: number }[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingPurge = useRef<Record<string, number>>({});

  async function uploadFiles(files: File[], startSlot?: number) {
    const empty = slots.map((item, index) => (item ? -1 : index)).filter((index) => index >= 0);
    const targets = startSlot !== undefined ? [startSlot] : empty;
    const allowed = files.slice(0, startSlot !== undefined && slots[startSlot] ? 1 : targets.length);
    if (!allowed.length) {
      failed("You have reached the maximum of 6 images. Remove one to add another.");
      return;
    }
    setBusy(true);
    const nextProgress = allowed.map((file) => ({ name: file.name, percent: 0 }));
    setProgress(nextProgress);
    try {
      for (let i = 0; i < allowed.length; i++) {
        const file = allowed[i];
        const slot = targets[i];
        const existing = slots[slot];
        const form = new FormData();
        form.set("file", file);
        form.set("purpose", "gallery_image");
        form.set("device", device);
        form.set("sort_order", String(existing?.sort_order ?? slot));
        form.set("alt", existing?.alt ?? "");
        form.set("caption", existing?.caption ?? "");
        if (existing) form.set("item_id", existing.id);
        const result = await adminForm<{ item: GalleryItemRow; warning?: string }>(
          "/api/admin/upload",
          form,
          "POST",
          (percent) => {
            setProgress((prev) => prev.map((row, index) => (index === i ? { ...row, percent } : row)));
          },
        );
        setData((prev) => {
          const rest = prev.galleryItems.filter((item) => item.id !== result.item.id);
          return { ...prev, galleryItems: [...rest, result.item] };
        });
        setPreviewKey((value) => value + 1);
        onSaved({
          label: `Gallery image ${slot + 1} (${deviceLabel(device)}) saved`,
          viewHref: "/#gallery",
        });
        if (result.warning) failed(result.warning);
      }
    } catch (error) {
      failed(error, "Use JPG, PNG or WebP under 10MB and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveFields(item: GalleryItemRow, fields: { alt?: string; caption?: string }) {
    try {
      const result = await adminJson<{ item: GalleryItemRow }>("/api/admin/gallery", {
        method: "PATCH",
        json: { item: { id: item.id, ...fields } },
      });
      setData((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.map((row) => (row.id === result.item.id ? result.item : row)),
      }));
      onSaved({
        label: `Gallery image ${item.sort_order + 1} (${deviceLabel(device)}) saved`,
        viewHref: "/#gallery",
      });
    } catch (error) {
      failed(error, "Edit the field and click outside the box to save again.");
    }
  }

  async function toggleVisible(item: GalleryItemRow) {
    setBusy(true);
    try {
      const result = await adminJson<{ item: GalleryItemRow }>("/api/admin/gallery", {
        method: "PATCH",
        json: { item: { id: item.id, is_visible: !item.is_visible } },
      });
      setData((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.map((row) => (row.id === result.item.id ? result.item : row)),
      }));
      onSaved({
        label: `Gallery image ${item.sort_order + 1} (${deviceLabel(device)}) ${result.item.is_visible ? "shown" : "hidden"}`,
        viewHref: "/#gallery",
      });
    } catch (error) {
      failed(error, "Try Show or Hide again.");
    } finally {
      setBusy(false);
    }
  }

  async function moveItem(item: GalleryItemRow, direction: -1 | 1) {
    const ordered = slots.filter(Boolean) as GalleryItemRow[];
    const index = ordered.findIndex((row) => row.id === item.id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= ordered.length) return;
    const swap = [...ordered];
    const [row] = swap.splice(index, 1);
    swap.splice(next, 0, row);
    setBusy(true);
    try {
      await adminJson("/api/admin/gallery", {
        method: "PATCH",
        json: { action: "reorder", order: swap.map((entry) => entry.id) },
      });
      setData((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.map((entry) => {
          const at = swap.findIndex((row) => row.id === entry.id);
          return at < 0 ? entry : { ...entry, sort_order: at };
        }),
      }));
      onSaved({
        label: `Gallery image ${item.sort_order + 1} (${deviceLabel(device)}) moved`,
        viewHref: "/#gallery",
      });
    } catch (error) {
      failed(error, "Try Move earlier or Move later again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item: GalleryItemRow) {
    const ok = await confirm(
      "Remove this image?",
      `Remove gallery image ${item.sort_order + 1} (${deviceLabel(device)}) from the live website?`,
      "Remove",
    );
    if (!ok) return;
    setBusy(true);
    try {
      const result = await adminJson<{ item: GalleryItemRow; paths?: string[] }>("/api/admin/gallery", {
        method: "DELETE",
        json: { id: item.id },
      });
      setData((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.filter((row) => row.id !== item.id),
      }));
      const paths = result.paths ?? [];
      if (pendingPurge.current[item.id]) window.clearTimeout(pendingPurge.current[item.id]);
      pendingPurge.current[item.id] = window.setTimeout(() => {
        void adminJson("/api/admin/gallery", { method: "POST", json: { action: "purge", paths } });
        delete pendingPurge.current[item.id];
      }, 10000);
      onSaved({
        label: `Gallery image ${item.sort_order + 1} (${deviceLabel(device)}) removed`,
        viewHref: "/#gallery",
        undo: async () => {
          if (pendingPurge.current[item.id]) {
            window.clearTimeout(pendingPurge.current[item.id]);
            delete pendingPurge.current[item.id];
          }
          const restored = await adminJson<{ item: GalleryItemRow }>("/api/admin/gallery", {
            method: "POST",
            json: { action: "restore", item },
          });
          setData((prev) => ({
            ...prev,
            galleryItems: [...prev.galleryItems.filter((row) => row.id !== restored.item.id), restored.item],
          }));
        },
      });
    } catch (error) {
      failed(error, "Try Remove again.");
    } finally {
      setBusy(false);
    }
  }

  async function copySet(from: GalleryDevice, to: GalleryDevice) {
    const ok = await confirm(
      `Copy ${deviceLabel(from)} images to ${deviceLabel(to)}?`,
      `This replaces the current ${deviceLabel(to)} gallery. You can undo for about 10 seconds.`,
      "Copy",
    );
    if (!ok) return;
    const snapshot = data.galleryItems.filter((item) => item.device === to);
    setBusy(true);
    try {
      const result = await adminJson<{ items: GalleryItemRow[]; oldPaths?: string[] }>("/api/admin/gallery", {
        method: "POST",
        json: { action: "copy", from, to },
      });
      setData((prev) => ({
        ...prev,
        galleryItems: [...prev.galleryItems.filter((item) => item.device !== to), ...result.items],
      }));
      const copyKey = `copy-${to}`;
      if (pendingPurge.current[copyKey]) window.clearTimeout(pendingPurge.current[copyKey]);
      pendingPurge.current[copyKey] = window.setTimeout(() => {
        void adminJson("/api/admin/gallery", {
          method: "POST",
          json: { action: "purge", paths: result.oldPaths ?? [] },
        });
        delete pendingPurge.current[copyKey];
      }, 10000);
      onSaved({
        label: `${deviceLabel(from)} gallery copied to ${deviceLabel(to)}`,
        viewHref: "/#gallery",
        undo: async () => {
          if (pendingPurge.current[copyKey]) {
            window.clearTimeout(pendingPurge.current[copyKey]);
            delete pendingPurge.current[copyKey];
          }
          for (const item of result.items) {
            await adminJson("/api/admin/gallery", { method: "DELETE", json: { id: item.id, purge: true } });
          }
          for (const item of snapshot) {
            await adminJson("/api/admin/gallery", { method: "POST", json: { action: "restore", item } });
          }
          setData((prev) => ({
            ...prev,
            galleryItems: [...prev.galleryItems.filter((item) => item.device !== to), ...snapshot],
          }));
        },
      });
    } catch (error) {
      failed(error, "Try copying the set again.");
    } finally {
      setBusy(false);
    }
  }

  const full = used >= GALLERY_MAX;

  return (
    <div className="admin-stack">
      <section className="card admin-panel">
        <div className="admin-panel-head">
          <h2>Gallery & Reviews</h2>
          <StatusBadge state={busy ? "saving" : "saved"} />
        </div>
        <p className="admin-banner">
          {device === "desktop"
            ? "You are editing the DESKTOP gallery (screens wider than 768px). The mobile gallery is separate."
            : "You are editing the MOBILE gallery (screens 768px wide or narrower). The desktop gallery is separate."}
        </p>
        <p className="admin-muted">
          {used} of {GALLERY_MAX} images used for {deviceLabel(device)}. Recommended size for both versions: 1050 × 1350
          pixels (portrait). Landscape photos will be cropped unless “Show whole image” is chosen.
        </p>
        {progress.length ? (
          <div className="admin-progress-list">
            {progress.map((row) => (
              <div key={row.name} className="admin-progress">
                <p className="admin-muted">
                  Uploading {row.name}… {row.percent}%
                </p>
                <div className="admin-progress-bar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.percent}>
                  <span style={{ width: `${row.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {full ? (
          <p className="admin-banner">You have reached the maximum of 6 images. Remove one to add another.</p>
        ) : null}
        <div
          className={`admin-gallery-drop${dragOver ? " is-over" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            if (full) {
              failed("You have reached the maximum of 6 images. Remove one to add another.");
              return;
            }
            const files = [...event.dataTransfer.files];
            if (files.length) void uploadFiles(files);
          }}
        >
          <p>Drop JPG, PNG or WebP files here, or add them to an empty slot. Several files at once fill free slots.</p>
          <BusyButton
            className="btn btn-line btn-small"
            busy={busy}
            disabled={full}
            onClick={() => fileRef.current?.click()}
          >
            Add images
          </BusyButton>
          <input
            ref={fileRef}
            hidden
            type="file"
            accept={ACCEPT}
            multiple
            disabled={busy || full}
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              if (files.length) void uploadFiles(files);
            }}
          />
        </div>
        <div className="admin-gallery-slots">
          {slots.map((item, index) => (
            <GallerySlot
              key={item?.id ?? `empty-${index}`}
              index={index}
              item={item}
              busy={busy}
              full={full}
              onAdd={(files) => void uploadFiles(files, index)}
              onReplace={(file) => void uploadFiles([file], index)}
              onRemove={() => item && void removeItem(item)}
              onMove={(dir) => item && void moveItem(item, dir)}
              onToggle={() => item && void toggleVisible(item)}
              onSave={(fields) => item && void saveFields(item, fields)}
            />
          ))}
        </div>
        <div className="admin-actions">
          <BusyButton
            className="btn btn-line btn-small"
            busy={busy}
            onClick={() => void copySet("desktop", "mobile")}
          >
            Copy desktop images to mobile
          </BusyButton>
          <BusyButton
            className="btn btn-line btn-small"
            busy={busy}
            onClick={() => void copySet("mobile", "desktop")}
          >
            Copy mobile images to desktop
          </BusyButton>
          <button type="button" className="btn btn-line btn-small" onClick={() => setPreviewOpen((open) => !open)}>
            {previewOpen ? "Hide preview" : "Preview"}
          </button>
        </div>
      </section>
      <GalleryCopyBlock rows={rowsByKeys(data.textRows, ["gallery.title", "gallery.subtitle"])} setData={setData} onSaved={onSaved} />
      <GalleryFitBlock rows={data.textRows} setData={setData} onSaved={onSaved} />
      {previewOpen ? (
        <section className="card admin-panel">
          <h2>Live gallery preview</h2>
          <div
            className={
              device === "mobile"
                ? "admin-preview-frame admin-preview-frame--phone"
                : "admin-preview-frame admin-preview-frame--desktop"
            }
          >
            <iframe
              key={`${previewKey}-${device}`}
              title="Gallery preview"
              src={`/?preview=${previewKey}#gallery`}
              className="admin-preview-iframe"
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function GallerySlot({
  index,
  item,
  busy,
  full,
  onAdd,
  onReplace,
  onRemove,
  onMove,
  onToggle,
  onSave,
}: {
  index: number;
  item: GalleryItemRow | null;
  busy: boolean;
  full: boolean;
  onAdd: (files: File[]) => void;
  onReplace: (file: File) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onToggle: () => void;
  onSave: (fields: { alt?: string; caption?: string }) => void;
}) {
  if (!item) {
    return (
      <article className="admin-gallery-slot">
        <p className="admin-gallery-slot-num">Slot {index + 1}</p>
        <label className={`admin-gallery-add${full || busy ? " is-disabled" : ""}`}>
          Add image
          <input
            hidden
            type="file"
            accept={ACCEPT}
            multiple
            disabled={full || busy}
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              if (files.length) onAdd(files);
            }}
          />
        </label>
      </article>
    );
  }

  return (
    <article className="admin-gallery-slot">
      <p className="admin-gallery-slot-num">Slot {index + 1}</p>
      <img src={mediaPublicUrl(item.storage_path)} alt="" className="admin-gallery-thumb" />
      <label className="field">
        <span>Describe the image for people who cannot see it</span>
        <input
          type="text"
          defaultValue={item.alt}
          maxLength={160}
          onBlur={(event) => onSave({ alt: event.target.value })}
        />
      </label>
      <label className="field">
        <span>Label under the image, optional, keep it short</span>
        <input
          type="text"
          defaultValue={item.caption}
          maxLength={GALLERY_CAPTION_MAX}
          onBlur={(event) => onSave({ caption: event.target.value })}
        />
      </label>
      <div className="admin-actions">
        <label className={`btn btn-line btn-small${busy ? " is-disabled" : ""}`}>
          Replace
          <input
            hidden
            type="file"
            accept={ACCEPT}
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onReplace(file);
            }}
          />
        </label>
        <BusyButton className="btn btn-line btn-small" busy={busy} onClick={onRemove}>
          Remove
        </BusyButton>
        <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => onMove(-1)}>
          Move earlier
        </BusyButton>
        <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => onMove(1)}>
          Move later
        </BusyButton>
        <BusyButton className="btn btn-line btn-small" busy={busy} onClick={onToggle}>
          {item.is_visible ? "Hide" : "Show"}
        </BusyButton>
      </div>
    </article>
  );
}

function GalleryCopyBlock({
  rows,
  setData,
  onSaved,
}: {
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
      clearDirty("gallery-copy");
      return;
    }
    setDirty({
      id: "gallery-copy",
      save: () => void persistRef.current(),
      discard: () => setDraft(Object.fromEntries(rows.map((row) => [row.key, row.value]))),
    });
  }, [clearDirty, dirty, rows, setDirty]);

  async function persist() {
    setSaving(true);
    setItemState("saving");
    try {
      const updates = rows.map((row) => ({ key: row.key, value: draft[row.key] ?? "" }));
      await adminJson("/api/admin/text", { method: "PATCH", json: { updates } });
      const nextValues = Object.fromEntries(updates.map((item) => [item.key, item.value]));
      setData((prev) => ({
        ...prev,
        textRows: prev.textRows.map((row) => (row.key in nextValues ? { ...row, value: nextValues[row.key] } : row)),
      }));
      setItemState("saved");
      clearDirty("gallery-copy");
      onSaved({ label: "Gallery heading saved", viewHref: "/#gallery" });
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
        <h2>Section title</h2>
        <StatusBadge state={itemState} />
      </div>
      <div className="admin-fields">
        {rows.map((row) => (
          <label key={row.key} className="field">
            <span>{row.label}</span>
            <input
              type="text"
              value={draft[row.key] ?? ""}
              onChange={(event) => setDraft((prev) => ({ ...prev, [row.key]: event.target.value }))}
            />
          </label>
        ))}
      </div>
      <BusyButton type="submit" className="btn btn-primary btn-small" busy={saving} busyLabel="Saving...">
        Save text
      </BusyButton>
    </form>
  );
}

function GalleryFitBlock({
  rows,
  setData,
  onSaved,
}: {
  rows: SiteTextRow[];
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
}) {
  const { failed } = useAdminFeedback();
  const row = rows.find((item) => item.key === "gallery.fit");
  const [fit, setFit] = useState<GalleryFit>(parseGalleryFit(row?.value));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFit(parseGalleryFit(row?.value));
  }, [row?.value]);

  async function save(next: GalleryFit) {
    setFit(next);
    setSaving(true);
    try {
      await adminJson("/api/admin/text", { method: "PATCH", json: { updates: [{ key: "gallery.fit", value: next }] } });
      setData((prev) => ({
        ...prev,
        textRows: prev.textRows.map((item) => (item.key === "gallery.fit" ? { ...item, value: next } : item)),
      }));
      onSaved({ label: "Gallery image fit saved", viewHref: "/#gallery" });
    } catch (error) {
      failed(error, "Choose Fill or Show whole image again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card admin-panel">
      <div className="admin-panel-head">
        <h2>Image fit</h2>
        <StatusBadge state={saving ? "saving" : "saved"} />
      </div>
      <p className="admin-muted">
        Fill crops the photo to the portrait card. Show whole image keeps the full photo with a light letterbox.
      </p>
      <div className="admin-actions">
        <BusyButton
          className="btn btn-line btn-small"
          busy={saving}
          aria-pressed={fit === "fill"}
          onClick={() => void save("fill")}
        >
          Fill (crop)
        </BusyButton>
        <BusyButton
          className="btn btn-line btn-small"
          busy={saving}
          aria-pressed={fit === "whole"}
          onClick={() => void save("whole")}
        >
          Show whole image
        </BusyButton>
      </div>
    </section>
  );
}
