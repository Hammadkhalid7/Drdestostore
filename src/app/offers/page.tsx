import CategoryContent from "@/components/CategoryContent";
import { SPECIAL_OFFERS_PAGE_PROPS } from "./config";

export const instant = false;

export default function SpecialOffersPage() {
  return <CategoryContent page={1} {...SPECIAL_OFFERS_PAGE_PROPS} />;
}

