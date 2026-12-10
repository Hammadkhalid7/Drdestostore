import type { CartItem } from "@/context/CartContext";

export const ORDER_REVIEW_STORAGE_KEY = "dr-desta-order-review";
export const ORDER_CONFIRMATION_STORAGE_KEY = "dr-desta-order-confirmation";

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
