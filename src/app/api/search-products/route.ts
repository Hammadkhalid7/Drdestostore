import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/products";

// Server-side product feed for the client-side SearchOverlay. Returns only
// the fields the search UI needs — no credentials, no sensitive error detail.
export async function GET() {
  try {
    const products = await getAllProducts();

    return NextResponse.json({
      ok: true,
      products: products.map((p) => ({
        href: p.href,
        name: p.name,
        brand: p.brand,
        description: p.description,
        price: p.price,
        image: p.image,
        available: p.available ?? true,
        stock: p.stock,
      })),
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
