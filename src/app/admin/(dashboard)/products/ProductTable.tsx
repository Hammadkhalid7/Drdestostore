"use client";

import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { LOW_STOCK_THRESHOLD, type AdminProduct } from "@/lib/productFormat";
import { TABLE_HEAD, TABLE_CELL } from "../adminUi";

type Props = {
  products: AdminProduct[];
  showActions?: boolean;
  onDelete?: (id: string, name: string) => void;
};

type StockState = "ok" | "low" | "out";

function stockState(p: AdminProduct): StockState {
  if (p.available === false || p.stock === 0) return "out";
  if (p.stock <= LOW_STOCK_THRESHOLD) return "low";
  return "ok";
}

const TAG_STYLES: Record<StockState, string> = {
  ok: "bg-[#eef4ec] text-[#5c7653]",
  low: "bg-[#fff4e5] text-[#9b6b2d]",
  out: "bg-[#faeded] text-[#a34b4b]",
};

const TAG_LABELS: Record<StockState, string> = {
  ok: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

export default function ProductTable({ products, showActions = true, onDelete }: Props) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <PackageSearch size={28} className="text-ink/20" strokeWidth={1.5} />
        <p className="text-sm text-ink/50">No products found.</p>
      </div>
    );
  }

  return (
    <table className="w-full min-w-[640px] border-collapse text-left">
      <thead>
        <tr>
          <th className={TABLE_HEAD}>Product</th>
          <th className={TABLE_HEAD}>Brand</th>
          <th className={TABLE_HEAD}>Regular price</th>
          <th className={TABLE_HEAD}>Sale price</th>
          <th className={TABLE_HEAD}>Stock</th>
          <th className={TABLE_HEAD}>Status</th>
          {showActions && <th className={TABLE_HEAD}>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {products.map((p) => {
          const state = stockState(p);
          return (
            <tr key={p.id} className="transition-colors hover:bg-cream/40">
              <td className={TABLE_CELL}>
                <div className="flex min-w-[190px] items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-ink/8 bg-cream text-[11px] font-semibold text-ink/40">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      "DR"
                    )}
                  </div>
                  <span className="font-semibold text-ink">{p.name}</span>
                </div>
              </td>
              <td className={`${TABLE_CELL} text-ink/60`}>{p.brand}</td>
              <td className={`${TABLE_CELL} text-ink/60`}>{p.oldPrice || "—"}</td>
              <td className={`${TABLE_CELL} text-ink/60`}>{p.price || "—"}</td>
              <td className={`${TABLE_CELL} text-ink/60`}>{p.stock}</td>
              <td className={TABLE_CELL}>
                <span className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium ${TAG_STYLES[state]}`}>
                  {TAG_LABELS[state]}
                </span>
              </td>
              {showActions && (
                <td className={TABLE_CELL}>
                  <div className="flex gap-2 whitespace-nowrap">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0"
                    >
                      Edit
                    </Link>
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(p.id, p.name)}
                        className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-all duration-150 hover:-translate-y-px hover:border-red-400 hover:bg-red-50 hover:shadow-sm active:translate-y-0"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
