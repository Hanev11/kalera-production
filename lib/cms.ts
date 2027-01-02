import { promises as fs } from "fs";
import path from "path";
import { defaultCatalog, defaultCatalogCategories } from "@/data/catalog";
import { events as defaultEvents } from "@/data/events";
import { services as defaultServices } from "@/data/services";
import { siteConfig as defaultSite } from "@/data/site";
import { testimonials as defaultTestimonials } from "@/data/testimonials";
import type {
  CmsCatalogItem,
  CmsData,
  CmsEventItem,
  CmsPromoCode,
  CmsUpcomingEvent,
  HomeMode,
  HomeSectionConfig,
  SeatSelectionMode,
} from "./cms-types";
import { isSupabaseConfigured, supabaseRest } from "./supabase";
import { slugify } from "./utils";

const CMS_FILE_PATH = path.join(process.cwd(), "data", "cms-data.json");

export const defaultHomeLayout: HomeSectionConfig[] = [
  {
    id: "hero",
    label: "Hero Utama",
    description: "Judul besar, subjudul, tombol CTA, dan kolase foto (jika diisi).",
    enabled: true,
  },
  {
    id: "stats",
    label: "Sorotan Angka",
    description: "3 angka ringkasan kesiapan & komitmen Kalera Production.",
    enabled: true,
  },
  {
    id: "about",
    label: "Tentang Kami",
    description: "Profil singkat brand dan foto tim (jika diunggah).",
    enabled: true,
  },
  {
    id: "catalog",
    label: "Preview Katalog Paket",
    description: "Daftar paket layanan utama beserta tombol permintaan RAB.",
    enabled: true,
  },
  {
    id: "upcoming",
    label: "Event yang Akan Diselenggarakan",
    description: "Agenda event mendatang beserta akses pendaftaran QR.",
    enabled: true,
  },
  {
    id: "services",
    label: "6 Layanan Utama",
    description: "Grid 6 cakupan layanan event organizer & produksi.",
    enabled: true,
  },
  {
    id: "portfolio",
    label: "Preview Portofolio",
    description: "Arsip event selesai (tampil rapi meski masih 0 event).",
    enabled: true,
  },
  {
    id: "whyUs",
    label: "Kenapa Kalera",
    description: "6 poin keunggulan kerja tim Kalera Production.",
    enabled: true,
  },
  {
    id: "process",
    label: "Alur Kerja",
    description: "4 langkah proses kerja dari diskusi awal hingga laporan.",
    enabled: true,
  },
  {
    id: "testimonials",
    label: "Testimoni Klien",
    description: "Otomatis tampil jika sudah ada minimal 1 testimoni.",
    enabled: true,
  },
  {
    id: "cta",
    label: "Blok CTA Penutup",
    description: "Kartu ajakan konsultasi berlatar hijau emerald & emas.",
    enabled: true,
  },
];

function normalizeHomeLayout(
  saved: HomeSectionConfig[] | undefined
): HomeSectionConfig[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return defaultHomeLayout.map((s) => ({ ...s }));
  }

  const defaultMap = new Map(defaultHomeLayout.map((s) => [s.id, s]));
  const result: HomeSectionConfig[] = [];
  const seen = new Set<string>();

  for (const item of saved) {
    const def = defaultMap.get(item.id);
    if (!def || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push({
      ...def,
      enabled: Boolean(item.enabled),
    });
  }

  for (const def of defaultHomeLayout) {
    if (!seen.has(def.id)) {
      result.push({ ...def });
    }
  }

  return result;
}

