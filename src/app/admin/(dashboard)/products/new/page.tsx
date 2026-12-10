import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import ProductForm from "../ProductForm";
import PageHeader from "../../PageHeader";
import { BTN_SECONDARY } from "../../adminUi";
import { getAllCategories } from "@/lib/categoriesStore";

export const instant = false;

export default async function NewProductPage() {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const categories = await getAllCategories();

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Add product"
        subtitle="Fill in the basic product information."
        action={
          <Link href="/admin/products" className={BTN_SECONDARY}>
            <ArrowLeft size={15} />
            Back to products
          </Link>
        }
      />
      <ProductForm mode="create" categoryOptions={categories} />
    </div>
  );
}
