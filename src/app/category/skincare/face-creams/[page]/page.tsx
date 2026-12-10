import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryContent, {
  getCategoryTotalPages,
  isValidCategoryPage,
} from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { FACE_CREAMS_PAGE_PROPS } from "../config";

export const instant = false;

export function generateStaticParams() {
  const totalPages = getCategoryTotalPages("face-creams");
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
    name: FACE_CREAMS_PAGE_PROPS.breadcrumbLabel,
    description: FACE_CREAMS_PAGE_PROPS.subheading,
    path: FACE_CREAMS_PAGE_PROPS.basePath,
    page: Number(page),
  });
}

export default async function FaceCreamsPagedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!isValidCategoryPage("face-creams", page)) {
    notFound();
  }

  return <CategoryContent page={page} {...FACE_CREAMS_PAGE_PROPS} />;
}
