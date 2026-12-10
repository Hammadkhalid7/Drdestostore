"use client";

import Link from "next/link";
import { ClipboardList, ArrowRight } from "lucide-react";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/orderFormat";
import { TABLE_HEAD, TABLE_CELL } from "../adminUi";

type Props = {
  orders: Order[];
};

const TAG_STYLES: Record<OrderStatus, string> = {
  pending: "bg-[#fff4e5] text-[#9b6b2d]",
  processing: "bg-[#eaf1fb] text-[#3b6aa0]",
  shipped: "bg-[#f1ecfa] text-[#6b50a0]",
  delivered: "bg-[#eef4ec] text-[#5c7653]",
  cancelled: "bg-[#faeded] text-[#a34b4b]",
};

const PAYMENT_TAG_STYLES: Record<PaymentStatus, string> = {
  awaiting_payment: "bg-[#fff4e5] text-[#9b6b2d]",
  paid: "bg-[#eef4ec] text-[#5c7653]",
  payment_failed: "bg-[#faeded] text-[#a34b4b]",
  expired: "bg-[#faeded] text-[#a34b4b]",
  session_creation_failed: "bg-[#faeded] text-[#a34b4b]",
  cod: "bg-[#eaf1fb] text-[#3b6aa0]",
  bank_transfer_pending: "bg-[#eaf1fb] text-[#3b6aa0]",
  check_pending: "bg-[#eaf1fb] text-[#3b6aa0]",
};

function PaymentStatusTag({ paymentStatus }: { paymentStatus?: PaymentStatus }) {
  if (!paymentStatus) {
    return (
      <span className="whitespace-nowrap rounded-md bg-ink/5 px-2.5 py-1 text-[11px] font-medium text-ink/40">
        Legacy / Not recorded
      </span>
    );
  }
  return (
    <span
      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium ${PAYMENT_TAG_STYLES[paymentStatus]}`}
    >
      {PAYMENT_STATUS_LABELS[paymentStatus]}
    </span>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

export default function OrderTable({ orders }: Props) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <ClipboardList size={28} className="text-ink/20" strokeWidth={1.5} />
        <p className="text-sm text-ink/50">No orders found.</p>
      </div>
    );
  }

  return (
    <table className="w-full min-w-[740px] border-collapse text-left">
      <thead>
        <tr>
          <th className={TABLE_HEAD}>Order</th>
          <th className={TABLE_HEAD}>Customer</th>
          <th className={TABLE_HEAD}>Date</th>
          <th className={TABLE_HEAD}>Items</th>
          <th className={TABLE_HEAD}>Total</th>
          <th className={TABLE_HEAD}>Status</th>
          <th className={TABLE_HEAD}>Payment</th>
          <th className={TABLE_HEAD}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => {
          const totalQty = o.items.reduce((sum, item) => sum + item.qty, 0);
          return (
            <tr key={o.id} className="transition-colors hover:bg-cream/40">
              <td className={TABLE_CELL}>
                <span className="font-semibold text-ink">{o.id}</span>
              </td>
              <td className={TABLE_CELL}>
                <div className="flex flex-col">
                  <span className="text-ink">{o.customerName}</span>
                  <span className="text-ink/40">{o.email}</span>
                </div>
              </td>
              <td className={`${TABLE_CELL} text-ink/60 whitespace-nowrap`}>{formatDate(o.createdAt)}</td>
              <td className={`${TABLE_CELL} text-ink/60`}>
                {totalQty} item{totalQty > 1 ? "s" : ""}
              </td>
              <td className={`${TABLE_CELL} whitespace-nowrap font-semibold text-ink`}>AED {o.total.toFixed(2)}</td>
              <td className={TABLE_CELL}>
                <span className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium ${TAG_STYLES[o.status]}`}>
                  {ORDER_STATUS_LABELS[o.status]}
                </span>
              </td>
              <td className={TABLE_CELL}>
                <PaymentStatusTag paymentStatus={o.paymentStatus} />
              </td>
              <td className={TABLE_CELL}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0"
                >
                  View
                  <ArrowRight size={12} />
                </Link>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
