import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SOAPS_CLEANSERS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SOAPS_CLEANSERS_PAGE_PROPS.breadcrumbLabel,
  description: SOAPS_CLEANSERS_PAGE_PROPS.subheading,
  path: SOAPS_CLEANSERS_PAGE_PROPS.basePath,
});

export default function SoapsCleanserPage() {
  return <CategoryContent page={1} {...SOAPS_CLEANSERS_PAGE_PROPS} />;
}

