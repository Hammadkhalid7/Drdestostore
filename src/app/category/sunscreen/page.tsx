import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SUNSCREEN_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SUNSCREEN_PAGE_PROPS.breadcrumbLabel,
  description: SUNSCREEN_PAGE_PROPS.subheading,
  path: SUNSCREEN_PAGE_PROPS.basePath,
});

export default function SunscreenPage() {
  return <CategoryContent page={1} {...SUNSCREEN_PAGE_PROPS} />;
}

