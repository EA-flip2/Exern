"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";

const STORE = "exern-faq-tokens";
const MAX = 500;

type Item = { id: string; question: string; answer: string };
type Mine = {
  token: string;
  question: string;
  answer: string | null;
  status: string;
};

function readTokens() {
  try {
    const raw = localStorage.getItem(STORE);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function remember(token: string) {
  const next = [token, ...readTokens().filter((item) => item !== token)].slice(0, 20);
  localStorage.setItem(STORE, JSON.stringify(next));
}

function statusLabel(item: Mine) {
  if (item.answer || item.status === "answered" || item.status === "published") return "Answered";
  return "Waiting for reply";
}

export function FaqBrowser({
  items,
  turnstileSiteKey = "",
}: {
  items: Item[];
  turnstileSiteKey?: string;
}) {
  const opened = useRef(0);
  const [query, setQuery] = useState("");
  const [question, setQuestion] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<{ token: string } | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);

  useEffect(() => {
    opened.current = Date.now();
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [turnstileSiteKey]);

  useEffect(() => {
    const tokens = readTokens();
    if (!tokens.length) return;
    let cancel = false;
    void Promise.all(
      tokens.map(async (token) => {
        const response = await fetch(`/api/faqs/${token}`);
        if (!response.ok) return null;
        const body = (await response.json()) as Mine;
        return { ...body, token };
      }),
    ).then((rows) => {
      if (!cancel) setMine(rows.filter((row): row is Mine => Boolean(row)));
    });
    return () => {
      cancel = true;
    };
  }, [done]);

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? items.filter(
        (item) =>
          item.question.toLowerCase().includes(needle) || item.answer.toLowerCase().includes(needle),
      )
    : items;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!question.trim()) {
      setError("Please write your question.");
      return;
    }
    if (!consent) {
      setError("Please tick the consent box so we can store your question.");
      return;
    }
    setPending(true);
    const form = event.currentTarget;
    const turnstile = form.querySelector<HTMLTextAreaElement | HTMLInputElement>(
      '[name="cf-turnstile-response"]',
    );
    try {
      const response = await fetch("/api/faqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          name,
          contact,
          consent,
          exern_hp: honeypot,
          opened: opened.current,
          turnstile: turnstile?.value ?? "",
        }),
      });
      const body = (await response.json()) as { token?: string; error?: string };
      if (!response.ok || !body.token) {
        setError(body.error || "We could not save that question. Please try again.");
        setPending(false);
        return;
      }
      remember(body.token);
      setDone({ token: body.token });
      setQuestion("");
    } catch {
      setError("We could not save that question. Please try again.");
    }
    setPending(false);
  }

  return (
    <div className="stack-lg">
      <label className="field faq-search">
        <span>Search questions</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Type to filter"
        />
      </label>

      {shown.length ? (
        <FaqList items={shown} variant="list" idPrefix="page" />
      ) : (
        <p>No questions match that search.</p>
      )}

      <section className="faq-ask" id="ask">
        <h2>Ask us your own question</h2>
        {done ? (
          <div className="faq-confirm">
            <p>Thank you! We will answer as soon as we can.</p>
            <p>
              Reference <strong>{done.token}</strong>
            </p>
            <p>
              Your private link:{" "}
              <Link href={`/faqs/question/${done.token}`}>/faqs/question/{done.token}</Link>
            </p>
          </div>
        ) : (
          <form className="stack" onSubmit={(event) => void onSubmit(event)}>
            <label className="field">
              <span>Your question</span>
              <textarea
                required
                maxLength={MAX}
                rows={4}
                value={question}
                onChange={(event) => setQuestion(event.target.value.slice(0, MAX))}
              />
            </label>
            <p className="faq-counter">
              {question.length}/{MAX}
            </p>
            <label className="field">
              <span>Your name (optional)</span>
              <input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="field">
              <span>Email or phone number (optional, recommended)</span>
              <input value={contact} maxLength={120} onChange={(event) => setContact(event.target.value)} />
            </label>
            <p className="note">We will use this only to reply to you.</p>
            <label className="faq-check">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span>I agree to Exern Group storing this question so you can reply.</span>
            </label>
            <div className="faq-hp" aria-hidden="true">
              <input
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
            </div>
            {turnstileSiteKey ? <div className="cf-turnstile" data-sitekey={turnstileSiteKey} /> : null}
            {error ? <p className="form-error">{error}</p> : null}
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Sending…" : "Send question"}
            </button>
          </form>
        )}
      </section>

      {mine.length ? (
        <section className="faq-mine" aria-label="My questions">
          <h2>My questions</h2>
          <ul className="faq-mine-list">
            {mine.map((item) => (
              <li key={item.token}>
                <p className="faq-status">{statusLabel(item)}</p>
                <p>
                  <Link href={`/faqs/question/${item.token}`}>{item.question}</Link>
                </p>
                {item.answer ? <p>{item.answer}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
