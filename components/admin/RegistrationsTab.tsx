"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { CmsUpcomingEvent, EventRegistration } from "@/lib/cms-types";
import { cn, formatRupiah } from "@/lib/utils";

interface RegistrationsTabProps {
  upcomingEvents: CmsUpcomingEvent[];
  registrations: EventRegistration[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

/**
 * Sub-menu Data Peserta — daftar lengkap pendaftar dengan filter, pencarian, dan Export CSV.
 */
export function RegistrationsTab({
  upcomingEvents,
  registrations,
  loading,
  onRefresh,
}: RegistrationsTabProps) {
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    | "all"
    | "menunggu_bayar"
    | "menunggu_verifikasi"
    | "lunas"
    | "ditolak"
    | "checked_in"
  >("all");
  const [search, setSearch] = useState("");
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal Input Cepat Peserta On The Spot (Walk-in / OTS)
  const [otsOpen, setOtsOpen] = useState(false);
  const [otsEventSlug, setOtsEventSlug] = useState(
    upcomingEvents[0]?.slug ?? ""
  );
  const [otsPackageId, setOtsPackageId] = useState(
    upcomingEvents[0]?.paketTiket[0]?.id ?? ""
  );
  const [otsQty, setOtsQty] = useState(1);
  const [otsName, setOtsName] = useState("");
  const [otsWa, setOtsWa] = useState("");
  const [otsNote, setOtsNote] = useState("");
  const [otsPaid, setOtsPaid] = useState(true);
  const [otsCheckIn, setOtsCheckIn] = useState(true);
  const [otsSubmitting, setOtsSubmitting] = useState(false);
  const [otsError, setOtsError] = useState<string | null>(null);

  const selectedOtsEvent =
    upcomingEvents.find((e) => e.slug === otsEventSlug) ?? upcomingEvents[0];

  const handleOpenOts = () => {
    const firstEv = upcomingEvents[0];
    setOtsEventSlug(firstEv?.slug ?? "");
    setOtsPackageId(firstEv?.paketTiket[0]?.id ?? "");
    setOtsQty(1);
    setOtsName("");
    setOtsWa("");
    setOtsNote("");
    setOtsPaid(true);
    setOtsCheckIn(true);
    setOtsError(null);
    setOtsOpen(true);
  };

  const handleSubmitOts = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOtsEvent) return;
    const pkgId = otsPackageId || selectedOtsEvent.paketTiket[0]?.id || "";
    if (!pkgId) {
      setOtsError("Event ini belum memiliki paket tiket.");
      return;
    }

    setOtsSubmitting(true);
    setOtsError(null);
    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventSlug: selectedOtsEvent.slug,
          packageId: pkgId,
          jumlahTiket: otsQty,
          namaPeserta: otsName,
          whatsapp: otsWa,
          email: "",
          catatan: otsNote,
          adminOts: true,
          initialPaid: otsPaid,
          initialCheckIn: otsCheckIn,
          autoAssignPositions: true,
        }),
      });
      const result = (await response.json()) as {
        registration?: EventRegistration;
        error?: string;
      };
      if (!response.ok || !result.registration) {
        throw new Error(result.error || "Gagal menyimpan peserta OTS.");
      }

      setOtsOpen(false);
      await onRefresh();
      const posInfo =
        result.registration.selectedPositions &&
        result.registration.selectedPositions.length > 0
          ? ` • Posisi: ${result.registration.selectedPositions.join(", ")}`
          : "";
      setNotice({
        type: "success",
        message: `Peserta OTS ${result.registration.namaPeserta} (${result.registration.ticketCode}${posInfo}) berhasil dicatat.`,
      });
    } catch (err) {
      setOtsError(
        err instanceof Error ? err.message : "Gagal mencatat peserta OTS."
      );
    } finally {
      setOtsSubmitting(false);
    }
  };

  const handlePaymentUpdate = async (
    code: string,
    paymentStatus: "lunas" | "menunggu_bayar" | "dibatalkan"
  ) => {
    setBusyCode(code);
    try {
      await fetch(`/api/registrations/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus }),
      });
      await onRefresh();
    } finally {
      setBusyCode(null);
    }
  };

  const handleQuickCheckIn = async (code: string) => {
    setBusyCode(code);
    setNotice(null);
    try {
      await fetch(`/api/registrations/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "checkin" }),
      });
      await onRefresh();
    } finally {
      setBusyCode(null);
    }
  };

  const handleUndoCheckIn = async (code: string, name: string) => {
    if (
      !window.confirm(
        `Batalkan status absensi (check-in) untuk ${name} (${code})?`
      )
    ) {
      return;
    }
    setBusyCode(code);
    setNotice(null);
    try {
      const response = await fetch(`/api/registrations/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "undo_checkin" }),
      });
      if (!response.ok) throw new Error("Gagal membatalkan absensi.");
      await onRefresh();
      setNotice({
        type: "success",
        message: `Status absensi ${name} (${code}) berhasil dibatalkan.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal membatalkan absensi.",
      });
    } finally {
      setBusyCode(null);
    }
  };

  const handleDelete = async (code: string, name: string) => {
    if (
      !window.confirm(
        `Hapus permanen data pendaftar ${name} (${code})?\n\nPosisi matras & kuota paket yang dipakai peserta ini akan otomatis kembali tersedia.`
      )
    ) {
      return;
    }
    setBusyCode(code);
    setNotice(null);
    try {
      const response = await fetch(`/api/registrations/${code}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Gagal menghapus data pendaftar.");
      setSelectedCodes((prev) => prev.filter((item) => item !== code));
      await onRefresh();
      setNotice({
        type: "success",
        message: `Data pendaftar ${name} (${code}) berhasil dihapus dan kuota/posisi telah dibebaskan.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal menghapus data pendaftar.",
      });
    } finally {
      setBusyCode(null);
    }
  };

  const toggleSelectCode = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedCodes.length === 0) return;
    if (
      !window.confirm(
        `Hapus permanen ${selectedCodes.length} data pendaftar yang dipilih?\n\nKuota & posisi matras dari tiket-tiket tersebut akan otomatis kembali tersedia.`
      )
    ) {
      return;
    }

    setBulkBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_delete",
          ticketCodes: selectedCodes,
        }),
      });
      const result = (await response.json()) as {
        deletedCount?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Gagal menghapus data terpilih.");
      }

      setSelectedCodes([]);
      await onRefresh();
      setNotice({
        type: "success",
        message: `${result.deletedCount ?? selectedCodes.length} data pendaftar terpilih berhasil dihapus.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal menghapus data terpilih.",
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDeleteAllFilteredEvent = async () => {
    const scopeTargetCount =
      eventFilter === "all"
        ? registrations.length
        : registrations.filter((r) => r.eventId === eventFilter).length;
    if (scopeTargetCount === 0) return;

    const scopeLabel =
      eventFilter === "all"
        ? "SEMUA EVENT"
        : upcomingEvents.find((e) => e.id === eventFilter)?.judul ||
          "event terpilih";

    const typed = window.prompt(
      `Hapus PERMANEN seluruh ${scopeTargetCount} data pendaftar pada ${scopeLabel}?\n\nCocok untuk membersihkan seluruh data uji coba sebelum event dibuka resmi. Aksi ini tidak dapat dibatalkan.\n\nKetik HAPUS untuk melanjutkan:`
    );
    if (typed?.trim().toUpperCase() !== "HAPUS") return;

    setBulkBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_delete",
          eventId: eventFilter,
        }),
      });
      const result = (await response.json()) as {
        deletedCount?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Gagal menghapus semua data pendaftar.");
      }

      setSelectedCodes([]);
      await onRefresh();
      setNotice({
        type: "success",
        message: `${result.deletedCount ?? scopeTargetCount} data pendaftar pada ${scopeLabel} berhasil dihapus bersih.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal menghapus semua data pendaftar.",
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const filtered = useMemo(() => {
    return registrations.filter((reg) => {
      if (eventFilter !== "all" && reg.eventId !== eventFilter) return false;
      if (
        statusFilter === "menunggu_bayar" &&
        reg.paymentStatus !== "menunggu_bayar"
      )
        return false;
      if (
        statusFilter === "menunggu_verifikasi" &&
        reg.paymentStatus !== "menunggu_verifikasi"
      )
        return false;
      if (statusFilter === "lunas" && reg.paymentStatus !== "lunas")
        return false;
      if (statusFilter === "ditolak" && reg.paymentStatus !== "ditolak")
        return false;
      if (statusFilter === "checked_in" && !reg.checkedIn) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay =
          `${reg.ticketCode} ${reg.namaPeserta} ${reg.whatsapp} ${reg.email} ${reg.packageNama}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, eventFilter, statusFilter, search]);

  const handleExportCsv = () => {
    const header = [
      "Kode Tiket",
      "Event",
      "Nama Peserta",
      "WhatsApp",
      "Email",
      "Paket",
      "Posisi Matras/Kursi",
      "Jumlah Tiket",
      "Total (Rp)",
      "Status Bayar",
      "Bukti Bayar",
      "Check-in",
      "Jam Check-in",
      "Catatan",
      "Waktu Daftar",
    ];
    const rows = filtered.map((r) => [
      r.ticketCode,
      r.eventJudul,
      r.namaPeserta,
      r.whatsapp,
      r.email,
      r.packageNama,
      r.selectedPositions && r.selectedPositions.length > 0
        ? r.selectedPositions.join(" | ")
        : "-",
      String(r.jumlahTiket),
      String(r.totalHarga),
      r.paymentStatus,
      r.paymentProofUrl || "-",
      r.checkedIn ? "Sudah" : "Belum",
      r.checkedInAt || "-",
      r.catatan,
      r.createdAt,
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
    a.download = `data-peserta-kalera-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-heading text-xl font-bold text-ink">
            <Users className="h-5 w-5 text-accent" />
            <span>Data Peserta ({filtered.length})</span>
          </h2>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Kelola seluruh peserta yang mendaftar melalui formulir event,
            pantau status pembayaran, atau unduh laporan CSV/Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {upcomingEvents.length > 0 ? (
            <button
              type="button"
              onClick={handleOpenOts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/60 bg-gold-soft px-4 py-2 font-heading text-xs font-bold text-accent hover:bg-gold/30"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>+ Peserta OTS (Walk-in)</span>
            </button>
          ) : null}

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
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, WA, email, atau kode..."
            className="w-full rounded-xl border border-ink/15 bg-surface py-2.5 pr-3 pl-9 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm"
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
              e.target.value as
                | "all"
                | "menunggu_bayar"
                | "menunggu_verifikasi"
                | "lunas"
                | "ditolak"
                | "checked_in"
            )
          }
          className="rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="menunggu_verifikasi">Perlu Verifikasi Bukti</option>
          <option value="menunggu_bayar">Belum Upload Bukti</option>
          <option value="lunas">Lunas</option>
          <option value="ditolak">Ditolak</option>
          <option value="checked_in">Sudah Check-in</option>
        </select>
      </div>

      {/* Daftar Peserta */}
      {notice ? (
        <div
          role="status"
          className={cn(
            "mt-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium",
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          )}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
            aria-label="Tutup notifikasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Bar Aksi Pilih & Hapus Data Uji Coba */}
      {filtered.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-surface px-4 py-2.5 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-ink">
            <input
              type="checkbox"
              checked={
                filtered.length > 0 &&
                filtered.every((r) => selectedCodes.includes(r.ticketCode))
              }
              onChange={(e) => {
                if (e.target.checked) {
                  setSelectedCodes(filtered.map((r) => r.ticketCode));
                } else {
                  setSelectedCodes([]);
                }
              }}
              className="h-4 w-4 accent-accent"
            />
            <span>
              Pilih Semua ({selectedCodes.length} dipilih dari {filtered.length})
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {selectedCodes.length > 0 ? (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={handleBulkDeleteSelected}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 font-heading text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {bulkBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Hapus Terpilih ({selectedCodes.length})</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={bulkBusy}
              onClick={handleDeleteAllFilteredEvent}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {eventFilter === "all"
                  ? "Bersihkan Semua Data"
                  : "Bersihkan Event Ini"}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Memuat data peserta...
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-ink/10 bg-surface p-8 text-center">
          <p className="font-heading text-sm font-bold text-ink">
            Belum ada peserta yang sesuai filter.
          </p>
          <p className="mt-1 text-xs text-muted">
            Peserta yang mendaftar melalui /event/[slug] akan otomatis tercatat
            di sini.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filtered.map((reg) => {
            const isBusy = busyCode === reg.ticketCode;
            const isChecked = selectedCodes.includes(reg.ticketCode);
            return (
              <div
                key={reg.id}
                className={cn(
                  "flex flex-col justify-between gap-4 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center",
                  isChecked
                    ? "border-accent/50 bg-accent/[0.03]"
                    : "border-ink/10 bg-surface/50"
                )}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectCode(reg.ticketCode)}
                    aria-label={`Pilih ${reg.namaPeserta}`}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-accent"
                  />
                  <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-accent">
                      {reg.ticketCode}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        reg.checkedIn
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : reg.paymentStatus === "lunas"
                            ? "border-accent/30 bg-accent/10 text-accent"
                            : reg.paymentStatus === "menunggu_verifikasi"
                              ? "border-amber-200 bg-amber-50 text-amber-900"
                              : reg.paymentStatus === "ditolak" ||
                                  reg.paymentStatus === "dibatalkan"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-gold/50 bg-gold-soft text-gold-dark"
                      )}
                    >
                      {reg.checkedIn
                        ? "Sudah Check-in"
                        : reg.paymentStatus === "lunas"
                          ? "Lunas"
                          : reg.paymentStatus === "menunggu_verifikasi"
                            ? "Perlu Verifikasi Bukti"
                            : reg.paymentStatus === "ditolak"
                              ? "Bukti Ditolak"
                              : reg.paymentStatus === "dibatalkan"
                                ? "Dibatalkan"
                                : "Menunggu Bayar"}
                    </span>
                  </div>

                  <p className="font-heading text-sm font-bold text-ink">
                    {reg.namaPeserta}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      • {reg.whatsapp}
                      {reg.email ? ` • ${reg.email}` : ""}
                    </span>
                  </p>

                  <p className="text-xs text-muted">
                    {reg.eventJudul} —{" "}
                    <strong className="text-ink">{reg.packageNama}</strong> (×
                    {reg.jumlahTiket}) • {formatRupiah(reg.totalHarga)}
                    {reg.selectedPositions &&
                    reg.selectedPositions.length > 0 ? (
                      <span className="ml-2 inline-flex rounded-md border border-gold/45 bg-gold-soft/60 px-2 py-0.5 font-mono text-[11px] font-bold text-accent">
                        Posisi: {reg.selectedPositions.join(", ")}
                      </span>
                    ) : null}
                  </p>

                  {reg.catatan ? (
                    <p className="text-xs italic text-muted">
                      Catatan: {reg.catatan}
                    </p>
                  ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {reg.paymentStatus !== "lunas" &&
                  reg.paymentStatus !== "dibatalkan" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handlePaymentUpdate(reg.ticketCode, "lunas")
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gold px-3 py-1.5 font-heading text-xs font-bold text-ink hover:bg-[#D5B26E] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Setujui Lunas</span>
                    </button>
                  ) : null}

                  {!reg.checkedIn && reg.paymentStatus === "lunas" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleQuickCheckIn(reg.ticketCode)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-accent px-3 py-1.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-50"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Check-in</span>
                    </button>
                  ) : null}

                  {reg.checkedIn ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleUndoCheckIn(reg.ticketCode, reg.namaPeserta)
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 font-heading text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Batalkan Absensi</span>
                    </button>
                  ) : null}

                  <Link
                    href={`/tiket/${reg.ticketCode}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold"
                  >
                    <span>E-Ticket</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(reg.ticketCode, reg.namaPeserta)}
                    aria-label="Hapus peserta"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Input Peserta On The Spot (Walk-in / OTS) */}
      {otsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-xs"
          onClick={() => setOtsOpen(false)}
        >
          <form
            onSubmit={handleSubmitOts}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-gold/45 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink/10 pb-3.5">
              <div>
                <h3 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Plus className="h-4 w-4 text-accent" />
                  <span>Input Peserta On The Spot (Walk-in)</span>
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Untuk peserta yang datang langsung di lokasi. Jika event
                  memakai denah, sistem otomatis menetapkan nomor tempat kosong
                  berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtsOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-ink/15 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-ink uppercase">
                  Pilih Event
                </label>
                <select
                  value={otsEventSlug}
                  onChange={(e) => {
                    const slug = e.target.value;
                    setOtsEventSlug(slug);
                    const ev = upcomingEvents.find((item) => item.slug === slug);
                    setOtsPackageId(ev?.paketTiket[0]?.id ?? "");
                  }}
                  className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                >
                  {upcomingEvents.map((ev) => (
                    <option key={ev.id} value={ev.slug}>
                      {ev.judul}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink uppercase">
                    Paket Tiket
                  </label>
                  <select
                    value={otsPackageId}
                    onChange={(e) => setOtsPackageId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  >
                    {(selectedOtsEvent?.paketTiket || []).map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.nama} — {formatRupiah(pkg.harga)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={otsQty}
                    onChange={(e) =>
                      setOtsQty(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase">
                    Nama Peserta *
                  </label>
                  <input
                    type="text"
                    required
                    value={otsName}
                    onChange={(e) => setOtsName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase">
                    No. WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={otsWa}
                    onChange={(e) => setOtsWa(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink uppercase">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={otsNote}
                  onChange={(e) => setOtsNote(e.target.value)}
                  placeholder="Mis. Bayar tunai / QRIS di meja registrasi"
                  className="mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl border border-ink/10 bg-surface px-3.5 py-2.5 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={otsPaid}
                    onChange={(e) => setOtsPaid(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  <span>Langsung Tandai Lunas</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={otsCheckIn}
                    onChange={(e) => setOtsCheckIn(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  <span>Langsung Check-in (Hadir)</span>
                </label>
              </div>

              {otsError ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {otsError}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOtsOpen(false)}
                className="cursor-pointer rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={otsSubmitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-5 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-50"
              >
                {otsSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Simpan Peserta OTS</span>
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
