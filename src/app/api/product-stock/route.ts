import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/products";

const MAX_HREFS = 50;

// Public, read-only stock lookup for the cart. Returns only availability and
// the stock count already shipped to the browser on every product page.
export async function GET(request: Request) {
  const hrefs = new URL(request.url).searchParams
    .getAll("href")
    .filter((h) => h.startsWith("/product/"))
    .slice(0, MAX_HREFS);

  if (hrefs.length === 0) {
    return NextResponse.json({ ok: true, stock: {} });
  }

  try {
    const wanted = new Set(hrefs);
    const products = await getAllProducts();
    const stock: Record<string, { stock: number; available: boolean }> = {};
    for (const p of products) {
      if (wanted.has(p.href)) {
        stock[p.href] = {
          stock: Math.max(0, Math.floor(Number(p.stock) || 0)),
          available: p.available ?? true,
        };
      }
    }
    return NextResponse.json({ ok: true, stock });
  } catch {
    return NextResponse.json({ ok: false, message: "Could not load stock." }, { status: 500 });
  }
}
