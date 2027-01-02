"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";

import type { AdminRole } from "@/lib/admin-auth";

interface AdminLoginProps {
  companyName: string;
  usingDefaultPassword: boolean;
  onSuccess: (role: AdminRole) => void;
}

export function AdminLogin({
  companyName,
  usingDefaultPassword,
  onSuccess,
}: AdminLoginProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const result = (await response.json()) as {
        authenticated?: boolean;
        role?: AdminRole;
        error?: string;
      };

      if (!response.ok || !result.authenticated) {
        throw new Error(result.error || "Kata sandi tidak valid.");
      }

      onSuccess(result.role || "owner");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-ink/10 bg-white p-7 sm:p-9">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Kembali ke Website</span>
        </Link>

        <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-surface">
          <Lock className="h-5 w-5" strokeWidth={1.8} />
        </div>

        <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-ink">
          Panel Kelola Konten
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Masuk dengan sandi <strong>Admin Utama</strong> untuk kelola konten &amp;
          transaksi, atau sandi <strong>Kru Scanner</strong> khusus absensi Hari
          H <span className="font-semibold text-ink">{companyName}</span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold tracking-wide text-ink uppercase"
            >
              Kata Sandi Admin
            </label>
            <div className="relative mt-2">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi admin"
                className="w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 pr-11 text-sm text-ink transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-heading text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memverifikasi...</span>
              </>
            ) : (
              <span>Masuk ke Panel Admin</span>
            )}
          </button>
        </form>

        {usingDefaultPassword ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
            <p className="font-semibold">ADMIN_PASSWORD Belum Diatur</p>
            <p className="mt-1">
              Tambahkan{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-ink">
                ADMIN_PASSWORD=sandi_kuat_anda
              </code>{" "}
              di file <code className="font-mono">.env.local</code> (lokal) atau
              Environment Variables hosting, lalu restart server agar bisa login.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
