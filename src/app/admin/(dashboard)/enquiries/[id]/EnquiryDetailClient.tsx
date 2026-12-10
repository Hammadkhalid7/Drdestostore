"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Trash2 } from "lucide-react";
import type { Enquiry } from "@/lib/enquiriesStore";
import { BTN_SECONDARY, BTN_DANGER, CARD } from "../../adminUi";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

export default function EnquiryDetailClient({ enquiry }: { enquiry: Enquiry }) {
  const router = useRouter();
  const [read, setRead] = useState(enquiry.read);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");

  async function handleToggleRead() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: !read }),
      });
      if (!res.ok) throw new Error("Failed to update.");
      setRead(!read);
      router.refresh();
    } catch {
      setError("Couldn't update the read status. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/enquiries/${enquiry.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete.");
      router.push("/admin/enquiries");
      router.refresh();
    } catch {
      setError("Couldn't delete this enquiry. Please try again.");
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/enquiries"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink/50 transition-colors hover:text-gold-dark"
        >
          <ArrowLeft size={13} />
          Back to enquiries
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="m-0 font-display text-[26px] text-ink sm:text-[30px]">{enquiry.subject}</h1>
            <span
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                read ? "bg-ink/5 text-ink/40" : "bg-[#eaf1fb] text-[#3b6aa0]"
              }`}
            >
              {read ? "Read" : "Unread"}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={handleToggleRead} disabled={saving} className={BTN_SECONDARY}>
              {saving ? "Saving..." : read ? "Mark as unread" : "Mark as read"}
            </button>
            {confirmingDelete ? (
              <>
                <span className="text-xs text-ink/50">Delete this enquiry?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className={BTN_DANGER}
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className={BTN_DANGER}
              >
                <Trash2 size={13} />
                Delete
              </button>
            )}
          </div>
        </div>
        <div className="mt-2 text-sm text-ink/45">Received {formatDate(enquiry.createdAt)}</div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <div className={CARD}>
          <div className="border-b border-ink/8 px-5 py-4">
            <h2 className="m-0 text-sm font-semibold text-ink">Message</h2>
          </div>
          <div className="p-5">
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink/70">
              {enquiry.message}
            </p>
          </div>
        </div>

        <div className={CARD}>
          <div className="flex items-center gap-2 border-b border-ink/8 px-5 py-4">
            <Mail size={15} className="text-ink/40" />
            <h2 className="m-0 text-sm font-semibold text-ink">Customer</h2>
          </div>
          <div className="space-y-2 p-5 text-[13px]">
            <div className="font-semibold text-ink">{enquiry.name}</div>
            <div className="flex items-center gap-1.5 text-ink/60">
              <Mail size={13} className="shrink-0 text-ink/30" />
              {enquiry.email}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
