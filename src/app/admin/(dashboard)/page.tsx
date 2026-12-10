import type { ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Package, CheckCircle2, AlertTriangle, ShoppingBag, Clock, Plus, ArrowRight } from "lucide-react";
import { getAllProducts } from "@/lib/productsStore";
import { getAllOrders } from "@/lib/ordersStore";
import ProductTable from "./products/ProductTable";
import OrderTable from "./orders/OrderTable";
import PageHeader from "./PageHeader";
import StatCard from "./StatCard";
import { BTN_PRIMARY, BTN_SMALL_SECONDARY, CARD } from "./adminUi";

function SectionCard({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3 border-b border-ink/8 px-5 py-4">
        <h2 className="m-0 font-display text-lg text-ink">{title}</h2>
        <Link href={href} className={BTN_SMALL_SECONDARY}>
          View all
          <ArrowRight size={13} />
        </Link>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export const instant = false;

export default async function AdminOverviewPage() {
  // MongoDB's driver touches the current time internally (e.g. BSON
  // timestamps) during connection/queries, which Cache Components' static
  // prerendering treats as disallowed synchronous IO — instant = false does
  // not clear this. connection() opts this request-time admin page out of
  // the static-shell attempt entirely, matching Next's own guidance for
  // this exact error (see migrating-to-cache-components.md).
  await connection();
  const products = await getAllProducts();
  const total = products.length;
  const available = products.filter((p) => p.available !== false).length;
  const alerts = products.filter((p) => p.stock < 7);
  const recent = [...products].slice(-5).reverse();

  const orders = await getAllOrders();
  const pendingOrders = orders.filter((o) => o.status === "pending" || o.status === "processing");
  const recentOrders = orders.slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title="Store overview"
        subtitle="A snapshot of your orders, products and stock."
        action={
          <Link href="/admin/products/new" className={BTN_PRIMARY}>
            <Plus size={16} strokeWidth={2.5} />
            New product
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={ShoppingBag} label="Total orders" value={orders.length} tone="info" />
        <StatCard
          icon={Clock}
          label="Awaiting action"
          value={pendingOrders.length}
          tone={pendingOrders.length > 0 ? "warning" : "good"}
          hint={pendingOrders.length > 0 ? "Needs review" : "All caught up"}
        />
        <StatCard icon={Package} label="Total products" value={total} />
        <StatCard icon={CheckCircle2} label="Published" value={available} tone="good" />
        <StatCard
          icon={AlertTriangle}
          label="Low / no stock"
          value={alerts.length}
          tone={alerts.length > 0 ? "warning" : "good"}
        />
      </div>

      <div className="space-y-6">
        <SectionCard title="Recent orders" href="/admin/orders">
          <OrderTable orders={recentOrders} />
        </SectionCard>

        <SectionCard title="Stock to check" href="/admin/products">
          <ProductTable products={alerts} showActions={false} />
        </SectionCard>

        <SectionCard title="Recently added products" href="/admin/products">
          <ProductTable products={recent} showActions={false} />
        </SectionCard>
      </div>
    </div>
  );
}