export const defaultUpcomingEvents: CmsUpcomingEvent[] = [
  {
    id: "kalera-wellness-yoga-release",
    slug: "kalera-wellness-yoga-release",
    judul: "Kalera Wellness Session — Yoga & Emotional Release",
    kategori: "Wellness & Mindfulness",
    status: "Segera Hadir",
    tanggal: "Segera Diumumkan (Jadwal Terbaru Menyusul)",
    waktu: "07.00 – 10.30 WIB",
    lokasi: "Madiun / Surabaya, Jawa Timur (Edit di /admin)",
    deskripsi:
      "Sesi pagi yang tenang untuk melepaskan penat melalui mindful yoga flow, breathwork, dan sesi emotional release bersama instruktur berpengalaman dalam suasana hangat dan intim.",
    ctaLabel: "Daftar Waiting List via WA",
    ctaUrl: "",
    tone: "accent",
    posterLabel: "Poster — Kalera Wellness Yoga & Release",
    posterImageUrl: "",
    registrasiAktif: false,
    instruksiPembayaran:
      "Transfer ke rekening resmi Kalera Production (ubah nomor rekening / QRIS ini di /admin → Event Mendatang), lalu kirim bukti transfer via tombol WhatsApp di bawah.",
    paketTiket: [
      {
        id: "pkg-wellness-reguler",
        nama: "Reguler Pass — Mindful Flow",
        harga: 0,
        kuota: 40,
        deskripsi:
          "Akses penuh sesi Yoga & Release (bawa matras pribadi). Harga dapat diperbarui di /admin saat sudah konfirmasi.",
        fasilitas: [
          "Sesi Yoga & Breathwork bersama instruktur",
          "Sesi Emotional Release & relaksasi penutup",
          "Air mineral & refreshment ringan",
          "E-Ticket QR Code untuk check-in cepat",
        ],
      },
      {
        id: "pkg-wellness-allin",
        nama: "All-In Pass — Comfort & Refresh",
        harga: 0,
        kuota: 25,
        deskripsi:
          "Pengalaman lengkap tanpa ribet—matras disediakan di lokasi lengkap dengan healthy drink & wellness kit.",
        fasilitas: [
          "Seluruh manfaat Reguler Pass",
          "Peminjaman matras yoga + handuk kecil",
          "Healthy drink / cold-pressed juice & light snack",
          "Dokumentasi foto personal & grup",
        ],
        unggulan: true,
      },
      {
        id: "pkg-wellness-bestie",
        nama: "Bestie / Couple Pass (Untuk 2 Orang)",
        harga: 0,
        kuota: 15,
        posisiPerTiket: 2,
        deskripsi:
          "Paket hemat berdua bersama teman atau pasangan untuk menikmati sesi pemulihan pagi bersama.",
        fasilitas: [
          "Berlaku untuk 2 peserta dalam 1 kode QR check-in",
          "Akses penuh seluruh rangkaian Yoga & Release",
          "Healthy drink untuk 2 orang",
          "Pilih langsung 2 posisi matras bersebelahan",
        ],
      },
    ],
    denahAktif: true,
    denahMode: "pilih_sendiri",
    denahLabelDepan: "Area Instruktur & Panggung",
    denahLabelUnit: "Matras",
    denahTerkunci: [],
    promoCodes: [],
    denahBaris: [
      {
        id: "row-a",
        label: "A",
        jumlahKursi: 8,
        packageId: "pkg-wellness-allin",
        zonaLabel: "Zona Depan — All-In Pass",
      },
      {
        id: "row-b",
        label: "B",
        jumlahKursi: 8,
        packageId: "pkg-wellness-reguler",
        zonaLabel: "Zona Tengah — Reguler Pass",
      },
      {
        id: "row-c",
        label: "C",
        jumlahKursi: 8,
        packageId: "pkg-wellness-reguler",
        zonaLabel: "Zona Tengah — Reguler Pass",
      },
      {
        id: "row-d",
        label: "D",
        jumlahKursi: 8,
        packageId: "pkg-wellness-bestie",
        zonaLabel: "Zona Couple — Bestie Pass",
      },
    ],
  },
];

