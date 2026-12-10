import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getAllProducts, getProductBySlug } from "@/lib/products";
import type { AdminProduct } from "@/lib/productFormat";
import { buildProductMetadata, buildProductJsonLd, buildBreadcrumbJsonLd } from "@/lib/seo";
import ProductDetailView from "./ProductDetailView";

function getRelatedProducts(
  allProducts: AdminProduct[],
  product: AdminProduct,
  slug: string
) {
  const others = allProducts.filter((p) => p.href !== `/product/${slug}`);

  const related = others.filter((p) =>
    p.categories?.some((c) => product.categories?.includes(c))
  );
  const unrelated = others.filter(
    (p) => !p.categories?.some((c) => product.categories?.includes(c))
  );
  return [...related, ...unrelated].slice(0, 4);
}

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return buildProductMetadata(product);
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // See components/NewArrivalsSection.tsx — connection() opts this
  // request-time MongoDB read out of prerendering.
  await connection();
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const allProducts = await getAllProducts();
  const related = getRelatedProducts(allProducts, product, slug);

  const productJsonLd = buildProductJsonLd(product);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Shop All", path: "/shop" },
    { name: product.name, path: product.href },
  ]);

  return (
    <div className="flex min-h-full flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Navbar bg="white" />
      <main className="flex-1">
        <ProductDetailView product={product} relatedProducts={related} />
      </main>
      <Footer />
    </div>
  );
}
