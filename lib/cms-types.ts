import type { PlaceholderTone } from "@/components/ui/Placeholder";
import type { EventCategory } from "@/data/events";
import type { ServiceItem } from "@/data/services";
import type { TestimonialItem } from "@/data/testimonials";

export type CatalogCategory = string;

export type UpcomingEventStatus =
  | "Segera Hadir"
  | "Open Tenant"
  | "Pendaftaran Dibuka"
  | "Ditutup";

export type HomeMode = "fullpage" | "classic";

export type SeatSelectionMode =
  | "tanpa_denah"
  | "pilih_sendiri"
  | "otomatis_sistem";

export interface CmsPromoCode {
  id: string;
  /** Kode voucher uppercase tanpa spasi, mis. EARLYBIRD / KALERA10 */
  kode: string;
  /** Tipe potongan: persen (%) atau nominal Rupiah */
  tipe: "persen" | "nominal";
  /** Nilai diskon (mis. 15 untuk 15%, atau 25000 untuk Rp 25.000) */
  nilai: number;
  /** Batas kuota pemakaian (0 = tanpa batas) */
  kuota: number;
  aktif: boolean;
  keterangan?: string;
}

export type HomeSectionId =
  | "hero"
  | "stats"
  | "about"
  | "catalog"
  | "upcoming"
  | "services"
  | "portfolio"
  | "whyUs"
  | "process"
  | "testimonials"
  | "cta";

export interface HomeSectionConfig {
  id: HomeSectionId;
  label: string;
  description: string;
  enabled: boolean;
}

export interface CmsHeroImage {
  id: string;
  label: string;
  sublabel: string;
  tone: PlaceholderTone;
  imageUrl?: string;
}

export interface CmsLandingGalleryPhoto {
  id: string;
  imageUrl: string;
  caption: string;
  tag?: string;
}

export interface CmsStatItem {
  nilai: number;
  suffix: string;
  label: string;
  keterangan: string;
}

export interface CmsSocialLink {
  label: string;
  href: string;
}

export interface CmsSiteSettings {
  namaPerusahaan: string;
  namaSingkat: string;
  logoUrl?: string;
  tagline: string;
  deskripsi: string;
  url: string;
  heroHeadingLine1: string;
  heroHeadingAccent: string;
  heroSubtitle: string;
  /** Video latar sinematik Hero (opsional, upload via /admin atau fallback /videos/hero.mp4) */
  heroVideoMp4Url?: string;
  heroVideoWebmUrl?: string;
  /** Gambar poster Hero saat video memuat / mode hemat data */
  heroPosterUrl?: string;
  /** Galeri foto momen event (tampil sebagai slide asimetris setelah Hero jika minimal 1 foto diisi) */
  landingGallery?: CmsLandingGalleryPhoto[];
  heroImages: CmsHeroImage[];
  aboutTitle: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  aboutImageLabel: string;
  aboutImageSublabel: string;
  aboutImageUrl?: string;
  kontak: {
    whatsappNumber: string;
    whatsappDisplay: string;
    whatsappDefaultMessage: string;
    email: string;
    alamat: string;
    jamOperasional: string;
  };
  sosialMedia: CmsSocialLink[];
  statistik: CmsStatItem[];
}

export interface CmsCatalogItem {
  id: string;
  judul: string;
  kategori: CatalogCategory;
  kapasitas: string;
  /** Kosongkan jika estimasi harga belum dikonfirmasi — otomatis tampil "Estimasi RAB Sesuai Kebutuhan" */
  estimasiHarga?: string;
  deskripsi: string;
  fasilitas: string[];
  tone: PlaceholderTone;
  imageLabel: string;
  imageUrl?: string;
  unggulan?: boolean;
}

export interface CmsTicketPackage {
  id: string;
  nama: string;
  /** Harga jual aktif per tiket dalam Rupiah (0 = Gratis) */
  harga: number;
  /** Harga coret / harga normal referensi dalam Rupiah (opsional, tampil dicoret jika > harga) */
  hargaCoret?: number;
  /** Label promo singkat opsional, mis. "Early Bird", "Promo Spesial" */
  labelPromo?: string;
  /** Kuota maksimal tiket (0 = tanpa batas) */
  kuota: number;
  /** Jumlah posisi/matras yang dipilih per 1 tiket (default 1; mis. Couple Pass = 2) */
  posisiPerTiket?: number;
  deskripsi: string;
  fasilitas: string[];
  unggulan?: boolean;
}

