import CategoryContent from "@/components/CategoryContent";
import { SUNSCREEN_PAGE_PROPS } from "./config";

export const instant = false;

export default function SunscreenPage() {
  return <CategoryContent page={1} {...SUNSCREEN_PAGE_PROPS} />;
}

