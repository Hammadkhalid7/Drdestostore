"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import OrderTable from "./OrderTable";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@/lib/orderFormat";
import PageHeader from "../PageHeader";
import { CARD, INPUT, INPUT_FULL } from "../adminUi";

export default function OrdersClient({ initialOrders }: { initialOrders: Order[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  const filtered = initialOrders.filter((o) => {
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    const matchesSearch = `${o.id} ${o.customerName} ${o.email}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Orders"
        title="Orders"
        subtitle={`${initialOrders.length} order${initialOrders.length === 1 ? "" : "s"} placed through checkout.`}
      />

      <div className={CARD}>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink/8 px-5 py-4">
          <div className="relative min-w-[220px] max-w-[320px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order ID, name or email..."
              className={`${INPUT_FULL} pl-9`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | "all")}
            className={INPUT}
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <span className="ml-auto text-xs text-ink/40">
            {filtered.length} of {initialOrders.length} shown
          </span>
        </div>

        <div className="overflow-x-auto">
          <OrderTable orders={filtered} />
        </div>
      </div>
    </div>
  );
}
