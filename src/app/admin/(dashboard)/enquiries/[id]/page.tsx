import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getEnquiryById } from "@/lib/enquiriesStore";
import EnquiryDetailClient from "./EnquiryDetailClient";

export const instant = false;

export default function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-ink/50">Loading enquiry...</div>}>
      <EnquiryDetail params={params} />
    </Suspense>
  );
}

async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  // See admin/page.tsx — connection() opts this request-time MongoDB read
  // out of prerendering (instant = false alone does not clear this error).
  await connection();
  const { id } = await params;
  const enquiry = await getEnquiryById(id);
  if (!enquiry) notFound();

  return <EnquiryDetailClient enquiry={enquiry} />;
}