function normalizeUpcomingEvents(
  items: Array<Partial<CmsUpcomingEvent>> | undefined
): CmsUpcomingEvent[] {
  if (!Array.isArray(items)) return defaultUpcomingEvents;

  const usedSlugs = new Set<string>();
  return items.map((item, idx) => {
    const baseSlug = slugify(
      item.slug || item.judul || `event-mendatang-${idx + 1}`,
      `event-${idx + 1}`
    );
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }
    usedSlugs.add(uniqueSlug);

    const resolvedMode: SeatSelectionMode =
      item.denahMode === "tanpa_denah" ||
      item.denahMode === "pilih_sendiri" ||
      item.denahMode === "otomatis_sistem"
        ? item.denahMode
        : item.denahAktif
          ? "pilih_sendiri"
          : "tanpa_denah";

    const cleanBlocked = Array.isArray(item.denahTerkunci)
      ? Array.from(
          new Set(
            item.denahTerkunci
              .map((code) => String(code || "").trim().toUpperCase())
              .filter(Boolean)
          )
        )
      : [];

    const cleanPromos: CmsPromoCode[] = Array.isArray(item.promoCodes)
      ? item.promoCodes
          .filter((p) => p && typeof p.kode === "string")
          .map((p, pIdx) => ({
            id: p.id || `promo-${idx}-${pIdx}`,
            kode: p.kode.trim().toUpperCase().replace(/\s+/g, ""),
            tipe: p.tipe === "nominal" ? "nominal" : "persen",
            nilai: Math.max(0, Number(p.nilai) || 0),
            kuota: Math.max(0, Number(p.kuota) || 0),
            aktif: p.aktif !== false,
            keterangan: p.keterangan || "",
          }))
      : [];

    return {
      id: item.id || `upcoming-${idx + 1}`,
      slug: uniqueSlug,
      judul: item.judul || `Event Mendatang ${idx + 1}`,
      kategori: item.kategori || "Event",
      status: item.status || "Segera Hadir",
      tanggal: item.tanggal || "Segera Diumumkan",
      waktu: item.waktu || "",
      lokasi: item.lokasi || "Jawa Timur",
      deskripsi: item.deskripsi || "",
      ctaLabel: item.ctaLabel || "Daftar & Pilih Paket",
      ctaUrl: item.ctaUrl || "",
      tone: item.tone || "accent",
      posterLabel: item.posterLabel || `Poster — ${item.judul || "Event"}`,
      posterImageUrl: item.posterImageUrl || "",
      registrasiAktif: Boolean(item.registrasiAktif),
      instruksiPembayaran:
        item.instruksiPembayaran ||
        "Silakan konfirmasi pembayaran melalui tombol WhatsApp setelah mendaftar.",
      paketTiket: Array.isArray(item.paketTiket) ? item.paketTiket : [],
      denahAktif: resolvedMode !== "tanpa_denah",
      denahMode: resolvedMode,
      denahLabelDepan: item.denahLabelDepan || "Area Instruktur / Panggung",
      denahLabelUnit: item.denahLabelUnit || "Matras",
      denahBaris: Array.isArray(item.denahBaris) ? item.denahBaris : [],
      denahTerkunci: cleanBlocked,
      promoCodes: cleanPromos,
    };
  });
}

function normalizeCatalogCategories(
  savedCategories: string[] | undefined,
  catalogItems: CmsCatalogItem[]
): string[] {
  const base =
    Array.isArray(savedCategories) && savedCategories.length > 0
      ? savedCategories
      : [...defaultCatalogCategories];

  const unique: string[] = [];
  const seen = new Set<string>();

  const pushCategory = (raw: string | undefined) => {
    const clean = (raw || "").trim();
    if (!clean || clean.toLowerCase() === "semua") return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(clean);
  };

  for (const cat of base) pushCategory(cat);
  for (const item of catalogItems) pushCategory(item.kategori);

  return unique.length > 0 ? unique : [...defaultCatalogCategories];
}

/**
 * Membangun data default CMS Kalera Production (mulai bersih dari 0 portofolio).
 */
