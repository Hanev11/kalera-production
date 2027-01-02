import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { findUpcomingEventBySlug, getCmsData } from "@/lib/cms";
import type { CmsPromoCode, SeatSelectionMode } from "@/lib/cms-types";
import {
  createRegistration,
  getAllRegistrations,
  getOccupiedPositions,
  getSoldCountByPackage,
} from "@/lib/registrations";
import { formatRupiah } from "@/lib/utils";

function countPromoUsage(
  registrations: Awaited<ReturnType<typeof getAllRegistrations>>,
  eventId: string,
  promoCode: string
): number {
  const tag = `[PROMO:${promoCode.toUpperCase()}`;
  return registrations.filter(
    (r) =>
      r.eventId === eventId &&
      r.paymentStatus !== "dibatalkan" &&
      ((r.paymentNote || "").toUpperCase().includes(tag) ||
        (r.catatan || "").toUpperCase().includes(tag))
  ).length;
}

function computePromoDiscount(promo: CmsPromoCode, subtotal: number): number {
  if (subtotal <= 0 || promo.nilai <= 0) return 0;
  if (promo.tipe === "persen") {
    const pct = Math.min(100, Math.max(0, promo.nilai));
    return Math.min(subtotal, Math.round((subtotal * pct) / 100));
  }
  return Math.min(subtotal, Math.round(promo.nilai));
}

