import { NextResponse } from "next/server";
import { createOrder } from "@/lib/ordersStore";
import { parseOrderInput } from "@/lib/orderFormat";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = parseOrderInput(body);
  if (!input) {
    return NextResponse.json({ error: "Invalid order data." }, { status: 400 });
  }

  const order = createOrder(input);
  return NextResponse.json({ order }, { status: 201 });
}
