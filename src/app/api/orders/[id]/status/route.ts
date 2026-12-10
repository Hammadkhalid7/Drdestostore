import { NextResponse } from "next/server";
import { getOrderForTracking } from "@/lib/ordersStore";
import { isLockedOut, recordFailedAttempt, clearAttempts } from "@/lib/loginRateLimit";

const GENERIC_ERROR =
  "We couldn't find a matching order. Please check your order number and email address.";

function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return `status:${forwardedFor?.split(",")[0]?.trim() || "unknown"}`;
}

// Public, but requires the order id AND the email used on the order to
// match before anything is returned — an id alone is no longer sufficient
// (this previously trusted the id alone; see Stage 11E security fix).
// Returns only {id, status, paymentStatus}: never the address, phone,
// items, or full email. A wrong id and a right id with a wrong email
// produce the exact same response, so this endpoint can't be used to
// confirm whether a given order id exists.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const clientKey = getClientKey(request);

  const lockout = isLockedOut(clientKey);
  if (lockout.locked) {
    const minutes = Math.ceil(lockout.retryAfterMs / 60000);
    return NextResponse.json(
      { error: `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  const { id } = await params;
  const email = new URL(request.url).searchParams.get("email") ?? "";

  if (!id.trim() || !email.trim()) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  try {
    const result = await getOrderForTracking(id, email);
    if (!result) {
      recordFailedAttempt(clientKey);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 404 });
    }
    clearAttempts(clientKey);
    return NextResponse.json({
      id: result.id,
      status: result.status,
      paymentStatus: result.paymentStatus,
    });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
