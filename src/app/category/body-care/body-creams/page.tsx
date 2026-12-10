import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { BODY_CREAMS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: BODY_CREAMS_PAGE_PROPS.breadcrumbLabel,
  description: BODY_CREAMS_PAGE_PROPS.subheading,
  path: BODY_CREAMS_PAGE_PROPS.basePath,
});

export default function BodyCreamsPage() {
  return <CategoryContent page={1} {...BODY_CREAMS_PAGE_PROPS} />;
}

