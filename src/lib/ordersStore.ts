import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { generateOrderNumber, type OrderReviewData } from "@/lib/orderReview";
import { type Order, type OrderStatus, type PaymentStatus, type CheckoutInput } from "@/lib/orderFormat";

const COLLECTION = "orders";

async function getCollection() {
  const db = await getDb();
  return db.collection<Order>(COLLECTION);
}

async function uniqueOrderId(): Promise<string> {
  const collection = await getCollection();
  let id = generateOrderNumber();
  while (await collection.findOne({ id }, { projection: { _id: 0, id: 1 } })) {
    id = generateOrderNumber();
  }
  return id;
}

export async function getAllOrders(): Promise<Order[]> {
  const collection = await getCollection();
  return collection
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const collection = await getCollection();
  const order = await collection.findOne({ id }, { projection: { _id: 0 } });
  return order ?? undefined;
}

export async function getOrderByIdempotencyKey(idempotencyKey: string): Promise<Order | undefined> {
  const collection = await getCollection();
  const order = await collection.findOne({ idempotencyKey }, { projection: { _id: 0 } });
  return order ?? undefined;
}

// A one-way digest of every order-affecting field the customer controls
// (cart contents, customer/shipping details, payment method) — deliberately
// excludes price/subtotal/fee/total, which are server-computed from live
// product data, not customer intent. Used to detect whether a request
// reusing an idempotency key is really a retry of the same attempt, or a
// different one (e.g. a changed cart or payment method) wrongly reusing an
// old key. Stored as just this hex digest — never the underlying fields —
// so comparing it exposes nothing about the customer beyond what the order
// document itself already records.
export function computeIdempotencyFingerprint(input: CheckoutInput): string {
  const items = input.items
    .map((item) => ({ href: item.href, qty: item.qty }))
    .sort((a, b) => a.href.localeCompare(b.href));
  const canonical = {
    customerName: input.customerName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    country: input.country,
    street: input.street,
    apartment: input.apartment,
    city: input.city,
    state: input.state,
    notes: input.notes,
    paymentLabel: input.paymentLabel,
    items,
  };
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export type OrderTrackingInfo = {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  createdAt: string;
};

// Public-facing lookup for the customer tracking page. Requires the email
// used on the order as a second factor — an order id alone is never enough
// to look up or display anything here. Returns only the minimal, non-private
// fields a customer needs to see their fulfillment status; never the address,
// phone, items, or full email. A wrong id and a right id with a wrong email
// are indistinguishable to the caller (both resolve to `null`), so this
// can't be used to probe whether an order id exists.
export async function getOrderForTracking(
  id: string,
  email: string
): Promise<OrderTrackingInfo | null> {
  const trimmedId = id.trim();
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedId || !trimmedEmail) return null;

  const collection = await getCollection();
  const order = await collection.findOne(
    { id: trimmedId },
    { projection: { _id: 0, id: 1, email: 1, status: 1, paymentStatus: 1, createdAt: 1 } }
  );
  if (!order || order.email.trim().toLowerCase() !== trimmedEmail) {
    return null;
  }

  return {
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus ?? null,
    createdAt: order.createdAt,
  };
}

// Creates an order keyed by idempotencyKey rather than by the freshly
// generated order `id`: the upsert's match filter is the idempotency key,
// so two requests racing on the same key can never both insert. `isNew`
// tells the caller whether this call's insert won (false means the
// returned order is someone else's already-created order for this key —
// the caller must run the same fingerprint check it would for any other
// existing-order match before trusting/reusing it).
export async function createOrder(
  input: OrderReviewData,
  idempotencyFingerprint: string,
  paymentStatus?: PaymentStatus
): Promise<{ order: Order; isNew: boolean }> {
  const collection = await getCollection();
  const id = await uniqueOrderId();
  const now = new Date().toISOString();
  const order: Order = {
    ...input,
    id,
    idempotencyFingerprint,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    ...(paymentStatus ? { paymentStatus } : {}),
  };

  try {
    const result = await collection.findOneAndUpdate(
      { idempotencyKey: input.idempotencyKey },
      { $setOnInsert: order },
      { upsert: true, returnDocument: "after", projection: { _id: 0 } }
    );
    if (!result) {
      throw new Error("Order upsert returned no document.");
    }
    return { order: result, isNew: result.id === id };
  } catch (err: unknown) {
    // A unique-index violation on idempotencyKey here means we lost a
    // concurrent race to another request creating the same order — not a
    // real failure. Fetch the winner instead of surfacing an error. Any
    // other error (including a collision on the separate `id` index, or an
    // unrelated database error) is rethrown unchanged.
    const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
    if (mongoErr.code === 11000 && mongoErr.keyPattern && "idempotencyKey" in mongoErr.keyPattern) {
      const existing = await getOrderByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return { order: existing, isNew: false };
      }
    }
    throw err;
  }
}

// Records the Stripe Checkout Session created for this order. Does not
// touch paymentStatus — the webhook is the only place that changes it.
export async function attachStripeSession(id: string, stripeSessionId: string): Promise<void> {
  const collection = await getCollection();
  await collection.updateOne(
    { id },
    { $set: { stripeSessionId, updatedAt: new Date().toISOString() } }
  );
}

// Atomic: only transitions an order that is still "awaiting_payment" to
// "paid", and only sets the fields in the same update. If the order was
// already paid, already failed, or doesn't exist, the filter simply matches
// nothing and this is a safe no-op — never a non-atomic
// check-then-set race, and never overwrites an already-paid order.
export async function markOrderPaid(
  id: string,
  info: { paymentIntentId: string; amount: number; currency: string }
): Promise<Order | null> {
  const collection = await getCollection();
  const updatedAt = new Date().toISOString();
  const result = await collection.findOneAndUpdate(
    { id, paymentStatus: "awaiting_payment" },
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
  return result ?? null;
}

// Atomic: only transitions an order OUT of "awaiting_payment" into a
// failure/expiry state. Because the filter requires the current status to
// still be "awaiting_payment", this can never fire after markOrderPaid has
// already moved the order to "paid" — an old, out-of-order failure or
// expiration event can never overwrite a paid order.
export async function markOrderPaymentNotCompleted(
  id: string,
  status: "payment_failed" | "expired" | "session_creation_failed"
): Promise<Order | null> {
  const collection = await getCollection();
  const updatedAt = new Date().toISOString();
  const result = await collection.findOneAndUpdate(
    { id, paymentStatus: "awaiting_payment" },
    { $set: { paymentStatus: status, updatedAt } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  return result ?? null;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<Order | null> {
  const collection = await getCollection();
  const updatedAt = new Date().toISOString();
  const result = await collection.findOneAndUpdate(
    { id },
    { $set: { status, updatedAt } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  return result ?? null;
}
