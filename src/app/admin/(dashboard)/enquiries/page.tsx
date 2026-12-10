import { connection } from "next/server";
import { getAllEnquiries } from "@/lib/enquiriesStore";
import EnquiriesClient from "./EnquiriesClient";

export const instant = false;

export default async function AdminEnquiriesPage() {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const enquiries = await getAllEnquiries();
  return <EnquiriesClient initialEnquiries={enquiries} />;
}
