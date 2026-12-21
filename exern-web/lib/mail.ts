import { escapeHtml } from "@/lib/faq-text";

type Mail = {
  to: string;
  subject: string;
  text: string;
};

/** Sends through Resend when both keys are set. Otherwise does nothing. */
export async function sendMail(message: Mail) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) return { sent: false as const, skipped: true as const };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: `<p>${escapeHtml(message.text).replace(/\n/g, "<br>")}</p>`,
    }),
  });

  return { sent: response.ok, skipped: false as const };
}

export function siteOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : "";
}
