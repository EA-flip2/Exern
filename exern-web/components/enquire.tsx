"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { site, whatsappLink } from "@/lib/site";
import { Dialog } from "@/components/dialog";

type EnquireContextValue = {
  openEnquire: (interest?: string) => void;
};

const EnquireContext = createContext<EnquireContextValue | null>(null);

export function EnquireProvider({
  children,
  enquireLabel = "Enquire Now",
  whatsapp = site.whatsapp,
}: {
  children: ReactNode;
  enquireLabel?: string;
  whatsapp?: string;
}) {
  const [open, setOpen] = useState(false);
  const [interest, setInterest] = useState<string | undefined>();

  const openEnquire = useCallback((next?: string) => {
    setInterest(next);
    setOpen(true);
  }, []);

  const closeEnquire = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ openEnquire }), [openEnquire]);

  return (
    <EnquireContext.Provider value={value}>
      {children}
      <EnquireDialog
        open={open}
        interest={interest}
        onClose={closeEnquire}
        enquireLabel={enquireLabel}
        whatsapp={whatsapp}
      />
    </EnquireContext.Provider>
  );
}

export function useEnquire() {
  const value = useContext(EnquireContext);
  // Soft fallback for prerender / cacheComponents validating a page without the layout provider.
  if (!value) {
    return {
      openEnquire: (interest?: string) => {
        if (typeof window === "undefined") return;
        const message = interest
          ? `Hello Exern Group, I would like to enquire about ${interest}.`
          : "Hello Exern Group, I would like to enquire.";
        window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
      },
    };
  }
  return value;
}

type EnquireButtonProps = {
  children?: ReactNode;
  interest?: string;
  className?: string;
};

export function EnquireButton({
  children = "Enquire Now",
  interest,
  className = "btn btn-primary",
}: EnquireButtonProps) {
  const { openEnquire } = useEnquire();
  return (
    <button type="button" className={className} onClick={() => openEnquire(interest)}>
      {children}
    </button>
  );
}

function EnquireDialog({
  open,
  interest,
  onClose,
  enquireLabel,
  whatsapp,
}: {
  open: boolean;
  interest?: string;
  onClose: () => void;
  enquireLabel: string;
  whatsapp: string;
}) {
  return (
    <Dialog open={open} title={enquireLabel} onClose={onClose}>
      {open ? (
        <EnquireForm interest={interest} onClose={onClose} whatsapp={whatsapp} />
      ) : null}
    </Dialog>
  );
}

function EnquireForm({
  interest,
  onClose,
  whatsapp,
}: {
  interest?: string;
  onClose: () => void;
  whatsapp: string;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(interest ? `I would like to enquire about ${interest}.` : "");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) {
      setError("Add your name, phone and a short message.");
      return;
    }
    const text = `Hello Exern Group, I would like to enquire.\nName: ${name.trim()}\nPhone: ${phone.trim()}\n${message.trim()}`;
    const anchor = document.createElement("a");
    anchor.href = whatsappLink(text, whatsapp);
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.click();
    onClose();
  }

  return (
    <>
      <p className="dialog-lede">
        Tell us what you need. This opens WhatsApp with your message ready to send. There is no checkout.
      </p>
      <form className="stack" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="enq-name">Name</label>
          <input
            id="enq-name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="enq-phone">Phone</label>
          <input
            id="enq-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="enq-message">Message</label>
          <textarea
            id="enq-message"
            name="message"
            rows={4}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            required
          />
        </div>
        {whatsapp === "233000000000" ? (
          <p className="note">WhatsApp number is a placeholder. Update it in lib/site.ts.</p>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary">
          Send on WhatsApp
        </button>
      </form>
    </>
  );
}
