import { describe, it, expect, vi } from "vitest";

// stripeEvents.ts imports getDb from "@/lib/mongodb", which connects eagerly
// at module load (see src/lib/mongodb.ts) — unrelated to this file's tests,
// which exercise only the pure, collection-injectable functions below and
// never call getDb() at all. Mocking it here avoids a real connection
// attempt (and a MONGODB_URI requirement) for a module these tests don't
// actually need.
vi.mock("@/lib/mongodb", () => ({ getDb: vi.fn() }));

import {
  claimEvent,
  renewLease,
  completeEvent,
  releaseEvent,
  type LeaseCollection,
  type LeaseRecord,
} from "@/lib/stripeEvents";

// A tiny in-memory stand-in for the Mongo collection, exercising the exact
// atomicity properties the real driver provides for a single document:
// insertOne fails on a duplicate _id, updateOne/findOneAndUpdate only
// affect a document if every field in the filter currently matches.
function createMockLeaseCollection(): LeaseCollection {
  const store = new Map<string, LeaseRecord>();

  function matches(doc: LeaseRecord, filter: Record<string, unknown>): boolean {
    return Object.entries(filter).every(([key, condition]) => {
      const value = (doc as unknown as Record<string, unknown>)[key];
      if (condition && typeof condition === "object" && "$lte" in (condition as object)) {
        const bound = (condition as { $lte: Date }).$lte;
        return value instanceof Date && value.getTime() <= bound.getTime();
      }
      return value === condition;
    });
  }

  return {
    async insertOne(doc: LeaseRecord) {
      if (store.has(doc._id)) {
        throw { code: 11000 };
      }
      store.set(doc._id, { ...doc });
      return { acknowledged: true };
    },
    async findOne(filter: { _id: string }) {
      const doc = store.get(filter._id);
      return doc ? { ...doc } : null;
    },
    async findOneAndUpdate(filter, update) {
      const doc = store.get(filter._id as string);
      if (!doc || !matches(doc, filter)) return null;
      const set = (update as { $set: Partial<LeaseRecord> }).$set;
      const updated = { ...doc, ...set };
      store.set(doc._id, updated);
      return { ...updated };
    },
    async updateOne(filter, update) {
      const doc = store.get(filter._id as string);
      if (!doc || !matches(doc, filter)) return { matchedCount: 0 };
      const set = (update as { $set: Partial<LeaseRecord> }).$set;
      store.set(doc._id, { ...doc, ...set });
      return { matchedCount: 1 };
    },
  };
}

describe("claimEvent", () => {
  it("claims a fresh event", async () => {
    const col = createMockLeaseCollection();
    const result = await claimEvent(col, "evt_1", "owner-a", 1000);
    expect(result).toEqual({ claimed: true });
  });

  it("refuses a duplicate delivery of an already-completed event", async () => {
    const col = createMockLeaseCollection();
    const ownerA = "owner-a";
    expect(await claimEvent(col, "evt_1", ownerA, 1000)).toEqual({ claimed: true });
    await completeEvent(col, "evt_1", ownerA);

    const result = await claimEvent(col, "evt_1", "owner-b", 1000);
    expect(result).toEqual({ claimed: false, reason: "completed" });
  });

  it("refuses a concurrent delivery while another worker's lease is still live", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", 60_000);
    const result = await claimEvent(col, "evt_1", "owner-b", 60_000);
    expect(result).toEqual({ claimed: false, reason: "leased" });
  });

  it("only one of two concurrent claims for the same fresh event id succeeds", async () => {
    const col = createMockLeaseCollection();
    const [a, b] = await Promise.all([
      claimEvent(col, "evt_1", "owner-a", 60_000),
      claimEvent(col, "evt_1", "owner-b", 60_000),
    ]);
    const claimedCount = [a, b].filter((r) => r.claimed).length;
    expect(claimedCount).toBe(1);
  });

  it("reclaims a stale (expired) lease", async () => {
    const col = createMockLeaseCollection();
    // Claim with a lease that is already expired by the time we check again.
    await claimEvent(col, "evt_1", "owner-a", -1);
    const result = await claimEvent(col, "evt_1", "owner-b", 60_000);
    expect(result).toEqual({ claimed: true });
  });

  it("does not let a second stale-reclaim attempt win after the first already did", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", -1);

    // Simulate owner-b reclaiming first…
    const first = await claimEvent(col, "evt_1", "owner-b", 60_000);
    expect(first).toEqual({ claimed: true });

    // …then owner-c tries against the same (now stale-looking, since we
    // haven't re-read) state. The atomic filter on the real collection
    // re-checks at write time, so this must lose cleanly, not double-claim.
    const col2 = createMockLeaseCollection();
    await claimEvent(col2, "evt_1", "owner-a", -1);
    const reclaimAttemptA = claimEvent(col2, "evt_1", "owner-b", 60_000);
    const reclaimAttemptB = claimEvent(col2, "evt_1", "owner-c", 60_000);
    const [resA, resB] = await Promise.all([reclaimAttemptA, reclaimAttemptB]);
    const claimedCount = [resA, resB].filter((r) => r.claimed).length;
    expect(claimedCount).toBe(1);
  });
});

describe("renewLease", () => {
  it("succeeds for the current owner", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", 60_000);
    expect(await renewLease(col, "evt_1", "owner-a", 60_000)).toBe(true);
  });

  it("fails once another owner holds the lease (ownership lost)", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", -1); // immediately stale
    await claimEvent(col, "evt_1", "owner-b", 60_000); // owner-b reclaims
    expect(await renewLease(col, "evt_1", "owner-a", 60_000)).toBe(false);
  });
});

describe("completeEvent / releaseEvent — ownership fencing", () => {
  it("completeEvent succeeds only for the current owner", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", 60_000);
    expect(await completeEvent(col, "evt_1", "owner-b")).toBe(false);
    expect(await completeEvent(col, "evt_1", "owner-a")).toBe(true);
  });

  it("an old worker's completeEvent cannot overwrite a newer worker's bookkeeping", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", -1); // owner-a's lease is already stale
    await claimEvent(col, "evt_1", "owner-b", 60_000); // owner-b reclaims and is now the owner

    // owner-a, unaware it lost the lease, finishes its work late and tries to complete.
    const staleComplete = await completeEvent(col, "evt_1", "owner-a");
    expect(staleComplete).toBe(false);

    // owner-b's own completion still works normally afterwards.
    const realComplete = await completeEvent(col, "evt_1", "owner-b");
    expect(realComplete).toBe(true);
  });

  it("releaseEvent makes the lease immediately reclaimable", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", 60_000);
    await releaseEvent(col, "evt_1", "owner-a");
    const result = await claimEvent(col, "evt_1", "owner-b", 60_000);
    expect(result).toEqual({ claimed: true });
  });

  it("releaseEvent is a no-op for a worker that already lost the lease", async () => {
    const col = createMockLeaseCollection();
    await claimEvent(col, "evt_1", "owner-a", -1);
    await claimEvent(col, "evt_1", "owner-b", 60_000);
    expect(await releaseEvent(col, "evt_1", "owner-a")).toBe(false);
  });
});

describe("database failure propagation", () => {
  it("a non-duplicate-key error from insertOne propagates instead of being swallowed", async () => {
    const col = createMockLeaseCollection();
    const failingCol: LeaseCollection = {
      ...col,
      insertOne: vi.fn().mockRejectedValue(new Error("connection reset")),
    };
    await expect(claimEvent(failingCol, "evt_1", "owner-a", 60_000)).rejects.toThrow("connection reset");
  });
});
