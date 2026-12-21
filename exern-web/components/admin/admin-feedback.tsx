"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { plainAdminError } from "@/components/admin/admin-api";

export type ItemSaveState = "saved" | "unsaved" | "saving" | "failed";

export type AdminLiveCheck = {
  kind: "instruction";
  id: string;
  expect?: "visible" | "absent";
  title?: string;
};

export type AdminSavedEvent = {
  label: string;
  viewHref?: string;
  undo?: () => void | Promise<void>;
  liveCheck?: AdminLiveCheck;
};

type Toast = {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  detail?: string;
  viewHref?: string;
  time: string;
  undo?: () => void | Promise<void>;
  live?: "checking" | "live" | "pending";
};

type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel?: string;
  resolve: (ok: boolean) => void;
};

type DirtyEntry = {
  id: string;
  save: () => void | Promise<void>;
  discard: () => void;
};

export type ActivityItem = {
  id: string;
  text: string;
  time: string;
  at: number;
};

type FeedbackValue = {
  saved: (event: AdminSavedEvent) => Promise<void>;
  failed: (error: unknown, nextStep?: string) => void;
  confirm: (title: string, message: string, confirmLabel?: string) => Promise<boolean>;
  setDirty: (entry: DirtyEntry) => void;
  clearDirty: (id: string) => void;
  askLeave: () => Promise<boolean>;
  activity: ActivityItem[];
};

const FeedbackContext = createContext<FeedbackValue | null>(null);
const ACTIVITY_KEY = "exern-admin-activity";

