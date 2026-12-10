import { NextResponse } from "next/server";
import { createOrder, attachStripeSession, markOrderPaymentNotCompleted } from "@/lib/ordersStore";
import { parseCheckoutInput } from "@/lib/orderFormat";
import { calculateVerifiedOrder } from "@/lib/checkoutPricing";
import { getInitialPaymentStatusForLabel } from "@/lib/paymentMethods";
import { getStripe } from "@/lib/stripe";
import { parsePrice } from "@/lib/productFormat";
import { isLockedOut, recordFailedAttempt } from "@/lib/loginRateLimit";

function toFils(aed: number): number {
  return Math.round(aed * 100);
}

// Separate key prefix ("order:") so this never shares a lockout with admin
// login ("<ip>") or order tracking ("track:"/"status:"). Reuses the same
// in-memory limiter as the rest of the app — see loginRateLimit.ts for why
// that's only a first line of defense: it resets on every server restart
// and, in a serverless deployment (e.g. Vercel), is NOT shared across
// instances, so a single client could in practice get a fresh limit per
// instance it happens to land on. It still meaningfully raises the bar
// against casual scripted flooding of order creation on a given instance.
function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return `order:${forwardedFor?.split(",")[0]?.trim() || "unknown"}`;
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
  recordFailedAttempt(clientKey);

  const body = await request.json().catch(() => null);
  if (body === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = parseCheckoutInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const calculated = await calculateVerifiedOrder(parsed.value);
  if (!calculated.ok) {
    return NextResponse.json({ error: calculated.error }, { status: 400 });
  }

  const paymentStatus = getInitialPaymentStatusForLabel(parsed.value.paymentLabel);

  let order;
  try {
    order = await createOrder(calculated.value, paymentStatus);
  } catch {
    return NextResponse.json({ error: "Order could not be placed." }, { status: 500 });
  }

  // COD / Bank transfer / Check — unchanged from Stage 10C: no Stripe
  // involved, the order is created as-is and returned immediately.
  if (paymentStatus !== "awaiting_payment") {
    return NextResponse.json({ order }, { status: 201 });
  }

  // Card — create a Stripe Checkout Session for the server-verified total.
  const origin = request.headers.get("origin") ?? new URL(request.url).origin;

  try {
    const stripe = getStripe();

    const lineItems = order.items.map((item) => ({
      price_data: {
        currency: "aed",
        product_data: { name: item.name },
        unit_amount: toFils(parsePrice(item.price)),
      },
      quantity: item.qty,
    }));

    if (order.fee > 0) {
      lineItems.push({
        price_data: {
          currency: "aed",
          product_data: { name: order.feeLabel || "Fee" },
          unit_amount: toFils(order.fee),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: lineItems,
        success_url: `${origin}/checkout/confirmation?orderId=${order.id}`,
        cancel_url: `${origin}/checkout/review`,
        customer_email: order.email,
        client_reference_id: order.id,
        metadata: { orderId: order.id },
      },
      { idempotencyKey: `checkout-session-${order.id}` }
    );

    if (!session.url) {
      throw new Error("Stripe session has no redirect URL.");
    }

    await attachStripeSession(order.id, session.id);

    return NextResponse.json({ checkoutUrl: session.url, order: { id: order.id } }, { status: 201 });
  } catch (err) {
    console.error("Stripe checkout session creation failed:", err);
    await markOrderPaymentNotCompleted(order.id, "session_creation_failed");
    return NextResponse.json(
      { error: "We couldn't start the payment process. Please try again." },
      { status: 502 }
    );
  }
}
