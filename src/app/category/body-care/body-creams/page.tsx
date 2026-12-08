import CategoryContent from "@/components/CategoryContent";
import { BODY_CREAMS_PAGE_PROPS } from "./config";

export const instant = false;

export default function BodyCreamsPage() {
  return <CategoryContent page={1} {...BODY_CREAMS_PAGE_PROPS} />;
}

