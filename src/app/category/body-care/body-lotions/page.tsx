import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { BODY_LOTIONS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: BODY_LOTIONS_PAGE_PROPS.breadcrumbLabel,
  description: BODY_LOTIONS_PAGE_PROPS.subheading,
  path: BODY_LOTIONS_PAGE_PROPS.basePath,
});

export default function BodyLotionsPage() {
  return <CategoryContent page={1} {...BODY_LOTIONS_PAGE_PROPS} />;
}

