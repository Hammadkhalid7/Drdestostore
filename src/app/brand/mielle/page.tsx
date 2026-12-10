import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "Mielle",
  description: "Shop Mielle at Dr Desta Store.",
  path: "/brand/mielle",
});

export default function MielleBrandPage() {
  return <BrandContent brandSlug="mielle" page={1} basePath="/brand/mielle" displayName="Mielle" />;
}
