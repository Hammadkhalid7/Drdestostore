import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/products";

// Temporary test endpoint for the storefront's read-only Mongo product data
// layer. Returns a count and a small sample only — no credentials, no
// sensitive error detail.
export async function GET() {
  try {
    const products = await getAllProducts();

    return NextResponse.json({
      ok: true,
      count: products.length,
      sample: products.slice(0, 5).map((p) => ({ id: p.id, name: p.name })),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "Could not load products.",
      },
      { status: 500 }
    );
  }
}
