import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminOwner } from "@/lib/admin-auth";
import {
  deleteRegistrationByCode,
  getAllRegistrations,
  getRegistrationByCode,
  isValidPaymentStatus,
  updateRegistrationByCode,
} from "@/lib/registrations";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { code } = await params;
  const registration = await getRegistrationByCode(code);

  if (!registration) {
    return NextResponse.json(
      { error: "Tiket tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ registration });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai admin." },
      { status: 401 }
    );
  }

  const { code } = await params;
  const existing = await getRegistrationByCode(code);

  if (!existing) {
    return NextResponse.json(
      { error: `Kode tiket "${code}" tidak ditemukan.` },
      { status: 404 }
    );
  }

  try {
    const body = (await request.json()) as {
      paymentStatus?: string;
      paymentNote?: string;
      action?: "checkin" | "undo_checkin";
      forceCheckIn?: boolean;
      selectedPositions?: string[];
    };

    if (Array.isArray(body.selectedPositions)) {
      const cleaned = Array.from(
        new Set(
          body.selectedPositions
            .map((p) => String(p || "").trim().toUpperCase())
            .filter(Boolean)
        )
      );

      // Pastikan tidak bentrok dengan tiket aktif peserta lain pada event yang sama
      const allRegs = await getAllRegistrations();
      const takenByOthers = new Set<string>();
      for (const reg of allRegs) {
        if (
          reg.eventId !== existing.eventId ||
          reg.ticketCode.toUpperCase() === existing.ticketCode.toUpperCase() ||
          reg.paymentStatus === "dibatalkan"
        ) {
          continue;
        }
        for (const pos of reg.selectedPositions || []) {
          takenByOthers.add(pos.trim().toUpperCase());
        }
      }

      const conflicts = cleaned.filter((p) => takenByOthers.has(p));
      if (conflicts.length > 0) {
        return NextResponse.json(
          {
            error: `Posisi ${conflicts.join(", ")} sudah dipakai oleh peserta lain.`,
          },
          { status: 409 }
        );
      }

      const updated = await updateRegistrationByCode(code, (current) => ({
        ...current,
        selectedPositions: cleaned.length > 0 ? cleaned : undefined,
      }));
      revalidatePath(`/tiket/${existing.ticketCode}`);
      revalidatePath(`/event/${existing.eventSlug}`);
      return NextResponse.json({ registration: updated });
    }

    if (body.action === "checkin") {
      if (existing.paymentStatus === "dibatalkan") {
        return NextResponse.json(
          { error: "Tiket ini sudah dibatalkan dan tidak dapat check-in." },
          { status: 400 }
        );
      }

      if (existing.checkedIn) {
        return NextResponse.json(
          {
            error: `Tiket ${existing.ticketCode} (${existing.namaPeserta}) SUDAH check-in sebelumnya.`,
            registration: existing,
          },
          { status: 409 }
        );
      }

      if (existing.paymentStatus !== "lunas" && !body.forceCheckIn) {
        const statusLabel =
          existing.paymentStatus === "menunggu_verifikasi"
            ? "Menunggu Verifikasi Bukti Bayar"
            : existing.paymentStatus === "ditolak"
              ? "Bukti Pembayaran Ditolak"
              : "Menunggu Pembayaran";
        return NextResponse.json(
          {
            error: `Status tiket ini masih '${statusLabel}'. Konfirmasi lunas terlebih dahulu sebelum check-in.`,
            registration: existing,
          },
          { status: 400 }
        );
      }

      const updated = await updateRegistrationByCode(code, (current) => ({
        ...current,
        paymentStatus: "lunas",
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
      }));

      revalidatePath(`/tiket/${existing.ticketCode}`);
      return NextResponse.json({ registration: updated });
    }

    if (body.action === "undo_checkin") {
      const updated = await updateRegistrationByCode(code, (current) => ({
        ...current,
        checkedIn: false,
        checkedInAt: undefined,
      }));
      revalidatePath(`/tiket/${existing.ticketCode}`);
      return NextResponse.json({ registration: updated });
    }

    if (body.paymentStatus !== undefined) {
      if (!isValidPaymentStatus(body.paymentStatus)) {
        return NextResponse.json(
          { error: "Status pembayaran tidak valid." },
          { status: 400 }
        );
      }

      const nextStatus = body.paymentStatus;
      const nextNote =
        typeof body.paymentNote === "string"
          ? body.paymentNote.trim().slice(0, 240)
          : undefined;

      const updated = await updateRegistrationByCode(code, (current) => ({
        ...current,
        paymentStatus: nextStatus,
        paymentNote: nextNote !== undefined ? nextNote : current.paymentNote,
        checkedIn:
          nextStatus === "dibatalkan" || nextStatus === "ditolak"
            ? false
            : current.checkedIn,
      }));

      revalidatePath(`/tiket/${existing.ticketCode}`);
      revalidatePath(`/event/${existing.eventSlug}`);
      return NextResponse.json({ registration: updated });
    }

    return NextResponse.json(
      { error: "Tidak ada perubahan yang diminta." },
      { status: 400 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui tiket.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authenticated = await isAdminOwner();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai admin." },
      { status: 401 }
    );
  }

  const { code } = await params;
  const existing = await getRegistrationByCode(code);
  const deleted = await deleteRegistrationByCode(code);

  if (!deleted) {
    return NextResponse.json(
      { error: "Tiket tidak ditemukan." },
      { status: 404 }
    );
  }

  if (existing) {
    revalidatePath(`/event/${existing.eventSlug}`);
  }

  return NextResponse.json({ success: true });
}