export interface CmsSeatRow {
  id: string;
  /** Label baris, misalnya "A", "B", "C", "D" */
  label: string;
  /** Jumlah matras / kursi / booth dalam baris ini */
  jumlahKursi: number;
  /** ID paket yang boleh memilih baris ini, atau "all" untuk semua paket */
  packageId: string;
  /** Keterangan zona opsional, mis. "Zona Depan — Dekat Instruktur" */
  zonaLabel?: string;
}

export interface CmsUpcomingEvent {
  id: string;
  slug: string;
  judul: string;
  kategori: string;
  status: UpcomingEventStatus;
  tanggal: string;
  waktu: string;
  lokasi: string;
  deskripsi: string;
  ctaLabel: string;
  /** Jika registrasi nonaktif & ctaUrl kosong, tombol otomatis mengarah ke WhatsApp */
  ctaUrl?: string;
  tone: PlaceholderTone;
  posterLabel: string;
  posterImageUrl?: string;
  /** Aktifkan form registrasi + pilihan paket tiket + QR Code E-Ticket */
  registrasiAktif: boolean;
  instruksiPembayaran: string;
  paketTiket: CmsTicketPackage[];
  /** Aktifkan denah visual pemilihan posisi (matras/kursi/booth) per paket */
  denahAktif?: boolean;
  /** Mode penomoran tempat: tanpa_denah | pilih_sendiri | otomatis_sistem */
  denahMode?: SeatSelectionMode;
  denahLabelDepan?: string;
  denahLabelUnit?: string;
  denahBaris?: CmsSeatRow[];
  /** Daftar kode posisi yang dikunci/diblokir panitia (VIP/lorong/rusak), mis. ["A1","B5"] */
  denahTerkunci?: string[];
  /** Daftar kode promo / voucher diskon khusus event ini */
  promoCodes?: CmsPromoCode[];
}

export type RegistrationPaymentStatus =
  | "menunggu_bayar"
  | "menunggu_verifikasi"
  | "lunas"
  | "ditolak"
  | "dibatalkan";

export interface EventRegistration {
  id: string;
  ticketCode: string;
  eventId: string;
  eventSlug: string;
  eventJudul: string;
  eventTanggal: string;
  eventWaktu: string;
  eventLokasi: string;
  packageId: string;
  packageNama: string;
  hargaSatuan: number;
  jumlahTiket: number;
  totalHarga: number;
  namaPeserta: string;
  whatsapp: string;
  email: string;
  catatan: string;
  /** Daftar kode posisi yang dipilih peserta, mis. ["A3", "A4"] */
  selectedPositions?: string[];
  paymentStatus: RegistrationPaymentStatus;
  paymentProofUrl?: string;
  paymentProofUploadedAt?: string;
  paymentNote?: string;
  checkedIn: boolean;
  checkedInAt?: string;
  createdAt: string;
}

export interface CmsEventGalleryItem {
  id: string;
  label: string;
  keterangan: string;
  tone: PlaceholderTone;
  imageUrl?: string;
}

export interface CmsEventItem {
  slug: string;
  judul: string;
  kategori: EventCategory;
  klien: string;
  lokasi: string;
  tanggal: string;
  skala: string;
  tone: PlaceholderTone;
  coverLabel: string;
  coverImageUrl?: string;
  deskripsiSingkat: string;
  deskripsi: string;
  peran: string[];
  galeri: CmsEventGalleryItem[];
}

export interface CmsData {
  updatedAt: string;
  site: CmsSiteSettings;
  /** Mode tampilan beranda: "fullpage" (5 slide 100dvh) atau "classic" (scroll 11 section) */
  homeMode?: HomeMode;
  homeLayout: HomeSectionConfig[];
  /** Daftar kategori katalog yang bisa ditambah/dihapus dari /admin */
  catalogCategories?: string[];
  catalog: CmsCatalogItem[];
  upcomingEvents: CmsUpcomingEvent[];
  events: CmsEventItem[];
  services: ServiceItem[];
  testimonials: TestimonialItem[];
}
