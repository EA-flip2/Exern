"use client";

import { useState } from "react";
import { EnquireButton } from "@/components/enquire";
import { InstructionMedia } from "@/components/instruction-media";
import type { PublicInstructionSet } from "@/lib/instructions";

export function ActionDemo({ sets = [] }: { sets?: PublicInstructionSet[] }) {
  const published = sets.filter((set) => set.media.length || set.steps.length || set.title);
  const [activeId, setActiveId] = useState(published[0]?.id ?? "");
  const current = published.find((set) => set.id === activeId) ?? published[0];
  if (!current) {
    return (
      <div className="stack-lg action">
        <div className="center">
          <EnquireButton />
        </div>
      </div>
    );
  }

  const many = published.length > 1;

  return (
    <div className="stack-lg action">
      {many ? (
        <div className="set-switch" role="tablist" aria-label="Instruction sets">
          {published.map((set) => (
            <button
              key={set.id}
              type="button"
              role="tab"
              className="set-switch-btn"
              aria-selected={set.id === current.id}
              onClick={() => setActiveId(set.id)}
            >
              {set.title || "Untitled set"}
            </button>
          ))}
        </div>
      ) : null}
      {many && current.subtitle ? <p className="action-subtitle">{current.subtitle}</p> : null}
      <InstructionMedia key={current.id} items={current.media} />
      {current.steps.length ? (
        <ol className={current.listStyle === "bullets" ? "steps is-bullets" : "steps"}>
          {current.steps.map((step, index) => (
            <li key={step.id}>
              {current.listStyle === "bullets" ? (
                <span className="step-bullet" aria-hidden="true" />
              ) : (
                <span className="step-num" aria-hidden="true">
                  {index + 1}
                </span>
              )}
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      ) : null}
      <div className="center">
        <EnquireButton />
      </div>
    </div>
  );
}
