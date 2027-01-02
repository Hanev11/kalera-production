"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Grid2x2,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  UserCheck,
  X,
} from "lucide-react";
import type { CmsUpcomingEvent, EventRegistration } from "@/lib/cms-types";
import { cn, formatRupiah } from "@/lib/utils";

interface SeatMonitorTabProps {
  upcomingEvents: CmsUpcomingEvent[];
  registrations: EventRegistration[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

/**
 * Monitor Denah Real-Time di /admin (Hari H & Pra-Acara):
 * - Menampilkan 4 status warna: Kosong, Dipesan (Belum Hadir), Hadir (Check-in), dan Terkunci Panitia.
 * - Klik posisi terisi untuk melihat detail peserta, Check-in cepat, atau memindahkan posisi matras/kursi.
 */
export function SeatMonitorTab({
  upcomingEvents,
  registrations,
  loading,
  onRefresh,
}: SeatMonitorTabProps) {
  const eventsWithRows = useMemo(
    () =>
      upcomingEvents.filter(
        (ev) => Array.isArray(ev.denahBaris) && ev.denahBaris.length > 0
      ),
    [upcomingEvents]
  );

  const [selectedEventId, setSelectedEventId] = useState<string>(
    eventsWithRows[0]?.id ?? upcomingEvents[0]?.id ?? ""
  );
  const [selectedTicketCode, setSelectedTicketCode] = useState<string | null>(
    null
  );
  const [moveMode, setMoveMode] = useState(false);
  const [draftPositions, setDraftPositions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const activeEvent = useMemo(
    () =>
      upcomingEvents.find((ev) => ev.id === selectedEventId) ??
      eventsWithRows[0] ??
      null,
    [upcomingEvents, eventsWithRows, selectedEventId]
  );

  const eventRegs = useMemo(() => {
    if (!activeEvent) return [];
    return registrations.filter(
      (r) => r.eventId === activeEvent.id && r.paymentStatus !== "dibatalkan"
    );
  }, [registrations, activeEvent]);

  const ownerByPosition = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const reg of eventRegs) {
      for (const pos of reg.selectedPositions || []) {
        map.set(pos.trim().toUpperCase(), reg);
      }
    }
    return map;
  }, [eventRegs]);

  const lockedSet = useMemo(
    () =>
      new Set(
        (activeEvent?.denahTerkunci || []).map((c) => c.trim().toUpperCase())
      ),
    [activeEvent]
  );

  const selectedReg = useMemo(
    () =>
      selectedTicketCode
        ? eventRegs.find((r) => r.ticketCode === selectedTicketCode) ?? null
        : null,
    [eventRegs, selectedTicketCode]
  );

  const stats = useMemo(() => {
    if (!activeEvent?.denahBaris) {
      return { total: 0, free: 0, booked: 0, checkedIn: 0, locked: 0 };
    }
    let total = 0;
    let free = 0;
    let booked = 0;
    let checkedIn = 0;
    let locked = 0;

    for (const row of activeEvent.denahBaris) {
      for (let col = 1; col <= row.jumlahKursi; col++) {
        total += 1;
        const code = `${row.label.toUpperCase()}${col}`;
        const owner = ownerByPosition.get(code);
        if (owner) {
          if (owner.checkedIn) checkedIn += 1;
          else booked += 1;
        } else if (lockedSet.has(code)) {
          locked += 1;
        } else {
          free += 1;
        }
      }
    }

    return { total, free, booked, checkedIn, locked };
  }, [activeEvent, ownerByPosition, lockedSet]);

  const startMoveMode = (reg: EventRegistration) => {
    setMoveMode(true);
    setDraftPositions([...(reg.selectedPositions || [])]);
    setNotice(null);
  };

  const handleSlotClick = (code: string) => {
    const owner = ownerByPosition.get(code);

    if (moveMode && selectedReg) {
      const ownedBySelected =
        owner && owner.ticketCode === selectedReg.ticketCode;
      if (owner && !ownedBySelected) {
        setNotice({
          type: "error",
          message: `Posisi ${code} sudah dipakai oleh ${owner.namaPeserta}. Pilih slot yang masih kosong.`,
        });
        return;
      }
      if (lockedSet.has(code)) {
        setNotice({
          type: "error",
          message: `Posisi ${code} dikunci panitia (VIP/Lorong).`,
        });
        return;
      }

      const requiredCount = Math.max(
        1,
        (selectedReg.selectedPositions || []).length || 1
      );
      setNotice(null);
      setDraftPositions((prev) => {
        if (prev.includes(code)) {
          return prev.filter((item) => item !== code);
        }
        if (prev.length >= requiredCount) {
          if (requiredCount === 1) return [code];
          return [...prev.slice(1), code];
        }
        return [...prev, code];
      });
      return;
    }

    if (owner) {
      setSelectedTicketCode(owner.ticketCode);
      setMoveMode(false);
      setNotice(null);
    }
  };

