import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { CLEANSERS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: CLEANSERS_PAGE_PROPS.breadcrumbLabel,
  description: CLEANSERS_PAGE_PROPS.subheading,
  path: CLEANSERS_PAGE_PROPS.basePath,
});

export default function CleansersPage() {
  return <CategoryContent page={1} {...CLEANSERS_PAGE_PROPS} />;
}

