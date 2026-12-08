import CategoryContent from "@/components/CategoryContent";
import { FACE_CREAMS_PAGE_PROPS } from "./config";

export const instant = false;

export default function FaceCreamsPage() {
  return <CategoryContent page={1} {...FACE_CREAMS_PAGE_PROPS} />;
}

