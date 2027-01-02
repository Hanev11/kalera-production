"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Loader2,
  MapPin,
  QrCode,
  Search,
  Ticket,
} from "lucide-react";
import type { RegistrationPaymentStatus } from "@/lib/cms-types";
import { cn, formatRupiah } from "@/lib/utils";

interface LookupTicketItem {
  ticketCode: string;
  eventJudul: string;
  eventTanggal: string;
  eventWaktu: string;
  eventLokasi: string;
  packageNama: string;
  jumlahTiket: number;
  totalHarga: number;
  namaPeserta: string;
  selectedPositions: string[];
  paymentStatus: RegistrationPaymentStatus;
  checkedIn: boolean;
  createdAt: string;
}

const statusLabel: Record<
  RegistrationPaymentStatus,
  { text: string; className: string }
> = {
  lunas: {
    text: "Lunas — Siap Check-in",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  menunggu_verifikasi: {
    text: "Menunggu Verifikasi Bukti",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
  menunggu_bayar: {
    text: "Menunggu Pembayaran",
    className: "border-gold/50 bg-gold-soft text-gold-dark",
  },
  ditolak: {
    text: "Bukti Ditolak — Unggah Ulang",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  dibatalkan: {
    text: "Dibatalkan",
    className: "border-ink/15 bg-sand text-muted",
  },
};

export function CheckTicketClient() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState<LookupTicketItem[]>([]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setSearched(false);

    try {
      const response = await fetch(
        `/api/registrations/lookup?q=${encodeURIComponent(clean)}`,
        { cache: "no-store" }
      );
      const result = (await response.json()) as {
        tickets?: LookupTicketItem[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Gagal mencari tiket.");
      }
      setTickets(result.tickets ?? []);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gold/45 bg-white p-5 sm:p-7"
      >
        <label
          htmlFor="ticket-lookup-input"
          className="block text-xs font-bold tracking-wider text-ink uppercase"
        >
          Kode Tiket atau Nomor WhatsApp Terdaftar
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="ticket-lookup-input"
              type="text"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: 081234567890 atau KLR-7F9A2C"
              className="w-full rounded-xl border border-ink/15 bg-surface py-3 pr-4 pl-11 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-heading text-sm font-semibold text-surface transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mencari...</span>
              </>
            ) : (
              <>
                <QrCode className="h-4 w-4" />
                <span>Cari E-Ticket Saya</span>
              </>
            )}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}
      </form>

      {searched ? (
        tickets.length === 0 ? (
          <div className="rounded-2xl border border-ink/10 bg-white p-8 text-center">
            <Ticket className="mx-auto h-8 w-8 text-muted/50" />
            <p className="mt-3 font-heading text-base font-bold text-ink">
              Tiket tidak ditemukan.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
              Pastikan nomor WhatsApp sama persis dengan yang digunakan saat
              mendaftar, atau masukkan kode tiket lengkap berawalan{" "}
              <code className="font-mono font-bold text-ink">KLR-</code>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">
              Ditemukan {tickets.length} E-Ticket
            </p>
            {tickets.map((t) => {
              const badge =
                statusLabel[t.paymentStatus] ?? statusLabel.menunggu_bayar;
              return (
                <article
                  key={t.ticketCode}
                  className="flex flex-col justify-between gap-5 rounded-2xl border border-ink/10 bg-white p-5 transition-colors hover:border-gold/75 sm:flex-row sm:items-center sm:p-6"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-accent">
                        {t.ticketCode}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          t.checkedIn
                            ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                            : badge.className
                        )}
                      >
                        {t.checkedIn ? "Sudah Check-in" : badge.text}
                      </span>
                    </div>

                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t.eventJudul}
                    </h2>

                    <p className="text-xs text-muted sm:text-sm">
                      Atas nama:{" "}
                      <strong className="text-ink">{t.namaPeserta}</strong> •{" "}
                      {t.packageNama} (×{t.jumlahTiket}) •{" "}
                      <strong className="text-accent">
                        {formatRupiah(t.totalHarga)}
                      </strong>
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-gold-dark" />
                        {t.eventTanggal}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                        {t.eventLokasi}
                      </span>
                      {t.selectedPositions.length > 0 ? (
                        <span className="rounded-md border border-gold/50 bg-gold-soft/70 px-2 py-0.5 font-mono text-[11px] font-bold text-accent">
                          Posisi: {t.selectedPositions.join(", ")}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href={`/tiket/${t.ticketCode}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark sm:text-sm"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Buka E-Ticket &amp; QR</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
