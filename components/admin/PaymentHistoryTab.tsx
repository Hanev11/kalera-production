"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  History,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import type {
  CmsUpcomingEvent,
  EventRegistration,
  RegistrationPaymentStatus,
} from "@/lib/cms-types";
import { buildWhatsAppUrl, cn, formatRupiah } from "@/lib/utils";

interface PaymentHistoryTabProps {
  upcomingEvents: CmsUpcomingEvent[];
  registrations: EventRegistration[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const statusMeta: Record<
  RegistrationPaymentStatus,
  { label: string; className: string }
> = {
  lunas: {
    label: "Lunas",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
  menunggu_bayar: {
    label: "Belum Bayar",
    className: "border-gold/50 bg-gold-soft text-gold-dark",
  },
  ditolak: {
    label: "Bukti Ditolak",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  dibatalkan: {
    label: "Dibatalkan",
    className: "border-ink/15 bg-sand text-muted",
  },
};

/**
 * Menu Riwayat Pembayaran & Arsip Bukti Transfer di /admin.
 * Menampilkan ringkasan pemasukan, daftar seluruh transaksi, dan arsip foto bukti bayar.
 */
export function PaymentHistoryTab({
  upcomingEvents,
  registrations,
  loading,
  onRefresh,
}: PaymentHistoryTabProps) {
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | RegistrationPaymentStatus
  >("all");
  const [onlyWithProof, setOnlyWithProof] = useState(false);
  const [search, setSearch] = useState("");
  const [previewItem, setPreviewItem] = useState<EventRegistration | null>(
    null
  );

  // Data sesuai cakupan event (untuk kartu ringkasan keuangan)
  const scopedByEvent = useMemo(() => {
    if (eventFilter === "all") return registrations;
    return registrations.filter((r) => r.eventId === eventFilter);
  }, [registrations, eventFilter]);

  const financeSummary = useMemo(() => {
    let paidRevenue = 0;
    let paidCount = 0;
    let pendingVerifyRevenue = 0;
    let pendingVerifyCount = 0;
    let unpaidRevenue = 0;
    let unpaidCount = 0;
    let proofCount = 0;

    for (const r of scopedByEvent) {
      if (r.paymentProofUrl) proofCount += 1;
      if (r.paymentStatus === "lunas") {
        paidRevenue += r.totalHarga;
        paidCount += 1;
      } else if (r.paymentStatus === "menunggu_verifikasi") {
        pendingVerifyRevenue += r.totalHarga;
        pendingVerifyCount += 1;
      } else if (r.paymentStatus === "menunggu_bayar") {
        unpaidRevenue += r.totalHarga;
        unpaidCount += 1;
      }
    }

    return {
      paidRevenue,
      paidCount,
      pendingVerifyRevenue,
      pendingVerifyCount,
      unpaidRevenue,
      unpaidCount,
      proofCount,
    };
  }, [scopedByEvent]);

  const filtered = useMemo(() => {
    return scopedByEvent
      .filter((r) => {
        if (statusFilter !== "all" && r.paymentStatus !== statusFilter) {
          return false;
        }
        if (onlyWithProof && !r.paymentProofUrl) {
          return false;
        }
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const haystack =
            `${r.ticketCode} ${r.namaPeserta} ${r.whatsapp} ${r.email} ${r.packageNama} ${r.eventJudul}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = a.paymentProofUploadedAt || a.createdAt;
        const timeB = b.paymentProofUploadedAt || b.createdAt;
        return timeB.localeCompare(timeA);
      });
  }, [scopedByEvent, statusFilter, onlyWithProof, search]);

  const handleExportFinanceCsv = () => {
    const header = [
      "Kode Tiket",
      "Event",
      "Nama Peserta",
      "WhatsApp",
      "Paket",
      "Jumlah Tiket",
      "Harga Satuan (Rp)",
      "Total Bayar (Rp)",
      "Status Pembayaran",
      "Waktu Daftar",
      "Waktu Upload Bukti",
      "URL Foto Bukti Bayar",
      "Catatan Pembayaran",
      "Posisi Matras/Kursi",
    ];

    const rows = filtered.map((r) => [
      r.ticketCode,
      r.eventJudul,
      r.namaPeserta,
      r.whatsapp,
      r.packageNama,
      String(r.jumlahTiket),
      String(r.hargaSatuan),
      String(r.totalHarga),
      statusMeta[r.paymentStatus]?.label || r.paymentStatus,
      r.createdAt,
      r.paymentProofUploadedAt || "-",
      r.paymentProofUrl || "-",
      r.paymentNote || "-",
      r.selectedPositions && r.selectedPositions.length > 0
        ? r.selectedPositions.join(" | ")
        : "-",
    ]);

    const csv = [header, ...rows]
      .map((cols) =>
        cols.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `riwayat-pembayaran-kalera-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Ringkasan Keuangan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 uppercase">
            <span>Pemasukan Lunas</span>
            <Wallet className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-emerald-950">
            {formatRupiah(financeSummary.paidRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80">
            {financeSummary.paidCount} transaksi terkonfirmasi lunas
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <p className="text-xs font-semibold text-amber-900 uppercase">
            Menunggu Verifikasi
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-amber-950">
            {formatRupiah(financeSummary.pendingVerifyRevenue)}
          </p>
          <p className="mt-1 text-xs text-amber-900/80">
            {financeSummary.pendingVerifyCount} bukti transfer perlu dicek
          </p>
        </div>

        <div className="rounded-2xl border border-gold/45 bg-gold-soft/45 p-5">
          <p className="text-xs font-semibold text-gold-dark uppercase">
            Belum Bayar
          </p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-ink">
            {formatRupiah(financeSummary.unpaidRevenue)}
          </p>
          <p className="mt-1 text-xs text-muted">
            {financeSummary.unpaidCount} pendaftar belum unggah bukti
          </p>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted uppercase">
            <span>Arsip Foto Bukti</span>
            <ImageIcon className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-ink">
            {financeSummary.proofCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            Dari total {scopedByEvent.length} riwayat transaksi
          </p>
        </div>
      </div>

      {/* Panel Utama Riwayat */}
      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-xl font-bold text-ink">
              <History className="h-5 w-5 text-accent" />
              <span>Riwayat Pembayaran &amp; Bukti Bayar ({filtered.length})</span>
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Arsip lengkap seluruh transaksi pembayaran beserta foto bukti
              transfer peserta untuk kebutuhan rekap &amp; pengecekan mutasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs font-semibold text-ink hover:border-gold"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={handleExportFinanceCsv}
              disabled={filtered.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Laporan CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode tiket, WA, paket..."
              className="w-full rounded-xl border border-ink/15 bg-surface py-2.5 pr-3 pl-9 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm md:col-span-3"
          >
            <option value="all">Semua Event</option>
            {upcomingEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.judul}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as "all" | RegistrationPaymentStatus
              )
            }
            className="rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm md:col-span-3"
          >
            <option value="all">Semua Status Pembayaran</option>
            <option value="lunas">Lunas</option>
            <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
            <option value="menunggu_bayar">Belum Bayar</option>
            <option value="ditolak">Bukti Ditolak</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs font-semibold text-ink hover:border-gold md:col-span-2">
            <input
              type="checkbox"
              checked={onlyWithProof}
              onChange={(e) => setOnlyWithProof(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            <span>Ada Bukti Foto</span>
          </label>
        </div>

        {/* Daftar Riwayat */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
            Memuat riwayat pembayaran...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-xl border border-ink/10 bg-surface p-10 text-center">
            <p className="font-heading text-sm font-bold text-ink">
              Tidak ada riwayat pembayaran yang cocok.
            </p>
            <p className="mt-1 text-xs text-muted">
              Ubah filter di atas atau tunggu transaksi peserta masuk.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {filtered.map((reg) => {
              const badge = statusMeta[reg.paymentStatus] ?? statusMeta.menunggu_bayar;
              const ticketUrl =
                typeof window !== "undefined"
                  ? `${window.location.origin}/tiket/${reg.ticketCode}`
                  : `/tiket/${reg.ticketCode}`;
              const waMessage = [
                `Halo Kak ${reg.namaPeserta},`,
                `Berikut informasi tiket ${reg.eventJudul} (${reg.packageNama}):`,
                `• Kode Tiket: ${reg.ticketCode}`,
                `• Status Pembayaran: ${badge.label}`,
                reg.selectedPositions && reg.selectedPositions.length > 0
                  ? `• Posisi: ${reg.selectedPositions.join(", ")}`
                  : null,
                `• Link E-Ticket QR: ${ticketUrl}`,
                "",
                "Terima kasih — Kalera Production",
              ]
                .filter(Boolean)
                .join("\n");
              const waHref = buildWhatsAppUrl(reg.whatsapp, waMessage);

              return (
                <article
                  key={reg.id}
                  className="grid grid-cols-1 gap-4 rounded-2xl border border-ink/10 bg-surface/40 p-4 sm:p-5 lg:grid-cols-12 lg:items-center"
                >
                  {/* Thumbnail Foto Bukti Transfer */}
                  <div className="lg:col-span-3">
                    {reg.paymentProofUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewItem(reg)}
                        className="group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-xl border border-ink/15 bg-white"
                      >
                        <Image
                          src={reg.paymentProofUrl}
                          alt={`Bukti bayar ${reg.namaPeserta}`}
                          fill
                          sizes="(max-width: 1024px) 100vw, 240px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute right-2 bottom-2 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-semibold text-surface backdrop-blur-sm">
                          Klik Zoom Bukti
                        </span>
                      </button>
                    ) : (
                      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-dashed border-ink/20 bg-white px-3 text-center text-xs text-muted">
                        <ImageIcon className="mb-1.5 h-5 w-5 opacity-45" />
                        <span className="font-medium">
                          {reg.totalHarga === 0
                            ? "Tiket Gratis (Tanpa Bukti)"
                            : "Belum Ada Foto Bukti"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Detail Transaksi */}
                  <div className="space-y-2 lg:col-span-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-accent">
                        {reg.ticketCode}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </span>
                      {reg.checkedIn ? (
                        <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                          Sudah Hadir
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="font-heading text-base font-bold text-ink">
                        {reg.namaPeserta}
                      </h3>
                      <p className="text-xs text-muted">
                        WA: {reg.whatsapp}
                        {reg.email ? ` • ${reg.email}` : ""}
                      </p>
                    </div>

                    <div className="rounded-xl border border-ink/10 bg-white px-3.5 py-2.5 text-xs">
                      <p className="font-medium text-ink">
                        {reg.eventJudul} —{" "}
                        <span className="text-accent">{reg.packageNama}</span> (×
                        {reg.jumlahTiket})
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                        <span>
                          Daftar:{" "}
                          {new Date(reg.createdAt).toLocaleString("id-ID")}
                        </span>
                        {reg.paymentProofUploadedAt ? (
                          <span className="font-medium text-accent">
                            Upload Bukti:{" "}
                            {new Date(reg.paymentProofUploadedAt).toLocaleString(
                              "id-ID"
                            )}
                          </span>
                        ) : null}
                        {reg.selectedPositions &&
                        reg.selectedPositions.length > 0 ? (
                          <span className="font-mono font-bold text-ink">
                            Posisi: {reg.selectedPositions.join(", ")}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {reg.paymentNote ? (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-800">
                        Catatan admin: {reg.paymentNote}
                      </p>
                    ) : null}
                  </div>

                  {/* Nominal & Aksi */}
                  <div className="flex flex-col justify-between gap-3 border-t border-ink/10 pt-3 lg:col-span-3 lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-[11px] font-semibold text-muted uppercase">
                        Total Transaksi
                      </p>
                      <p className="font-heading text-xl font-extrabold text-accent">
                        {formatRupiah(reg.totalHarga)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      {reg.paymentProofUrl ? (
                        <a
                          href={reg.paymentProofUrl}
                          download={`bukti-${reg.ticketCode}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Unduh Bukti</span>
                        </a>
                      ) : null}

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Kirim WA</span>
                      </a>

                      <Link
                        href={`/tiket/${reg.ticketCode}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold"
                      >
                        <span>E-Ticket</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Preview Foto Bukti Bayar */}
      {previewItem && previewItem.paymentProofUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white p-4 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink/10 pb-3">
              <div>
                <p className="font-heading text-sm font-bold text-ink sm:text-base">
                  Bukti Bayar — {previewItem.namaPeserta} (
                  {previewItem.ticketCode})
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {previewItem.packageNama} •{" "}
                  <strong className="text-accent">
                    {formatRupiah(previewItem.totalHarga)}
                  </strong>
                  {previewItem.paymentProofUploadedAt
                    ? ` • Diunggah ${new Date(previewItem.paymentProofUploadedAt).toLocaleString("id-ID")}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup preview"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink/15 text-ink hover:bg-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-4 aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface">
              <Image
                src={previewItem.paymentProofUrl}
                alt={`Bukti pembayaran ${previewItem.namaPeserta}`}
                fill
                sizes="(max-width: 768px) 100vw, 720px"
                className="object-contain"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <a
                href={previewItem.paymentProofUrl}
                download={`bukti-${previewItem.ticketCode}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Foto Bukti</span>
              </a>
              <a
                href={previewItem.paymentProofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold text-ink hover:border-gold"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka Ukuran Asli</span>
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