export async function GET(request: Request) {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai admin." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId")?.trim();
  const code = searchParams.get("code")?.trim().toUpperCase();

  let list = await getAllRegistrations();
  if (eventId && eventId !== "all") {
    list = list.filter((item) => item.eventId === eventId);
  }
  if (code) {
    list = list.filter((item) =>
      item.ticketCode.toUpperCase().includes(code)
    );
  }

  return NextResponse.json({
    registrations: list,
    summary: {
      totalPendaftar: list.length,
      totalTiket: list
        .filter((i) => i.paymentStatus !== "dibatalkan")
        .reduce((sum, i) => sum + i.jumlahTiket, 0),
      lunas: list.filter((i) => i.paymentStatus === "lunas").length,
      menungguBayar: list.filter((i) => i.paymentStatus === "menunggu_bayar")
        .length,
      checkedIn: list.filter((i) => i.checkedIn).length,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      eventSlug?: string;
      packageId?: string;
      jumlahTiket?: number;
      namaPeserta?: string;
      whatsapp?: string;
      email?: string;
      catatan?: string;
      selectedPositions?: string[];
      promoCode?: string;
      /** Khusus input cepat On The Spot (Walk-in) dari panel /admin */
      adminOts?: boolean;
      initialPaid?: boolean;
      initialCheckIn?: boolean;
      autoAssignPositions?: boolean;
    };

    const isAdminOts = Boolean(body.adminOts) && (await isAdminAuthenticated());

    const eventSlug = (body.eventSlug || "").trim();
    const packageId = (body.packageId || "").trim();
    const namaPeserta = (body.namaPeserta || "").trim();
    const whatsapp = (body.whatsapp || "").trim();
    const email = (body.email || "").trim();
    const catatan = (body.catatan || "").trim().slice(0, 400);
    const jumlahTiket = Math.min(
      10,
      Math.max(1, Math.floor(Number(body.jumlahTiket) || 1))
    );

    if (!eventSlug || !packageId || !namaPeserta || !whatsapp) {
      return NextResponse.json(
        { error: "Mohon lengkapi nama, nomor WhatsApp, dan pilihan paket." },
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

    if (!isAdminOts && (!event.registrasiAktif || event.status === "Ditutup")) {
      return NextResponse.json(
        { error: "Pendaftaran untuk event ini sedang ditutup." },
        { status: 400 }
      );
    }

    const pkg = event.paketTiket.find((p) => p.id === packageId);
    if (!pkg) {
      return NextResponse.json(
        { error: "Paket tiket yang dipilih tidak tersedia." },
        { status: 400 }
      );
    }

    const existing = await getAllRegistrations();
    const soldMap = getSoldCountByPackage(existing, event.id);
    const alreadySold = soldMap[pkg.id] || 0;

    if (!isAdminOts && pkg.kuota > 0 && alreadySold + jumlahTiket > pkg.kuota) {
      const remaining = Math.max(0, pkg.kuota - alreadySold);
      return NextResponse.json(
        {
          error:
            remaining === 0
              ? `Maaf, kuota untuk paket "${pkg.nama}" sudah habis.`
              : `Kuota tersisa untuk paket "${pkg.nama}" tinggal ${remaining} tiket.`,
        },
        { status: 409 }
      );
    }

    // Validasi & hitung Kode Promo / Voucher (jika diisi)
    const subtotal = Math.max(0, pkg.harga * jumlahTiket);
    let finalTotal = subtotal;
    let paymentNote: string | undefined = isAdminOts
      ? "Pendaftaran Walk-in / On The Spot (Admin)"
      : undefined;

    const rawPromo = (body.promoCode || "").trim().toUpperCase().replace(/\s+/g, "");
    if (rawPromo) {
      const promo = (event.promoCodes || []).find(
        (p) => p.aktif && p.kode.toUpperCase() === rawPromo
      );
      if (!promo) {
        return NextResponse.json(
          { error: `Kode promo "${rawPromo}" tidak valid atau sudah nonaktif.` },
          { status: 400 }
        );
      }

      if (promo.kuota > 0) {
        const used = countPromoUsage(existing, event.id, promo.kode);
        if (used >= promo.kuota) {
          return NextResponse.json(
            { error: `Maaf, kuota kode promo "${promo.kode}" sudah habis.` },
            { status: 409 }
          );
        }
      }

      const discount = computePromoDiscount(promo, subtotal);
      finalTotal = Math.max(0, subtotal - discount);
      const promoTag = `[PROMO:${promo.kode} -${formatRupiah(discount)}]`;
      paymentNote = paymentNote ? `${paymentNote} • ${promoTag}` : promoTag;
    }

    // Pengelolaan 3 Mode Kode Tempat: tanpa_denah | pilih_sendiri | otomatis_sistem
    const denahMode: SeatSelectionMode =
      event.denahMode || (event.denahAktif ? "pilih_sendiri" : "tanpa_denah");
    const hasRows = Array.isArray(event.denahBaris) && event.denahBaris.length > 0;
    const lockedByAdmin = (event.denahTerkunci || []).map((c) =>
      c.trim().toUpperCase()
    );
    const occupiedAll = new Set([
      ...getOccupiedPositions(existing, event.id),
      ...lockedByAdmin,
    ]);

    let normalizedPositions: string[] = [];

    if (denahMode !== "tanpa_denah" && hasRows && event.denahBaris) {
      const perTicket = Math.max(1, pkg.posisiPerTiket || 1);
      const requiredCount = jumlahTiket * perTicket;

      // Daftar posisi yang diizinkan untuk paket ini (berurutan sesuai baris & nomor)
      const allowedList: string[] = [];
      for (const row of event.denahBaris) {
        if (row.packageId === "all" || row.packageId === pkg.id) {
          for (let col = 1; col <= row.jumlahKursi; col++) {
            allowedList.push(`${row.label.toUpperCase()}${col}`);
          }
        }
      }
      const allowedSet = new Set(allowedList);

      const useAutoAssign =
        denahMode === "otomatis_sistem" ||
        (isAdminOts && Boolean(body.autoAssignPositions));

      if (useAutoAssign) {
        const freeSlots = allowedList.filter((code) => !occupiedAll.has(code));
        if (freeSlots.length < requiredCount) {
          const unitLabel = event.denahLabelUnit || "posisi";
          return NextResponse.json(
            {
              error: `Maaf, sisa ${unitLabel.toLowerCase()} kosong untuk paket "${pkg.nama}" hanya tinggal ${freeSlots.length}.`,
            },
            { status: 409 }
          );
        }
        normalizedPositions = freeSlots.slice(0, requiredCount);
      } else {
        const rawPositions = Array.isArray(body.selectedPositions)
          ? body.selectedPositions
          : [];
        const uniquePositions = Array.from(
          new Set(
            rawPositions
              .map((p) => String(p).trim().toUpperCase())
              .filter(Boolean)
          )
        );

        if (uniquePositions.length !== requiredCount) {
          const unitLabel = event.denahLabelUnit || "posisi";
          return NextResponse.json(
            {
              error: `Silakan pilih tepat ${requiredCount} ${unitLabel.toLowerCase()} pada denah sesuai paket yang dipilih.`,
            },
            { status: 400 }
          );
        }

        for (const pos of uniquePositions) {
          if (!allowedSet.has(pos)) {
            return NextResponse.json(
              {
                error: `Posisi ${pos} tidak termasuk dalam zona paket "${pkg.nama}".`,
              },
              { status: 400 }
            );
          }
        }

        const conflicts = uniquePositions.filter((pos) => occupiedAll.has(pos));
        if (conflicts.length > 0) {
          return NextResponse.json(
            {
              error: `Posisi ${conflicts.join(", ")} sudah terisi atau dikunci panitia. Silakan pilih posisi yang masih tersedia.`,
              occupiedPositions: Array.from(occupiedAll),
            },
            { status: 409 }
          );
        }

        normalizedPositions = uniquePositions;
      }
    }

    const registration = await createRegistration({
      eventId: event.id,
      eventSlug: event.slug,
      eventJudul: event.judul,
      eventTanggal: event.tanggal,
      eventWaktu: event.waktu,
      eventLokasi: event.lokasi,
      packageId: pkg.id,
      packageNama: pkg.nama,
      hargaSatuan: pkg.harga,
      jumlahTiket,
      totalHargaOverride: finalTotal,
      initialPaymentStatus: isAdminOts
        ? body.initialPaid === false
          ? "menunggu_bayar"
          : "lunas"
        : undefined,
      initialCheckedIn: isAdminOts ? Boolean(body.initialCheckIn) : false,
      paymentNote,
      namaPeserta,
      whatsapp,
      email,
      catatan,
      selectedPositions:
        normalizedPositions.length > 0 ? normalizedPositions : undefined,
    });

    revalidatePath(`/event/${event.slug}`);

    return NextResponse.json({ registration }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses registrasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
