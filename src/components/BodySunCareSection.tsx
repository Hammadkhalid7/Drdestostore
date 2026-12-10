import { connection } from "next/server";
import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/eucerin-advanced-repair-body-lotion",
  "/product/nivea-cocoa-butter-body-lotion-twin-pack",
  "/product/anua-zero-cast-moisturizing-sunscreen-protection",
  "/product/eucerin-face-sunscreen",
];

export default async function BodySunCareSection() {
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
      eyebrow="BODY & SUN CARE"
      heading="Care that goes a little further."
      viewAllHref="/category/body-care"
      products={products}
    />
  );
}
