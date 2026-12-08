import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/tresemme-shampoo-pro-collection",
  "/product/now-solutions-castor-oil",
  "/product/now-vegetable-glycerin",
  "/product/now-solutions-almond-oil",
];

export default async function NewArrivalsSection() {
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
