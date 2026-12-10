import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { MASKS_TREATMENTS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: MASKS_TREATMENTS_PAGE_PROPS.breadcrumbLabel,
  description: MASKS_TREATMENTS_PAGE_PROPS.subheading,
  path: MASKS_TREATMENTS_PAGE_PROPS.basePath,
});

export default function MasksTreatmentsPage() {
  return <CategoryContent page={1} {...MASKS_TREATMENTS_PAGE_PROPS} />;
}

