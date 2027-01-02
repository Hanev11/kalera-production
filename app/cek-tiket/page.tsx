import type { Metadata } from "next";
import { getCmsData } from "@/lib/cms";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { CheckTicketClient } from "./CheckTicketClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  return {
    title: "Cek Tiket Saya",
    description: `Temukan kembali E-Ticket dan QR Code pendaftaran event ${site.namaPerusahaan} menggunakan nomor WhatsApp atau kode tiket Anda.`,
  };
}

export default async function CheckTicketPage() {
  const { site } = await getCmsData();

  return (
    <section className="bg-surface pt-16 pb-24 lg:pt-24 lg:pb-32">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionLabel>E-Ticket Peserta</SectionLabel>
          <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl">
            Cek &amp; Unduh E-Ticket Anda.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            Lupa menyimpan tautan tiket? Masukkan{" "}
            <strong className="text-ink">Nomor WhatsApp</strong> atau{" "}
            <strong className="text-ink">Kode Tiket</strong> yang Anda gunakan
            saat mendaftar event {site.namaPerusahaan} untuk membuka kembali QR
            Code check-in dan status pembayaran Anda.
          </p>
        </Reveal>

        <div className="mt-10">
          <CheckTicketClient />
        </div>
      </div>
    </section>
  );
}
