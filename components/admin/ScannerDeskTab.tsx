"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Keyboard,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  ScanLine,
  Trash2,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import type { CmsUpcomingEvent, EventRegistration } from "@/lib/cms-types";
import { cn } from "@/lib/utils";

interface ScannerDeskTabProps {
  upcomingEvents: CmsUpcomingEvent[];
  registrations: EventRegistration[];
  onRefresh: () => Promise<void>;
}

interface ScanOutcome {
  status: "success" | "duplicate" | "unpaid" | "error";
  title: string;
  message: string;
  registration?: EventRegistration;
  scannedAt: string;
}

interface BarcodeDetectorLike {
  detect: (
    source: ImageBitmapSource
  ) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: {
      formats?: string[];
    }) => BarcodeDetectorLike;
  }
}

function extractTicketCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/KLR-[A-Z0-9]+/i);
  return match ? match[0].toUpperCase() : trimmed.toUpperCase();
}

/**
 * Menghasilkan bunyi beep sederhana via Web Audio API tanpa file audio eksternal.
 */
function playFeedbackBeep(type: "success" | "warning" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === "warning") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // Abaikan jika audio diblokir browser
  }
}

/**
 * Meja Absensi Scanner QR (USB / Bluetooth 2D Scanner + Kamera Cadangan).
 * Dirancang dengan Auto-Focus permanen agar alat scanner fisik langsung plug-and-play.
 */
