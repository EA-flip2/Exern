import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanText, contactKind } from "@/lib/faq-text";
import { sendMail } from "@/lib/mail";
import { createServiceClient } from "@/lib/supabase/server";

const MIN_MS = 3000;
const MAX_MS = 2 * 60 * 60 * 1000;
const LIMIT = 5;

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

function ipHash(ip: string) {
  const salt = process.env.FAQ_IP_SALT || "exern-faq";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

async function turnstileOk(token: string, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  if (!response.ok) return false;
  const result = (await response.json()) as { success?: boolean };
  return Boolean(result.success);
}

export async function POST(request: Request) {
  let payload: {
    question?: unknown;
    name?: unknown;
    contact?: unknown;
    consent?: unknown;
    exern_hp?: unknown;
    opened?: unknown;
    turnstile?: unknown;
  };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (typeof payload.exern_hp === "string" && payload.exern_hp.trim()) {
    return NextResponse.json({ token: crypto.randomUUID() });
  }

  const opened = typeof payload.opened === "number" ? payload.opened : Number(payload.opened);
  const age = Date.now() - opened;
  if (!Number.isFinite(opened) || age < MIN_MS || age > MAX_MS) {
    return NextResponse.json(
      { error: "Please wait a moment, then send your question again." },
      { status: 400 },
    );
  }

  if (payload.consent !== true) {
    return NextResponse.json({ error: "Consent is required." }, { status: 400 });
  }

  const question = cleanText(payload.question, 500);
  if (!question) {
    return NextResponse.json({ error: "Please write your question." }, { status: 400 });
  }
  const name = cleanText(payload.name, 80);
  const contact = cleanText(payload.contact, 120);
  const kind = contactKind(contact);

  const ip = clientIp(request);
  if (!(await turnstileOk(typeof payload.turnstile === "string" ? payload.turnstile : "", ip))) {
    return NextResponse.json({ error: "The spam check did not pass. Please try again." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createServiceClient();
  } catch {
    return NextResponse.json({ error: "Questions are unavailable right now." }, { status: 503 });
  }

  const hash = ipHash(ip);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  await supabase.from("faq_question_limits").delete().lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
  const { count } = await supabase
    .from("faq_question_limits")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", hash)
    .gte("created_at", since);
  if ((count ?? 0) >= LIMIT) {
    return NextResponse.json(
      { error: "Please wait a while before sending another question." },
      { status: 429 },
    );
  }

  const { data, error } = await supabase
    .from("faq_questions")
    .insert({
      question,
      name: name || null,
      contact: contact || null,
      contact_type: kind,
      consent: true,
      status: "new",
    })
    .select("public_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "We could not save that question." }, { status: 500 });
  }

  await supabase.from("faq_question_limits").insert({ ip_hash: hash });

  await sendMail({
    to: "support@exerngroup.com",
    subject: "New question on the Exern website",
    text: `A new question arrived.\n\n${question}\n\nName: ${name || "—"}\nContact: ${contact || "—"}`,
  });

  return NextResponse.json({ token: data.public_token });
}
