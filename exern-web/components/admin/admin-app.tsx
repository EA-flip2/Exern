"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AdminCmsData } from "@/lib/cms/admin-bundle";
import { AdminPanels, type AdminTab } from "@/components/admin/admin-panels";
import {
  AdminFeedbackProvider,
  RecentActivity,
  useAdminFeedback,
  type AdminSavedEvent,
} from "@/components/admin/admin-feedback";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "hero", label: "Hero" },
  { id: "products", label: "Products" },
  { id: "why", label: "Why Exern" },
  { id: "events", label: "Events" },
  { id: "gallery", label: "Gallery & Reviews" },
  { id: "footer", label: "Footer and Contact" },
  { id: "questions", label: "Questions" },
  { id: "instructions", label: "Instructions (See It in Action)" },
  { id: "branding", label: "Branding" },
  { id: "text", label: "Site Text" },
];

const IDLE_MS = 30 * 60 * 1000;

function useWideAdmin() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(min-width: 1024px)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

export function AdminApp({
  initial,
  userEmail,
}: {
  initial: AdminCmsData;
  userEmail: string;
}) {
  const router = useRouter();
  const onAfterSave = useCallback(() => {
    router.refresh();
  }, [router]);

  return (
    <AdminFeedbackProvider onAfterSave={onAfterSave}>
      <AdminShell initial={initial} userEmail={userEmail} />
    </AdminFeedbackProvider>
  );
}

function AdminShell({
  initial,
  userEmail,
}: {
  initial: AdminCmsData;
  userEmail: string;
}) {
  const router = useRouter();
  const wide = useWideAdmin();
  const feedback = useAdminFeedback();
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<AdminTab>("hero");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewKey, setPreviewKey] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setData(initial);
  }, [initial]);

  const onSaved = useCallback(
    (event?: AdminSavedEvent) => {
      setPreviewKey((value) => value + 1);
      void feedback.saved(event ?? { label: "Changes saved", viewHref: "/" });
    },
    [feedback],
  );

  const signOut = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  }, [router]);

  useEffect(() => {
    let timer = window.setTimeout(() => {
      void signOut();
    }, IDLE_MS);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void signOut();
      }, IDLE_MS);
    };
    const events = ["mousedown", "keydown", "touchstart", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    reset();
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [signOut]);

  const newQuestions = data.questions.filter((item) => item.status === "new").length;

  const deviceNote =
    device === "desktop"
      ? "Editing images for: Desktop website (screens wider than 768px)"
      : "Editing images for: Mobile website (screens 768px wide or narrower)";

  async function changeTab(next: AdminTab) {
    if (next === tab) {
      setMenuOpen(false);
      return;
    }
    const ok = await feedback.askLeave();
    if (!ok) return;
    setTab(next);
    setMenuOpen(false);
  }

  const preview = (
    <div
      className={
        device === "mobile"
          ? "admin-preview-frame admin-preview-frame--phone"
          : "admin-preview-frame admin-preview-frame--desktop"
      }
    >
      <iframe key={previewKey} title="Site preview" src={`/?preview=${previewKey}`} className="admin-preview-iframe" />
    </div>
  );

  const nav = (
    <>
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={tab === item.id ? "page" : undefined}
          onClick={() => void changeTab(item.id)}
        >
          {item.id === "questions" ? `Questions (${newQuestions})` : item.label}
        </button>
      ))}
      <button type="button" onClick={() => setPreviewOpen((open) => !open)}>
        {previewOpen ? "Hide preview" : "Preview"}
      </button>
    </>
  );

  return (
    <div className="admin-layout">
      <header className="admin-top">
        <div className="admin-top-row">
          <button
            type="button"
            className="btn btn-line admin-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="admin-sections"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <h1 className="admin-title">Exern Admin</h1>
          <div className="admin-top-actions">
            <a className="btn btn-line" href="/" target="_blank" rel="noreferrer">
              Open site
            </a>
            <a className="btn btn-line" href="/admin/help">
              Help
            </a>
            <button type="button" className="btn btn-line" onClick={() => void signOut()}>
              Log out
            </button>
          </div>
        </div>
        <div className="admin-device">
          <div className="admin-device-toggle" role="group" aria-label="Website version to edit">
            {(["desktop", "mobile"] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="tab"
                aria-pressed={device === id}
                data-active={device === id ? "true" : "false"}
                onClick={() => setDevice(id)}
              >
                {id === "desktop" ? "Desktop" : "Mobile"}
              </button>
            ))}
          </div>
          <p className="admin-device-note">{deviceNote}</p>
          <p className="sr-only">Signed in as {userEmail}</p>
        </div>
      </header>

      <label className="admin-section-select field">
        <span>Section</span>
        <select
          value={tab}
          onChange={(event) => void changeTab(event.target.value as AdminTab)}
        >
          {TABS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.id === "questions" ? `Questions (${newQuestions})` : item.label}
            </option>
          ))}
        </select>
      </label>

      <div
        className={menuOpen ? "admin-side-backdrop is-open" : "admin-side-backdrop"}
        onClick={() => setMenuOpen(false)}
      />
      <nav
        id="admin-sections"
        className={menuOpen ? "admin-side is-open" : "admin-side"}
        aria-label="Admin sections"
      >
        {nav}
        <RecentActivity items={feedback.activity} />
      </nav>

      <div className={previewOpen && wide ? "admin-body is-preview" : "admin-body"}>
        <section className="admin-editor" aria-label="Editor">
          <div className="admin-activity-mobile">
            <RecentActivity items={feedback.activity} />
          </div>
          <AdminPanels tab={tab} device={device} data={data} setData={setData} onSaved={onSaved} />
          {!wide ? (
            <button type="button" className="btn btn-primary admin-preview-launch" onClick={() => setPreviewOpen(true)}>
              Preview
            </button>
          ) : null}
        </section>

        {wide && previewOpen ? (
          <aside className="admin-preview" aria-label="Live preview">
            <button type="button" className="btn btn-line" onClick={() => setPreviewOpen(false)}>
              Close preview
            </button>
            {preview}
          </aside>
        ) : null}
      </div>

      {!wide && previewOpen ? (
        <div className="admin-preview-screen" role="dialog" aria-label="Live preview">
          <button type="button" className="btn btn-line" onClick={() => setPreviewOpen(false)}>
            Back
          </button>
          {preview}
        </div>
      ) : null}
    </div>
  );
}
