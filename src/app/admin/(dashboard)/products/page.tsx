import { connection } from "next/server";
import { getAllProducts } from "@/lib/productsStore";
import ProductsClient from "./ProductsClient";

export const instant = false;

export default async function AdminProductsPage() {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const products = await getAllProducts();
  return <ProductsClient initialProducts={products} />;
}
