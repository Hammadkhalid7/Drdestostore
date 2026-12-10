import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/productsStore";
import { getAllCategories } from "@/lib/categoriesStore";
import ProductForm from "../../ProductForm";
import PageHeader from "../../../PageHeader";
import { BTN_SECONDARY } from "../../../adminUi";

export const instant = false;

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-ink/50">Loading product...</div>}>
      <EditProductForm params={params} />
    </Suspense>
  );
}

async function EditProductForm({ params }: { params: Promise<{ id: string }> }) {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();
  const categories = await getAllCategories();

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Edit product"
        subtitle={product.name}
        action={
          <Link href="/admin/products" className={BTN_SECONDARY}>
            <ArrowLeft size={15} />
            Back to products
          </Link>
        }
      />
      <ProductForm mode="edit" initial={product} categoryOptions={categories} />
    </div>
  );
}
