import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Calendar, Clock, MapPin, QrCode, Sparkles } from "lucide-react";
import { getCmsData } from "@/lib/cms";
import type { CmsUpcomingEvent } from "@/lib/cms-types";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { CTA } from "@/components/sections/CTA";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export const dynamic = "force-dynamic";

const statusStyleMap: Record<CmsUpcomingEvent["status"], string> = {
  "Segera Hadir": "border-gold/50 bg-gold-soft text-gold-dark",
  "Open Tenant": "border-accent/30 bg-accent/10 text-accent",
  "Pendaftaran Dibuka": "border-accent bg-accent text-surface",
  Ditutup: "border-ink/15 bg-sand text-muted",
};

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  return {
    title: "Event yang Akan Diselenggarakan",
    description: `Informasi agenda, open tenant, dan pendaftaran event mendatang yang diselenggarakan oleh ${site.namaPerusahaan}.`,
    openGraph: {
      title: `Event Mendatang | ${site.namaPerusahaan}`,
      description: `Lihat jadwal event yang akan diselenggarakan bersama ${site.namaPerusahaan}.`,
      url: "/event",
    },
  };
}

export default async function EventPage() {
  const data = await getCmsData();
  const waCollabUrl = buildWhatsAppUrl(
    data.site.kontak.whatsappNumber,
    `Halo Tim ${data.site.namaPerusahaan}, saya ingin menanyakan jadwal event mendatang atau mengajukan kolaborasi.`
  );

  return (
    <>
      <section className="bg-surface pt-16 pb-24 lg:pt-24 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <Reveal className="max-w-3xl">
              <SectionLabel>Event Mendatang</SectionLabel>
              <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-ink sm:text-5xl lg:text-6xl">
                Event yang akan segera diselenggarakan.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
                Ikuti pembaruan agenda acara, peluang pendaftaran tenant,
                sponsor, maupun peserta untuk program-program yang sedang
                disiapkan oleh {data.site.namaPerusahaan}.
              </p>
            </Reveal>

            {data.upcomingEvents.some((ev) => ev.registrasiAktif) ? (
              <Reveal delay={0.1}>
                <Button href="/cek-tiket" variant="outline" size="md">
                  <QrCode className="h-4 w-4 text-accent" strokeWidth={2} />
                  <span>Cek E-Ticket Saya</span>
                </Button>
              </Reveal>
            ) : null}
          </div>

          {data.upcomingEvents.length > 0 ? (
            <StaggerGrid className="mt-14 space-y-7">
              {data.upcomingEvents.map((ev) => {
                const hasPoster = Boolean(
                  ev.posterImageUrl && ev.posterImageUrl.trim().length > 0
                );

                return (
                  <StaggerItem key={ev.id}>
                    <article className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-2xl border border-ink/10 bg-white p-6 transition-colors duration-200 hover:border-gold/75 sm:p-8 lg:grid-cols-12 lg:gap-10">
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

                      <div
                        className={hasPoster ? "lg:col-span-7" : "lg:col-span-12"}
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={cn(
                              "rounded-full border px-3 py-1 text-xs font-semibold",
                              statusStyleMap[ev.status]
                            )}
                          >
                            {ev.status}
                          </span>
                          <span className="rounded-full border border-ink/10 bg-surface px-3 py-1 text-xs font-medium text-muted">
                            {ev.kategori}
                          </span>
                        </div>

                        <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                          {ev.judul}
                        </h2>

                        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                          {ev.deskripsi}
                        </p>

                        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-ink/10 bg-surface p-4 text-xs sm:grid-cols-3 sm:text-sm">
                          <div className="flex items-center gap-2 text-ink">
                            <Calendar
                              className="h-4 w-4 shrink-0 text-gold-dark"
                              strokeWidth={1.8}
                            />
                            <span>{ev.tanggal}</span>
                          </div>
                          <div className="flex items-center gap-2 text-ink">
                            <Clock
                              className="h-4 w-4 shrink-0 text-gold-dark"
                              strokeWidth={1.8}
                            />
                            <span>{ev.waktu || "Menyesuaikan"}</span>
                          </div>
                          <div className="flex items-center gap-2 text-ink">
                            <MapPin
                              className="h-4 w-4 shrink-0 text-gold-dark"
                              strokeWidth={1.8}
                            />
                            <span>{ev.lokasi}</span>
                          </div>
                        </div>

                        <div className="mt-7 flex flex-wrap items-center gap-4">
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
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                              <QrCode className="h-4 w-4 text-gold-dark" />
                              <span>
                                {ev.paketTiket.length} Paket Tiket • E-Ticket QR
                              </span>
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
            <Reveal delay={0.1} className="mt-14">
              <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-white p-8 sm:p-12 lg:p-14">
                <div
                  aria-hidden="true"
                  className="gold-hairline pointer-events-none absolute top-0 right-12 left-12 h-[2px]"
                />
                <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft/60 px-3.5 py-1 text-xs font-semibold text-accent">
                  <Sparkles
                    className="h-3.5 w-3.5 text-gold-dark"
                    strokeWidth={2}
                  />
                  <span>Segera Diumumkan</span>
                </span>
                <h2 className="mt-5 max-w-2xl font-heading text-2xl font-bold tracking-tight text-ink sm:text-4xl">
                  Belum ada jadwal publik yang dibuka saat ini.
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                  Tim {data.site.namaPerusahaan} sedang mempersiapkan agenda
                  event perdana kami. Jika perusahaan, komunitas, atau brand
                  Anda ingin merencanakan acara bersama atau menjadi mitra
                  awal, silakan hubungi kami.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Button
                    href={waCollabUrl}
                    external
                    variant="accent"
                    size="md"
                  >
                    <span>Diskusi Rencana Event</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </Button>
                  <Button href="/katalog" variant="outline" size="md">
                    <span>Lihat Katalog Layanan</span>
                  </Button>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      <CTA site={data.site} />
    </>
  );
}