export function ScannerDeskTab({
  upcomingEvents,
  registrations,
  onRefresh,
}: ScannerDeskTabProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const [autoFocusLock, setAutoFocusLock] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [scanBuffer, setScanBuffer] = useState("");
  const [processing, setProcessing] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [undoingCode, setUndoingCode] = useState<string | null>(null);
  const [resettingAll, setResettingAll] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Kamera opsional
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const refocusInput = useCallback(() => {
    if (autoFocusLock && !cameraOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [autoFocusLock, cameraOpen]);

  useEffect(() => {
    refocusInput();
  }, [refocusInput, outcome]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleScanSubmit = useCallback(
    async (rawInput: string, forceCheckIn = false) => {
      const code = extractTicketCode(rawInput);
      if (!code) return;

      setProcessing(true);
      setScanBuffer("");

      try {
        const response = await fetch(`/api/registrations/${code}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "checkin", forceCheckIn }),
        });

        const result = (await response.json()) as {
          registration?: EventRegistration;
          error?: string;
        };

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });

        if (response.ok && result.registration) {
          if (soundEnabled) playFeedbackBeep("success");
          setOutcome({
            status: "success",
            title: "ABSENSI BERHASIL — SILAKAN MASUK",
            message: `${result.registration.namaPeserta} tercatat hadir.`,
            registration: result.registration,
            scannedAt: nowLabel,
          });
          await onRefresh();
          return;
        }

        if (response.status === 409) {
          if (soundEnabled) playFeedbackBeep("warning");
          setOutcome({
            status: "duplicate",
            title: "PERINGATAN — QR SUDAH PERNAH DIPAKAI",
            message: result.error || `Kode ${code} sudah check-in sebelumnya.`,
            registration: result.registration,
            scannedAt: nowLabel,
          });
          return;
        }

        if (response.status === 400 && result.registration) {
          if (soundEnabled) playFeedbackBeep("error");
          setOutcome({
            status: "unpaid",
            title: "BELUM LUNAS / PERLU VERIFIKASI",
            message: result.error || "Status pembayaran tiket belum lunas.",
            registration: result.registration,
            scannedAt: nowLabel,
          });
          return;
        }

        if (soundEnabled) playFeedbackBeep("error");
        setOutcome({
          status: "error",
          title: "TIKET TIDAK DITEMUKAN",
          message: result.error || `Kode "${code}" tidak terdaftar di sistem.`,
          scannedAt: nowLabel,
        });
      } finally {
        setProcessing(false);
        refocusInput();
      }
    },
    [onRefresh, refocusInput, soundEnabled]
  );

  const startCamera = async () => {
    setCameraError(null);
    if (typeof window === "undefined" || !window.BarcodeDetector) {
      setCameraError(
        "Browser ini belum mendukung BarcodeDetector bawaan. Gunakan alat 2D QR Scanner USB/Bluetooth di kolom atas, atau pindai langsung lewat kamera bawaan HP."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const detector: BarcodeDetectorLike = new window.BarcodeDetector!({
          formats: ["qr_code"],
        });

        const loop = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const detected = codes[0].rawValue;
              stopCamera();
              await handleScanSubmit(detected);
              return;
            }
          } catch {
            // Frame berikutnya
          }
          if (streamRef.current) {
            requestAnimationFrame(loop);
          }
        };

        requestAnimationFrame(loop);
      });
    } catch {
      setCameraError("Tidak dapat mengakses kamera perangkat.");
    }
  };

  const scopedRegistrations = useMemo(() => {
    if (selectedEventId === "all") return registrations;
    return registrations.filter((r) => r.eventId === selectedEventId);
  }, [registrations, selectedEventId]);

  const paidTotal = scopedRegistrations.filter(
    (r) => r.paymentStatus === "lunas"
  ).length;
  const checkedInList = useMemo(
    () =>
      scopedRegistrations
        .filter((r) => r.checkedIn)
        .sort((a, b) =>
          (b.checkedInAt || "").localeCompare(a.checkedInAt || "")
        ),
    [scopedRegistrations]
  );

  const attendancePercent =
    paidTotal > 0 ? Math.round((checkedInList.length / paidTotal) * 100) : 0;

  const handleUndoCheckIn = async (code: string, nama: string) => {
    if (
      !window.confirm(
        `Batalkan / hapus status absensi untuk ${nama} (${code})?\n\nData pendaftaran, status lunas, dan posisi matras tetap aman — hanya status hadir yang dikembalikan ke "Belum Hadir".`
      )
    ) {
      return;
    }

    setUndoingCode(code);
    setActionNotice(null);
    try {
      const response = await fetch(`/api/registrations/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "undo_checkin" }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Gagal membatalkan absensi.");
      }

      if (outcome?.registration?.ticketCode === code) {
        setOutcome(null);
      }
      await onRefresh();
      setActionNotice({
        type: "success",
        message: `Absensi ${nama} (${code}) berhasil dibatalkan. Tiket dapat di-scan kembali.`,
      });
    } catch (err) {
      setActionNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal membatalkan absensi.",
      });
    } finally {
      setUndoingCode(null);
    }
  };

  const handleResetAllCheckIns = async () => {
    if (checkedInList.length === 0) return;

    const scopeLabel =
      selectedEventId === "all"
        ? "SEMUA EVENT"
        : upcomingEvents.find((e) => e.id === selectedEventId)?.judul ||
          "event terpilih";

    const confirmation = window.prompt(
      `Reset ${checkedInList.length} daftar absensi pada ${scopeLabel}?\n\nSemua status "Hadir" akan dikosongkan (cocok setelah uji coba scanner). Data pendaftar, pembayaran, dan posisi matras TIDAK akan terhapus.\n\nKetik RESET untuk melanjutkan:`
    );
    if (confirmation?.trim().toUpperCase() !== "RESET") {
      return;
    }

    setResettingAll(true);
    setActionNotice(null);
    try {
      const response = await fetch("/api/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_checkin",
          eventId: selectedEventId,
        }),
      });
      const result = (await response.json()) as {
        resetCount?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Gagal mereset daftar absensi.");
      }

      setOutcome(null);
      await onRefresh();
      setActionNotice({
        type: "success",
        message: `${result.resetCount ?? checkedInList.length} daftar absensi berhasil dikosongkan. Meja scanner siap digunakan kembali.`,
      });
    } catch (err) {
      setActionNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal mereset daftar absensi.",
      });
    } finally {
      setResettingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Kontrol Alat Scanner */}
      <section className="rounded-2xl border border-gold/45 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft/70 px-3 py-1 text-[11px] font-bold tracking-wider text-accent uppercase">
              <ScanLine className="h-3.5 w-3.5" />
              <span>Siap Alat 2D QR Scanner (USB / Bluetooth)</span>
            </span>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-ink">
              Meja Absensi Datang (Check-in Hari H)
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
              Sambungkan alat 2D QR Scanner USB atau Bluetooth ke laptop/tablet.
              Saat kunci <strong>Auto-Focus</strong> aktif, cukup arahkan
              scanner ke QR Code di HP peserta — absensi otomatis tercatat
              seketika.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoFocusLock((v) => !v)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 font-heading text-xs font-semibold transition-colors",
                autoFocusLock
                  ? "border-accent bg-accent text-surface"
                  : "border-ink/15 bg-surface text-muted"
              )}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Auto-Focus: {autoFocusLock ? "AKTIF" : "MATI"}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:border-gold"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-accent" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-muted" />
              )}
              <span>Suara Beep</span>
            </button>

            <button
              type="button"
              onClick={cameraOpen ? stopCamera : startCamera}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft/60 px-3.5 py-2 font-heading text-xs font-semibold text-accent hover:bg-gold-soft"
            >
              {cameraOpen ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  <span>Tutup Kamera</span>
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" />
                  <span>Kamera Cadangan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Input Utama Alat Scanner (Auto-Focus) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleScanSubmit(scanBuffer);
          }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Keyboard className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-accent" />
            <input
              ref={inputRef}
              type="text"
              autoComplete="off"
              value={scanBuffer}
              onBlur={() => {
                if (autoFocusLock && !cameraOpen) {
                  setTimeout(() => inputRef.current?.focus(), 120);
                }
              }}
              onChange={(e) => setScanBuffer(e.target.value)}
              placeholder="Arahkan alat QR Scanner ke tiket peserta (atau ketik KLR-XXXXXX lalu Enter)..."
              className="w-full rounded-2xl border-2 border-accent/40 bg-surface py-4 pr-4 pl-12 font-mono text-base font-bold text-ink placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-muted focus:border-accent focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/15"
            />
          </div>

          <button
            type="submit"
            disabled={processing || !scanBuffer.trim()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-7 py-4 font-heading text-sm font-bold text-surface transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            <QrCode className="h-4 w-4" />
            <span>{processing ? "Memproses..." : "Check-in"}</span>
          </button>
        </form>

        {cameraOpen ? (
          <div className="mt-5 overflow-hidden rounded-2xl border border-ink/15 bg-ink">
            <video
              ref={videoRef}
              playsInline
              muted
              className="mx-auto max-h-72 w-full object-cover"
            />
          </div>
        ) : null}

        {cameraError ? (
          <p className="mt-4 rounded-xl border border-gold/40 bg-gold-soft/40 p-3 text-xs text-ink">
            {cameraError}
          </p>
        ) : null}

        {/* KARTU FEEDBACK HASIL SCAN BESAR */}
        {outcome ? (
          <div
            role="status"
            className={cn(
              "mt-6 rounded-2xl border-2 p-6 transition-all",
              outcome.status === "success"
                ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                : outcome.status === "duplicate"
                  ? "border-amber-500 bg-amber-50 text-amber-950"
                  : "border-red-500 bg-red-50 text-red-950"
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                {outcome.status === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-8 w-8 shrink-0 text-emerald-600" />
                ) : outcome.status === "duplicate" ? (
                  <AlertTriangle className="mt-0.5 h-8 w-8 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-8 w-8 shrink-0 text-red-600" />
                )}

                <div>
                  <p className="font-heading text-xs font-extrabold tracking-wider uppercase">
                    {outcome.title} • {outcome.scannedAt}
                  </p>

                  {outcome.registration ? (
                    <div className="mt-2 space-y-1">
                      <p className="font-heading text-2xl font-extrabold">
                        {outcome.registration.namaPeserta}
                      </p>
                      <p className="text-sm font-bold">
                        Paket: {outcome.registration.packageNama} (×
                        {outcome.registration.jumlahTiket} Tiket) •{" "}
                        <span className="font-mono">
                          {outcome.registration.ticketCode}
                        </span>
                      </p>
                      {outcome.registration.selectedPositions &&
                      outcome.registration.selectedPositions.length > 0 ? (
                        <p className="inline-flex rounded-lg bg-white/80 px-3 py-1 font-mono text-sm font-extrabold text-accent">
                          Posisi Matras/Kursi:{" "}
                          {outcome.registration.selectedPositions.join(", ")}
                        </p>
                      ) : null}
                      {outcome.registration.catatan ? (
                        <p className="text-xs font-medium opacity-85">
                          Catatan peserta: {outcome.registration.catatan}
                        </p>
                      ) : null}
                      {outcome.status === "duplicate" &&
                      outcome.registration.checkedInAt ? (
                        <p className="text-xs font-semibold">
                          Jam masuk sebelumnya:{" "}
                          {new Date(
                            outcome.registration.checkedInAt
                          ).toLocaleString("id-ID")}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-sm font-medium">
                      {outcome.message}
                    </p>
                  )}
                </div>
              </div>

              {outcome.status === "unpaid" && outcome.registration ? (
                <button
                  type="button"
                  onClick={() =>
                    handleScanSubmit(outcome.registration!.ticketCode, true)
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-bold text-surface hover:bg-accent-dark"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Setujui Lunas &amp; Check-in Sekarang</span>
                </button>
              ) : null}

              {(outcome.status === "success" ||
                outcome.status === "duplicate") &&
              outcome.registration ? (
                <button
                  type="button"
                  disabled={undoingCode === outcome.registration.ticketCode}
                  onClick={() =>
                    handleUndoCheckIn(
                      outcome.registration!.ticketCode,
                      outcome.registration!.namaPeserta
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3.5 py-2 font-heading text-xs font-semibold text-ink hover:border-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Batalkan Absensi Ini</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {/* Live Progress Kehadiran & Riwayat Scan */}
      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-bold text-ink">
              Progres Kehadiran Live
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Hadir <strong className="text-accent">{checkedInList.length}</strong>{" "}
              dari <strong className="text-ink">{paidTotal}</strong> peserta
              lunas ({attendancePercent}%)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-xl border border-ink/15 bg-surface px-3.5 py-2 text-xs font-medium text-ink focus:border-ink focus:bg-white focus:outline-none"
            >
              <option value="all">Semua Event</option>
              {upcomingEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.judul}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={checkedInList.length === 0 || resettingAll}
              onClick={handleResetAllCheckIns}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {resettingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Reset Daftar Absensi ({checkedInList.length})</span>
            </button>
          </div>
        </div>

        {actionNotice ? (
          <div
            role="status"
            className={cn(
              "mt-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium",
              actionNotice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            )}
          >
            <span>{actionNotice.message}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="cursor-pointer opacity-70 hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        {/* Bar Progres */}
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-sand">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-300"
            style={{ width: `${Math.min(100, attendancePercent)}%` }}
          />
        </div>

        {/* Log Peserta Masuk */}
        <div className="mt-6">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">
            Daftar Absensi Hadir ({checkedInList.length})
          </p>

          {checkedInList.length === 0 ? (
            <p className="mt-3 rounded-xl border border-ink/10 bg-surface p-5 text-center text-xs text-muted">
              Belum ada peserta yang check-in. Hasil scan akan muncul secara
              langsung di sini.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-ink/10 rounded-xl border border-ink/10 bg-surface/40">
              {checkedInList.slice(0, 50).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-heading font-bold text-ink">
                      {item.namaPeserta}
                    </span>
                    <span className="ml-2 font-mono text-xs text-accent">
                      {item.ticketCode}
                    </span>
                    <p className="text-xs text-muted">
                      {item.packageNama} (×{item.jumlahTiket})
                      {item.selectedPositions &&
                      item.selectedPositions.length > 0
                        ? ` • Posisi: ${item.selectedPositions.join(", ")}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                      {item.checkedInAt
                        ? new Date(item.checkedInAt).toLocaleTimeString(
                            "id-ID",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            }
                          )
                        : "Hadir"}
                    </span>
                    <button
                      type="button"
                      disabled={undoingCode === item.ticketCode}
                      onClick={() =>
                        handleUndoCheckIn(item.ticketCode, item.namaPeserta)
                      }
                      title="Hapus / batalkan status absensi peserta ini"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-red-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Batalkan</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
