"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Loader2,
  QrCode,
  Search,
  Ticket,
} from "lucide-react";
import type { RegistrationPaymentStatus } from "@/lib/cms-types";
import { cn, formatRupiah } from "@/lib/utils";

interface EventTicketLookupProps {
  eventId: string;
  eventJudul: string;
}

interface LookupResult {
  ticketCode: string;
  packageNama: string;
  jumlahTiket: number;
  totalHarga: number;
  namaPeserta: string;
  selectedPositions: string[];
  paymentStatus: RegistrationPaymentStatus;
  checkedIn: boolean;
}

const statusText: Record<RegistrationPaymentStatus, string> = {
  lunas: "Lunas",
  menunggu_verifikasi: "Menunggu Verifikasi",
  menunggu_bayar: "Menunggu Bayar",
  ditolak: "Bukti Ditolak",
  dibatalkan: "Dibatalkan",
};

/**
 * Panel ringkas "Cek E-Ticket Event Ini" yang dapat dibuka langsung di halaman detail event.
 */
export function EventTicketLookup({
  eventId,
  eventJudul,
}: EventTicketLookupProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState<LookupResult[]>([]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setSearched(false);

    try {
      const response = await fetch(
        `/api/registrations/lookup?q=${encodeURIComponent(clean)}&eventId=${encodeURIComponent(eventId)}`,
        { cache: "no-store" }
      );
      const result = (await response.json()) as {
        tickets?: LookupResult[];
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
    <div className="mt-8 rounded-2xl border border-gold/45 bg-white p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/50 bg-gold-soft/70 text-accent">
            <Ticket className="h-4 w-4" strokeWidth={2} />
          </span>
          <div>
            <p className="font-heading text-sm font-bold text-ink">
              Sudah mendaftar untuk event ini? Cek E-Ticket &amp; QR Anda
            </p>
            <p className="text-xs text-muted">
              Masukkan nomor WhatsApp atau kode tiket untuk membuka kembali QR
              Code &amp; status pembayaran.
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div className="mt-4 border-t border-ink/10 pt-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="No. WhatsApp terdaftar atau Kode Tiket (KLR-...)"
                className="w-full rounded-xl border border-ink/15 bg-surface py-2.5 pr-3 pl-10 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <QrCode className="h-4 w-4" />
              )}
              <span>Cek Tiket</span>
            </button>
          </form>

          {error ? (
            <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">
              {error}
            </p>
          ) : null}

          {searched ? (
            tickets.length === 0 ? (
              <p className="mt-3 rounded-xl border border-ink/10 bg-surface px-4 py-3 text-xs text-muted">
                Belum ditemukan tiket untuk{" "}
                <strong className="text-ink">{eventJudul}</strong> dengan data
                tersebut.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {tickets.map((t) => (
                  <div
                    key={t.ticketCode}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-surface px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-accent">
                          {t.ticketCode}
                        </span>
                        <span className="rounded-full border border-ink/15 bg-white px-2 py-0.5 text-[10px] font-semibold text-ink">
                          {t.checkedIn
                            ? "Sudah Check-in"
                            : statusText[t.paymentStatus]}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-ink">
                        {t.namaPeserta} • {t.packageNama} (×{t.jumlahTiket}) •{" "}
                        {formatRupiah(t.totalHarga)}
                        {t.selectedPositions.length > 0
                          ? ` • Posisi: ${t.selectedPositions.join(", ")}`
                          : ""}
                      </p>
                    </div>

                    <Link
                      href={`/tiket/${t.ticketCode}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                    >
                      <span>Buka E-Ticket</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