export function clockNow(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function loadActivity(): ActivityItem[] {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ActivityItem[];
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function persistActivity(items: ActivityItem[]) {
  try {
    window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(items.slice(0, 10)));
  } catch {
    /* ignore quota */
  }
}

export function AdminFeedbackProvider({
  children,
  onAfterSave,
}: {
  children: ReactNode;
  onAfterSave?: () => void;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [dirty, setDirtyState] = useState<DirtyEntry[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [savingAll, setSavingAll] = useState(false);
  const timers = useRef<Record<string, number>>({});
  const afterSave = useRef(onAfterSave);
  afterSave.current = onAfterSave;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    setActivity(loadActivity());
    return () => {
      Object.values(timers.current).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
    if (timers.current[id]) {
      window.clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const pushToast = useCallback((toast: Toast, ms?: number) => {
    setToasts((prev) => [...prev.filter((item) => item.id !== toast.id), toast]);
    if (timers.current[toast.id]) window.clearTimeout(timers.current[toast.id]);
    if (ms) {
      timers.current[toast.id] = window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== toast.id));
        delete timers.current[toast.id];
      }, ms);
    }
  }, []);

  const failed = useCallback(
    (error: unknown, nextStep?: string) => {
      pushToast({
        id: `err-${Date.now()}`,
        tone: "error",
        title: plainAdminError(error),
        detail: nextStep,
        time: clockNow(),
      });
    },
    [pushToast],
  );

  const saved = useCallback(
    async (event: AdminSavedEvent) => {
      const id = `ok-${Date.now()}`;
      const time = clockNow();
      const activityItem: ActivityItem = { id, text: event.label, time, at: Date.now() };
      setActivity((prev) => {
        const next = [activityItem, ...prev].slice(0, 10);
        persistActivity(next);
        return next;
      });
      pushToast(
        {
          id,
          tone: "success",
          title: event.label,
          detail: "Checking the live website…",
          viewHref: event.viewHref ?? "/",
          time,
          undo: event.undo,
          live: "checking",
        },
        event.undo ? 10000 : 5000,
      );
      afterSave.current?.();
      try {
        const params = new URLSearchParams();
        if (event.liveCheck) {
          params.set("kind", event.liveCheck.kind);
          params.set("id", event.liveCheck.id);
          params.set("expect", event.liveCheck.expect ?? "visible");
          if (event.liveCheck.title) params.set("title", event.liveCheck.title);
        }
        const query = params.toString();
        const res = await fetch(query ? `/api/admin/live?${query}` : "/api/admin/live", { cache: "no-store" });
        const payload = (await res.json().catch(() => ({}))) as { live?: boolean; reason?: string };
        const live = res.ok && payload.live !== false;
        setToasts((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  live: live ? "live" : "pending",
                  detail: live
                    ? "Live on the website"
                    : payload.reason
                      ? `Saved, but not showing on the website yet. ${payload.reason}`
                      : "Saved, but not showing on the website yet",
                  tone: live ? "success" : "info",
                }
              : item,
          ),
        );
      } catch {
        setToasts((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  live: "pending",
                  detail: "Saved, but not showing on the website yet",
                  tone: "info",
                }
              : item,
          ),
        );
      }
    },
    [pushToast],
  );

  const confirm = useCallback((title: string, message: string, confirmLabel = "Delete") => {
    return new Promise<boolean>((resolve) => {
      setConfirmReq({ title, message, confirmLabel, resolve });
    });
  }, []);

  const setDirty = useCallback((entry: DirtyEntry) => {
    setDirtyState((prev) => {
      const rest = prev.filter((item) => item.id !== entry.id);
      return [...rest, entry];
    });
  }, []);

  const clearDirty = useCallback((id: string) => {
    setDirtyState((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const askLeave = useCallback(async () => {
    if (!dirtyRef.current.length) return true;
    return confirm(
      "Unsaved changes",
      "You have unsaved changes. Leave this section without saving?",
      "Leave without saving",
    );
  }, [confirm]);

  useEffect(() => {
    if (!dirty.length) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty.length]);

  const value = useMemo<FeedbackValue>(
    () => ({ saved, failed, confirm, setDirty, clearDirty, askLeave, activity }),
    [saved, failed, confirm, setDirty, clearDirty, askLeave, activity],
  );

  async function saveAll() {
    setSavingAll(true);
    try {
      for (const item of [...dirtyRef.current]) {
        await item.save();
      }
    } finally {
      setSavingAll(false);
    }
  }

  function discardAll() {
    dirtyRef.current.forEach((item) => item.discard());
  }

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <div className="admin-toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`admin-toast admin-toast--${toast.tone}`}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <div className="admin-toast-body">
              <p className="admin-toast-title">{toast.title}</p>
              {toast.detail ? <p className="admin-toast-detail">{toast.detail}</p> : null}
              <p className="admin-toast-meta">
                {toast.time}
                {toast.live === "live" ? " · Live on the website" : null}
                {toast.live === "pending" ? " · Saved, but not showing on the website yet" : null}
              </p>
              <div className="admin-toast-actions">
                {toast.viewHref ? (
                  <a href={toast.viewHref} target="_blank" rel="noreferrer">
                    View on site
                  </a>
                ) : null}
                {toast.undo ? (
                  <button
                    type="button"
                    onClick={() => {
                      void toast.undo?.();
                      dismiss(toast.id);
                    }}
                  >
                    Undo
                  </button>
                ) : null}
              </div>
            </div>
            <button type="button" className="admin-toast-close" aria-label="Dismiss" onClick={() => dismiss(toast.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
      {dirty.length ? (
        <div className="admin-save-bar" role="status">
          <p>You have unsaved changes</p>
          <div className="admin-save-bar-actions">
            <button type="button" className="btn btn-line" onClick={discardAll} disabled={savingAll}>
              Discard
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void saveAll()} disabled={savingAll}>
              {savingAll ? (
                <>
                  <span className="admin-spinner" aria-hidden="true" /> Saving...
                </>
              ) : (
                "Save changes"
              )}
            </button>
          </div>
        </div>
      ) : null}
      {confirmReq
        ? createAdminModal(confirmReq, () => setConfirmReq(null))
        : null}
    </FeedbackContext.Provider>
  );
}

function createAdminModal(req: ConfirmRequest, close: () => void) {
  return (
    <div className="admin-modal-backdrop" role="presentation">
      <div className="admin-modal" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title">
        <h2 id="admin-confirm-title">{req.title}</h2>
        <p>{req.message}</p>
        <div className="admin-modal-actions">
          <button
            type="button"
            className="btn btn-line"
            onClick={() => {
              req.resolve(false);
              close();
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              req.resolve(true);
              close();
            }}
          >
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useAdminFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) {
    return {
      saved: async () => undefined,
      failed: () => undefined,
      confirm: async () => false,
      setDirty: () => undefined,
      clearDirty: () => undefined,
      askLeave: async () => true,
      activity: [] as ActivityItem[],
    } satisfies FeedbackValue;
  }
  return value;
}

export function StatusBadge({ state }: { state: ItemSaveState }) {
  const label =
    state === "saved"
      ? "Saved"
      : state === "unsaved"
        ? "Unsaved changes"
        : state === "saving"
          ? "Saving..."
          : "Failed to save";
  return (
    <span className={`admin-status admin-status--${state}`}>
      <span className="admin-status-icon" aria-hidden="true">
        {state === "saved" ? "✓" : state === "unsaved" ? "●" : state === "saving" ? "…" : "!"}
      </span>
      {label}
    </span>
  );
}

export function LiveBadge({ state }: { state: "live" | "pending" | "idle" }) {
  if (state === "idle") return null;
  if (state === "live") {
    return (
      <span className="admin-status admin-status--saved">
        <span className="admin-status-icon" aria-hidden="true">
          ✓
        </span>
        Live on the website
      </span>
    );
  }
  return (
    <span className="admin-status admin-status--unsaved">
      <span className="admin-status-icon" aria-hidden="true">
        ●
      </span>
      Saved, but not showing on the website yet
    </span>
  );
}

export function BusyButton({
  busy,
  busyLabel = "Saving...",
  children,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; busyLabel?: string }) {
  return (
    <button type={type} className={className} disabled={disabled || busy} {...props}>
      {busy ? (
        <>
          <span className="admin-spinner" aria-hidden="true" /> {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <section className="admin-activity" aria-label="Recent activity">
      <h2>Recent activity</h2>
      {items.length === 0 ? (
        <p className="admin-muted">No changes yet in this browser.</p>
      ) : (
        <ol>
          {items.map((item) => (
            <li key={item.id}>
              <span>{item.text}</span>
              <time dateTime={String(item.at)}>{item.time}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
