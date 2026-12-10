import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BrandContent, { getBrandTotalPages, isValidBrandPage } from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export function generateStaticParams() {
  const totalPages = getBrandTotalPages("the-ordinary");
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
    name: "The Ordinary",
    description: "Shop The Ordinary at Dr Desta Store.",
    path: "/brand/the-ordinary",
    page: Number(page),
  });
}

export default async function TheOrdinaryBrandPagedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!isValidBrandPage("the-ordinary", page)) {
    notFound();
  }

  return (
    <BrandContent brandSlug="the-ordinary" page={page} basePath="/brand/the-ordinary" displayName="The Ordinary" />
  );
}
