import BrandContent from "@/components/BrandContent";

export const instant = false;

export default function TheOrdinaryBrandPage() {
  return (
    <BrandContent brandSlug="the-ordinary" page={1} basePath="/brand/the-ordinary" displayName="The Ordinary" />
  );
}
