import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SKINCARE_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SKINCARE_PAGE_PROPS.breadcrumbLabel,
  description: SKINCARE_PAGE_PROPS.subheading,
  path: SKINCARE_PAGE_PROPS.basePath,
});

export default function AllSkincarePage() {
  return <CategoryContent page={1} {...SKINCARE_PAGE_PROPS} />;
}

