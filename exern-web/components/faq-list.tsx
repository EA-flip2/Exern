"use client";

import { useState } from "react";
import { faq } from "@/lib/faq";

export function FaqList({
  items = faq,
  title = "Frequently Asked Questions",
}: {
  items?: { id: string; question: string; answer: string }[];
  title?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div>
      <h2>{title}</h2>
      <div className="faq">
        {items.map((item) => {
          const open = openId === item.id;
          return (
            <div key={item.id} className={open ? "faq-item is-open" : "faq-item"}>
              <h3>
                <button
                  type="button"
                  id={`faq-${item.id}`}
                  aria-expanded={open}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenId(open ? null : item.id)}
                >
                  <span>{item.question}</span>
                  <span className="faq-mark" aria-hidden="true" />
                </button>
              </h3>
              <div
                id={`faq-panel-${item.id}`}
                role="region"
                aria-labelledby={`faq-${item.id}`}
                aria-hidden={!open}
                className="faq-panel"
              >
                <div className="faq-panel-inner">
                  <p>{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
