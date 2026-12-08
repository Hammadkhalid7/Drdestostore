"use client";

import { useState } from "react";
import { Search, Plus } from "lucide-react";
import Link from "next/link";
import ProductTable from "./ProductTable";
import type { AdminProduct } from "@/lib/productFormat";
import PageHeader from "../PageHeader";
import { BTN_PRIMARY, CARD, INPUT_FULL } from "../adminUi";

export default function ProductsClient({ initialProducts }: { initialProducts: AdminProduct[] }) {
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } else {
      setError("Failed to delete product.");
    }
  }

  const filtered = products.filter((p) =>
    `${p.name} ${p.brand}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        subtitle={`${products.length} product${products.length === 1 ? "" : "s"} in your store.`}
        action={
          <Link href="/admin/products/new" className={BTN_PRIMARY}>
            <Plus size={16} strokeWidth={2.5} />
            New product
          </Link>
        }
      />

      <div className={CARD}>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink/8 px-5 py-4">
          <div className="relative min-w-[220px] max-w-[320px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className={`${INPUT_FULL} pl-9`}
            />
          </div>
          <span className="ml-auto text-xs text-ink/40">
            {filtered.length} of {products.length} shown
          </span>
        </div>

        {error && <p className="px-5 pt-4 text-sm text-red-600">{error}</p>}

        <div className="overflow-x-auto">
          <ProductTable products={filtered} onDelete={handleDelete} />
        </div>
      </div>
    </div>
  );
}
