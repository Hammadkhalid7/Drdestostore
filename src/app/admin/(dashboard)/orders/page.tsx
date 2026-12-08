import { getAllOrders } from "@/lib/ordersStore";
import OrdersClient from "./OrdersClient";

export default function AdminOrdersPage() {
  const orders = getAllOrders();
  return <OrdersClient initialOrders={orders} />;
}
