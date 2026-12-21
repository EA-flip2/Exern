"use client";

import { useState } from "react";
import type { CardRecord } from "@/lib/cards/types";
import { qrPngDataUrl } from "@/components/profile/qr-canvas";
import { defaultDesign } from "@/lib/cards/defaults";

export function Dashboard({
  cards,
  origin,
  onCreate,
  onEdit,
  onDeleted,
  onLogout,
}: {
  cards: CardRecord[];
  origin: string;
  onCreate: () => void;
  onEdit: (card: CardRecord) => void;
  onDeleted: (id: string) => void;
  onLogout: () => void;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function copyLink(slug: string) {
    await navigator.clipboard.writeText(`${origin}/c/${slug}`);
  }

  async function downloadQr(card: CardRecord) {
    const url = `${origin}/c/${card.slug}`;
    const data = qrPngDataUrl(url, card.design ?? defaultDesign());
    const a = document.createElement("a");
    a.href = data;
    a.download = `${card.slug}-qr.png`;
    a.click();
  }

  async function remove(card: CardRecord) {
    const ok = window.confirm(`Delete “${card.name || card.slug}”? This cannot be undone.`);
    if (!ok) return;
    setBusy(card.id);
    setError("");
    const res = await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete that card. Try again.");
      setBusy("");
      return;
    }
    onDeleted(card.id);
    setBusy("");
  }

  return (
    <section className="builder-dash">
      <div className="builder-dash-head">
        <div>
          <p className="kicker">Exern Group</p>
          <h1>My cards</h1>
          <p className="lede-dark">Edit a live card, copy its link, or start a new one.</p>
        </div>
        <div className="builder-row-actions">
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            Create new card
          </button>
          <button type="button" className="btn btn-line" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <ul className="builder-dash-list">
        {cards.map((card) => (
          <li key={card.id} className="card builder-dash-card">
            <div>
              <h2>{card.name || card.slug}</h2>
              <p>
                <a href={`${origin}/c/${card.slug}`}>{origin.replace(/^https?:\/\//, "")}/c/{card.slug}</a>
              </p>
              <p className="note">{card.view_count} view{card.view_count === 1 ? "" : "s"}</p>
            </div>
            <div className="builder-row-actions">
              <button type="button" className="btn btn-line btn-small" onClick={() => onEdit(card)}>
                Edit
              </button>
              <button type="button" className="btn btn-line btn-small" onClick={() => void copyLink(card.slug)}>
                Copy link
              </button>
              <button type="button" className="btn btn-line btn-small" onClick={() => void downloadQr(card)}>
                Download QR
              </button>
              <button
                type="button"
                className="btn btn-line btn-small"
                disabled={busy === card.id}
                onClick={() => void remove(card)}
              >
                {busy === card.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {cards.length === 0 ? <p className="note">You have not published a card yet.</p> : null}
    </section>
  );
}
