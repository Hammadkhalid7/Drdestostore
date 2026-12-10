import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { CONDITIONERS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: CONDITIONERS_PAGE_PROPS.breadcrumbLabel,
  description: CONDITIONERS_PAGE_PROPS.subheading,
  path: CONDITIONERS_PAGE_PROPS.basePath,
});

export default function ConditionersPage() {
  return <CategoryContent page={1} {...CONDITIONERS_PAGE_PROPS} />;
}

