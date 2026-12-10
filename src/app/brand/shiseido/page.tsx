import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "Shiseido",
  description: "Shop Shiseido at Dr Desta Store.",
  path: "/brand/shiseido",
});

export default function ShiseidoBrandPage() {
  return <BrandContent brandSlug="shiseido" page={1} basePath="/brand/shiseido" displayName="Shiseido" />;
}