export function getDefaultCmsData(): CmsData {
  return {
    updatedAt: new Date().toISOString(),
    site: {
      namaPerusahaan: defaultSite.namaPerusahaan,
      namaSingkat: defaultSite.namaSingkat,
      logoUrl: "",
      tagline: defaultSite.tagline,
      deskripsi: defaultSite.deskripsi,
      url: defaultSite.url,
      heroHeadingLine1: "Mewujudkan Event",
      heroHeadingAccent: "yang Berkesan",
      heroSubtitle:
        "Kalera Production merancang dan mengeksekusi acara perusahaan, seminar, wellness, hingga festival dengan standar produksi rapi dan perhatian penuh pada detail.",
      landingGallery: [],
      heroImages: [
        {
          id: "hero-1",
          label: "Visual Konsep — Wellness & Yoga Session",
          sublabel: "Upload foto highlight melalui /admin",
          tone: "accent",
          imageUrl: "",
        },
        {
          id: "hero-2",
          label: "Visual Konsep — Seminar & Talkshow",
          sublabel: "Tata Panggung & Audio-Visual",
          tone: "ink",
          imageUrl: "",
        },
        {
          id: "hero-3",
          label: "Visual Konsep — Festival & Bazar",
          sublabel: "Zonasi Tenant & Pengalaman Publik",
          tone: "sand",
          imageUrl: "",
        },
        {
          id: "hero-4",
          label: "Tim Produksi Kalera Production",
          sublabel: "Perencanaan, Koordinasi & Show Management",
          tone: "sand",
          imageUrl: "",
        },
      ],
      aboutTitle:
        "Dedikasi penuh dari tahap konsep hingga panggung selesai.",
      aboutParagraph1:
        "Kalera Production hadir dengan keyakinan bahwa sebuah acara tidak harus rumit untuk terasa berkesan. Kami memulai setiap kolaborasi dengan mendengarkan kebutuhan Anda secara utuh, menyusun rencana yang realistis, dan mengeksekusinya secara disiplin.",
      aboutParagraph2:
        "Baik untuk event wellness seperti yoga & release, corporate gathering, seminar, maupun festival & bazar—tim inti Kalera Production siap mendampingi langsung dari perencanaan awal hingga evaluasi pasca-acara.",
      aboutImageLabel: "Tim Operasional Kalera Production",
      aboutImageSublabel:
        "Upload foto tim atau dokumentasi persiapan melalui halaman /admin",
      aboutImageUrl: "",
      kontak: { ...defaultSite.kontak },
      sosialMedia: defaultSite.sosialMedia.map((item) => ({ ...item })),
      statistik: defaultSite.statistik.map((item) => ({ ...item })),
    },
    homeMode: "fullpage",
    homeLayout: defaultHomeLayout.map((item) => ({ ...item })),
    catalogCategories: [...defaultCatalogCategories],
    catalog: defaultCatalog.map((item) => ({
      ...item,
      fasilitas: [...item.fasilitas],
    })),
    upcomingEvents: normalizeUpcomingEvents(defaultUpcomingEvents),
    events: defaultEvents.map((event) => ({
      ...event,
      coverImageUrl: "",
      peran: [...event.peran],
      galeri: event.galeri.map((g) => ({ ...g, imageUrl: "" })),
    })),
    services: defaultServices.map((service) => ({ ...service })),
    testimonials: defaultTestimonials.map((item) => ({ ...item })),
  };
}

