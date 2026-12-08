import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getAllProducts, getProductBySlug } from "@/lib/products";
import type { AdminProduct } from "@/lib/productFormat";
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

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const allProducts = await getAllProducts();
  const related = getRelatedProducts(allProducts, product, slug);

  return (
    <div className="flex min-h-full flex-col bg-white">
      <Navbar bg="white" />
      <main className="flex-1">
        <ProductDetailView product={product} relatedProducts={related} />
      </main>
      <Footer />
    </div>
  );
}
