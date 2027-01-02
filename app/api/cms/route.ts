import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminOwner } from "@/lib/admin-auth";
import { getCmsData, saveCmsData } from "@/lib/cms";
import type { CmsData } from "@/lib/cms-types";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getCmsData();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function PUT(request: Request) {
  const authenticated = await isAdminOwner();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai admin." },
      { status: 401 }
    );
  }

  try {
    const payload = (await request.json()) as CmsData;

    if (!payload?.site?.namaPerusahaan || !Array.isArray(payload.events)) {
      return NextResponse.json(
        { error: "Struktur data konten tidak valid." },
        { status: 400 }
      );
    }

    // Pastikan setiap slug event aman dan unik
    const seenSlugs = new Set<string>();
    const sanitizedEvents = payload.events.map((event, idx) => {
      const baseSlug = (event.slug || event.judul || `event-${idx + 1}`)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `event-${idx + 1}`;

      let uniqueSlug = baseSlug;
      let counter = 2;
      while (seenSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter++}`;
      }
      seenSlugs.add(uniqueSlug);

      return {
        ...event,
        slug: uniqueSlug,
      };
    });

    const saved = await saveCmsData({
      ...payload,
      events: sanitizedEvents,
    });

    // Revalidasi seluruh halaman publik agar perubahan langsung tampil
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/event");
    revalidatePath("/portofolio");
    revalidatePath("/kontak");
    revalidatePath("/sitemap.xml");
    for (const event of saved.events) {
      revalidatePath(`/portofolio/${event.slug}`);
    }
    for (const upcoming of saved.upcomingEvents) {
      revalidatePath(`/event/${upcoming.slug}`);
    }

    return NextResponse.json(
      {
        success: true,
        data: saved,
      },
      {
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan data.";
    return NextResponse.json(
      {
        error: `Tidak dapat menyimpan perubahan: ${message}. Jika berjalan di hosting read-only, gunakan fitur Export JSON di tab Backup.`,
      },
      { status: 500 }
    );
  }
}
