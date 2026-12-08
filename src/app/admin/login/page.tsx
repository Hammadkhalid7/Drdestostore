"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Invalid username or password.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#e8c3bb] via-[#d9a79e] to-gold/60 px-4 sm:px-6">
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#e0b2a8]/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-gold/50 blur-3xl" />
      <div className="pointer-events-none absolute right-10 top-16 h-40 w-40 rounded-full bg-[#eac4b8]/50 blur-2xl" />

      <div className="relative w-full max-w-sm border border-ink/10 bg-cream/90 p-6 shadow-lg backdrop-blur-sm sm:p-8">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Dr Desta Store" width={819} height={933} priority className="h-9 w-auto object-contain sm:h-11" />
          <p className="text-xs font-semibold tracking-[0.2em] text-gold sm:tracking-[0.3em]">DR DESTA STORE</p>
        </div>
        <h1 className="mt-5 font-display text-2xl text-ink sm:text-3xl">Admin Login</h1>
        <p className="mt-2 text-sm text-ink/60">Sign in to manage the store.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="username" className="block text-xs font-semibold tracking-[0.15em] text-ink/70">
              USERNAME
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="mt-2 w-full border border-ink/20 bg-cream px-4 py-2.5 text-sm text-ink outline-none focus:border-ink"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold tracking-[0.15em] text-ink/70">
              PASSWORD
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={12}
              className="mt-2 w-full border border-ink/20 bg-cream px-4 py-2.5 text-sm text-ink outline-none focus:border-ink"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-ink py-3 text-xs font-semibold tracking-[0.2em] text-cream transition-all duration-150 hover:-translate-y-[1px] hover:opacity-80 hover:shadow-md active:translate-y-0 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
          >
            {loading ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>
      </div>
    </div>
  );
}
