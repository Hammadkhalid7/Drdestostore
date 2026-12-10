import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "Anua",
  description: "Shop Anua at Dr Desta Store.",
  path: "/brand/anua",
});

export default function AnuaBrandPage() {
  return <BrandContent brandSlug="anua" page={1} basePath="/brand/anua" displayName="Anua" />;
}