function mergeCmsData(
  parsed: Partial<CmsData> | null | undefined,
  defaults: CmsData
): CmsData {
  if (!parsed) return defaults;

  const resolvedCatalog = Array.isArray(parsed.catalog)
    ? parsed.catalog
    : defaults.catalog;

  const resolvedMode: HomeMode =
    parsed.homeMode === "classic" ? "classic" : "fullpage";

  return {
    updatedAt: parsed.updatedAt ?? defaults.updatedAt,
    site: {
      ...defaults.site,
      ...(parsed.site ?? {}),
      kontak: {
        ...defaults.site.kontak,
        ...(parsed.site?.kontak ?? {}),
      },
      heroImages:
        parsed.site?.heroImages && parsed.site.heroImages.length === 4
          ? parsed.site.heroImages
          : defaults.site.heroImages,
      landingGallery: Array.isArray(parsed.site?.landingGallery)
        ? parsed.site.landingGallery
        : [],
      sosialMedia: Array.isArray(parsed.site?.sosialMedia)
        ? parsed.site.sosialMedia
        : defaults.site.sosialMedia,
      statistik:
        parsed.site?.statistik && parsed.site.statistik.length > 0
          ? parsed.site.statistik
          : defaults.site.statistik,
    },
    homeMode: resolvedMode,
    homeLayout: normalizeHomeLayout(parsed.homeLayout),
    catalogCategories: normalizeCatalogCategories(
      parsed.catalogCategories,
      resolvedCatalog
    ),
    catalog: resolvedCatalog,
    upcomingEvents: normalizeUpcomingEvents(parsed.upcomingEvents),
    events: Array.isArray(parsed.events) ? parsed.events : defaults.events,
    services:
      Array.isArray(parsed.services) && parsed.services.length > 0
        ? parsed.services
        : defaults.services,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : defaults.testimonials,
  };
}

/**
 * Membaca data CMS aktif:
 * - Jika Supabase dikonfigurasi (Vercel/produksi), membaca dari tabel `cms_store`.
 * - Jika belum ada data di Supabase atau berjalan lokal, membaca dari `data/cms-data.json`.
 */
export async function getCmsData(): Promise<CmsData> {
  const defaults = getDefaultCmsData();

  if (isSupabaseConfigured()) {
    try {
      const rows = await supabaseRest<Array<{ data: Partial<CmsData> }>>(
        "cms_store?key=eq.main&select=data&limit=1"
      );
      if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
        return mergeCmsData(rows[0].data, defaults);
      }
    } catch (error) {
      const digest =
        error && typeof error === "object" && "digest" in error
          ? String((error as { digest?: unknown }).digest)
          : "";
      if (digest !== "DYNAMIC_SERVER_USAGE") {
        console.error("Gagal membaca cms_store dari Supabase:", error);
      }
    }
  }

  try {
    const raw = await fs.readFile(CMS_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<CmsData>;
    return mergeCmsData(parsed, defaults);
  } catch {
    return defaults;
  }
}

/**
 * Menyimpan perubahan data CMS ke Supabase (`cms_store`) atau file lokal `data/cms-data.json`.
 */
export async function saveCmsData(data: CmsData): Promise<CmsData> {
  const safeCatalog = Array.isArray(data.catalog) ? data.catalog : [];
  const payload: CmsData = {
    ...data,
    homeMode: data.homeMode === "classic" ? "classic" : "fullpage",
    homeLayout: normalizeHomeLayout(data.homeLayout),
    catalogCategories: normalizeCatalogCategories(
      data.catalogCategories,
      safeCatalog
    ),
    catalog: safeCatalog,
    upcomingEvents: normalizeUpcomingEvents(data.upcomingEvents),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    await supabaseRest("cms_store?on_conflict=key", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: JSON.stringify({
        key: "main",
        data: payload,
        updated_at: payload.updatedAt,
      }),
    });
    return payload;
  }

  await fs.mkdir(path.dirname(CMS_FILE_PATH), { recursive: true });
  await fs.writeFile(CMS_FILE_PATH, JSON.stringify(payload, null, 2), "utf-8");
  return payload;
}

export function findCmsEventBySlug(
  eventsList: CmsEventItem[],
  slug: string
): CmsEventItem | undefined {
  return eventsList.find((event) => event.slug === slug);
}

export function findNextCmsEvent(
  eventsList: CmsEventItem[],
  currentSlug: string
): CmsEventItem | undefined {
  if (eventsList.length === 0) return undefined;
  const index = eventsList.findIndex((event) => event.slug === currentSlug);
  const nextIndex = index === -1 ? 0 : (index + 1) % eventsList.length;
  return eventsList[nextIndex];
}

export function findUpcomingEventBySlug(
  upcomingList: CmsUpcomingEvent[],
  slug: string
): CmsUpcomingEvent | undefined {
  return upcomingList.find((event) => event.slug === slug);
}
