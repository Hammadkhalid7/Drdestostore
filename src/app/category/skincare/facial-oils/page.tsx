import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { FACIAL_OILS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: FACIAL_OILS_PAGE_PROPS.breadcrumbLabel,
  description: FACIAL_OILS_PAGE_PROPS.subheading,
  path: FACIAL_OILS_PAGE_PROPS.basePath,
});

export default function FacialOilsPage() {
  return <CategoryContent page={1} {...FACIAL_OILS_PAGE_PROPS} />;
}

