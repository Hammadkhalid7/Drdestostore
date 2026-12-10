import type { Metadata } from "next";
import { Suspense } from "react";
import OrderConfirmationContent from "@/components/OrderConfirmationContent";

export const metadata: Metadata = {
  title: "Order Confirmation | Dr Desta Store",
  description: "A simulated order confirmation for the Dr Desta Store checkout prototype.",
};

export default function OrderConfirmationPage() {
  return (
    <Suspense>
      <OrderConfirmationContent />
    </Suspense>
  );
}
