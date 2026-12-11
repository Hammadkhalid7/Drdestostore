"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock, AlertTriangle } from "lucide-react";
import Footer from "@/components/Footer";
import type { CartItem } from "@/context/CartContext";
import {
  ORDER_CONFIRMATION_STORAGE_KEY,
  CHECKOUT_ATTEMPT_STORAGE_KEY,
  generateOrderNumber,
  type OrderConfirmationData,
  type CheckoutAttemptFingerprint,
} from "@/lib/orderReview";

type PaymentStatusInfo = { paymentStatus: string | null } | null;

const FALLBACK_ITEMS: CartItem[] = [
  {
    href: "/product/cerave-foaming-cleanser-with-hyaluronic-acid",
    name: "Cerave Foaming Cleanser with Hyaluronic Acid",
    brand: "CERAVE",
    price: "AED 50",
    image: "/products/2757-shop5.png",
    qty: 1,
  },
];

const DEFAULT_DATA: OrderConfirmationData = {
  customerName: "Amina Hassan",
  email: "amina@example.com",
  phone: "",
  country: "United Arab Emirates",
  street: "",
  apartment: "",
  city: "",
  state: "",
  notes: "",
  paymentLabel: "Credit / Debit Cards",
  items: FALLBACK_ITEMS,
  subtotal: 50,
  fee: 0,
  feeLabel: "",
  total: 50,
  idempotencyKey: "",
  orderNumber: generateOrderNumber(),
};

