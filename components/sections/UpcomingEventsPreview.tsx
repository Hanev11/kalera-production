import { ArrowRight, ArrowUpRight, Calendar, Clock, MapPin, Sparkles } from "lucide-react";
import type { CmsSiteSettings, CmsUpcomingEvent } from "@/lib/cms-types";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

interface UpcomingEventsPreviewProps {
  upcomingEvents: CmsUpcomingEvent[];
  site: CmsSiteSettings;
}

const statusStyleMap: Record<CmsUpcomingEvent["status"], string> = {
  "Segera Hadir": "border-gold/50 bg-gold-soft text-gold-dark",
  "Open Tenant": "border-accent/30 bg-accent/10 text-accent",
  "Pendaftaran Dibuka": "border-accent bg-accent text-surface",
  Ditutup: "border-ink/15 bg-sand text-muted",
};

/**
 * Section Event yang Akan Diselenggarakan di Beranda.
 * Menampilkan agenda event mendatang atau ajakan kolaborasi jika jadwal belum diumumkan.
 */
export function UpcomingEventsPreview({
  upcomingEvents,
  site,
}: UpcomingEventsPreviewProps) {
  const waCollabUrl = buildWhatsAppUrl(
    site.kontak.whatsappNumber,
    `Halo Tim ${site.namaPerusahaan}, saya tertarik berkolaborasi / mendapatkan info event mendatang yang akan diselenggarakan.`
  );

  return (
    <section id="event-mendatang" className="bg-surface py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <SectionLabel>Event Mendatang</SectionLabel>
            <h2 className="mt-5 font-heading text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-ink sm:text-4xl lg:text-5xl">
              Agenda event yang akan diselenggarakan bersama {site.namaSingkat}.
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <Button href="/event" variant="outline" size="md">
              <span>Halaman Event</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
          </Reveal>
        </div>

        {upcomingEvents.length > 0 ? (
          <StaggerGrid className="mt-14 space-y-6">
            {upcomingEvents.slice(0, 6).map((ev) => {
              const hasPoster = Boolean(
                ev.posterImageUrl && ev.posterImageUrl.trim().length > 0
              );

              return (
                <StaggerItem key={ev.id}>
                  <article className="relative grid grid-cols-1 items-center gap-7 overflow-hidden rounded-2xl border border-ink/10 bg-white p-6 transition-colors duration-200 hover:border-gold/75 sm:p-8 lg:grid-cols-12 lg:gap-10">
                    {!hasPoster ? (
                      <span
                        aria-hidden="true"
                        className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px]"
                      />
                    ) : null}

                    {hasPoster ? (
                      <div className="lg:col-span-5">
                        <Placeholder
                          ratio="4/3"
                          label={ev.posterLabel}
                          sublabel={ev.tanggal}
                          tone={ev.tone}
                          src={ev.posterImageUrl}
                        />
                      </div>
                    ) : null}

                    <div className={hasPoster ? "lg:col-span-7" : "lg:col-span-12"}>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                            statusStyleMap[ev.status]
                          )}
                        >
                          {ev.status === "Segera Hadir" ? (
                            <Sparkles className="h-3 w-3" strokeWidth={2.2} />
                          ) : null}
                          <span>
                            {ev.status === "Segera Hadir"
                              ? "Coming Soon • Segera Hadir"
                              : ev.status}
                          </span>
                        </span>
                        <span className="rounded-full border border-ink/10 bg-surface px-3 py-1 text-xs font-medium text-muted">
                          {ev.kategori}
                        </span>
                      </div>

                      <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        {ev.judul}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                        {ev.deskripsi}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-ink/80 sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-4 w-4 text-gold-dark"
                            strokeWidth={1.8}
                          />
                          {ev.tanggal}
                        </span>
                        {ev.waktu ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock
                              className="h-4 w-4 text-gold-dark"
                              strokeWidth={1.8}
                            />
                            {ev.waktu}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="h-4 w-4 text-gold-dark"
                            strokeWidth={1.8}
                          />
                          {ev.lokasi}
                        </span>
                      </div>

                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Button
                          href={`/event/${ev.slug}`}
                          variant="accent"
                          size="md"
                        >
                          <span>
                            {ev.registrasiAktif
                              ? ev.ctaLabel || "Daftar & Pilih Paket"
                              : "Lihat Detail Event"}
                          </span>
                          <ArrowRight className="h-4 w-4" strokeWidth={2} />
                        </Button>

                        {ev.registrasiAktif && ev.paketTiket.length > 0 ? (
                          <span className="text-xs font-medium text-accent">
                            {ev.paketTiket.length} Pilihan Paket • E-Ticket QR
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        ) : (
          <Reveal delay={0.12} className="mt-12">
            <div className="relative overflow-hidden rounded-2xl border border-gold/40 bg-white p-8 sm:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px]"
              />
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft/60 px-3.5 py-1 text-xs font-semibold text-accent">
                    <Sparkles className="h-3.5 w-3.5 text-gold-dark" strokeWidth={2} />
                    <span>Agenda Sedang Dipersiapkan</span>
                  </span>
                  <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Jadwal event mendatang segera diumumkan.
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                    Saat ini tim {site.namaPerusahaan} tengah menyiapkan konsep
                    agenda acara terbaru. Terbuka untuk kolaborasi co-organizer,
                    partner venue, tenant, maupun sponsorship.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                  <Button href={waCollabUrl} external variant="accent" size="md">
                    <span>Ajukan Kolaborasi</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
