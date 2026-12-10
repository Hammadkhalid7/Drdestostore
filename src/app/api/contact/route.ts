import { NextResponse } from "next/server";
import { createEnquiry } from "@/lib/enquiriesStore";
import { isLockedOut, recordFailedAttempt } from "@/lib/loginRateLimit";

const GENERIC_ERROR = "We couldn't send your message. Please try again.";

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Separate key prefix ("contact:") so this never shares a lockout with
// admin login, order tracking, or order creation.
function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return `contact:${forwardedFor?.split(",")[0]?.trim() || "unknown"}`;
}

export async function POST(request: Request) {
  const clientKey = getClientKey(request);
  const lockout = isLockedOut(clientKey);
  if (lockout.locked) {
    const minutes = Math.ceil(lockout.retryAfterMs / 60000);
    return NextResponse.json(
      { error: `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;

  // Honeypot: a field real visitors never see or fill in. A bot that fills
  // every field it finds will fill this one too. Respond exactly like a
  // real success — no error, nothing saved — so the bot has no signal that
  // anything was detected.
  const honeypot = typeof b.website === "string" ? b.website.trim() : "";
  if (honeypot) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name || name.length > MAX_NAME_LENGTH) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: "A name is required." }, { status: 400 });
  }

  const email = typeof b.email === "string" ? b.email.trim() : "";
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  const subject = typeof b.subject === "string" ? b.subject.trim() : "";
  if (!subject || subject.length > MAX_SUBJECT_LENGTH) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: "Please select a subject." }, { status: 400 });
  }

  const message = typeof b.message === "string" ? b.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    recordFailedAttempt(clientKey);
    return NextResponse.json(
      { error: message ? "Message is too long." : "A message is required." },
      { status: 400 }
    );
  }

  try {
    await createEnquiry({ name, email, subject, message });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
