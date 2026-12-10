import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BrandContent, { getBrandTotalPages, isValidBrandPage } from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export function generateStaticParams() {
  const totalPages = getBrandTotalPages("eucerin");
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
    name: "Eucerin",
    description: "Shop Eucerin at Dr Desta Store.",
    path: "/brand/eucerin",
    page: Number(page),
  });
}

export default async function EucerinBrandPagedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!isValidBrandPage("eucerin", page)) {
    notFound();
  }

  return <BrandContent brandSlug="eucerin" page={page} basePath="/brand/eucerin" displayName="Eucerin" />;
}
