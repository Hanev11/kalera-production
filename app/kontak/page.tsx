import type { Metadata } from "next";
import { ArrowUpRight, Clock, Link2, Mail, MapPin, MessageCircle } from "lucide-react";
import { getCmsData } from "@/lib/cms";
import { buildWhatsAppUrl, normalizeExternalUrl } from "@/lib/utils";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ContactForm } from "./ContactForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  return {
    title: "Kontak & Konsultasi Event",
    description: `Hubungi ${site.namaPerusahaan} melalui formulir atau WhatsApp untuk berdiskusi mengenai rencana corporate gathering, seminar, maupun festival/bazar Anda.`,
    openGraph: {
      title: `Kontak & Konsultasi Event | ${site.namaPerusahaan}`,
      description: `Diskusikan rencana event Anda bersama tim ${site.namaPerusahaan}.`,
      url: "/kontak",
    },
  };
}

export default async function ContactPage() {
  const { site } = await getCmsData();
  const directWaUrl = buildWhatsAppUrl(
    site.kontak.whatsappNumber,
    site.kontak.whatsappDefaultMessage
  );
  const activeSocialLinks = site.sosialMedia
    .map((item) => ({
      label: item.label.trim(),
      href: normalizeExternalUrl(item.href),
    }))
    .filter((item) => item.label && item.href);

  return (
    <section className="bg-surface pt-16 pb-24 lg:pt-24 lg:pb-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <SectionLabel>Kontak</SectionLabel>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-ink sm:text-5xl">
              Mari mulai dari obrolan singkat.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted">
              Belum punya rincian lengkap? Tidak masalah. Ceritakan ide awal
              atau tanggal target Anda, dan tim {site.namaPerusahaan} akan
              membantu memetakan kebutuhan acaranya.
            </p>

            <div className="mt-10 space-y-4">
              <div className="flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5">
                <MessageCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    WhatsApp Bisnis
                  </p>
                  <a
                    href={directWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-heading text-base font-bold text-ink transition-colors hover:text-accent"
                  >
                    {site.kontak.whatsappDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-ink"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Email Resmi
                  </p>
                  <a
                    href={`mailto:${site.kontak.email}`}
                    className="mt-1 inline-block font-heading text-base font-bold text-ink transition-colors hover:text-accent"
                  >
                    {site.kontak.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-ink"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Wilayah Layanan
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {site.kontak.alamat}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5">
                <Clock
                  className="mt-0.5 h-5 w-5 shrink-0 text-ink"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Jam Operasional
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {site.kontak.jamOperasional}
                  </p>
                </div>
              </div>

              {activeSocialLinks.length > 0 ? (
                <div className="rounded-2xl border border-ink/10 bg-white p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                    <Link2 className="h-4 w-4 text-accent" strokeWidth={1.8} />
                    <span>Tautan &amp; Sosial Media Resmi</span>
                  </div>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {activeSocialLinks.map((item, idx) => (
                      <a
                        key={`${item.label}-${idx}`}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-gold-soft/60 hover:text-accent"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <ContactForm
              companyName={site.namaPerusahaan}
              whatsappNumber={site.kontak.whatsappNumber}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
