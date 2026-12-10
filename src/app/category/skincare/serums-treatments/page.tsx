import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SERUMS_TREATMENTS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SERUMS_TREATMENTS_PAGE_PROPS.breadcrumbLabel,
  description: SERUMS_TREATMENTS_PAGE_PROPS.subheading,
  path: SERUMS_TREATMENTS_PAGE_PROPS.basePath,
});

export default function SerumsTreatmentsPage() {
  return <CategoryContent page={1} {...SERUMS_TREATMENTS_PAGE_PROPS} />;
}

