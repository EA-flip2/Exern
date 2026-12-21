"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import {
  AUTH_ENABLED,
  AUTH_UNAVAILABLE_MESSAGE,
  logIn,
  logInWithGoogle,
  requestPasswordReset,
  signUp,
} from "@/lib/auth";

export function AuthModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function resetMessages() {
    setError("");
    setNotice("");
  }

  function validate(): string {
    if (!contact.trim()) return "Enter your email or phone number.";
    if (contact.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim())) {
      return "That email does not look right. Check the spelling.";
    }
    if (!contact.includes("@")) {
      const digits = contact.replace(/\D/g, "");
      if (digits.length < 7) return "Enter a phone number with at least 7 digits, or use an email.";
    }
    if (password.length < 6) return "Use a password with at least 6 characters.";
    if (mode === "signup" && !consent) return "Please confirm you agree before creating an account.";
    return "";
  }

  async function finishUnavailable() {
    setNotice(AUTH_UNAVAILABLE_MESSAGE);
    setBusy(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    resetMessages();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    if (!AUTH_ENABLED) {
      await finishUnavailable();
      return;
    }
    const result =
      mode === "signup"
        ? await signUp({ contact: contact.trim(), password, consent })
        : await logIn({ contact: contact.trim(), password });
    if (!result.ok) setNotice(result.message);
    setBusy(false);
  }

  async function onGoogle() {
    resetMessages();
    setBusy(true);
    if (!AUTH_ENABLED) {
      await finishUnavailable();
      return;
    }
    const result = await logInWithGoogle();
    if (!result.ok) setNotice(result.message);
    setBusy(false);
  }

  async function onForgot() {
    resetMessages();
    if (!contact.trim()) {
      setError("Enter the email or phone number for this account first.");
      return;
    }
    setBusy(true);
    if (!AUTH_ENABLED) {
      await finishUnavailable();
      return;
    }
    const result = await requestPasswordReset(contact.trim());
    if (!result.ok) setNotice(result.message);
    setBusy(false);
  }

  return (
    <Dialog open={open} title="Sign in to publish your card" onClose={onClose}>
      <div className="builder-auth-wall">
        <p className="builder-lead">
          Create a free account to publish your card and get your link and QR code. Already have one? Log in to update
          your card.
        </p>
        <div className="builder-auth-tabs" role="tablist">
          <button type="button" className="tab" aria-selected={mode === "signup"} onClick={() => setMode("signup")}>
            Create account
          </button>
          <button type="button" className="tab" aria-selected={mode === "login"} onClick={() => setMode("login")}>
            Log in
          </button>
        </div>
        {mode === "login" ? <p className="note">Log in to update an existing card.</p> : null}
        <form className="stack" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="auth-contact">Email or phone number</label>
            <input
              id="auth-contact"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </div>
          {mode === "signup" ? (
            <label className="builder-choice">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              I agree to Exern using this account to publish my digital card.
            </label>
          ) : (
            <p className="note">
              <button type="button" className="btn-ghost builder-text-btn" onClick={() => void onForgot()}>
                Forgot password?
              </button>
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
          </button>
        </form>
        <button type="button" className="btn btn-line" onClick={() => void onGoogle()} disabled={busy}>
          Continue with Google
        </button>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="note" role="status">
            {notice}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
