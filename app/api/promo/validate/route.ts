import { NextResponse } from "next/server";
import { findUpcomingEventBySlug, getCmsData } from "@/lib/cms";
import { getAllRegistrations } from "@/lib/registrations";

/**
 * Validasi kode promo / voucher untuk sebuah event & paket tertentu.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      eventSlug?: string;
      packageId?: string;
      jumlahTiket?: number;
      code?: string;
    };

    const eventSlug = (body.eventSlug || "").trim();
    const packageId = (body.packageId || "").trim();
    const code = (body.code || "").trim().toUpperCase().replace(/\s+/g, "");
    const qty = Math.min(10, Math.max(1, Math.floor(Number(body.jumlahTiket) || 1)));

    if (!eventSlug || !packageId || !code) {
      return NextResponse.json(
        { error: "Masukkan kode promo terlebih dahulu." },
        { status: 400 }
      );
    }

    const cms = await getCmsData();
    const event = findUpcomingEventBySlug(cms.upcomingEvents, eventSlug);
    if (!event) {
      return NextResponse.json(
        { error: "Event tidak ditemukan." },
        { status: 404 }
      );
    }

    const pkg = event.paketTiket.find((p) => p.id === packageId);
    if (!pkg) {
      return NextResponse.json(
        { error: "Paket tiket tidak ditemukan." },
        { status: 400 }
      );
    }

    const promo = (event.promoCodes || []).find(
      (p) => p.aktif && p.kode.toUpperCase() === code
    );
    if (!promo) {
      return NextResponse.json(
        { error: `Kode promo "${code}" tidak valid atau sudah nonaktif.` },
        { status: 404 }
      );
    }

    if (promo.kuota > 0) {
      const regs = await getAllRegistrations();
      const tag = `[PROMO:${promo.kode.toUpperCase()}`;
      const used = regs.filter(
        (r) =>
          r.eventId === event.id &&
          r.paymentStatus !== "dibatalkan" &&
          ((r.paymentNote || "").toUpperCase().includes(tag) ||
            (r.catatan || "").toUpperCase().includes(tag))
      ).length;

      if (used >= promo.kuota) {
        return NextResponse.json(
          { error: `Kuota kode promo "${promo.kode}" sudah habis.` },
          { status: 409 }
        );
      }
    }

    const subtotal = Math.max(0, pkg.harga * qty);
    const discountAmount =
      promo.tipe === "persen"
        ? Math.min(subtotal, Math.round((subtotal * Math.min(100, promo.nilai)) / 100))
        : Math.min(subtotal, Math.round(promo.nilai));
    const finalTotal = Math.max(0, subtotal - discountAmount);

    return NextResponse.json({
      valid: true,
      promo: {
        kode: promo.kode,
        tipe: promo.tipe,
        nilai: promo.nilai,
        keterangan: promo.keterangan || "",
      },
      subtotal,
      discountAmount,
      finalTotal,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memeriksa kode promo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
