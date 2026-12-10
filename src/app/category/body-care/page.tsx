import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { BODYCARE_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: BODYCARE_PAGE_PROPS.breadcrumbLabel,
  description: BODYCARE_PAGE_PROPS.subheading,
  path: BODYCARE_PAGE_PROPS.basePath,
});

export default function BodyCarePage() {
  return <CategoryContent page={1} {...BODYCARE_PAGE_PROPS} />;
}

