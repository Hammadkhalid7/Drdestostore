import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SHAMPOOS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SHAMPOOS_PAGE_PROPS.breadcrumbLabel,
  description: SHAMPOOS_PAGE_PROPS.subheading,
  path: SHAMPOOS_PAGE_PROPS.basePath,
});

export default function ShampoosPage() {
  return <CategoryContent page={1} {...SHAMPOOS_PAGE_PROPS} />;
}

