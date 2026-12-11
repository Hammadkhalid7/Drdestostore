import type { Metadata } from "next";
import CheckoutContent from "@/components/CheckoutContent";

export const metadata: Metadata = {
  // Plain string title picks up the root layout's "%s | Dr Desta Store"
  // template automatically — don't append the site name here too.
  title: "Checkout",
  description: "Complete your Dr Desta Store order securely using your preferred payment method.",
};

export default function CheckoutPage() {
  return <CheckoutContent />;
}
