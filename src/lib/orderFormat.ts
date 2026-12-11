import type { OrderReviewData } from "@/lib/orderReview";
import { isKnownPaymentLabel } from "@/lib/paymentMethods";

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// Payment status is intentionally separate from the fulfillment OrderStatus
// above. It's additive: existing orders saved before this field existed
// simply don't have it (see PAYMENT_STATUS_LABELS' handling of `undefined`
// in the admin UI), and nothing here changes how OrderStatus works.
export const PAYMENT_STATUSES = [
  "awaiting_payment",
  "paid",
  "payment_failed",
  "expired",
  "session_creation_failed",
  "cod",
  "bank_transfer_pending",
  "check_pending",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  payment_failed: "Payment failed",
  expired: "Payment session expired",
  session_creation_failed: "Payment could not be started",
  cod: "Cash on delivery",
  bank_transfer_pending: "Awaiting bank transfer",
  check_pending: "Awaiting check",
};

export type Order = OrderReviewData & {
  id: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  paymentStatus?: PaymentStatus;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  // Added for duplicate-order protection. Optional: orders created before
  // this existed simply don't have them.
  idempotencyFingerprint?: string;
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

// Checkout request shape the server will actually trust: customer/address
// fields plus {href, qty} pairs. Prices, line totals, subtotal, fee and
// total are never read from the request — the API route recalculates all
// of them from MongoDB product data (see src/app/api/orders/route.ts).
export type CheckoutItemInput = { href: string; qty: number };

export type CheckoutInput = {
  customerName: string;
  email: string;
  phone: string;
  country: string;
  street: string;
  apartment: string;
  city: string;
  state: string;
  notes: string;
  paymentLabel: string;
  items: CheckoutItemInput[];
  // Opaque, client-generated per checkout attempt — see ordersStore.ts for
  // how it's used to detect and safely dedupe duplicate submissions.
  idempotencyKey: string;
};

export type CheckoutParseResult =
  | { ok: true; value: CheckoutInput }
  | { ok: false; error: string };

const MAX_NOTES_LENGTH = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TWO_WORDS_RE = /\S+\s+\S+/;

export function parseCheckoutInput(body: unknown): CheckoutParseResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Invalid request body." };
  }
  const b = body as Record<string, unknown>;

  const customerName = typeof b.customerName === "string" ? b.customerName.trim() : "";
  if (!customerName || !TWO_WORDS_RE.test(customerName)) {
    return { ok: false, error: "First and last name are required." };
  }

  const email = typeof b.email === "string" ? b.email.trim() : "";
  if (!email || !EMAIL_RE.test(email)) {
    return { ok: false, error: "A valid email address is required." };
  }

  const phone = typeof b.phone === "string" ? b.phone.trim() : "";
  if (!phone) {
    return { ok: false, error: "A phone number is required." };
  }

  const str = (key: string): string =>
    typeof b[key] === "string" ? (b[key] as string).trim() : "";

  // Required for every payment method, including COD and bank transfer,
  // which can't be fulfilled without a physical shipping address.
  // Apartment/unit stays optional.
  const street = str("street");
  if (!street) {
    return { ok: false, error: "A street address is required." };
  }

  const city = str("city");
  if (!city) {
    return { ok: false, error: "A city is required." };
  }

  const state = str("state");
  if (!state) {
    return { ok: false, error: "A state / county is required." };
  }

  const notes = str("notes");
  if (notes.length > MAX_NOTES_LENGTH) {
    return { ok: false, error: "Order notes are too long." };
  }

  const idempotencyKey = str("idempotencyKey");
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 200) {
    return { ok: false, error: "Invalid checkout session. Please restart checkout." };
  }

  const paymentLabel = str("paymentLabel");
  if (!isKnownPaymentLabel(paymentLabel)) {
    return { ok: false, error: "Invalid payment method." };
  }

  if (!Array.isArray(b.items) || b.items.length === 0) {
    return { ok: false, error: "Order must include at least one item." };
  }

  const items: CheckoutItemInput[] = [];
  for (const raw of b.items) {
    if (typeof raw !== "object" || raw === null) {
      return { ok: false, error: "Invalid item in order." };
    }
    const item = raw as Record<string, unknown>;
    const href = typeof item.href === "string" ? item.href.trim() : "";
    if (!href.startsWith("/product/")) {
      return { ok: false, error: "Invalid product reference." };
    }
    const qty = item.qty;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: "Invalid item quantity." };
    }
    items.push({ href, qty });
  }

  const mergedQtyByHref = new Map<string, number>();
  for (const item of items) {
    mergedQtyByHref.set(item.href, (mergedQtyByHref.get(item.href) ?? 0) + item.qty);
  }

  return {
    ok: true,
    value: {
      customerName,
      email,
      phone,
      country: str("country") || "United Arab Emirates",
      street,
      apartment: str("apartment"),
      city,
      state,
      notes,
      paymentLabel,
      items: Array.from(mergedQtyByHref.entries()).map(([href, qty]) => ({ href, qty })),
      idempotencyKey,
    },
  };
}
