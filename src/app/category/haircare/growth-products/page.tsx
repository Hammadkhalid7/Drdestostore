import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { HAIR_GROWTH_PRODUCTS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: HAIR_GROWTH_PRODUCTS_PAGE_PROPS.breadcrumbLabel,
  description: HAIR_GROWTH_PRODUCTS_PAGE_PROPS.subheading,
  path: HAIR_GROWTH_PRODUCTS_PAGE_PROPS.basePath,
});

export default function HairGrowthProductsPage() {
  return <CategoryContent page={1} {...HAIR_GROWTH_PRODUCTS_PAGE_PROPS} />;
}

