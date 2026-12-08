import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrderById } from "@/lib/ordersStore";
import OrderDetailClient from "./OrderDetailClient";

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-ink/50">Loading order...</div>}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = getOrderById(id);
  if (!order) notFound();

  return <OrderDetailClient order={order} />;
}
