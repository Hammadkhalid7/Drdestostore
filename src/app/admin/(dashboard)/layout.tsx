"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import LogoutButton from "../LogoutButton";
import AdminNav from "./AdminNav";
import AdminNavFallback from "./AdminNavFallback";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-cream text-[14px] text-ink">
      <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-ink/10 bg-white px-4 shadow-[0_1px_0_rgba(0,0,0,0.02)] sm:h-[68px] sm:px-8">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/70 transition-all duration-150 hover:bg-gold/10 hover:text-gold-dark active:scale-95 sm:hidden"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <Link href="/admin" className="flex items-center gap-2 sm:gap-3" onClick={() => setMenuOpen(false)}>
            <Image
              src="/logo.png"
              alt="Dr Desta Store"
              width={819}
              height={933}
              priority
              className="h-8 w-auto object-contain sm:h-10"
            />
            <span>
              <span className="block font-display text-base text-ink sm:text-lg">DR DESTA STORE</span>
              <span className="hidden text-[10px] font-normal tracking-[1.5px] text-ink/50 sm:block">
                STORE MANAGER
              </span>
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-2.5 text-ink/70 sm:gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 text-sm font-semibold text-gold ring-1 ring-gold/20">
            A
          </span>
          <span className="hidden sm:inline">Administrator</span>
          <LogoutButton />
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-60px)] sm:min-h-[calc(100vh-68px)]">
        <aside
          className={`fixed inset-y-0 left-0 z-20 w-[220px] shrink-0 border-r border-ink/10 bg-white px-3.5 py-6 transition-transform duration-200 sm:static sm:translate-x-0 ${
            menuOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
          } top-[60px] sm:top-0`}
        >
          <div className="mx-3 mb-3 text-[10px] font-semibold tracking-[0.12em] text-ink/35">STORE</div>
          <Suspense fallback={<AdminNavFallback />}>
            <AdminNav onNavigate={() => setMenuOpen(false)} />
          </Suspense>
        </aside>

        {menuOpen && (
          <div
            className="fixed inset-0 top-[60px] z-10 bg-ink/20 sm:hidden"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-10 sm:py-10">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
