import ShopAllContent from "@/components/ShopAllContent";
import { buildCategoryMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: "Shop All",
  description: "A considered collection of skincare, haircare and personal-care essentials.",
  path: "/shop",
});

export default function ShopAllPage() {
  return <ShopAllContent page={1} />;
}

