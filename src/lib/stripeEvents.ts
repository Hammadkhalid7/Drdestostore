import { getDb } from "@/lib/mongodb";

const COLLECTION = "stripeWebhookEvents";

// Uses the Stripe event's own id as the Mongo _id. Insert is atomic: if the
// event was already processed, the insert fails with a duplicate-key error
// and we know to skip it. This is the idempotency mechanism itself — not a
// separate check-then-act step, so there's no race between two webhook
// deliveries of the same event.
export async function markEventProcessedIfNew(eventId: string): Promise<boolean> {
  const db = await getDb();
  const collection = db.collection<{ _id: string; processedAt: string }>(COLLECTION);
  try {
    await collection.insertOne({ _id: eventId, processedAt: new Date().toISOString() });
    return true;
  } catch {
    return false;
  }
}
