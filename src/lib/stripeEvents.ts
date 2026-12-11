import { getDb } from "@/lib/mongodb";

const COLLECTION = "stripeWebhookEvents";

// A worker claims an event before processing it, by inserting a lease
// record keyed on the Stripe event id. The lease has an owner (a random
// token minted per processing attempt) and an expiry: if a worker crashes
// or hangs after claiming but before finishing, a later delivery of the
// same event can atomically steal the stale lease once it expires, instead
// of the event being stuck "processing" forever. All transitions that could
// race with another worker (reclaim, complete, release) are fenced by
// requiring the caller's own ownerToken to still match — a worker that has
// lost its lease to someone else can never clobber the new owner's state,
// it just finds its own fenced write matches nothing and no-ops.
export type LeaseStatus = "processing" | "completed";

export type LeaseRecord = {
  _id: string;
  status: LeaseStatus;
  leaseOwner: string;
  leaseExpiresAt: Date;
  startedAt: Date;
  completedAt?: Date;
};

export type ClaimOutcome =
  | { claimed: true }
  // "completed": a prior attempt already finished this exact event — a
  //   true duplicate delivery of an already-processed event.
  // "leased": another worker currently holds a live (unexpired) lease on
  //   this event — let it finish rather than racing it.
  // "reclaim_lost": the lease looked stale, but another worker won the
  //   atomic race to reclaim it a moment before we did.
  | { claimed: false; reason: "completed" | "leased" | "reclaim_lost" };

// The minimal surface this module needs from a Mongo collection, kept
// narrow so tests can supply a plain in-memory mock instead of a real
// MongoClient — the real driver's Collection<LeaseRecord> satisfies this
// structurally.
export interface LeaseCollection {
  insertOne(doc: LeaseRecord): Promise<unknown>;
  findOne(filter: { _id: string }): Promise<LeaseRecord | null>;
  findOneAndUpdate(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
    options: { returnDocument: "after" }
  ): Promise<LeaseRecord | null>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ): Promise<{ matchedCount: number }>;
}

export const DEFAULT_LEASE_MS = 45_000;

function isDuplicateKeyError(err: unknown): boolean {
  return (err as { code?: number } | null)?.code === 11000;
}

// Atomically claims the event for `ownerToken`, or reports why it couldn't.
export async function claimEvent(
  collection: LeaseCollection,
  eventId: string,
  ownerToken: string,
  leaseMs: number
): Promise<ClaimOutcome> {
  const now = new Date();
  const leaseExpiresAt = new Date(now.getTime() + leaseMs);

  try {
    await collection.insertOne({
      _id: eventId,
      status: "processing",
      leaseOwner: ownerToken,
      leaseExpiresAt,
      startedAt: now,
    });
    return { claimed: true };
  } catch (err) {
    if (!isDuplicateKeyError(err)) throw err;
  }

  const existing = await collection.findOne({ _id: eventId });
  if (!existing) {
    // Vanished between our failed insert and this read (e.g. a concurrent
    // release) — one more fresh attempt; if that races too, just report it.
    try {
      await collection.insertOne({
        _id: eventId,
        status: "processing",
        leaseOwner: ownerToken,
        leaseExpiresAt,
        startedAt: now,
      });
      return { claimed: true };
    } catch {
      return { claimed: false, reason: "leased" };
    }
  }

  if (existing.status === "completed") {
    return { claimed: false, reason: "completed" };
  }

  if (existing.leaseExpiresAt.getTime() > now.getTime()) {
    // Still within another worker's live lease window.
    return { claimed: false, reason: "leased" };
  }

  // Lease is stale (expired) — attempt an atomic steal. The filter requires
  // the lease to still look expired at write time, so if two stale-reclaim
  // attempts race, only one's write can match.
  const reclaimed = await collection.findOneAndUpdate(
    { _id: eventId, status: "processing", leaseExpiresAt: { $lte: now } },
    { $set: { leaseOwner: ownerToken, leaseExpiresAt, startedAt: now } },
    { returnDocument: "after" }
  );
  if (!reclaimed) {
    return { claimed: false, reason: "reclaim_lost" };
  }
  return { claimed: true };
}

// Extends the current owner's lease — and, just as importantly, serves as
// an ownership check: if this returns false, the caller's lease has been
// reclaimed by someone else and it must not go on to mutate anything.
export async function renewLease(
  collection: LeaseCollection,
  eventId: string,
  ownerToken: string,
  leaseMs: number
): Promise<boolean> {
  const leaseExpiresAt = new Date(Date.now() + leaseMs);
  const result = await collection.updateOne(
    { _id: eventId, leaseOwner: ownerToken, status: "processing" },
    { $set: { leaseExpiresAt } }
  );
  return result.matchedCount === 1;
}

// Marks the event fully done. Fenced by ownerToken: a worker that has
// already lost its lease writes nothing here.
export async function completeEvent(
  collection: LeaseCollection,
  eventId: string,
  ownerToken: string
): Promise<boolean> {
  const result = await collection.updateOne(
    { _id: eventId, leaseOwner: ownerToken, status: "processing" },
    { $set: { status: "completed", completedAt: new Date() } }
  );
  return result.matchedCount === 1;
}

// Called when processing fails. Rather than deleting the record (which
// would race oddly with a concurrent claim attempt), it forces the lease
// into the past so the very next delivery can reclaim it immediately
// instead of waiting out the original lease window. Also fenced by
// ownerToken, for the same reason as completeEvent.
export async function releaseEvent(
  collection: LeaseCollection,
  eventId: string,
  ownerToken: string
): Promise<boolean> {
  const result = await collection.updateOne(
    { _id: eventId, leaseOwner: ownerToken, status: "processing" },
    { $set: { leaseExpiresAt: new Date(0) } }
  );
  return result.matchedCount === 1;
}

async function getEventsCollection(): Promise<LeaseCollection> {
  const db = await getDb();
  return db.collection<LeaseRecord>(COLLECTION) as unknown as LeaseCollection;
}

export async function claimStripeEvent(
  eventId: string,
  ownerToken: string,
  leaseMs: number = DEFAULT_LEASE_MS
): Promise<ClaimOutcome> {
  return claimEvent(await getEventsCollection(), eventId, ownerToken, leaseMs);
}

export async function renewStripeEventLease(
  eventId: string,
  ownerToken: string,
  leaseMs: number = DEFAULT_LEASE_MS
): Promise<boolean> {
  return renewLease(await getEventsCollection(), eventId, ownerToken, leaseMs);
}

export async function completeStripeEvent(eventId: string, ownerToken: string): Promise<boolean> {
  return completeEvent(await getEventsCollection(), eventId, ownerToken);
}

export async function releaseStripeEvent(eventId: string, ownerToken: string): Promise<boolean> {
  return releaseEvent(await getEventsCollection(), eventId, ownerToken);
}
