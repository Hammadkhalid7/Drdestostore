import { connection } from "next/server";
import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/tresemme-shampoo-pro-collection",
  "/product/now-solutions-castor-oil",
  "/product/now-vegetable-glycerin",
  "/product/now-solutions-almond-oil",
];

export default async function NewArrivalsSection() {
  // MongoDB's driver touches the current time internally during queries,
  // which Cache Components' static prerendering treats as disallowed
  // synchronous IO. connection() opts this section out of the static-shell
  // attempt so it renders at request time instead (Next's own fix for this
  // exact error — see migrating-to-cache-components.md).
  await connection();
  const allProducts = await getAllProducts();
  const byHref = new Map(allProducts.map((p) => [p.href, p]));
  const products: Product[] = ORDERED_HREFS.map((href) => byHref.get(href)).filter(
    (p): p is NonNullable<typeof p> => p !== undefined
  );

  return (
    <ProductGridSection
      eyebrow="JUST DISCOVERED"
      heading="New to your routine."
      viewAllHref="/new-arrivals"
      products={products}
    />
  );
}
