"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0 disabled:opacity-50 sm:px-3.5"
    >
      <LogOut size={14} />
      <span className="hidden sm:inline">{loading ? "Signing out..." : "Log out"}</span>
    </button>
  );
}
