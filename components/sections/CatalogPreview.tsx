"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Users } from "lucide-react";
import type { CmsCatalogItem, CmsSiteSettings } from "@/lib/cms-types";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

interface CatalogPreviewProps {
  catalog: CmsCatalogItem[];
  categories?: string[];
  site: CmsSiteSettings;
}

/**
 * Katalog Paket Layanan di Beranda.
 * Menampilkan seluruh item katalog terbaru dari /admin lengkap dengan filter kategori dinamis.
 */
export function CatalogPreview({
  catalog,
  categories,
  site,
}: CatalogPreviewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");

  const filterTabs = useMemo(() => {
    const unique: string[] = [];
    const seen = new Set<string>();
    const add = (val: string) => {
      const clean = (val || "").trim();
      if (!clean || clean.toLowerCase() === "semua") return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      unique.push(clean);
    };
    if (Array.isArray(categories)) {
      for (const c of categories) add(c);
    }
    for (const item of catalog) add(item.kategori);
    return ["Semua", ...unique];
  }, [catalog, categories]);

  const activeCategory = filterTabs.includes(selectedCategory)
    ? selectedCategory
    : "Semua";

  const visibleItems = useMemo(() => {
    if (activeCategory === "Semua") return catalog;
    return catalog.filter((item) => item.kategori === activeCategory);
  }, [catalog, activeCategory]);

  if (catalog.length === 0) return null;

  return (
    <section
      id="katalog"
      className="border-y border-ink/10 bg-white py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <SectionLabel>Katalog Paket Event</SectionLabel>
            <h2 className="mt-5 font-heading text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-ink sm:text-4xl lg:text-5xl">
              Pilihan paket layanan yang siap disesuaikan dengan acara Anda.
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <Button href="/katalog" variant="outline" size="md">
              <span>Lihat Halaman Katalog</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
          </Reveal>
        </div>

        {/* Filter Kategori Dinamis dengan Transisi Pill Halus */}
        {filterTabs.length > 2 ? (
          <div
            role="tablist"
            aria-label="Filter kategori katalog di beranda"
            className="mt-9 flex flex-wrap items-center gap-2"
          >
            {filterTabs.map((category) => {
              const isActive = activeCategory === category;
              const count =
                category === "Semua"
                  ? catalog.length
                  : catalog.filter((i) => i.kategori === category).length;

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 font-heading text-xs font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:text-sm",
                    isActive
                      ? "border-accent text-surface"
                      : "border-ink/15 bg-surface/60 text-ink hover:border-gold"
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="home-catalog-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-accent"
                    />
                  ) : null}
                  <span className="relative z-10">{category}</span>
                  <span
                    className={cn(
                      "relative z-10 text-[11px]",
                      isActive ? "text-surface/75" : "text-muted"
                    )}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleItems.map((item, idx) => {
            const hasImage = Boolean(
              item.imageUrl && item.imageUrl.trim().length > 0
            );
            const waUrl = buildWhatsAppUrl(
              site.kontak.whatsappNumber,
              `Halo Tim ${site.namaPerusahaan}, saya ingin menanyakan detail & estimasi RAB untuk "${item.judul}".`
            );

            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.42,
                  delay: Math.min(idx * 0.05, 0.2),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-surface/50 p-6 transition-colors duration-200 hover:border-gold/70 hover:bg-white sm:p-7"
              >
                {!hasImage ? (
                  <span
                    aria-hidden="true"
                    className="gold-hairline pointer-events-none absolute top-0 right-8 left-8 h-[2px] opacity-75"
                  />
                ) : null}

                {hasImage ? (
                  <div className="mb-5">
                    <Placeholder
                      ratio="16/9"
                      label={item.imageLabel}
                      sublabel={item.kategori}
                      tone={item.tone}
                      src={item.imageUrl}
                    />
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-gold/40 bg-gold-soft/60 px-3 py-1 text-xs font-semibold text-accent">
                      {item.kategori}
                    </span>
                    {item.unggulan ? (
                      <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-surface">
                        Populer
                      </span>
                    ) : null}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Users
                      className="h-3.5 w-3.5 text-gold-dark"
                      strokeWidth={1.8}
                    />
                    {item.kapasitas}
                  </span>
                </div>

                <h3 className="mt-4 font-heading text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  {item.judul}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-muted">
                  {item.deskripsi}
                </p>

                <ul className="mt-5 flex-1 space-y-2 border-t border-ink/10 pt-4">
                  {item.fasilitas.map((fas, fIdx) => (
                    <li
                      key={`${item.id}-f-${fIdx}`}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-ink/85 sm:text-sm"
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                        strokeWidth={2.2}
                      />
                      <span>{fas}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-col justify-between gap-4 border-t border-ink/10 pt-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                      Investasi / RAB
                    </p>
                    <p className="mt-0.5 font-heading text-sm font-bold text-accent">
                      {item.estimasiHarga && item.estimasiHarga.trim()
                        ? item.estimasiHarga
                        : "Estimasi RAB Sesuai Kebutuhan"}
                    </p>
                  </div>

                  <Button href={waUrl} external variant="accent" size="sm">
                    <span>Tanya Paket Ini</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </Button>
                </div>
              </motion.article>
            );
          })}
        </div>

        {visibleItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-ink/10 bg-surface p-8 text-center text-sm text-muted">
            Belum ada paket pada kategori{" "}
            <strong className="text-ink">{activeCategory}</strong>.
          </div>
        ) : null}
      </div>
    </section>
  );
}
