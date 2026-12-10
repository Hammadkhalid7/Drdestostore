import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ShopAllContent, { getTotalPages, isValidPage } from "@/components/ShopAllContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export function generateStaticParams() {
  const totalPages = getTotalPages();
  return Array.from({ length: Math.max(1, totalPages - 1) }, (_, i) => ({
    page: String(i + 2),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  return buildCategoryMetadata({
    name: "Shop All",
    description: "A considered collection of skincare, haircare and personal-care essentials.",
    path: "/shop",
    page: Number(page),
  });
}

export default async function ShopAllPagedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!isValidPage(page)) {
    notFound();
  }

  return <ShopAllContent page={page} />;
}
