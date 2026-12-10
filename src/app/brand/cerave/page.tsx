import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "CeraVe",
  description: "Shop CeraVe at Dr Desta Store.",
  path: "/brand/cerave",
});

export default function CeraVeBrandPage() {
  return <BrandContent brandSlug="cerave" page={1} basePath="/brand/cerave" displayName="CeraVe" />;
}
