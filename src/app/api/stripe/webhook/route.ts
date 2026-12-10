import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getOrderById, markOrderPaid, markOrderPaymentNotCompleted } from "@/lib/ordersStore";
import { markEventProcessedIfNew } from "@/lib/stripeEvents";

function orderIdFromSession(session: Stripe.Checkout.Session): string | null {
  return session.metadata?.orderId ?? session.client_reference_id ?? null;
}

async function handlePaidSession(session: Stripe.Checkout.Session): Promise<void> {
  const orderId = orderIdFromSession(session);
  if (!orderId) return;

  const order = await getOrderById(orderId);
  if (!order) {
    console.error(`Stripe webhook: unknown order id "${orderId}"`);
    return;
  }

  // Never trust the webhook's own claim of success in isolation — verify
  // the session really is paid, then verify the amount and currency match
  // what the server itself calculated for this order (Stage 10C's trusted
  // total), before marking anything as paid.
  if (session.payment_status !== "paid") return;

  const expectedAmountFils = Math.round(order.total * 100);
  if (session.amount_total !== expectedAmountFils || session.currency !== "aed") {
    console.error(
      `Stripe webhook: amount/currency mismatch for order ${orderId} ` +
        `(expected ${expectedAmountFils} aed, got ${session.amount_total} ${session.currency})`
    );
    return;
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? "";

  await markOrderPaid(orderId, {
    paymentIntentId,
    amount: session.amount_total,
    currency: session.currency,
  });
}

async function handleUnpaidSession(
  session: Stripe.Checkout.Session,
  status: "payment_failed" | "expired"
): Promise<void> {
  const orderId = orderIdFromSession(session);
  if (!orderId) return;
  // markOrderPaymentNotCompleted only transitions an order that is still
  // "awaiting_payment" — if it's already "paid", this is a safe no-op.
  await markOrderPaymentNotCompleted(orderId, status);
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const isNewEvent = await markEventProcessedIfNew(event.id);
  if (!isNewEvent) {
    // Already processed this exact event id — acknowledge without
    // reapplying any change (Stripe redelivers on timeout/ambiguous response).
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        await handlePaidSession(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case "checkout.session.async_payment_failed": {
        await handleUnpaidSession(event.data.object as Stripe.Checkout.Session, "payment_failed");
        break;
      }
      case "checkout.session.expired": {
        await handleUnpaidSession(event.data.object as Stripe.Checkout.Session, "expired");
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("Stripe webhook handling error:", err);
    return NextResponse.json({ error: "Webhook handling error." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
