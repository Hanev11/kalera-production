"use client";

import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  MonitorPlay,
  RotateCcw,
} from "lucide-react";
import type { HomeMode, HomeSectionConfig } from "@/lib/cms-types";
import { cn } from "@/lib/utils";

interface LayoutTabProps {
  homeMode: HomeMode;
  onHomeModeChange: (nextMode: HomeMode) => void;
  layout: HomeSectionConfig[];
  onChange: (nextLayout: HomeSectionConfig[]) => void;
  onResetDefault: () => void;
}

/**
 * Pengaturan Mode Tampilan & Urutan Section di Landing Page (Beranda).
 */
export function LayoutTab({
  homeMode,
  onHomeModeChange,
  layout,
  onChange,
  onResetDefault,
}: LayoutTabProps) {
  const toggleSection = (index: number) => {
    onChange(
      layout.map((section, idx) =>
        idx === index ? { ...section, enabled: !section.enabled } : section
      )
    );
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= layout.length) return;
    const next = [...layout];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const activeCount = layout.filter((s) => s.enabled).length;

  return (
    <div className="space-y-6">
      {/* Pemilih Mode Landing Page */}
      <section className="rounded-2xl border border-gold/40 bg-white p-6">
        <h2 className="font-heading text-xl font-bold text-ink">
          Mode Tampilan Landing Page (Beranda)
        </h2>
        <p className="mt-1 text-xs text-muted sm:text-sm">
          Pilih gaya tampilan halaman depan website Kalera Production, lalu klik{" "}
          <strong className="text-ink">Simpan Perubahan</strong> di pojok kanan
          atas.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onHomeModeChange("fullpage")}
            className={cn(
              "flex cursor-pointer items-start gap-3.5 rounded-2xl border p-5 text-left transition-all",
              homeMode === "fullpage"
                ? "border-accent bg-accent/[0.04] ring-2 ring-gold/45"
                : "border-ink/15 bg-surface/50 hover:border-gold"
            )}
          >
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                homeMode === "fullpage"
                  ? "bg-accent text-surface"
                  : "border border-ink/15 bg-white text-muted"
              )}
            >
              <MonitorPlay className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-heading text-sm font-bold text-ink">
                  Full-Page 5 Slide (Sinematik 100dvh)
                </p>
                {homeMode === "fullpage" ? (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">
                    Aktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Efek scroll-snapping satu layar penuh: Hero Video Dark Emerald →
                Tentang Kami → Layanan → Portofolio → Kontak &amp; Footer.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onHomeModeChange("classic")}
            className={cn(
              "flex cursor-pointer items-start gap-3.5 rounded-2xl border p-5 text-left transition-all",
              homeMode === "classic"
                ? "border-accent bg-accent/[0.04] ring-2 ring-gold/45"
                : "border-ink/15 bg-surface/50 hover:border-gold"
            )}
          >
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                homeMode === "classic"
                  ? "bg-accent text-surface"
                  : "border border-ink/15 bg-white text-muted"
              )}
            >
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-heading text-sm font-bold text-ink">
                  Scroll Klasik (Urutan Section Bebas)
                </p>
                {homeMode === "classic" ? (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">
                    Aktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Scroll bebas dengan kontrol penuh menampilkan, menyembunyikan,
                dan mengurutkan seluruh {layout.length} section di bawah ini.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Pengaturan 11 Section (aktif penuh pada Mode Scroll Klasik) */}
      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-bold text-ink">
              Urutan &amp; Visibilitas Section ({activeCount} dari{" "}
              {layout.length} aktif)
            </h3>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              {homeMode === "fullpage" ? (
                <>
                  Saat ini aktif mode{" "}
                  <strong className="text-accent">Full-Page 5 Slide</strong>.
                  Daftar di bawah berlaku jika Anda beralih ke mode{" "}
                  <strong>Scroll Klasik</strong>.
                </>
              ) : (
                <>
                  Geser panah atas/bawah untuk mengubah urutan dan klik tombol
                  Tampil/Disembunyikan untuk mengatur section di Beranda.
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3.5 py-2 font-heading text-xs font-semibold text-ink transition-colors hover:border-gold"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Reset Urutan Default</span>
          </button>
        </div>

        <div
          className={cn(
            "mt-5 space-y-2.5",
            homeMode === "fullpage" && "opacity-65"
          )}
        >
          {layout.map((section, idx) => (
            <div
              key={section.id}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center",
                section.enabled
                  ? "border-ink/10 bg-surface/50"
                  : "border-dashed border-ink/15 bg-surface/20 opacity-65"
              )}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gold/40 bg-gold-soft/60 font-heading text-xs font-bold text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="font-heading text-sm font-bold text-ink">
                    {section.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSection(idx, -1)}
                  aria-label={`Pindahkan ${section.label} ke atas`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ink/15 bg-white text-ink hover:border-gold disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.8} />
                </button>

                <button
                  type="button"
                  disabled={idx === layout.length - 1}
                  onClick={() => moveSection(idx, 1)}
                  aria-label={`Pindahkan ${section.label} ke bawah`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ink/15 bg-white text-ink hover:border-gold disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={1.8} />
                </button>

                <button
                  type="button"
                  onClick={() => toggleSection(idx)}
                  className={cn(
                    "inline-flex min-w-[110px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 font-heading text-xs font-semibold transition-colors",
                    section.enabled
                      ? "border-accent bg-accent text-surface hover:bg-accent-dark"
                      : "border-ink/20 bg-white text-muted hover:border-ink hover:text-ink"
                  )}
                >
                  {section.enabled ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Tampil</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Disembunyikan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
