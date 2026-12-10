"use client";

import Link from "next/link";
import { Mail as MailIcon, ArrowRight } from "lucide-react";
import type { Enquiry } from "@/lib/enquiriesStore";
import { TABLE_HEAD, TABLE_CELL } from "../adminUi";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

export default function EnquiryTable({ enquiries }: { enquiries: Enquiry[] }) {
  if (enquiries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <MailIcon size={28} className="text-ink/20" strokeWidth={1.5} />
        <p className="text-sm text-ink/50">No enquiries found.</p>
      </div>
    );
  }

  return (
    <table className="w-full min-w-[680px] border-collapse text-left">
      <thead>
        <tr>
          <th className={TABLE_HEAD}>Status</th>
          <th className={TABLE_HEAD}>Customer</th>
          <th className={TABLE_HEAD}>Subject</th>
          <th className={TABLE_HEAD}>Date</th>
          <th className={TABLE_HEAD}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {enquiries.map((e) => (
          <tr key={e.id} className={`transition-colors hover:bg-cream/40 ${e.read ? "" : "bg-gold/[0.03]"}`}>
            <td className={TABLE_CELL}>
              <span
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  e.read ? "bg-ink/5 text-ink/40" : "bg-[#eaf1fb] text-[#3b6aa0]"
                }`}
              >
                {e.read ? "Read" : "Unread"}
              </span>
            </td>
            <td className={TABLE_CELL}>
              <div className="flex flex-col">
                <span className={e.read ? "text-ink" : "font-semibold text-ink"}>{e.name}</span>
                <span className="text-ink/40">{e.email}</span>
              </div>
            </td>
            <td className={`${TABLE_CELL} text-ink/60`}>{e.subject}</td>
            <td className={`${TABLE_CELL} text-ink/60 whitespace-nowrap`}>{formatDate(e.createdAt)}</td>
            <td className={TABLE_CELL}>
              <Link
                href={`/admin/enquiries/${e.id}`}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0"
              >
                View
                <ArrowRight size={12} />
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
