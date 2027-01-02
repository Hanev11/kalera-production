import type { Metadata } from "next";
import { getCmsData } from "@/lib/cms";
import { CTA } from "@/components/sections/CTA";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { CatalogList } from "./CatalogList";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  return {
    title: "Katalog Paket Event",
    description: `Jelajahi katalog layanan dan paket penyelenggaraan event dari ${site.namaPerusahaan}: Corporate Gathering, Seminar, Festival/Bazar, dan Produksi Panggung.`,
    openGraph: {
      title: `Katalog Paket Event | ${site.namaPerusahaan}`,
      description: `Rincian fasilitas dan cakupan layanan event dari ${site.namaPerusahaan}.`,
      url: "/katalog",
    },
  };
}

export default async function KatalogPage() {
  const data = await getCmsData();

  return (
    <>
      <section className="bg-surface pt-16 pb-24 lg:pt-24 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl">
            <SectionLabel>Katalog Layanan</SectionLabel>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-ink sm:text-5xl lg:text-6xl">
              Katalog paket &amp; solusi produksi event.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
              Seluruh paket di bawah ini bersifat fleksibel dan dapat
              disesuaikan dengan skala peserta, venue, maupun anggaran Anda.
              Konsultasikan kebutuhan acara untuk mendapatkan rancangan RAB
              terperinci.
            </p>
          </Reveal>

          <div className="mt-12">
            <CatalogList
              catalog={data.catalog}
              categories={data.catalogCategories}
              site={data.site}
            />
          </div>
        </div>
      </section>

      <CTA site={data.site} />
    </>
  );
}
