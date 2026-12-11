import type { Metadata } from "next";
import { Suspense } from "react";
import OrderConfirmationContent from "@/components/OrderConfirmationContent";

export const metadata: Metadata = {
  // Plain string title picks up the root layout's "%s | Dr Desta Store"
  // template automatically — don't append the site name here too.
  title: "Order Confirmation",
  description: "Your Dr Desta Store order has been placed. Review your order confirmation and next steps.",
};

export default function OrderConfirmationPage() {
  return (
    <Suspense>
      <OrderConfirmationContent />
    </Suspense>
  );
}
