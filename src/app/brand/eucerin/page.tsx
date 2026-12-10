import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "Eucerin",
  description: "Shop Eucerin at Dr Desta Store.",
  path: "/brand/eucerin",
});

export default function EucerinBrandPage() {
  return <BrandContent brandSlug="eucerin" page={1} basePath="/brand/eucerin" displayName="Eucerin" />;
}
