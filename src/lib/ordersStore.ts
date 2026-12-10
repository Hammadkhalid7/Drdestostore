import { getDb } from "@/lib/mongodb";
import { generateOrderNumber, type OrderReviewData } from "@/lib/orderReview";
import { type Order, type OrderStatus, type PaymentStatus } from "@/lib/orderFormat";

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

export async function createOrder(
  input: OrderReviewData,
  paymentStatus?: PaymentStatus
): Promise<Order> {
  const collection = await getCollection();
  const id = await uniqueOrderId();
  const now = new Date().toISOString();
  const order: Order = {
    ...input,
    id,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    ...(paymentStatus ? { paymentStatus } : {}),
  };
  const result = await collection.updateOne(
    { id },
    { $setOnInsert: order },
    { upsert: true }
  );
  if (!result.upsertedId) {
    throw new Error(`Order id "${id}" already exists.`);
  }
  return order;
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
