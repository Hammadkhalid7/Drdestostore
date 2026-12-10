import { connection } from "next/server";
import { getAllOrders } from "@/lib/ordersStore";
import OrdersClient from "./OrdersClient";

export const instant = false;

export default async function AdminOrdersPage() {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const orders = await getAllOrders();
  return <OrdersClient initialOrders={orders} />;
}
