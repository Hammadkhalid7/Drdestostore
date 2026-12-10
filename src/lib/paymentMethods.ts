// Single source of truth for checkout payment methods, shared between the
// checkout UI (CheckoutContent) and server-side order validation. The server
// never trusts a client-submitted fee — it looks up the fee for the
// submitted label here.
export const PAYMENT_METHODS = [
  {
    id: "card",
    label: "Credit / Debit Cards",
    badges: ["AMEX", "DISCOVER", "VISA", "MASTERCARD"],
  },
  {
    id: "check",
    label: "Check payments",
    description:
      "Please send a check to Store Name, Store Street, Store Town, Store State / County, Store Postcode.",
  },
  {
    id: "bank",
    label: "Direct bank transfer",
    description:
      "Make your payment directly into our bank account. Please use your Order ID as the payment reference. Your order will not be shipped until the funds have cleared in our account.",
  },
  {
    id: "cod",
    label: "Cash on delivery",
    description: "Pay with cash upon delivery.",
    fee: 20,
  },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentMethodId = PaymentMethod["id"];

export function isKnownPaymentLabel(value: unknown): value is PaymentMethod["label"] {
  return (
    typeof value === "string" &&
    PAYMENT_METHODS.some((method) => method.label === value)
  );
}

export function getFeeForLabel(label: string): number {
  const method = PAYMENT_METHODS.find((m) => m.label === label);
  return method && "fee" in method ? method.fee : 0;
}

// The initial payment status a newly created order should get, based on the
// method the customer chose. Only "card" goes through Stripe — the other
// three keep their existing, non-Stripe fulfillment behavior unchanged and
// simply get a descriptive payment-status label for the admin UI.
export function getInitialPaymentStatusForLabel(
  label: string
): "awaiting_payment" | "cod" | "bank_transfer_pending" | "check_pending" {
  const method = PAYMENT_METHODS.find((m) => m.label === label);
  switch (method?.id) {
    case "cod":
      return "cod";
    case "bank":
      return "bank_transfer_pending";
    case "check":
      return "check_pending";
    case "card":
    default:
      return "awaiting_payment";
  }
}
