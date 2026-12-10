import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { HAIR_OILS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: HAIR_OILS_PAGE_PROPS.breadcrumbLabel,
  description: HAIR_OILS_PAGE_PROPS.subheading,
  path: HAIR_OILS_PAGE_PROPS.basePath,
});

export default function HairOilsPage() {
  return <CategoryContent page={1} {...HAIR_OILS_PAGE_PROPS} />;
}