  const handleSaveMovedPositions = async () => {
    if (!selectedReg || draftPositions.length === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/registrations/${selectedReg.ticketCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedPositions: draftPositions }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Gagal memindahkan posisi peserta.");
      }
      setMoveMode(false);
      await onRefresh();
      setNotice({
        type: "success",
        message: `Posisi ${selectedReg.namaPeserta} (${selectedReg.ticketCode}) berhasil dipindahkan ke ${draftPositions.join(", ")}.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memindahkan posisi.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAttendance = async (
    reg: EventRegistration,
    action: "checkin" | "undo_checkin"
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/registrations/${reg.ticketCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, forceCheckIn: action === "checkin" }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Gagal memperbarui kehadiran.");
      }
      await onRefresh();
      setNotice({
        type: "success",
        message:
          action === "checkin"
            ? `${reg.namaPeserta} ditandai HADIR.`
            : `Absensi ${reg.namaPeserta} dibatalkan.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setBusy(false);
    }
  };

  const unitLabel = activeEvent?.denahLabelUnit || "Posisi";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-xl font-bold text-ink">
              <Grid2x2 className="h-5 w-5 text-accent" />
              <span>Monitor Denah Posisi Real-Time</span>
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Pantau keterisian {unitLabel.toLowerCase()} &amp; kehadiran hari H
              secara visual. Klik slot yang terisi untuk melihat pemiliknya atau
              memindahkan posisi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeEvent?.id || ""}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSelectedTicketCode(null);
                setMoveMode(false);
              }}
              className="rounded-xl border border-ink/15 bg-surface px-3.5 py-2 text-xs font-medium text-ink focus:border-ink focus:bg-white focus:outline-none"
            >
              {upcomingEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.judul}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs font-semibold text-ink hover:border-gold"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {/* Ringkasan 4 Angka Denah */}
        {activeEvent && (activeEvent.denahBaris || []).length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-ink/10 bg-surface p-3.5">
              <p className="text-[11px] font-semibold text-muted uppercase">
                Kosong (Tersedia)
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                {stats.free}
                <span className="ml-1 text-xs font-medium text-muted">
                  / {stats.total}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-gold/50 bg-gold-soft/50 p-3.5">
              <p className="text-[11px] font-semibold text-gold-dark uppercase">
                Dipesan (Belum Hadir)
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                {stats.booked}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-800 uppercase">
                Sudah Hadir (Check-in)
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-emerald-900">
                {stats.checkedIn}
              </p>
            </div>
            <div className="rounded-xl border border-ink/10 bg-sand/60 p-3.5">
              <p className="text-[11px] font-semibold text-muted uppercase">
                Terkunci Panitia
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-muted">
                {stats.locked}
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {notice ? (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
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
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {!activeEvent || !(activeEvent.denahBaris || []).length ? (
        <div className="rounded-2xl border border-ink/10 bg-white p-10 text-center">
          <p className="font-heading text-base font-bold text-ink">
            Event ini belum memiliki denah posisi.
          </p>
          <p className="mt-1 text-xs text-muted">
            Buka menu <strong>Event Mendatang &amp; Tiket → Denah Posisi</strong>{" "}
            untuk mengaktifkan denah atau memilih preset generator cepat.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Peta Visual Denah */}
          <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6 lg:col-span-8">
            {/* Legenda */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink/10 pb-3.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-ink/25 bg-white" />
                Kosong
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-gold bg-gold-soft" />
                Dipesan (Belum Hadir)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-accent" />
                Hadir (Check-in)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-sand" />
                Terkunci Panitia
              </span>
            </div>

            {moveMode && selectedReg ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent bg-accent/5 px-4 py-2.5 text-xs">
                <span className="font-semibold text-accent">
                  Mode Pindah Posisi untuk {selectedReg.namaPeserta}: klik{" "}
                  {Math.max(1, (selectedReg.selectedPositions || []).length)}{" "}
                  slot kosong baru ({draftPositions.join(", ") || "belum dipilih"}
                  )
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || draftPositions.length === 0}
                    onClick={handleSaveMovedPositions}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-accent px-3.5 py-1 font-heading font-semibold text-surface hover:bg-accent-dark disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                    <span>Simpan Posisi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoveMode(false)}
                    className="cursor-pointer rounded-full border border-ink/15 bg-white px-3 py-1 font-semibold text-muted hover:text-ink"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : null}

            {/* Area Depan */}
            <div className="mt-5 flex justify-center">
              <div className="w-full max-w-md rounded-xl border border-gold/50 bg-accent px-5 py-2 text-center font-heading text-xs font-bold tracking-[0.16em] text-gold uppercase">
                {activeEvent.denahLabelDepan || "Area Instruktur & Panggung"}
              </div>
            </div>

            {/* Grid Baris */}
            <div className="mt-6 space-y-4 overflow-x-auto pb-2">
              {(activeEvent.denahBaris || []).map((row) => {
                const cols = Array.from(
                  { length: Math.max(1, Math.min(30, row.jumlahKursi)) },
                  (_, i) => i + 1
                );
                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-ink/10 bg-surface/50 p-3.5"
                  >
                    <p className="mb-2.5 text-xs font-bold text-ink">
                      Baris {row.label.toUpperCase()} —{" "}
                      <span className="font-normal text-muted">
                        {row.zonaLabel || `Zona ${row.label}`}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {cols.map((col) => {
                        const code = `${row.label.toUpperCase()}${col}`;
                        const owner = ownerByPosition.get(code);
                        const isLocked = lockedSet.has(code);
                        const isSelectedOwner =
                          owner && owner.ticketCode === selectedTicketCode;
                        const isDraftPick =
                          moveMode && draftPositions.includes(code);

                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => handleSlotClick(code)}
                            title={
                              owner
                                ? `${code} — ${owner.namaPeserta} (${owner.checkedIn ? "Sudah Hadir" : "Belum Hadir"})`
                                : isLocked
                                  ? `${code} — Terkunci Panitia`
                                  : `${code} — Kosong`
                            }
                            className={cn(
                              "flex h-12 min-w-[3rem] cursor-pointer flex-col items-center justify-center rounded-xl border px-1.5 font-mono text-[11px] font-extrabold transition-all",
                              isDraftPick
                                ? "border-gold bg-accent text-surface ring-2 ring-gold"
                                : owner?.checkedIn
                                  ? "border-emerald-700 bg-accent text-surface"
                                  : owner
                                    ? "border-gold bg-gold-soft text-ink"
                                    : isLocked
                                      ? "cursor-not-allowed border-ink/10 bg-sand text-muted"
                                      : "border-ink/20 bg-white text-ink hover:border-gold",
                              isSelectedOwner &&
                                !moveMode &&
                                "ring-2 ring-ink ring-offset-1"
                            )}
                          >
                            <span>{code}</span>
                            {owner ? (
                              <span className="max-w-[44px] truncate font-sans text-[9px] font-semibold opacity-85">
                                {owner.namaPeserta.split(" ")[0]}
                              </span>
                            ) : isLocked ? (
                              <Lock className="h-2.5 w-2.5 opacity-60" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Panel Detail Peserta Terpilih */}
          <aside className="rounded-2xl border border-ink/10 bg-white p-5 lg:sticky lg:top-24 lg:col-span-4">
            {selectedReg ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-ink/10 pb-3">
                  <div>
                    <span className="font-mono text-xs font-extrabold text-accent">
                      {selectedReg.ticketCode}
                    </span>
                    <h3 className="mt-0.5 font-heading text-lg font-bold text-ink">
                      {selectedReg.namaPeserta}
                    </h3>
                    <p className="text-xs text-muted">{selectedReg.whatsapp}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTicketCode(null);
                      setMoveMode(false);
                    }}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-ink/15 text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2 rounded-xl border border-ink/10 bg-surface p-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">Paket</span>
                    <span className="font-semibold text-ink">
                      {selectedReg.packageNama} (×{selectedReg.jumlahTiket})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total</span>
                    <span className="font-bold text-accent">
                      {formatRupiah(selectedReg.totalHarga)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Posisi Saat Ini</span>
                    <span className="font-mono font-bold text-ink">
                      {(selectedReg.selectedPositions || []).join(", ") || "-"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Status Kehadiran</span>
                    <span
                      className={cn(
                        "font-bold",
                        selectedReg.checkedIn
                          ? "text-emerald-700"
                          : "text-gold-dark"
                      )}
                    >
                      {selectedReg.checkedIn ? "Sudah Hadir" : "Belum Hadir"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startMoveMode(selectedReg)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gold/60 bg-gold-soft px-4 py-2.5 font-heading text-xs font-bold text-accent hover:bg-gold/30"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>Pindahkan Posisi {unitLabel}</span>
                  </button>

                  {!selectedReg.checkedIn ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleQuickAttendance(selectedReg, "checkin")
                      }
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark disabled:opacity-50"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Tandai Hadir (Check-in)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleQuickAttendance(selectedReg, "undo_checkin")
                      }
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 font-heading text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Batalkan Absensi</span>
                    </button>
                  )}

                  <Link
                    href={`/tiket/${selectedReg.ticketCode}`}
                    target="_blank"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-gold"
                  >
                    <span>Buka E-Ticket</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center">
                <Grid2x2 className="mx-auto h-7 w-7 text-muted/45" />
                <p className="mt-3 font-heading text-sm font-bold text-ink">
                  Pilih Slot di Denah
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Klik nomor {unitLabel.toLowerCase()} berwarna emas atau hijau
                  pada peta untuk melihat detail peserta, menandai hadir, atau
                  memindahkan posisi.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
