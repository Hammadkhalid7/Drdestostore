import type { CartItem } from "@/context/CartContext";

export const ORDER_REVIEW_STORAGE_KEY = "dr-desta-order-review";
export const ORDER_CONFIRMATION_STORAGE_KEY = "dr-desta-order-confirmation";

// Separate from ORDER_REVIEW_STORAGE_KEY: holds just enough to decide, on
// the next proceed-to-review submit, whether it's an unchanged resubmission
// of the current attempt (reuse the key) or a new/changed one (mint a new
// key). Kept out of the OrderReviewData payload itself so it's never sent
// to the server. Cleared once an order is actually placed, so a later,
// unrelated checkout — even with coincidentally identical details — never
// reuses a completed attempt's key.
export const CHECKOUT_ATTEMPT_STORAGE_KEY = "dr-desta-checkout-attempt";

export type CheckoutAttemptFingerprint = {
  idempotencyKey: string;
  fingerprint: string;
  // The order's email, so the confirmation page can verify payment status
  // via the existing email-protected status endpoint on the Stripe-return
  // path, where no email is otherwise available (see
  // OrderConfirmationContent.tsx and src/app/api/orders/[id]/status).
  email: string;
};

export type OrderReviewData = {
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
  items: CartItem[];
  subtotal: number;
  fee: number;
  feeLabel: string;
  total: number;
  // Generated once per checkout attempt (see CheckoutContent.tsx) so the
  // server can recognize a retry/duplicate submission of the same attempt.
  idempotencyKey: string;
};

export type OrderConfirmationData = OrderReviewData & {
  orderNumber: string;
};

const ORDER_NUMBER_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ORDER_NUMBER_LENGTH = 6;

// Cryptographically secure (the Web Crypto API's getRandomValues, not
// Math.random) — this module is imported by both server code and client
// components (e.g. as a transient placeholder before the server's real
// order id comes back), so it uses the Web Crypto API rather than Node's
// `crypto` module: getRandomValues is available in both the browser and
// modern Node, while Node's `crypto` module is server-only and would break
// the client bundle. Format and length are unchanged: DDS-XXXXXX, uppercase
// alphanumeric. Uniqueness against existing orders is enforced by the
// caller (see uniqueOrderId() in ordersStore.ts), which regenerates on
// collision before an order is ever saved.
export function generateOrderNumber(): string {
  const bytes = new Uint8Array(ORDER_NUMBER_LENGTH);
  crypto.getRandomValues(bytes);

  let suffix = "";
  for (let i = 0; i < ORDER_NUMBER_LENGTH; i++) {
    suffix += ORDER_NUMBER_ALPHABET[bytes[i] % ORDER_NUMBER_ALPHABET.length];
  }
  return `DDS-${suffix}`;
}
