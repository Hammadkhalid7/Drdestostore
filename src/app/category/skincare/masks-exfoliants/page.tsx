import CategoryContent from "@/components/CategoryContent";
import { MASKS_EXFOLIANTS_PAGE_PROPS } from "./config";

export const instant = false;

export default function MasksExfoliantsPage() {
  return <CategoryContent page={1} {...MASKS_EXFOLIANTS_PAGE_PROPS} />;
}

