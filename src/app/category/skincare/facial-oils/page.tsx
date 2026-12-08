import CategoryContent from "@/components/CategoryContent";
import { FACIAL_OILS_PAGE_PROPS } from "./config";

export const instant = false;

export default function FacialOilsPage() {
  return <CategoryContent page={1} {...FACIAL_OILS_PAGE_PROPS} />;
}

