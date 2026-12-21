"use client";

import { useEffect, useRef, useState } from "react";
import { EnquireButton } from "@/components/enquire";
import { InstructionMedia } from "@/components/instruction-media";
import type { PublicInstructionSet } from "@/lib/instructions";

function InstructionSetBlock({ set }: { set: PublicInstructionSet }) {
  return (
    <article className="action-set">
      <h3 className="action-set-title">{set.title || "Untitled set"}</h3>
      {set.subtitle ? <p className="action-subtitle">{set.subtitle}</p> : null}
      {set.media.length ? <InstructionMedia items={set.media} /> : null}
      {set.steps.length ? (
        <ol className={set.listStyle === "bullets" ? "steps is-bullets" : "steps"}>
          {set.steps.map((step, index) => (
            <li key={step.id}>
              {set.listStyle === "bullets" ? (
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
    </article>
  );
}

function InstructionSetsScroller({ sets }: { sets: PublicInstructionSet[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ top: false, bottom: false });
  const scrollable = sets.length >= 3;

  useEffect(() => {
    const el = root.current;
    if (!el || !scrollable) {
      setFade({ top: false, bottom: false });
      return;
    }
    function update() {
      const node = root.current;
      if (!node) return;
      const top = node.scrollTop > 6;
      const bottom = node.scrollTop + node.clientHeight < node.scrollHeight - 6;
      setFade({ top, bottom });
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sets, scrollable]);

  const className = [
    "action-sets",
    scrollable ? "is-scrollable" : "",
    fade.top ? "has-fade-top" : "",
    fade.bottom ? "has-fade-bottom" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={root} className={className} tabIndex={0} aria-label="Instruction sets">
      {sets.map((set) => (
        <InstructionSetBlock key={set.id} set={set} />
      ))}
    </div>
  );
}

export function ActionDemo({ sets = [] }: { sets?: PublicInstructionSet[] }) {
  const published = sets.filter((set) => set.media.length || set.steps.length || set.title);
  if (!published.length) {
    return (
      <div className="stack-lg action">
        <div className="center">
          <EnquireButton />
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg action">
      <InstructionSetsScroller sets={published} />
      <div className="center">
        <EnquireButton />
      </div>
    </div>
  );
}
