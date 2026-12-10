import type { Metadata } from "next";
import { Suspense } from "react";
import TrackOrderContent from "@/components/TrackOrderContent";

export const metadata: Metadata = {
  title: "Track Your Order | Dr Desta Store",
  description: "Enter your order number and email address to check your order's fulfillment status.",
};

export default function TrackOrderPage() {
  return (
    <Suspense>
      <TrackOrderContent />
    </Suspense>
  );
}
