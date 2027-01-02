import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";
import { findUpcomingEventBySlug, getCmsData } from "@/lib/cms";
import type { CmsUpcomingEvent } from "@/lib/cms-types";
import {
  getAllRegistrations,
  getOccupiedPositions,
  getSoldCountByPackage,
} from "@/lib/registrations";
import { buildWhatsAppUrl, cn, normalizeExternalUrl } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { EventRegistrationForm } from "./EventRegistrationForm";
import { EventTicketLookup } from "./EventTicketLookup";

export const dynamic = "force-dynamic";

const statusStyleMap: Record<CmsUpcomingEvent["status"], string> = {
  "Segera Hadir": "border-gold/50 bg-gold-soft text-gold-dark",
  "Open Tenant": "border-accent/30 bg-accent/10 text-accent",
  "Pendaftaran Dibuka": "border-accent bg-accent text-surface",
  Ditutup: "border-ink/15 bg-sand text-muted",
};

interface UpcomingEventDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: UpcomingEventDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCmsData();
  const event = findUpcomingEventBySlug(data.upcomingEvents, slug);

  if (!event) {
    return { title: "Event Tidak Ditemukan" };
  }

  return {
    title: `${event.judul} — Registrasi & Detail`,
    description: event.deskripsi,
    openGraph: {
      title: `${event.judul} | ${data.site.namaPerusahaan}`,
      description: event.deskripsi,
      url: `/event/${event.slug}`,
    },
  };
}

export default async function UpcomingEventDetailPage({
  params,
}: UpcomingEventDetailProps) {
  const { slug } = await params;
  const [data, allRegistrations] = await Promise.all([
    getCmsData(),
    getAllRegistrations(),
  ]);

  const event = findUpcomingEventBySlug(data.upcomingEvents, slug);
  if (!event) {
    notFound();
  }

  const soldByPackage = getSoldCountByPackage(allRegistrations, event.id);
  const occupiedPositions = getOccupiedPositions(allRegistrations, event.id);
  const normalizedCtaUrl = normalizeExternalUrl(event.ctaUrl);
  const fallbackUrl =
    normalizedCtaUrl.length > 0
      ? normalizedCtaUrl
      : buildWhatsAppUrl(
          data.site.kontak.whatsappNumber,
          `Halo Tim ${data.site.namaPerusahaan}, saya ingin bertanya mengenai event "${event.judul}".`
        );

  const hasPoster = Boolean(
    event.posterImageUrl && event.posterImageUrl.trim().length > 0
  );

  return (
    <article className="bg-surface pt-12 pb-24 lg:pt-16 lg:pb-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/event"
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Kembali ke Daftar Event</span>
        </Link>

        {/* Header Event */}
        <Reveal className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className={hasPoster ? "lg:col-span-7" : "lg:col-span-12"}>
            <div className="flex flex-wrap items-center gap-2.5">
              <SectionLabel>{event.kategori}</SectionLabel>
              <span
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold",
                  statusStyleMap[event.status]
                )}
              >
                {event.status}
              </span>
            </div>

            <h1 className="mt-5 max-w-4xl font-heading text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl">
              {event.judul}
            </h1>

            <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
              {event.deskripsi}
            </p>

            {/* Info Jadwal & Lokasi */}
            <div className="mt-7 grid grid-cols-1 gap-3 rounded-2xl border border-ink/10 bg-white p-5 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-[11px] font-semibold text-muted uppercase">
                    Tanggal
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {event.tanggal}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-[11px] font-semibold text-muted uppercase">
                    Waktu
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {event.waktu || "Menyesuaikan"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-[11px] font-semibold text-muted uppercase">
                    Lokasi
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {event.lokasi}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {hasPoster ? (
            <div className="lg:col-span-5">
              <Placeholder
                ratio="4/3"
                label={event.posterLabel}
                sublabel={event.tanggal}
                tone={event.tone}
                src={event.posterImageUrl}
              />
            </div>
          ) : null}
        </Reveal>

        {/* Panel Cek E-Ticket Khusus Event Ini */}
        {event.registrasiAktif ? (
          <EventTicketLookup eventId={event.id} eventJudul={event.judul} />
        ) : null}

        {/* Form Registrasi & Paket Tiket (jika aktif) */}
        <section
          id="registrasi"
          className="mt-16 border-t border-gold/30 pt-14"
        >
          {event.registrasiAktif && event.paketTiket.length > 0 ? (
            <EventRegistrationForm
              eventSlug={event.slug}
              eventJudul={event.judul}
              packages={event.paketTiket}
              soldByPackage={soldByPackage}
              isClosed={event.status === "Ditutup"}
              seatMapMode={
                event.denahMode ||
                (event.denahAktif ? "pilih_sendiri" : "tanpa_denah")
              }
              seatMapFrontLabel={
                event.denahLabelDepan || "Area Instruktur & Panggung"
              }
              seatMapUnitLabel={event.denahLabelUnit || "Matras"}
              seatMapRows={event.denahBaris || []}
              initialOccupiedPositions={Array.from(
                new Set([
                  ...occupiedPositions,
                  ...(event.denahTerkunci || []).map((c) => c.toUpperCase()),
                ])
              )}
              hasPromoCodes={Boolean(
                event.promoCodes?.some((p) => p.aktif && p.kode.trim())
              )}
            />
          ) : (
            <div className="rounded-2xl border border-ink/10 bg-white p-8 sm:p-10">
              <h2 className="font-heading text-2xl font-bold text-ink">
                Tertarik bergabung atau berkolaborasi?
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Registrasi online untuk acara ini belum diaktifkan atau dikelola
                langsung melalui tim kami. Hubungi {data.site.namaPerusahaan}{" "}
                untuk informasi selengkapnya.
              </p>
              <div className="mt-6">
                <Button href={fallbackUrl} external variant="accent" size="md">
                  <span>{event.ctaLabel || "Hubungi via WhatsApp"}</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
