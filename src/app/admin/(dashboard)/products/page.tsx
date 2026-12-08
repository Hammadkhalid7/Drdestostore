import { getAllProducts } from "@/lib/productsStore";
import ProductsClient from "./ProductsClient";

export const instant = false;

export default async function AdminProductsPage() {
  const products = await getAllProducts();
  return <ProductsClient initialProducts={products} />;
}
