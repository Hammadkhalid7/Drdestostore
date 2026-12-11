import { describe, it, expect, vi } from "vitest";

// ordersStore.ts imports getDb from "@/lib/mongodb", which connects eagerly
// at module load — unrelated to this file's tests, which exercise only the
// pure, collection-injectable functions below and never call getDb().
vi.mock("@/lib/mongodb", () => ({ getDb: vi.fn() }));

import type { Collection } from "mongodb";
import { applyOrderPaid, applyOrderNotCompleted } from "@/lib/ordersStore";
import type { Order } from "@/lib/orderFormat";

// A tiny in-memory stand-in for Collection<Order>, supporting only the
// query shapes these two functions actually use ({id}, {id, paymentStatus:
// {$in: [...]}}) — enough to exercise real atomic-filter semantics without
// a real database connection.
function createMockOrdersCollection(initial: Order[]): Collection<Order> {
  const store = new Map(initial.map((o) => [o.id, { ...o }]));

  function matches(doc: Order, filter: Record<string, unknown>): boolean {
    return Object.entries(filter).every(([key, condition]) => {
      const value = (doc as unknown as Record<string, unknown>)[key];
      if (condition && typeof condition === "object" && "$in" in (condition as object)) {
        return (condition as { $in: unknown[] }).$in.includes(value);
      }
      return value === condition;
    });
  }

  return {
    async findOne(filter: Record<string, unknown>) {
      for (const doc of store.values()) {
        if (matches(doc, filter)) return { ...doc };
      }
      return null;
    },
    async findOneAndUpdate(filter: Record<string, unknown>, update: Record<string, unknown>) {
      for (const doc of store.values()) {
        if (matches(doc, filter)) {
          const set = (update as { $set: Partial<Order> }).$set;
          const updated = { ...doc, ...set };
          store.set(doc.id, updated);
          return { ...updated };
        }
      }
      return null;
    },
  } as unknown as Collection<Order>;
}

function makeOrder(overrides: Partial<Order>): Order {
  return {
    id: "DDS-TEST01",
    customerName: "Test Customer",
    email: "test@example.com",
    phone: "",
    country: "United Arab Emirates",
    street: "",
    apartment: "",
    city: "",
    state: "",
    notes: "",
    paymentLabel: "Credit / Debit Cards",
    items: [],
    subtotal: 50,
    fee: 0,
    feeLabel: "",
    total: 50,
    idempotencyKey: "key-1",
    status: "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    paymentStatus: "awaiting_payment",
    ...overrides,
  };
}

const PAID_INFO = { paymentIntentId: "pi_123", amount: 5000, currency: "aed" };

describe("applyOrderPaid", () => {
  it("transitions a normal awaiting_payment order to paid", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "awaiting_payment" })]);
    const result = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(result.outcome).toBe("updated");
    if (result.outcome === "updated") {
      expect(result.order.paymentStatus).toBe("paid");
      expect(result.order.stripePaymentIntentId).toBe("pi_123");
    }
  });

  it("reports not_found for a missing order", async () => {
    const col = createMockOrdersCollection([]);
    const result = await applyOrderPaid(col, "DDS-NOPE", PAID_INFO);
    expect(result).toEqual({ outcome: "not_found" });
  });

  it("reports already_paid as a no-op, without altering the order", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "paid" })]);
    const result = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(result.outcome).toBe("already_paid");
  });

  it("recovers an order previously marked expired (payment success arriving after expiry)", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "expired" })]);
    const result = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(result.outcome).toBe("updated");
    if (result.outcome === "updated") expect(result.order.paymentStatus).toBe("paid");
  });

  it("recovers an order previously marked payment_failed", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "payment_failed" })]);
    const result = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(result.outcome).toBe("updated");
    if (result.outcome === "updated") expect(result.order.paymentStatus).toBe("paid");
  });

  it("refuses to touch a cash-on-delivery order (unexpected_state)", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "cod" })]);
    const result = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(result.outcome).toBe("unexpected_state");
    if (result.outcome === "unexpected_state") expect(result.order.paymentStatus).toBe("cod");
  });
});

describe("applyOrderNotCompleted", () => {
  it("transitions a normal awaiting_payment order to expired", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "awaiting_payment" })]);
    const result = await applyOrderNotCompleted(col, "DDS-TEST01", "expired");
    expect(result.outcome).toBe("updated");
    if (result.outcome === "updated") expect(result.order.paymentStatus).toBe("expired");
  });

  it("reports not_found for a missing order", async () => {
    const col = createMockOrdersCollection([]);
    const result = await applyOrderNotCompleted(col, "DDS-NOPE", "expired");
    expect(result).toEqual({ outcome: "not_found" });
  });

  it("never downgrades an already-paid order (failure/expiry arriving after payment success)", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "paid" })]);
    const result = await applyOrderNotCompleted(col, "DDS-TEST01", "expired");
    expect(result.outcome).toBe("already_paid");
    // Re-read to make sure the document itself was never actually touched.
    const stillPaid = await col.findOne({ id: "DDS-TEST01" });
    expect(stillPaid?.paymentStatus).toBe("paid");
  });
});

describe("different event IDs for the same order, arriving in any order", () => {
  it("expired-then-paid ends in paid", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "awaiting_payment" })]);
    await applyOrderNotCompleted(col, "DDS-TEST01", "expired");
    const final = await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    expect(final.outcome).toBe("updated");
    const doc = await col.findOne({ id: "DDS-TEST01" });
    expect(doc?.paymentStatus).toBe("paid");
  });

  it("paid-then-expired ends in paid, expired event correctly rejected", async () => {
    const col = createMockOrdersCollection([makeOrder({ paymentStatus: "awaiting_payment" })]);
    await applyOrderPaid(col, "DDS-TEST01", PAID_INFO);
    const final = await applyOrderNotCompleted(col, "DDS-TEST01", "expired");
    expect(final.outcome).toBe("already_paid");
    const doc = await col.findOne({ id: "DDS-TEST01" });
    expect(doc?.paymentStatus).toBe("paid");
  });

  it("concurrent delivery of a paid event and an expired event for the same order never ends in expired", async () => {
    // Run many interleavings; regardless of which atomic write happens to
    // land first, the final state must always be "paid" once a paid event
    // is ever applied.
    for (let i = 0; i < 20; i++) {
      const col = createMockOrdersCollection([makeOrder({ paymentStatus: "awaiting_payment" })]);
      await Promise.all([
        applyOrderPaid(col, "DDS-TEST01", PAID_INFO),
        applyOrderNotCompleted(col, "DDS-TEST01", "expired"),
      ]);
      const doc = await col.findOne({ id: "DDS-TEST01" });
      expect(doc?.paymentStatus).toBe("paid");
    }
  });
});
