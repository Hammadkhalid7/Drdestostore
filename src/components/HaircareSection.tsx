import { connection } from "next/server";
import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/mielle-organics-rosemary-mint-scalp-hair-oil",
  "/product/mielle-rosemary-mint-hair-masque",
  "/product/tresemme-shampoo-pro-collection",
  "/product/shiseido-fino-premium-beauty-conditioner",
];

export default async function HaircareSection() {
  // See NewArrivalsSection.tsx — connection() opts this request-time
  // MongoDB read out of prerendering.
  await connection();
  const allProducts = await getAllProducts();
  const byHref = new Map(allProducts.map((p) => [p.href, p]));
  const products: Product[] = ORDERED_HREFS.map((href) => byHref.get(href)).filter(
    (p): p is NonNullable<typeof p> => p !== undefined
  );

  return (
    <ProductGridSection
      eyebrow="ROOTED IN ROUTINE"
      heading="Give your hair a little more care."
      viewAllHref="/category/haircare"
      products={products}
    />
  );
}
