"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { AuthModal } from "@/components/profile/auth-modal";
import { CardView } from "@/components/profile/card-view";
import { StepContent } from "@/components/profile/step-content";
import { StepDesign } from "@/components/profile/step-design";
import { emptyDraft } from "@/lib/cards/defaults";
import { clearDraft, loadDraft, publishCard, saveDraft } from "@/lib/cards";
import { validateContentFields } from "@/lib/cards/schema";
import { slugifyName } from "@/lib/cards/slug";
import type { DraftState } from "@/lib/cards/types";

const QrCanvas = dynamic(
  () => import("@/components/profile/qr-canvas").then((mod) => ({ default: mod.QrCanvas })),
  { ssr: false, loading: () => <p className="note">Preparing QR preview...</p> },
);

const STEPS = [
  { n: 1 as const, label: "1 Add content" },
  { n: 2 as const, label: "2 Customise design" },
  { n: 3 as const, label: "3 Create" },
];

const SAMPLE_QR = "https://exerngroup.com/c/your-name";

export function ProfileApp() {
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState<"preview" | "qr">("preview");
  const [sheet, setSheet] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [savedAt, setSavedAt] = useState(false);
  const [focusName, setFocusName] = useState(0);

  const persist = useCallback((next: DraftState) => {
    setDraft(next);
    saveDraft(next);
    setSavedAt(true);
  }, []);

  useEffect(() => {
    setDraft(loadDraft() ?? emptyDraft());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!savedAt) return;
    const timer = window.setTimeout(() => setSavedAt(false), 1800);
    return () => window.clearTimeout(timer);
  }, [savedAt]);

  function goStep(next: 1 | 2 | 3) {
    if (!draft || next > draft.maxStep) return;
    persist({ ...draft, step: next });
  }

  function nextStep() {
    if (!draft) return;
    if (draft.step === 1) {
      const nextErrors = validateContentFields(draft.content);
      setErrors(nextErrors);
      if (nextErrors.fullName) {
        setFocusName((n) => n + 1);
        setMessage("Please enter your full name.");
        return;
      }
      setMessage("");
      persist({ ...draft, step: 2, maxStep: Math.max(draft.maxStep, 2) as 1 | 2 | 3 });
      return;
    }
    if (draft.step === 2) {
      persist({ ...draft, step: 3, maxStep: 3 });
      return;
    }
    void createCard();
  }

  async function createCard() {
    if (!draft) return;
    const nextErrors = validateContentFields(draft.content);
    setErrors(nextErrors);
    if (nextErrors.fullName) {
      persist({ ...draft, step: 1 });
      setFocusName((n) => n + 1);
      setMessage("Please enter your full name.");
      return;
    }
    setMessage("");
    await publishCard(draft);
    setAuthOpen(true);
  }

  function startOver() {
    const ok = window.confirm("Start over and clear this card from this device? This cannot be undone.");
    if (!ok) return;
    clearDraft();
    setErrors({});
    setMessage("");
    setAuthOpen(false);
    persist(emptyDraft());
  }

  if (!ready || !draft) {
    return (
      <main id="main" className="builder">
        <p className="note">Loading your card builder...</p>
      </main>
    );
  }

  const sampleSlug = slugifyName(draft.content.fullName) || "your-name";

  const phone = (
    <div className="builder-phone">
      <div className="tablist builder-preview-tabs" role="tablist">
        <button type="button" className="tab" role="tab" aria-selected={preview === "preview"} onClick={() => setPreview("preview")}>
          Preview
        </button>
        <button type="button" className="tab" role="tab" aria-selected={preview === "qr"} onClick={() => setPreview("qr")}>
          QR code
        </button>
      </div>
      <div className="builder-device">
        {preview === "preview" ? (
          <CardView content={draft.content} design={draft.design} compact />
        ) : (
          <>
            <QrCanvas value={SAMPLE_QR} design={draft.design} className="builder-qr" />
            <p className="note builder-qr-note">
              Sample QR for exerngroup.com/c/{sampleSlug}. Your real link and QR code are created when you publish.
            </p>
          </>
        )}
      </div>
    </div>
  );

  return (
    <main id="main" className="builder">
      <div className="builder-layout">
        <div className="builder-form">
          <div className="builder-form-body">
            <div className="builder-toolbar">
              {savedAt ? (
                <p className="note" role="status">
                  Draft saved on this device
                </p>
              ) : (
                <p className="note">Saved on this device only</p>
              )}
              <button type="button" className="btn btn-line btn-small" onClick={startOver}>
                Start over
              </button>
            </div>
            {draft.step === 1 ? (
              <>
                <p className="kicker">Exern Group</p>
                <h1>Create your Exern digital card</h1>
                <p className="lede-dark">
                  Fill in your details. The phone preview updates as you type. Your card stays on this device until you
                  publish it.
                </p>
                <StepContent
                  content={draft.content}
                  errors={errors}
                  focusName={focusName}
                  onChange={(content) => persist({ ...draft, content })}
                />
              </>
            ) : null}
            {draft.step === 2 ? (
              <>
                <p className="kicker">Look and feel</p>
                <h1>Customise design</h1>
                <p className="lede-dark">Choose colours, card style and QR styling. Everything updates in the preview.</p>
                <StepDesign design={draft.design} onChange={(design) => persist({ ...draft, design })} />
              </>
            ) : null}
            {draft.step === 3 ? (
              <>
                <p className="kicker">Almost there</p>
                <h1>Create your card</h1>
                <p className="lede-dark">
                  Tap Create my card to sign in and publish. Until accounts open, everything you entered stays on this
                  device.
                </p>
                {message ? <p className="form-error">{message}</p> : null}
              </>
            ) : null}
            {message && draft.step !== 3 ? <p className="form-error">{message}</p> : null}
          </div>
          <div className="builder-stepbar">
            <button
              type="button"
              className="btn btn-line"
              disabled={draft.step === 1}
              onClick={() => persist({ ...draft, step: (draft.step - 1) as 1 | 2 | 3 })}
            >
              Back
            </button>
            <ol className="builder-steps">
              {STEPS.map((step) => (
                <li key={step.n}>
                  <button
                    type="button"
                    className="builder-step"
                    disabled={step.n > draft.maxStep}
                    aria-current={draft.step === step.n ? "step" : undefined}
                    onClick={() => goStep(step.n)}
                  >
                    {step.label}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="btn btn-primary" onClick={nextStep}>
              {draft.step === 3 ? "Create my card" : "Next"}
            </button>
          </div>
        </div>
        <aside className="builder-preview">{phone}</aside>
      </div>
      <button type="button" className="btn btn-primary builder-float-preview" onClick={() => setSheet(true)}>
        Preview
      </button>
      {sheet ? (
        <div className="builder-sheet" role="dialog" aria-label="Card preview">
          <div className="builder-sheet-panel">
            <button type="button" className="btn btn-line btn-small" onClick={() => setSheet(false)}>
              Close
            </button>
            {phone}
          </div>
        </div>
      ) : null}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </main>
  );
}
