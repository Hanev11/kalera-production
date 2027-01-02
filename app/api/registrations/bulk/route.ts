import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminOwner } from "@/lib/admin-auth";
import {
  bulkDeleteRegistrations,
  resetCheckIns,
} from "@/lib/registrations";

/**
 * Endpoint aksi massal khusus Admin:
 * - action: "reset_checkin" → Mengosongkan daftar hadir (absensi) tanpa menghapus tiket.
 * - action: "bulk_delete"   → Menghapus beberapa pendaftar terpilih atau seluruh pendaftar pada event.
 */
export async function POST(request: Request) {
  const authenticated = await isAdminOwner();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai admin." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      action?: "reset_checkin" | "bulk_delete";
      eventId?: string;
      ticketCodes?: string[];
    };

    if (body.action === "reset_checkin") {
      const resetCount = await resetCheckIns(body.eventId);
      revalidatePath("/admin");
      return NextResponse.json({
        success: true,
        resetCount,
      });
    }

    if (body.action === "bulk_delete") {
      const hasCodes =
        Array.isArray(body.ticketCodes) && body.ticketCodes.length > 0;
      const hasEventScope = typeof body.eventId === "string";

      if (!hasCodes && !hasEventScope) {
        return NextResponse.json(
          { error: "Tentukan daftar tiket atau event yang akan dihapus." },
          { status: 400 }
        );
      }

      const { deletedCount, affectedSlugs } = await bulkDeleteRegistrations({
        ticketCodes: hasCodes ? body.ticketCodes : undefined,
        eventId: !hasCodes ? body.eventId : undefined,
      });

      for (const slug of affectedSlugs) {
        revalidatePath(`/event/${slug}`);
      }
      revalidatePath("/admin");

      return NextResponse.json({
        success: true,
        deletedCount,
      });
    }

    return NextResponse.json(
      { error: "Aksi tidak dikenali." },
      { status: 400 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memproses aksi massal registrasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
