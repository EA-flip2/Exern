"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { faq } from "@/lib/faq";

export function FaqList({
  items = faq,
  title = "Frequently Asked Questions",
  variant = "list",
  idPrefix = "faq",
}: {
  items?: { id: string; question: string; answer: string }[];
  title?: string;
  variant?: "list" | "footer";
  idPrefix?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  function markFade(node: HTMLDivElement | null) {
    if (!node) return;
    const more = node.scrollHeight - node.scrollTop - node.clientHeight > 12;
    node.parentElement?.classList.toggle("is-faded", more);
  }

  const list = (
    <div className="faq">
      {items.map((item) => {
        const open = openId === item.id;
        const buttonId = `${idPrefix}-${item.id}`;
        const panelId = `${idPrefix}-panel-${item.id}`;
        return (
          <div key={item.id} className={open ? "faq-item is-open" : "faq-item"}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                  setOpenId(open ? null : item.id);
                  const scroller = document.getElementById(`${idPrefix}-scroll`);
                  if (scroller instanceof HTMLDivElement) {
                    window.requestAnimationFrame(() => markFade(scroller));
                  }
                }}
              >
                <span>{item.question}</span>
                <span className="faq-mark" aria-hidden="true" />
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={buttonId} aria-hidden={!open} className="faq-panel">
              <div className="faq-panel-inner">
                <p>{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  if (variant !== "footer") return list;

  return (
    <div>
      <h2>
        <Link href="/faqs" className="footer-faq-title">
          {title}
          <ArrowIcon />
        </Link>
      </h2>
      <div className="footer-faq-frame">
        <div
          id={`${idPrefix}-scroll`}
          className="footer-faq-scroll"
          ref={markFade}
          onScroll={(event) => markFade(event.currentTarget)}
        >
          {list}
        </div>
      </div>
      <div className="footer-faq-actions">
        <Link className="footer-faq-btn" href="/faqs">
          View all FAQs
        </Link>
        <Link className="footer-faq-btn" href="/faqs#ask">
          Ask a question
        </Link>
      </div>
    </div>
  );
}
