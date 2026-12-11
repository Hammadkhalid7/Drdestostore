import type { Collection } from "mongodb";
import type { Order, PaymentStatus } from "@/lib/orderFormat";

// Deliberately has NO import of "@/lib/mongodb" or any other module that
// connects to a database. src/lib/mongodb.ts connects eagerly at module
// load time outside development (see its own comment) — anything that
// imports it, even transitively, pays that cost and loses control over
// connection timing/ordering as a side effect of a plain import statement.
// This module exists so that code needing only the pure, collection-
// injectable payment-transition logic (notably scripts/recoverOrderDDSKX1DT7.ts,
// which must fully control its own connection — see that file's comments)
// can get it without ever importing src/lib/mongodb.ts. src/lib/ordersStore.ts
// re-exports everything here for its own production wrappers and for
// backward compatibility with existing imports/tests.

// Every PaymentStatus the app has, reviewed explicitly (see orderFormat.ts):
// "awaiting_payment" | "paid" | "payment_failed" | "expired" |
// "session_creation_failed" | "cod" | "bank_transfer_pending" | "check_pending".
//
// Statuses a card/Stripe checkout can be in before a successful payment is
// confirmed — i.e. valid starting points for a transition TO "paid". This
// deliberately includes "payment_failed" and "expired": a payment-method
// retry, or a delayed-notification method completing after an earlier
// expiry/failure event, must still be able to mark the order paid. It
// excludes "cod" / "bank_transfer_pending" / "check_pending" — those
// payment methods never go through Stripe at all, so a Stripe webhook
// should never be able to move an order out of one of them, no matter what
// its metadata claims.
export const PAID_ELIGIBLE_STATUSES: PaymentStatus[] = [
  "awaiting_payment",
  "payment_failed",
  "expired",
  "session_creation_failed",
];

// Only an order still waiting on its original Stripe Checkout Session can
// be moved into a failure/expiry state this way. In particular this never
// includes "paid" — a failure/expiry event can never downgrade an order
// that a (possibly later-processed, possibly out-of-order) paid event has
// already confirmed.
export const NOT_COMPLETED_ELIGIBLE_STATUSES: PaymentStatus[] = ["awaiting_payment"];

// Distinguishes every outcome a caller needs to react to differently:
// a real state change, a no-op because the order was already in the
// target/terminal state, an order that doesn't exist, or one that exists
// but is in a status this transition was never meant to touch (e.g. a COD
// order somehow receiving a Stripe webhook for its id).
export type PaymentTransitionOutcome =
  | { outcome: "updated"; order: Order }
  | { outcome: "already_paid"; order: Order }
  | { outcome: "not_found" }
  | { outcome: "unexpected_state"; order: Order };

// Pure, collection-injectable implementations — exported so tests (and the
// standalone recovery script) can run them against any Collection<Order>,
// real or mocked, instead of being coupled to how the caller obtained it.
export async function applyOrderPaid(
  collection: Collection<Order>,
  id: string,
  info: { paymentIntentId: string; amount: number; currency: string }
): Promise<PaymentTransitionOutcome> {
  const updatedAt = new Date().toISOString();
  const result = await collection.findOneAndUpdate(
    { id, paymentStatus: { $in: PAID_ELIGIBLE_STATUSES } },
    {
      $set: {
        paymentStatus: "paid",
        stripePaymentIntentId: info.paymentIntentId,
        paidAmount: info.amount,
        paidCurrency: info.currency,
        updatedAt,
      },
    },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  if (result) return { outcome: "updated", order: result };

  // The filter didn't match — find out why, rather than assuming.
  const current = await collection.findOne({ id }, { projection: { _id: 0 } });
  if (!current) return { outcome: "not_found" };
  if (current.paymentStatus === "paid") return { outcome: "already_paid", order: current };
  return { outcome: "unexpected_state", order: current };
}

export async function applyOrderNotCompleted(
  collection: Collection<Order>,
  id: string,
  status: "payment_failed" | "expired" | "session_creation_failed"
): Promise<PaymentTransitionOutcome> {
  const updatedAt = new Date().toISOString();
  const result = await collection.findOneAndUpdate(
    { id, paymentStatus: { $in: NOT_COMPLETED_ELIGIBLE_STATUSES } },
    { $set: { paymentStatus: status, updatedAt } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  if (result) return { outcome: "updated", order: result };

  const current = await collection.findOne({ id }, { projection: { _id: 0 } });
  if (!current) return { outcome: "not_found" };
  if (current.paymentStatus === "paid") return { outcome: "already_paid", order: current };
  return { outcome: "unexpected_state", order: current };
}
