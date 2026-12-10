import { connection } from "next/server";
import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/cerave-foaming-cleanser-with-hyaluronic-acid",
  "/product/cerave-moisturizing-cream-with-hyaluronic-acid",
  "/product/anua-7-rice-ceramide-barrier-serum",
  "/product/la-roche-posay-anthelios-uvmune",
];

export default async function SkincareSection() {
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
      eyebrow="THE SKINCARE EDIT"
      heading="Start with the essentials."
      viewAllHref="/category/skincare"
      products={products}
    />
  );
}
