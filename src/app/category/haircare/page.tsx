import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { HAIRCARE_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: HAIRCARE_PAGE_PROPS.breadcrumbLabel,
  description: HAIRCARE_PAGE_PROPS.subheading,
  path: HAIRCARE_PAGE_PROPS.basePath,
});

export default function AllHaircarePage() {
  return <CategoryContent page={1} {...HAIRCARE_PAGE_PROPS} />;
}

