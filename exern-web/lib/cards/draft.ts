import { defaultDesign, emptyContent } from "@/lib/cards/defaults";
import type { CardContent, CardDesign, DraftState } from "@/lib/cards/types";

export const DRAFT_KEY = "exern-card-draft";
export const PENDING_KEY = "exern-card-pending-publish";

export function loadDraft(): DraftState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftState;
    return {
      content: { ...emptyContent(), ...parsed.content },
      design: {
        ...defaultDesign(),
        ...parsed.design,
        qr: { ...defaultDesign().qr, ...parsed.design?.qr },
      },
      slug: parsed.slug ?? "",
      cardId: parsed.cardId ?? null,
      step: parsed.step ?? 1,
      maxStep: parsed.maxStep ?? 1,
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: DraftState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* quota */
  }
}

export function clearDraft() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DRAFT_KEY);
  window.localStorage.removeItem(PENDING_KEY);
}

export function setPendingPublish(on: boolean) {
  if (typeof window === "undefined") return;
  if (on) window.localStorage.setItem(PENDING_KEY, "1");
  else window.localStorage.removeItem(PENDING_KEY);
}

export function hasPendingPublish() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(PENDING_KEY) === "1";
}

export function draftFromCard(content: CardContent, design: CardDesign, slug: string, cardId: string): DraftState {
  return {
    content: {
      ...emptyContent(),
      ...content,
      address: { ...emptyContent().address, ...content.address },
    },
    design: {
      ...defaultDesign(),
      ...design,
      qr: { ...defaultDesign().qr, ...design?.qr },
    },
    slug,
    cardId,
    step: 1,
    maxStep: 3,
  };
}
