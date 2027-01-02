import type { CatalogCategory, CmsCatalogItem } from "@/lib/cms-types";

export const defaultCatalogCategories: string[] = [
  "Corporate",
  "Seminar & Workshop",
  "Festival & Bazar",
  "Produksi & Stage",
];

export const catalogCategories: ReadonlyArray<"Semua" | CatalogCategory> = [
  "Semua",
  ...defaultCatalogCategories,
];

/**
 * Daftar awal Katalog Paket Kalera Production.
 * Estimasi harga dikosongkan sementara sampai harga resmi dikonfirmasi.
 * Seluruh item katalog dapat ditambah, diubah, dan diberi foto melalui /admin.
 */
export const defaultCatalog: CmsCatalogItem[] = [
  {
    id: "paket-corporate-gathering",
    judul: "Paket Corporate Gathering & Outing",
    kategori: "Corporate",
    kapasitas: "50 – 300+ Peserta",
    estimasiHarga: "",
    deskripsi:
      "Pengelolaan menyeluruh untuk acara internal perusahaan, gala dinner, town hall, maupun corporate outing agar tim semakin solid.",
    fasilitas: [
      "Perancangan konsep tema & rundown lengkap",
      "Koordinasi venue, tata ruang, dan konsumsi",
      "MC profesional, games/team building & hiburan",
      "Sound system, lighting dasar, dan dokumentasi foto-video",
    ],
    tone: "accent",
    imageLabel: "Visual Katalog — Corporate Gathering",
    imageUrl: "",
    unggulan: true,
  },
  {
    id: "paket-seminar-workshop",
    judul: "Paket Seminar, Talkshow & Workshop",
    kategori: "Seminar & Workshop",
    kapasitas: "50 – 500 Peserta",
    estimasiHarga: "",
    deskripsi:
      "Solusi penyelenggaraan acara edukasi, diskusi panel, dan pelatihan dengan sistem registrasi tertib serta dukungan audio-visual jernih.",
    fasilitas: [
      "Sistem registrasi peserta & meja penerima tamu",
      "Koordinasi pembicara, moderator, dan slide materi",
      "Backdrop panggung, proyektor/LED, dan tata suara ruangan",
      "Tim timekeeper, liaison officer & dokumentasi acara",
    ],
    tone: "ink",
    imageLabel: "Visual Katalog — Seminar & Workshop",
    imageUrl: "",
  },
  {
    id: "paket-festival-bazar",
    judul: "Paket Festival, Bazar & Open Tenant",
    kategori: "Festival & Bazar",
    kapasitas: "20 – 100+ Tenant",
    estimasiHarga: "",
    deskripsi:
      "Manajemen acara ruang publik, pop-up market, dan bazar komunitas mulai dari pemetaan layout tenant hingga pengendalian panggung hiburan.",
    fasilitas: [
      "Master layout zonasi tenant, jalur pengunjung & signage",
      "Koordinasi pendaftaran tenant, loading-in/out & kelistrikan",
      "Panggung hiburan, MC, dan jadwal aktivitas pengunjung",
      "Pengawasan operasional lapangan, keamanan & kebersihan",
    ],
    tone: "sand",
    imageLabel: "Visual Katalog — Festival & Bazar",
    imageUrl: "",
    unggulan: true,
  },
  {
    id: "paket-stage-production",
    judul: "Paket Event Production & Stage Management",
    kategori: "Produksi & Stage",
    kapasitas: "Skala Fleksibel",
    estimasiHarga: "",
    deskripsi:
      "Layanan khusus produksi teknis panggung, tata suara, pencahayaan, LED/backdrop, serta tim show director untuk kelancaran hari H.",
    fasilitas: [
      "Desain layout panggung, rigging, dan backdrop/LED",
      "Paket sound system & pencahayaan panggung profesional",
      "Technical rehearsal & show calling terstruktur",
      "Kru teknis standby penuh sejak loading hingga selesai",
    ],
    tone: "ink",
    imageLabel: "Visual Katalog — Produksi Panggung & AV",
    imageUrl: "",
  },
];
