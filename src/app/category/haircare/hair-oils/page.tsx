import CategoryContent from "@/components/CategoryContent";
import { HAIR_OILS_PAGE_PROPS } from "./config";

export const instant = false;

export default function HairOilsPage() {
  return <CategoryContent page={1} {...HAIR_OILS_PAGE_PROPS} />;
}

