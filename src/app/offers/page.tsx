import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { SPECIAL_OFFERS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: SPECIAL_OFFERS_PAGE_PROPS.breadcrumbLabel,
  description: SPECIAL_OFFERS_PAGE_PROPS.subheading,
  path: SPECIAL_OFFERS_PAGE_PROPS.basePath,
});

export default function SpecialOffersPage() {
  return <CategoryContent page={1} {...SPECIAL_OFFERS_PAGE_PROPS} />;
}

