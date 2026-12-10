import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getOrderById } from "@/lib/ordersStore";
import OrderDetailClient from "./OrderDetailClient";

export const instant = false;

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
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  return <OrderDetailClient order={order} />;
}
