import BrandContent from "@/components/BrandContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "The Ordinary",
  description: "Shop The Ordinary at Dr Desta Store.",
  path: "/brand/the-ordinary",
});

export default function TheOrdinaryBrandPage() {
  return (
    <BrandContent brandSlug="the-ordinary" page={1} basePath="/brand/the-ordinary" displayName="The Ordinary" />
  );
}
