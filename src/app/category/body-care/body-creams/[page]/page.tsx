import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryContent, {
  getCategoryTotalPages,
  isValidCategoryPage,
} from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { BODY_CREAMS_PAGE_PROPS } from "../config";

export const instant = false;

export function generateStaticParams() {
  const totalPages = getCategoryTotalPages("body-creams");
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
    name: BODY_CREAMS_PAGE_PROPS.breadcrumbLabel,
    description: BODY_CREAMS_PAGE_PROPS.subheading,
    path: BODY_CREAMS_PAGE_PROPS.basePath,
    page: Number(page),
  });
}

export default async function BodyCreamsPagedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!isValidCategoryPage("body-creams", page)) {
    notFound();
  }

  return <CategoryContent page={page} {...BODY_CREAMS_PAGE_PROPS} />;
}
