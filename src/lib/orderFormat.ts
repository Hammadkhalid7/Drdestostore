import type { OrderReviewData } from "@/lib/orderReview";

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

export type Order = OrderReviewData & {
  id: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function parseOrderInput(body: unknown): OrderReviewData | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;

  if (typeof b.customerName !== "string" || !b.customerName.trim()) return null;
  if (typeof b.email !== "string" || !b.email.trim()) return null;
  if (!Array.isArray(b.items) || b.items.length === 0) return null;

  const items = b.items.filter(
    (item): item is OrderReviewData["items"][number] =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as Record<string, unknown>).href === "string" &&
      typeof (item as Record<string, unknown>).name === "string" &&
      typeof (item as Record<string, unknown>).price === "string" &&
      typeof (item as Record<string, unknown>).qty === "number"
  );
  if (items.length === 0) return null;

  const subtotal = Number(b.subtotal);
  const fee = Number(b.fee);
  const total = Number(b.total);
  if (!Number.isFinite(subtotal) || !Number.isFinite(fee) || !Number.isFinite(total)) {
    return null;
  }

  const str = (key: string): string =>
    typeof b[key] === "string" ? (b[key] as string).trim() : "";

  return {
    customerName: b.customerName.trim(),
    email: b.email.trim(),
    phone: str("phone"),
    country: str("country") || "United Arab Emirates",
    street: str("street"),
    apartment: str("apartment"),
    city: str("city"),
    state: str("state"),
    notes: str("notes"),
    paymentLabel: str("paymentLabel") || "Not specified",
    items,
    subtotal,
    fee,
    feeLabel: str("feeLabel"),
    total,
  };
}
