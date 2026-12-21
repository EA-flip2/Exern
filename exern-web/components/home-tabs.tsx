"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ActionDemo } from "@/components/action-demo";
import { ProductGrid } from "@/components/product-grid";
import { WhyCarousel } from "@/components/why-carousel";
import type { PublicInstructionSet } from "@/lib/instructions";

const tabIds = [
  { id: "products", label: "Our Products" },
  { id: "why", label: "Why Exern" },
  { id: "action", label: "See It in Action" },
] as const;

type TabId = (typeof tabIds)[number]["id"];

function revealHeading(id: TabId) {
  const panel = document.getElementById(`panel-${id}`);
  const heading = panel?.querySelector("h2, h3");
  if (!heading) return;
  const headerBottom = document.querySelector(".header")?.getBoundingClientRect().bottom ?? 0;
  if (heading.getBoundingClientRect().top < headerBottom) {
    heading.scrollIntoView({ block: "start", behavior: "smooth" });
  }
}

export function HomeTabs({
  labels,
  products,
  viewAll,
  why,
  instructionSets,
}: {
  labels?: Partial<Record<TabId, string>>;
  products?: Parameters<typeof ProductGrid>[0]["entries"];
  viewAll?: string;
  why?: Parameters<typeof WhyCarousel>[0]["slides"];
  instructionSets?: PublicInstructionSet[];
}) {
  const tabs = tabIds.map((tab) => ({ ...tab, label: labels?.[tab.id] ?? tab.label }));
  const [active, setActive] = useState<TabId>("products");
  const [visible, setVisible] = useState<TabId>("products");
  const [shown, setShown] = useState(true);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const timer = useRef<number | null>(null);

  function focusTab(id: TabId) {
    const index = tabs.findIndex((tab) => tab.id === id);
    buttons.current[index]?.focus();
  }

  function select(id: TabId, focus = false) {
    if (id === active && id === visible) {
      if (focus) focusTab(id);
      return;
    }
    setActive(id);
    if (timer.current) window.clearTimeout(timer.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setVisible(id);
      setShown(true);
      if (focus) focusTab(id);
      window.setTimeout(() => revealHeading(id), 0);
      return;
    }
    setShown(false);
    timer.current = window.setTimeout(() => {
      setVisible(id);
      setShown(true);
      if (focus) focusTab(id);
      window.setTimeout(() => revealHeading(id), 0);
    }, 160);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    let next = index;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    select(tabs[next].id, true);
  }

  return (
    <section id="content" className="band">
      <div className="wrap stack-lg">
        <div className="tab-scroller">
          <div role="tablist" aria-label="Homepage topics" className="tablist">
            {tabs.map((tab, index) => (
              <button
                key={tab.id}
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                className="tab"
                aria-selected={active === tab.id}
                aria-controls={`panel-${tab.id}`}
                tabIndex={active === tab.id ? 0 : -1}
                onClick={() => select(tab.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div
          role="tabpanel"
          id={`panel-${visible}`}
          aria-labelledby={`tab-${visible}`}
          className={shown ? "panel is-shown" : "panel"}
          tabIndex={0}
        >
          {visible === "products" ? <ProductGrid entries={products} viewAll={viewAll} /> : null}
          {visible === "why" ? <WhyCarousel slides={why} /> : null}
          {visible === "action" ? <ActionDemo sets={instructionSets} /> : null}
        </div>
      </div>
    </section>
  );
}
