"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import EnquiryTable from "./EnquiryTable";
import type { Enquiry } from "@/lib/enquiriesStore";
import PageHeader from "../PageHeader";
import { CARD, INPUT, INPUT_FULL } from "../adminUi";

type ReadFilter = "all" | "unread" | "read";

export default function EnquiriesClient({ initialEnquiries }: { initialEnquiries: Enquiry[] }) {
  const [search, setSearch] = useState("");
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");

  const unreadCount = initialEnquiries.filter((e) => !e.read).length;

  const filtered = initialEnquiries.filter((e) => {
    const matchesRead =
      readFilter === "all" || (readFilter === "unread" ? !e.read : e.read);
    const matchesSearch = `${e.name} ${e.email} ${e.subject}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesRead && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Enquiries"
        title="Enquiries"
        subtitle={`${initialEnquiries.length} message${initialEnquiries.length === 1 ? "" : "s"} received through the contact form${
          unreadCount > 0 ? ` · ${unreadCount} unread` : ""
        }.`}
      />

      <div className={CARD}>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink/8 px-5 py-4">
          <div className="relative min-w-[220px] max-w-[320px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or subject..."
              className={`${INPUT_FULL} pl-9`}
            />
          </div>
          <select
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value as ReadFilter)}
            className={INPUT}
          >
            <option value="all">All messages</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
          <span className="ml-auto text-xs text-ink/40">
            {filtered.length} of {initialEnquiries.length} shown
          </span>
        </div>

        <div className="overflow-x-auto">
          <EnquiryTable enquiries={filtered} />
        </div>
      </div>
    </div>
  );
}
