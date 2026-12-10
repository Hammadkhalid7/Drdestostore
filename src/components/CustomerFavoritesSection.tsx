import { connection } from "next/server";
import ProductGridSection, { type Product } from "@/components/ProductGridSection";
import { getAllProducts } from "@/lib/products";

const ORDERED_HREFS = [
  "/product/amalico-batana-oil",
  "/product/bepanthen-moisturizing-cream",
  "/product/emami-7-oils-in-one",
  "/product/dove-moisturising-soap",
];

export default async function CustomerFavoritesSection() {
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
      eyebrow="CUSTOMER-REVIEWED FINDS"
      heading="Your next favorite, waiting."
      mobileHeading={<>Your next<br />favorite, waiting.</>}
      viewAllHref="/shop"
      products={products}
    />
  );
}
