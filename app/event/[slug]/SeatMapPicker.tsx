"use client";

import { Check, Lock } from "lucide-react";
import type { CmsSeatRow, CmsTicketPackage } from "@/lib/cms-types";
import { cn } from "@/lib/utils";

interface SeatMapPickerProps {
  frontLabel: string;
  unitLabel: string;
  rows: CmsSeatRow[];
  packages: CmsTicketPackage[];
  selectedPackageId: string;
  requiredCount: number;
  occupiedPositions: string[];
  selectedPositions: string[];
  onTogglePosition: (code: string) => void;
}

/**
 * Denah visual pemilihan posisi (matras yoga / kursi / booth) yang menyesuaikan paket terpilih.
 * Posisi yang sudah diambil orang lain terkunci otomatis dan tidak dapat dipilih kembali.
 */
export function SeatMapPicker({
  frontLabel,
  unitLabel,
  rows,
  packages,
  selectedPackageId,
  requiredCount,
  occupiedPositions,
  selectedPositions,
  onTogglePosition,
}: SeatMapPickerProps) {
  const occupiedSet = new Set(occupiedPositions.map((p) => p.toUpperCase()));
  const selectedSet = new Set(selectedPositions.map((p) => p.toUpperCase()));
  const packageNameMap = new Map(packages.map((p) => [p.id, p.nama]));

  const remainingToPick = Math.max(0, requiredCount - selectedPositions.length);

  return (
    <div className="rounded-2xl border border-gold/45 bg-white p-5 sm:p-7">
      {/* Header Denah */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-heading text-xs font-bold tracking-[0.16em] text-gold-dark uppercase">
            Langkah 02
          </span>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-ink">
            Pilih Posisi {unitLabel}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
            Pilih{" "}
            <strong className="text-ink">
              {requiredCount} {unitLabel.toLowerCase()}
            </strong>{" "}
            pada zona yang tersedia untuk paket pilihan Anda. Posisi yang sudah
            dipesan peserta lain tidak dapat dipilih lagi.
          </p>
        </div>

        <div className="rounded-xl border border-gold/40 bg-gold-soft/50 px-3.5 py-2 text-right">
          <p className="text-[10px] font-bold tracking-wider text-gold-dark uppercase">
            Terpilih ({selectedPositions.length}/{requiredCount})
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-accent">
            {selectedPositions.length > 0
              ? selectedPositions.join(", ")
              : remainingToPick > 0
                ? `Pilih ${remainingToPick} lagi`
                : "-"}
          </p>
        </div>
      </div>

      {/* Legenda Status */}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-ink/10 py-3 text-xs text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded-md border-2 border-accent/45 bg-surface" />
          <span>Tersedia (Paket Anda)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-4 w-4 items-center justify-center rounded-md bg-accent text-surface ring-1 ring-gold">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
          <span>Dipilih Anda</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-4 w-4 items-center justify-center rounded-md bg-sand text-muted">
            <Lock className="h-2.5 w-2.5" />
          </span>
          <span>Sudah Diisi</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded-md border border-dashed border-ink/20 bg-surface/50 opacity-50" />
          <span>Zona Paket Lain</span>
        </span>
      </div>

      {/* Indikator Area Depan (Instruktur / Panggung) */}
      <div className="mt-6 flex flex-col items-center">
        <div className="relative flex w-full max-w-md items-center justify-center overflow-hidden rounded-b-3xl rounded-t-xl border border-gold/50 bg-gradient-to-r from-[#065F46] via-[#054E3A] to-[#065F46] px-6 py-3 text-center text-surface">
          <span
            aria-hidden="true"
            className="gold-hairline pointer-events-none absolute top-0 right-6 left-6 h-[2px]"
          />
          <span className="font-heading text-xs font-bold tracking-[0.18em] text-gold uppercase">
            {frontLabel || "Area Instruktur / Panggung"}
          </span>
        </div>
      </div>

      {/* Grid Baris Matras / Kursi */}
      <div className="mt-7 space-y-5 overflow-x-auto pb-2">
        {rows.map((row) => {
          const isRowAllowed =
            row.packageId === "all" || row.packageId === selectedPackageId;
          const rowOwnerName =
            row.packageId === "all"
              ? "Semua Paket"
              : packageNameMap.get(row.packageId) || "Paket Lain";

          const cols = Array.from(
            { length: Math.max(1, Math.min(30, row.jumlahKursi)) },
            (_, idx) => idx + 1
          );

          return (
            <div
              key={row.id}
              className={cn(
                "rounded-2xl border p-3.5 transition-opacity sm:p-4",
                isRowAllowed
                  ? "border-accent/25 bg-surface/60"
                  : "border-ink/8 bg-surface/30 opacity-55"
              )}
            >
              {/* Label Baris & Zona Paket */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-md font-heading text-xs font-extrabold",
                      isRowAllowed
                        ? "bg-accent text-surface"
                        : "bg-sand text-muted"
                    )}
                  >
                    {row.label.toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-ink">
                    {row.zonaLabel || `Baris ${row.label.toUpperCase()}`}
                  </span>
                </div>

                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    isRowAllowed
                      ? "border border-gold/40 bg-gold-soft/70 text-accent"
                      : "bg-sand text-muted"
                  )}
                >
                  {isRowAllowed ? `Aktif • ${rowOwnerName}` : `Khusus ${rowOwnerName}`}
                </span>
              </div>

              {/* Slot Posisi Matras */}
              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                {cols.map((colNum) => {
                  const code = `${row.label.toUpperCase()}${colNum}`;
                  const isOccupied = occupiedSet.has(code);
                  const isSelected = selectedSet.has(code);
                  const isDisabled = isOccupied || !isRowAllowed;

                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => onTogglePosition(code)}
                      title={
                        isOccupied
                          ? `${code} — Sudah dipesan peserta lain`
                          : !isRowAllowed
                            ? `${code} — Khusus ${rowOwnerName}`
                            : isSelected
                              ? `${code} — Klik untuk batalkan pilihan`
                              : `${code} — Klik untuk memilih ${unitLabel.toLowerCase()} ini`
                      }
                      aria-label={`${unitLabel} ${code} ${
                        isOccupied
                          ? "sudah diisi"
                          : isSelected
                            ? "dipilih"
                            : isRowAllowed
                              ? "tersedia"
                              : `khusus ${rowOwnerName}`
                      }`}
                      className={cn(
                        "relative flex h-14 w-12 flex-col items-center justify-center rounded-xl border text-xs font-bold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:h-16 sm:w-14",
                        isOccupied
                          ? "cursor-not-allowed border-ink/10 bg-sand text-muted/70"
                          : !isRowAllowed
                            ? "cursor-not-allowed border-dashed border-ink/15 bg-white/50 text-muted/60"
                            : isSelected
                              ? "cursor-pointer border-gold bg-accent text-surface shadow-xs ring-2 ring-gold/60 -translate-y-0.5"
                              : "cursor-pointer border-accent/35 bg-white text-ink hover:border-gold hover:bg-gold-soft/45 hover:-translate-y-0.5"
                      )}
                    >
                      {/* Aksen ujung matras */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mb-1 h-1 w-6 rounded-full",
                          isSelected
                            ? "bg-gold"
                            : isOccupied
                              ? "bg-ink/15"
                              : isRowAllowed
                                ? "bg-accent/30"
                                : "bg-ink/10"
                        )}
                      />

                      <span className="font-mono text-[11px] font-extrabold">
                        {code}
                      </span>

                      {isOccupied ? (
                        <Lock
                          className="mt-0.5 h-3 w-3 text-muted/70"
                          strokeWidth={2}
                        />
                      ) : isSelected ? (
                        <Check
                          className="mt-0.5 h-3 w-3 text-gold"
                          strokeWidth={3}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
