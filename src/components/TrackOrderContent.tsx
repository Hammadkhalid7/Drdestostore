"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import { Check, X } from "lucide-react";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/orderFormat";

type TrackedOrder = {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  createdAt: string;
};

const PROGRESS_STEPS: OrderStatus[] = ["pending", "processing", "shipped", "delivered"];

function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="mt-8 flex items-center gap-3 border border-red-700/20 bg-red-50 px-5 py-4">
        <X size={18} className="shrink-0 text-red-700/80" strokeWidth={2} />
        <p className="text-sm text-red-700/80">This order has been cancelled.</p>
      </div>
    );
  }

  const currentIndex = PROGRESS_STEPS.indexOf(status);

  return (
    <div className="mt-10">
      <div className="flex items-center">
        {PROGRESS_STEPS.map((step, i) => {
          const done = i <= currentIndex;
          const isLast = i === PROGRESS_STEPS.length - 1;
          return (
            <div key={step} className={`flex items-center ${isLast ? "" : "flex-1"}`}>
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs sm:h-8 sm:w-8 ${
                    done
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/20 bg-white text-ink/30"
                  }`}
                >
                  {done ? <Check size={14} strokeWidth={2.5} /> : i + 1}
                </div>
                <p
                  className={`mt-2 w-16 text-center text-[10px] leading-tight tracking-[0.05em] sm:w-20 sm:text-xs ${
                    done ? "text-ink" : "text-ink/40"
                  }`}
                >
                  {ORDER_STATUS_LABELS[step]}
                </p>
              </div>
              {!isLast && (
                <div
                  className={`mx-1 h-[2px] flex-1 sm:mx-2 ${i < currentIndex ? "bg-ink" : "bg-ink/15"}`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState(() => searchParams.get("orderId") ?? "");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmedId = orderId.trim();
    const trimmedEmail = email.trim();
    if (!trimmedId || !trimmedEmail) {
      setError("Please enter both your order number and email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(trimmedId)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.order) {
        setError(json?.error || "We couldn't find a matching order. Please check your details.");
        return;
      }
      setResult(json.order);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-cream">
      <Navbar />
      <main className="flex-1">
        <Reveal className="mx-auto max-w-[1800px] px-6 pt-10 pb-10 sm:px-10">
          <p className="text-xs font-semibold tracking-[0.3em] text-gold">ORDER STATUS</p>
          <h1 className="mt-4 font-display text-4xl text-ink sm:text-5xl">Track your order.</h1>
          <p className="mt-4 max-w-xl text-base text-ink/60">
            Enter your order number and the email address you used at checkout.
          </p>
        </Reveal>

        <div className="mx-auto max-w-[1800px] px-6 pb-24 sm:px-10">
          <div className="mx-auto max-w-[560px]">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="orderId" className="mb-1.5 block text-xs text-ink/60">
                  Order number
                </label>
                <input
                  id="orderId"
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="e.g. DDS-7K2X9F"
                  className="w-full border border-ink/20 bg-transparent px-4 py-3 text-sm text-ink placeholder-ink/30 outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs text-ink/60">
                  Email address used at checkout
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full border border-ink/20 bg-transparent px-4 py-3 text-sm text-ink placeholder-ink/30 outline-none focus:border-ink"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-ink py-4 text-xs font-semibold tracking-[0.2em] text-cream transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "CHECKING..." : "TRACK ORDER"}
              </button>
            </form>

            {error && (
              <p className="mt-6 border border-red-700/20 bg-red-50 px-5 py-4 text-sm text-red-700/80">
                {error}
              </p>
            )}

            {result && (
              <div className="mt-10 border border-ink/10 bg-white p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-[0.3em] text-gold">
                  ORDER #{result.id}
                </p>
                <p className="mt-2 text-sm text-ink/60">
                  Placed on{" "}
                  {new Date(result.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>

                <OrderProgress status={result.status} />

                <p className="mt-8 text-sm text-ink/60">
                  Payment:{" "}
                  <span className="text-ink">
                    {result.paymentStatus
                      ? PAYMENT_STATUS_LABELS[result.paymentStatus]
                      : "Legacy / Not recorded"}
                  </span>
                </p>

                <p className="mt-6 text-xs leading-relaxed text-ink/40">
                  This reflects our team&apos;s current fulfillment status, not live
                  courier tracking. For more detail, please{" "}
                  <a href="/contact" className="underline hover:text-ink">
                    contact us
                  </a>
                  .
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
