"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, FolderOpen, MapPin } from "lucide-react";
import { eventCategories, type EventCategory } from "@/data/events";
import type { CmsEventItem } from "@/lib/cms-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";

interface PortfolioFilterListProps {
  events: CmsEventItem[];
  companyName: string;
}

/**
 * Daftar portofolio dengan filter kategori interaktif.
 * Mendukung kondisi awal 0 event secara rapi.
 */
export function PortfolioFilterList({
  events,
  companyName,
}: PortfolioFilterListProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "Semua" | EventCategory
  >("Semua");

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "Semua") return events;
    return events.filter((event) => event.kategori === selectedCategory);
  }, [events, selectedCategory]);

  if (events.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-white p-8 sm:p-12">
        <div
          aria-hidden="true"
          className="gold-hairline pointer-events-none absolute top-0 right-12 left-12 h-[2px]"
        />
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/40 bg-gold-soft/60 text-accent">
          <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <h2 className="mt-5 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Belum ada arsip event terlaksana saat ini.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {companyName} Dokumentasi dari setiap acara yang kami selenggarakan akan ditampilkan 
          secara bertahap di halaman ini. Sambil menantikan arsip proyek terbaru kami, 
          silakan jelajahi cakupan layanan di halaman Katalog 
          atau pantau jadwal kegiatan terdekat di halaman Event.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button href="/katalog" variant="accent" size="md">
            <span>Lihat Katalog Paket</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </Button>
          <Button href="/event" variant="outline" size="md">
            <span>Lihat Event Mendatang</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Filter kategori event"
        className="flex flex-wrap items-center gap-2.5"
      >
        {eventCategories.map((category) => {
          const isActive = selectedCategory === category;
          const count =
            category === "Semua"
              ? events.length
              : events.filter((e) => e.kategori === category).length;

          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 font-heading text-xs font-semibold tracking-tight transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:text-sm",
                isActive
                  ? "border-accent bg-accent text-surface"
                  : "border-ink/15 bg-white text-ink hover:border-gold"
              )}
            >
              <span>{category}</span>
              <span
                className={cn(
                  "text-[11px]",
                  isActive ? "text-surface/75" : "text-muted"
                )}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
        {filteredEvents.map((event) => {
          const hasCover = Boolean(
            event.coverImageUrl && event.coverImageUrl.trim().length > 0
          );

          return (
            <Link
              key={event.slug}
              href={`/portofolio/${event.slug}`}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white p-5 transition-colors duration-200 hover:border-gold/70"
            >
              {!hasCover ? (
                <span
                  aria-hidden="true"
                  className="gold-hairline pointer-events-none absolute top-0 right-6 left-6 h-[2px]"
                />
              ) : null}

              {hasCover ? (
                <div className="mb-5">
                  <Placeholder
                    ratio="4/3"
                    label={event.coverLabel}
                    sublabel={event.lokasi}
                    tone={event.tone}
                    src={event.coverImageUrl}
                  />
                </div>
              ) : null}

              <div className="flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-gold/40 bg-gold-soft/50 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                  {event.kategori}
                </span>
                <span className="text-xs font-medium text-muted">
                  {event.tanggal}
                </span>
              </div>

              <h2 className="mt-4 font-heading text-xl font-bold tracking-tight text-ink transition-colors duration-200 group-hover:text-accent">
                {event.judul}
              </h2>

              <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted">
                {event.deskripsiSingkat}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {event.lokasi}
                </span>

                <span className="inline-flex items-center gap-1 font-heading font-semibold text-ink transition-colors group-hover:text-accent">
                  <span>Detail</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
              </div>
            </div>
            </Link>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-ink/10 bg-white p-10 text-center">
          <p className="font-heading text-base font-semibold text-ink">
            Belum ada event pada kategori ini.
          </p>
          <p className="mt-2 text-sm text-muted">
            Silakan pilih kategori lain untuk melihat arsip {companyName}.
          </p>
        </div>
      ) : null}

      <div className="mt-12 flex items-center gap-2 text-xs text-muted">
        <Calendar className="h-3.5 w-3.5 text-gold-dark" strokeWidth={2} />
        <span>
          Menampilkan {filteredEvents.length} dari {events.length} proyek
          terlaksana {companyName}.
        </span>
      </div>
    </div>
  );
}
