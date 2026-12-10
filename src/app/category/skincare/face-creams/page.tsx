import CategoryContent from "@/components/CategoryContent";
import { buildCategoryMetadata } from "@/lib/seo";
import { FACE_CREAMS_PAGE_PROPS } from "./config";

export const instant = false;

export const metadata = buildCategoryMetadata({
  name: FACE_CREAMS_PAGE_PROPS.breadcrumbLabel,
  description: FACE_CREAMS_PAGE_PROPS.subheading,
  path: FACE_CREAMS_PAGE_PROPS.basePath,
});

export default function FaceCreamsPage() {
  return <CategoryContent page={1} {...FACE_CREAMS_PAGE_PROPS} />;
}

