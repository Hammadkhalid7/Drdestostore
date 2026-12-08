import fs from "fs";
import path from "path";
import { generateOrderNumber, type OrderReviewData } from "@/lib/orderReview";
import { type Order, type OrderStatus } from "@/lib/orderFormat";

// File-backed store for now. When MongoDB is connected, replace the
// read/write functions below with database queries — every API route and
// admin UI page calls only the exported functions in this file, so nothing
// else needs to change.
const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "orders.json");

function ensureStoreFile(): void {
  if (!fs.existsSync(STORE_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify([], null, 2));
  }
}

function readAll(): Order[] {
  ensureStoreFile();
  const raw = fs.readFileSync(STORE_FILE, "utf-8");
  return JSON.parse(raw) as Order[];
}

function writeAll(orders: Order[]): void {
  fs.writeFileSync(STORE_FILE, JSON.stringify(orders, null, 2));
}

function uniqueOrderId(existing: Order[]): string {
  let id = generateOrderNumber();
  while (existing.some((o) => o.id === id)) {
    id = generateOrderNumber();
  }
  return id;
}

export function getAllOrders(): Order[] {
  return [...readAll()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getOrderById(id: string): Order | undefined {
  return readAll().find((o) => o.id === id);
}

export function createOrder(input: OrderReviewData): Order {
  const orders = readAll();
  const now = new Date().toISOString();
  const order: Order = {
    ...input,
    id: uniqueOrderId(orders),
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  orders.push(order);
  writeAll(orders);
  return order;
}

export function updateOrderStatus(id: string, status: OrderStatus): Order | null {
  const orders = readAll();
  const index = orders.findIndex((o) => o.id === id);
  if (index === -1) return null;

  const updated: Order = {
    ...orders[index],
    status,
    updatedAt: new Date().toISOString(),
  };
  orders[index] = updated;
  writeAll(orders);
  return updated;
}
