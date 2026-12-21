import { AUTH_UNAVAILABLE_MESSAGE } from "@/lib/auth";
import { clearDraft as clearStoredDraft, loadDraft as readDraft, saveDraft as writeDraft } from "@/lib/cards/draft";
import type { DraftState } from "@/lib/cards/types";

export type { DraftState } from "@/lib/cards/types";

export type PublishResult = {
  ok: boolean;
  code: "ok" | "not_available";
  message: string;
  slug?: string;
};

export function saveDraft(draft: DraftState) {
  writeDraft(draft);
}

export function loadDraft(): DraftState | null {
  return readDraft();
}

export function clearDraft() {
  clearStoredDraft();
}

/** Fill this in when publishing is switched on. Does not send card data today. */
export async function publishCard(_draft: DraftState): Promise<PublishResult> {
  return {
    ok: false,
    code: "not_available",
    message: AUTH_UNAVAILABLE_MESSAGE,
  };
}
