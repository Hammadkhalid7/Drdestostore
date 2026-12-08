import CategoryContent from "@/components/CategoryContent";
import { CLEANSERS_PAGE_PROPS } from "./config";

export const instant = false;

export default function CleansersPage() {
  return <CategoryContent page={1} {...CLEANSERS_PAGE_PROPS} />;
}

