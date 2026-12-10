import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { NEW_ARRIVALS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: NEW_ARRIVALS_PAGE_PROPS.breadcrumbLabel,
  description: NEW_ARRIVALS_PAGE_PROPS.subheading,
  path: NEW_ARRIVALS_PAGE_PROPS.basePath,
});

export default function NewArrivalsPage() {
  return <CategoryContent page={1} {...NEW_ARRIVALS_PAGE_PROPS} />;
}