function parsePrice(price: string): number {
  const n = parseFloat(price.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatAmount(n: number): string {
  return n.toFixed(n % 1 === 0 ? 0 : 2);
}

export default function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<OrderConfirmationData>(DEFAULT_DATA);
  const [hasStoredData, setHasStoredData] = useState(false);
  const [paymentInfo, setPaymentInfo] = useState<PaymentStatusInfo>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(ORDER_CONFIRMATION_STORAGE_KEY);
      if (raw) {
        setData(JSON.parse(raw));
        setHasStoredData(true);
      }
    } catch {
      // ignore corrupt storage, keep defaults
    }
  }, []);

  // Payment status is never trusted from the URL — Stripe's success_url only
  // carries the order id as a lookup key, and reaching it is not itself
  // proof of a settled payment (delayed-notification payment methods can
  // redirect here before the webhook confirms anything). The actual status
  // always comes from a fresh server/database read via the email-protected
  // status endpoint (Stage 11E), never a hardcoded fallback or URL-shape
  // check. For the normal checkout flow, that email comes from this page's
  // own sessionStorage; for a return from Stripe (only `orderId` in the
  // URL), it comes from the companion checkout-attempt record written
  // before the redirect (see CheckoutContent.tsx). If neither is
  // available, the lookup — and therefore clearing the retry key below —
  // is skipped rather than guessed.
  useEffect(() => {
    const orderId = (hasStoredData && data.orderNumber) || searchParams.get("orderId");

    let email = hasStoredData ? data.email : "";
    if (!email) {
      try {
        const raw = sessionStorage.getItem(CHECKOUT_ATTEMPT_STORAGE_KEY);
        if (raw) {
          email = (JSON.parse(raw) as CheckoutAttemptFingerprint).email || "";
        }
      } catch {
        // ignore corrupt storage
      }
    }

    if (!orderId || !email) return;

    let cancelled = false;
    fetch(`/api/orders/${orderId}/status?email=${encodeURIComponent(email)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return;
        setPaymentInfo(json);
        // Only ever clear the retry key on a server-confirmed "paid"
        // status for this exact order — pending, failed, expired, a
        // lookup mismatch, or a request error (json is null) must all
        // leave it in place so a genuine retry stays possible.
        if (json?.id === orderId && json?.paymentStatus === "paid") {
          try {
            sessionStorage.removeItem(CHECKOUT_ATTEMPT_STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => {
        if (!cancelled) setPaymentInfo(null);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasStoredData]);

  const totalQty = data.items.reduce((sum, item) => sum + item.qty, 0);
  const firstItemName = data.items[0]?.name ?? "";

  const paymentStatus = paymentInfo?.paymentStatus ?? null;
  const paymentBanner =
    paymentStatus === "paid"
      ? { Icon: Check, text: "Payment confirmed.", className: "text-gold" }
      : paymentStatus === "awaiting_payment"
        ? {
            Icon: Clock,
            text: "Payment pending — we'll update you once it's confirmed.",
            className: "text-ink/60",
          }
        : paymentStatus === "payment_failed" || paymentStatus === "expired"
          ? {
              Icon: AlertTriangle,
              text: "Payment was not completed. Please contact us or try again.",
              className: "text-red-600",
            }
          : null;

  return (
    <div className="flex min-h-full flex-col bg-cream">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between px-6 py-6 sm:px-10">
          <Link href="/shop" className="text-sm text-ink/70 transition-colors hover:text-ink">
            &larr; Continue shopping
          </Link>
          <Link href="/">
            <Image
              src="/logo.png"
              alt="Dr Desta Store — Cosmetic and Beauty"
              width={819}
              height={933}
              priority
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="text-xs tracking-[0.25em] text-ink/50">CHECKOUT / PROTOTYPE</p>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-[1800px] px-6 pt-10 pb-24 sm:px-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_440px]">
            <div className="max-w-[640px]">
              <p className="text-xs tracking-[0.2em] text-ink/40">
                ILLUSTRATIVE CHECKOUT &middot; {firstItemName.toUpperCase()} &middot;{" "}
                {totalQty} ITEM{totalQty > 1 ? "S" : ""}
              </p>
              <p className="mt-6 text-xs font-semibold tracking-[0.3em] text-gold">
                YOUR ORDER
              </p>
              <h1 className="mt-4 font-display text-5xl text-ink sm:text-6xl">
                Order confirmation
              </h1>
              <p className="mt-4 text-base text-ink/60">
                A few considered steps, then back to your day.
              </p>

              <Check className="mt-14 text-gold" size={28} strokeWidth={2} />

              <h2 className="mt-6 font-display text-4xl leading-snug text-ink">
                Thank you for shopping with us.
              </h2>
              <p className="mt-4 text-base text-ink/60">
                Your order confirmation will appear here.
              </p>

              <p className="mt-8 text-xs font-semibold tracking-[0.3em] text-gold">
                ORDER #{data.orderNumber}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink/60">
                We&apos;ve received your order and our team will begin preparing it
                shortly.
              </p>

              {paymentBanner && (
                <div className={`mt-4 flex items-center gap-2 text-sm ${paymentBanner.className}`}>
                  <paymentBanner.Icon size={15} strokeWidth={2} />
                  {paymentBanner.text}
                </div>
              )}

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link
                  href="/shop"
                  className="flex items-center justify-center bg-ink px-8 py-4 text-xs font-semibold tracking-[0.2em] text-cream transition-opacity hover:opacity-80"
                >
                  CONTINUE SHOPPING
                </Link>
                <Link
                  href={`/track-order?orderId=${encodeURIComponent(data.orderNumber)}`}
                  className="flex items-center justify-center border border-ink px-8 py-4 text-xs font-semibold tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-cream"
                >
                  TRACK ORDER
                </Link>
              </div>

              <div className="mt-14 space-y-6">
                <div>
                  <p className="text-sm text-ink/60">Customer information</p>
                  <p className="mt-1 text-sm text-ink">
                    {data.customerName} &middot; {data.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-ink/60">Delivery address</p>
                  <p className="mt-1 text-sm text-ink">
                    Your entered address &middot; {data.country}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-fit bg-cream-dark p-8 lg:mt-10">
              <p className="text-xs font-semibold tracking-[0.3em] text-gold">
                YOUR BEAUTY BAG
              </p>

              <div className="mt-6 space-y-6">
                {data.items.map((item) => (
                  <div key={item.href}>
                    <h3 className="font-display text-xl leading-snug text-ink">
                      {item.name}
                    </h3>
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-ink/60">Quantity</span>
                      <span className="text-ink">{item.qty}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-ink/60">Unit price &nbsp;&middot;&nbsp; AED</span>
                      <span className="text-ink">{formatAmount(parsePrice(item.price))}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-ink/10 pt-6">
                <p className="text-sm text-ink">Items subtotal &nbsp;&middot;&nbsp; AED</p>
                <p className="text-xl text-ink">{formatAmount(data.subtotal)}</p>
              </div>

              {data.fee > 0 && (
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-ink/60">{data.feeLabel}</span>
                  <span className="text-ink">AED {formatAmount(data.fee)}</span>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-ink/60">Delivery</span>
                <span className="text-ink/60">To be confirmed</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-ink/60">Tax</span>
                <span className="text-ink/60">Where applicable</span>
              </div>

              <p className="mt-6 text-xs leading-relaxed text-ink/40">
                Final total is confirmed once delivery and any applicable taxes have
                been calculated.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
