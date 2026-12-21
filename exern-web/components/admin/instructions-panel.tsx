"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AdminCmsData } from "@/lib/cms/admin-bundle";
import type { InstructionMediaRow, InstructionSetRow, InstructionStepRow } from "@/lib/cms/types";
import { mediaPublicUrl } from "@/lib/supabase/env";
import { adminForm, adminJson } from "@/components/admin/admin-api";

function thumb(path: string | null | undefined) {
  return path ? mediaPublicUrl(path) : "";
}

async function posterFromVideo(file: File) {
  return new Promise<Blob | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;
    const fail = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.onerror = fail;
    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.2, video.duration || 0);
      } catch {
        fail();
      }
    };
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          resolve(blob);
        },
        "image/jpeg",
        0.9,
      );
    };
  });
}

export function InstructionsPanel({
  data,
  setData,
  onSaved,
}: {
  data: AdminCmsData;
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: () => void;
}) {
  const [editId, setEditId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const sets = [...data.instructionSets].sort((a, b) => a.sort_order - b.sort_order);

  async function moveSet(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= sets.length) return;
    const order = sets.map((item) => item.id);
    const [id] = order.splice(index, 1);
    order.splice(next, 0, id);
    await adminJson("/api/admin/instructions", { method: "PATCH", json: { action: "reorder", order } });
    setData((prev) => ({
      ...prev,
      instructionSets: order.map((itemId, sort_order) => ({
        ...prev.instructionSets.find((item) => item.id === itemId)!,
        sort_order,
      })),
    }));
    onSaved();
  }

  if (editId) {
    const current = data.instructionSets.find((item) => item.id === editId);
    if (!current) return <p>That set is gone.</p>;
    return (
      <SetEditor
        setRow={current}
        media={data.instructionMedia.filter((item) => item.set_id === editId).sort((a, b) => a.sort_order - b.sort_order)}
        steps={data.instructionSteps.filter((item) => item.set_id === editId).sort((a, b) => a.sort_order - b.sort_order)}
        setData={setData}
        onSaved={onSaved}
        onBack={() => setEditId(null)}
      />
    );
  }

  return (
    <div className="admin-stack">
      <section className="card admin-panel">
        <h2>Instructions (See It in Action)</h2>
        <p className="admin-muted">Each set is a title, media, and a list of steps. Published sets appear in the See It in Action tab.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            void adminJson<{ set: InstructionSetRow }>("/api/admin/instructions", { method: "POST" }).then((result) => {
              setData((prev) => ({ ...prev, instructionSets: [...prev.instructionSets, result.set] }));
              setEditId(result.set.id);
              onSaved();
            })
          }
        >
          Add instruction set
        </button>
        {status ? <p>{status}</p> : null}
      </section>
      {sets.map((set, index) => (
        <article key={set.id} className="card admin-panel">
          <h3>{set.title || "Untitled set"}</h3>
          <p className="admin-muted">
            {set.is_published ? "Published" : "Hidden"} · {set.list_style} ·{" "}
            {data.instructionMedia.filter((item) => item.set_id === set.id).length} media ·{" "}
            {data.instructionSteps.filter((item) => item.set_id === set.id).length} steps
          </p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={() => setEditId(set.id)}>
              Edit
            </button>
            <button type="button" className="btn btn-line btn-small" disabled={index === 0} onClick={() => void moveSet(index, -1)}>
              Move up
            </button>
            <button
              type="button"
              className="btn btn-line btn-small"
              disabled={index === sets.length - 1}
              onClick={() => void moveSet(index, 1)}
            >
              Move down
            </button>
            <button
              type="button"
              className="btn btn-line btn-small"
              onClick={() =>
                void adminJson<{ set: InstructionSetRow }>("/api/admin/instructions", {
                  method: "PATCH",
                  json: { set: { id: set.id, is_published: !set.is_published } },
                }).then((result) => {
                  setData((prev) => ({
                    ...prev,
                    instructionSets: prev.instructionSets.map((item) => (item.id === set.id ? result.set : item)),
                  }));
                  onSaved();
                })
              }
            >
              {set.is_published ? "Hide" : "Show"}
            </button>
            <button
              type="button"
              className="btn btn-line btn-small"
              onClick={() => {
                if (
                  !window.confirm(
                    `Delete whole set “${set.title || "Untitled set"}”? Its media and steps will be removed.`,
                  )
                ) {
                  return;
                }
                void adminJson("/api/admin/instructions", { method: "DELETE", json: { id: set.id } }).then(() => {
                  setData((prev) => ({
                    ...prev,
                    instructionSets: prev.instructionSets.filter((item) => item.id !== set.id),
                    instructionMedia: prev.instructionMedia.filter((item) => item.set_id !== set.id),
                    instructionSteps: prev.instructionSteps.filter((item) => item.set_id !== set.id),
                  }));
                  setStatus("Set deleted.");
                  onSaved();
                });
              }}
            >
              Delete whole set
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

function SetEditor({
  setRow,
  media,
  steps,
  setData,
  onSaved,
  onBack,
}: {
  setRow: InstructionSetRow;
  media: InstructionMediaRow[];
  steps: InstructionStepRow[];
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: () => void;
  onBack: () => void;
}) {
  const [title, setTitle] = useState(setRow.title);
  const [subtitle, setSubtitle] = useState(setRow.subtitle);
  const [listStyle, setListStyle] = useState(setRow.list_style);
  const [published, setPublished] = useState(setRow.is_published);
  const [draftSteps, setDraftSteps] = useState(steps.map((item) => item.text));
  const [paste, setPaste] = useState("");
  const [link, setLink] = useState("");
  const [progress, setProgress] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [dirty, setDirty] = useState(false);
  const fileImage = useRef<HTMLInputElement>(null);
  const fileVideo = useRef<HTMLInputElement>(null);

  const snapshot = useMemo(
    () => JSON.stringify({ title: setRow.title, subtitle: setRow.subtitle, list_style: setRow.list_style, is_published: setRow.is_published, steps: steps.map((item) => item.text) }),
    [setRow, steps],
  );

  useEffect(() => {
    const next = JSON.stringify({ title, subtitle, list_style: listStyle, is_published: published, steps: draftSteps });
    setDirty(next !== snapshot);
  }, [title, subtitle, listStyle, published, draftSteps, snapshot]);

  useEffect(() => {
    if (!dirty) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  function replaceMedia(next: InstructionMediaRow, removeId?: string) {
    setData((prev) => {
      const without = prev.instructionMedia.filter((item) => item.id !== next.id && item.id !== removeId);
      return { ...prev, instructionMedia: [...without, next] };
    });
  }

  async function save() {
    setProgress("Saving…");
    try {
      const result = await adminJson<{ set: InstructionSetRow }>("/api/admin/instructions", {
        method: "PATCH",
        json: {
          set: { id: setRow.id, title, subtitle, list_style: listStyle, is_published: published },
        },
      });
      const stepsResult = await adminJson<{ steps: InstructionStepRow[] }>("/api/admin/instructions", {
        method: "PATCH",
        json: {
          action: "steps",
          set_id: setRow.id,
          steps: draftSteps.map((text) => ({ text })),
        },
      });
      setData((prev) => ({
        ...prev,
        instructionSets: prev.instructionSets.map((item) => (item.id === setRow.id ? result.set : item)),
        instructionSteps: [
          ...prev.instructionSteps.filter((item) => item.set_id !== setRow.id),
          ...stepsResult.steps,
        ],
      }));
      const stamp = new Date();
      const time = stamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setSavedAt(
        result.set.is_published ? `Saved and published at ${time}` : `Saved at ${time} (hidden on the site)`,
      );
      setDirty(false);
      onSaved();
    } catch (error) {
      setProgress(error instanceof Error ? error.message : "Could not save.");
      return;
    }
    setProgress("");
  }

  async function addImage(file: File) {
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", "instruction_image");
    form.set("set_id", setRow.id);
    form.set("folder", "instructions");
    setProgress("Uploading image…");
    try {
      const result = await adminForm<{ media: InstructionMediaRow }>("/api/admin/upload", form, "POST", (percent) =>
        setProgress(`Uploading image… ${percent}%`),
      );
      replaceMedia(result.media);
      onSaved();
      setProgress("Image added.");
    } catch (error) {
      setProgress(error instanceof Error ? error.message : "Upload failed.");
    }
  }

  async function addVideo(file: File) {
    if (file.size > 50 * 1024 * 1024) {
      setProgress("Video files must be MP4 or WebM and 50 MB or smaller.");
      return;
    }
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", "instruction_video");
    form.set("set_id", setRow.id);
    form.set("folder", "instructions");
    setProgress("Uploading video…");
    try {
      const result = await adminForm<{ media: InstructionMediaRow }>("/api/admin/upload", form, "POST", (percent) =>
        setProgress(`Uploading video… ${percent}%`),
      );
      replaceMedia(result.media);
      const blob = await posterFromVideo(file);
      if (blob) {
        const poster = new FormData();
        poster.set("file", new File([blob], "poster.jpg", { type: "image/jpeg" }));
        poster.set("purpose", "instruction_poster");
        poster.set("media_id", result.media.id);
        poster.set("folder", "instructions");
        const posted = await adminForm<{ media: InstructionMediaRow }>("/api/admin/upload", poster);
        replaceMedia(posted.media);
      }
      onSaved();
      setProgress("Video added. You can replace the thumbnail if you want.");
    } catch (error) {
      setProgress(error instanceof Error ? error.message : "Upload failed.");
    }
  }

  async function addLink() {
    try {
      const result = await adminJson<{ media: InstructionMediaRow }>("/api/admin/instructions/media", {
        method: "POST",
        json: { set_id: setRow.id, video_url: link },
      });
      replaceMedia(result.media);
      setLink("");
      onSaved();
      setProgress("Video link added.");
    } catch (error) {
      setProgress(error instanceof Error ? error.message : "Could not add that link.");
    }
  }

  async function moveMedia(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= media.length) return;
    const order = media.map((item) => item.id);
    const [id] = order.splice(index, 1);
    order.splice(next, 0, id);
    await adminJson("/api/admin/instructions/media", { method: "PATCH", json: { action: "reorder", order } });
    setData((prev) => ({
      ...prev,
      instructionMedia: prev.instructionMedia.map((item) => {
        const at = order.indexOf(item.id);
        return at < 0 ? item : { ...item, sort_order: at };
      }),
    }));
    onSaved();
  }

  return (
    <div className="admin-stack">
      <div className="admin-actions">
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) return;
            onBack();
          }}
        >
          Back to list
        </button>
      </div>
      <section className="card admin-panel">
        <h2>Set details</h2>
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="field">
          <span>Subtitle (optional)</span>
          <input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} />
        </label>
        <label className="field">
          <span>List style</span>
          <select value={listStyle} onChange={(event) => setListStyle(event.target.value as "numbered" | "bullets")}>
            <option value="numbered">Numbered</option>
            <option value="bullets">Bullets</option>
          </select>
        </label>
        <label className="field admin-inline-check">
          <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />
          <span>Published</span>
        </label>
      </section>

      <section className="card admin-panel">
        <h2>Media</h2>
        <p className="admin-muted">Images: JPG, PNG or WebP, max 10 MB. Videos: MP4 or WebM, max 50 MB (the storage limit). You can set a thumbnail for each video.</p>
        <div className="admin-actions">
          <button type="button" className="btn btn-line btn-small" onClick={() => fileImage.current?.click()}>
            Add image
          </button>
          <button type="button" className="btn btn-line btn-small" onClick={() => fileVideo.current?.click()}>
            Add video file
          </button>
        </div>
        <input
          ref={fileImage}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void addImage(file);
          }}
        />
        <input
          ref={fileVideo}
          className="sr-only"
          type="file"
          accept="video/mp4,video/webm"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void addVideo(file);
          }}
        />
        <label className="field">
          <span>Add video link (YouTube or Vimeo)</span>
          <input value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://" />
        </label>
        <button type="button" className="btn btn-line btn-small" onClick={() => void addLink()}>
          Add video link
        </button>
        {progress ? <p>{progress}</p> : null}
        {media.map((item, index) => (
          <article key={item.id} className="admin-row">
            {thumb(item.poster_path || (item.kind === "image" ? item.storage_path : null)) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="admin-thumb" src={thumb(item.poster_path || item.storage_path)} alt="" />
            ) : (
              <p className="admin-muted">{item.kind === "video_link" ? item.video_url : item.kind}</p>
            )}
            <label className="field">
              <span>Alt text or caption</span>
              <input
                defaultValue={item.alt || item.caption}
                onBlur={(event) =>
                  void adminJson("/api/admin/instructions/media", {
                    method: "PATCH",
                    json: { media: { id: item.id, alt: event.target.value, caption: event.target.value } },
                  }).then(() => onSaved())
                }
              />
            </label>
            {item.kind !== "image" ? (
              <label className="field">
                <span>Video thumbnail</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    const form = new FormData();
                    form.set("file", file);
                    form.set("purpose", "instruction_poster");
                    form.set("media_id", item.id);
                    form.set("folder", "instructions");
                    void adminForm<{ media: InstructionMediaRow }>("/api/admin/upload", form).then((result) => {
                      replaceMedia(result.media);
                      onSaved();
                    });
                  }}
                />
              </label>
            ) : null}
            <div className="admin-actions">
              <button type="button" className="btn btn-line btn-small" disabled={index === 0} onClick={() => void moveMedia(index, -1)}>
                Move up
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={index === media.length - 1}
                onClick={() => void moveMedia(index, 1)}
              >
                Move down
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                onClick={() => {
                  if (!window.confirm("Remove this media item?")) return;
                  void adminJson("/api/admin/instructions/media", { method: "DELETE", json: { id: item.id } }).then(() => {
                    setData((prev) => ({
                      ...prev,
                      instructionMedia: prev.instructionMedia.filter((row) => row.id !== item.id),
                    }));
                    onSaved();
                  });
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="card admin-panel">
        <h2>Instructions</h2>
        {draftSteps.map((text, index) => (
          <div key={index} className="admin-row">
            <span className="admin-muted">{listStyle === "bullets" ? "•" : index + 1}.</span>
            <label className="field">
              <span className="sr-only">Step {index + 1}</span>
              <textarea
                rows={2}
                value={text}
                onChange={(event) =>
                  setDraftSteps((prev) => prev.map((item, at) => (at === index ? event.target.value : item)))
                }
              />
            </label>
            <div className="admin-actions">
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={index === 0}
                onClick={() =>
                  setDraftSteps((prev) => {
                    const next = [...prev];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    return next;
                  })
                }
              >
                Move up
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={index === draftSteps.length - 1}
                onClick={() =>
                  setDraftSteps((prev) => {
                    const next = [...prev];
                    [next[index + 1], next[index]] = [next[index], next[index + 1]];
                    return next;
                  })
                }
              >
                Move down
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                onClick={() => setDraftSteps((prev) => prev.filter((_, at) => at !== index))}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        <button type="button" className="btn btn-line btn-small" onClick={() => setDraftSteps((prev) => [...prev, ""])}>
          Add instruction
        </button>
        <label className="field">
          <span>Paste steps (one line each)</span>
          <textarea rows={4} value={paste} onChange={(event) => setPaste(event.target.value)} />
        </label>
        <button
          type="button"
          className="btn btn-line btn-small"
          onClick={() => {
            const lines = paste
              .split(/\n+/)
              .map((line) => line.replace(/^\s*(?:\d+[.)]\s*|[-*]\s*)/, "").trim())
              .filter(Boolean);
            if (!lines.length) return;
            setDraftSteps((prev) => [...prev, ...lines]);
            setPaste("");
          }}
        >
          Add pasted steps
        </button>
        <button
          type="button"
          className="btn btn-line btn-small"
          onClick={() => {
            if (!window.confirm("Delete all instructions in this set?")) return;
            setDraftSteps([]);
          }}
        >
          Delete all instructions in this set
        </button>
      </section>

      <div className="admin-actions">
        <button type="button" className="btn btn-primary" onClick={() => void save()}>
          Save
        </button>
        {savedAt ? (
          <p>
            {savedAt}{" "}
            <a href="/#content" target="_blank" rel="noreferrer">
              View on site
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
