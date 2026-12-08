import CategoryContent from "@/components/CategoryContent";
import { SOAPS_CLEANSERS_PAGE_PROPS } from "./config";

export const instant = false;

export default function SoapsCleanserPage() {
  return <CategoryContent page={1} {...SOAPS_CLEANSERS_PAGE_PROPS} />;
}

