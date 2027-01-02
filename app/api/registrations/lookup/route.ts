import { NextResponse } from "next/server";
import { getAllRegistrations } from "@/lib/registrations";

function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("62")) return digits.slice(2);
  if (digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/**
 * Pencarian tiket publik oleh peserta menggunakan Kode Tiket (KLR-...)
 * atau Nomor WhatsApp yang dipakai saat mendaftar.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get("q") || "").trim();
  const eventId = (searchParams.get("eventId") || "").trim();

  if (rawQuery.length < 4) {
    return NextResponse.json(
      { error: "Masukkan minimal 4 karakter Kode Tiket atau Nomor WhatsApp." },
      { status: 400 }
    );
  }

  const upperQuery = rawQuery.toUpperCase();
  const phoneQuery = normalizeIndonesianPhone(rawQuery);
  const isTicketLookup = upperQuery.startsWith("KLR-");

  const all = await getAllRegistrations();

  const matches = all.filter((reg) => {
    if (eventId && reg.eventId !== eventId) return false;
    if (reg.ticketCode.toUpperCase() === upperQuery) return true;
    if (!isTicketLookup && phoneQuery.length >= 8) {
      const regPhone = normalizeIndonesianPhone(reg.whatsapp);
      if (regPhone && regPhone === phoneQuery) return true;
    }
    return false;
  });

  const safeTickets = matches.map((reg) => ({
    ticketCode: reg.ticketCode,
    eventJudul: reg.eventJudul,
    eventTanggal: reg.eventTanggal,
    eventWaktu: reg.eventWaktu,
    eventLokasi: reg.eventLokasi,
    packageNama: reg.packageNama,
    jumlahTiket: reg.jumlahTiket,
    totalHarga: reg.totalHarga,
    namaPeserta: reg.namaPeserta,
    selectedPositions: reg.selectedPositions ?? [],
    paymentStatus: reg.paymentStatus,
    checkedIn: reg.checkedIn,
    createdAt: reg.createdAt,
  }));

  return NextResponse.json({ tickets: safeTickets });
}
