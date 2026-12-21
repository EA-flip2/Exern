"use client";

import { useMemo, useState } from "react";
import type { AdminCmsData } from "@/lib/cms/admin-bundle";
import type { FaqQuestionRow, FaqQuestionStatus, FaqRow } from "@/lib/cms/types";
import { adminJson } from "@/components/admin/admin-api";
import { BusyButton, StatusBadge, useAdminFeedback, type AdminSavedEvent, type ItemSaveState } from "@/components/admin/admin-feedback";

const FILTERS: { id: "all" | FaqQuestionStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "answered", label: "Answered" },
  { id: "published", label: "Published" },
  { id: "archived", label: "Archived" },
];

function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function QuestionsPanel({
  data,
  setData,
  onSaved,
}: {
  data: AdminCmsData;
  setData: React.Dispatch<React.SetStateAction<AdminCmsData>>;
  onSaved: (event?: AdminSavedEvent) => void;
}) {
  const { failed, confirm } = useAdminFeedback();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("new");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [footerFlags, setFooterFlags] = useState<Record<string, boolean>>({});
  const [itemState, setItemState] = useState<ItemSaveState>("saved");
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return data.questions.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      if (!needle) return true;
      return [item.question, item.name, item.contact].join(" ").toLowerCase().includes(needle);
    });
  }, [data.questions, filter, query]);

  function apply(question: FaqQuestionRow, faq?: FaqRow | null) {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.map((item) => (item.id === question.id ? question : item)),
      faqs: faq ? (prev.faqs.some((item) => item.id === faq.id) ? prev.faqs.map((item) => (item.id === faq.id ? faq : item)) : [...prev.faqs, faq]) : prev.faqs,
    }));
  }

  async function act(item: FaqQuestionRow, action: "reply" | "publish" | "archive") {
    setBusy(true);
    setItemState("saving");
    try {
      const result = await adminJson<{ question: FaqQuestionRow; faq?: FaqRow | null; emailed?: boolean }>(
        "/api/admin/questions",
        {
          method: "PATCH",
          json: {
            action,
            id: item.id,
            answer: drafts[item.id] ?? item.answer ?? "",
            show_in_footer: Boolean(footerFlags[item.id]),
          },
        },
      );
      apply(result.question, result.faq);
      setItemState("saved");
      if (action === "publish") {
        onSaved({ label: "Question published to FAQs", viewHref: "/faqs" });
      } else if (action === "reply") {
        onSaved({
          label: result.emailed
            ? "Reply saved. The visitor was emailed."
            : item.contact_type === "email"
              ? "Reply saved. No email was sent because email is not configured."
              : "Reply saved.",
          viewHref: "/admin",
        });
      } else {
        onSaved({ label: "Question archived", viewHref: "/admin" });
      }
    } catch (error) {
      setItemState("failed");
      failed(error, "Write a reply and try Save reply again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-stack">
      <section className="card admin-panel">
        <h2>Questions</h2>
        <label className="field">
          <span>Search</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Question, name or contact" />
        </label>
        <div className="admin-actions" role="group" aria-label="Status">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="btn btn-line btn-small"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <StatusBadge state={itemState} />
      </section>
      {rows.map((item) => {
        const open = openId === item.id;
        return (
          <article key={item.id} className="card admin-panel">
            <button type="button" className="btn btn-line" onClick={() => setOpenId(open ? null : item.id)}>
              {open ? "Close" : "Open"} · {item.status} · {when(item.created_at)}
            </button>
            <p>{item.question}</p>
            <p>
              {item.name || "No name"} · {item.contact || "No contact"}
              {item.contact_type ? ` (${item.contact_type})` : ""}
            </p>
            {open ? (
              <div className="admin-stack">
                <label className="field">
                  <span>Reply</span>
                  <textarea
                    rows={4}
                    value={drafts[item.id] ?? item.answer ?? ""}
                    onChange={(event) => setDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))}
                  />
                </label>
                <label className="field admin-inline-check">
                  <input
                    type="checkbox"
                    checked={Boolean(footerFlags[item.id])}
                    onChange={(event) => setFooterFlags((prev) => ({ ...prev, [item.id]: event.target.checked }))}
                  />
                  <span>Show in footer</span>
                </label>
                <div className="admin-actions">
                  <BusyButton className="btn btn-primary btn-small" busy={busy} onClick={() => void act(item, "reply")}>
                    Save reply
                  </BusyButton>
                  <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void act(item, "publish")}>
                    Reply and publish to FAQs
                  </BusyButton>
                  <BusyButton className="btn btn-line btn-small" busy={busy} onClick={() => void act(item, "archive")}>
                    Archive
                  </BusyButton>
                  <BusyButton
                    className="btn btn-line btn-small"
                    busy={busy}
                    onClick={() => {
                      void (async () => {
                        const ok = await confirm(
                          "Delete this question?",
                          `Delete the question from ${item.name || "this visitor"}? This cannot be undone from the site.`,
                          "Delete question",
                        );
                        if (!ok) return;
                        setBusy(true);
                        try {
                          await adminJson("/api/admin/questions", { method: "DELETE", json: { id: item.id } });
                          setData((prev) => ({
                            ...prev,
                            questions: prev.questions.filter((row) => row.id !== item.id),
                          }));
                          setItemState("saved");
                          onSaved({ label: "Question deleted", viewHref: "/admin" });
                        } catch (error) {
                          setItemState("failed");
                          failed(error, "Try Delete again.");
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  >
                    Delete
                  </BusyButton>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
      {rows.length === 0 ? <p>No questions in this view.</p> : null}
    </div>
  );
}
