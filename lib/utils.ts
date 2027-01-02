/**
 * Menggabungkan class Tailwind secara kondisional tanpa dependensi tambahan.
 */
export function cn(
  ...classes: Array<string | undefined | null | false>
): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Membentuk URL WhatsApp (wa.me) dengan pesan terisi otomatis.
 */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const sanitized = phoneNumber.replace(/[^0-9]/g, "");
  return `https://wa.me/${sanitized}?text=${encodeURIComponent(message)}`;
}

/**
 * Format angka menjadi Rupiah Indonesia (contoh: Rp 150.000 atau Gratis).
 */
export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Gratis";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Membentuk slug URL aman dari teks judul.
 */
export function slugify(input: string, fallback = "event"): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

/**
 * Menormalkan tautan eksternal agar selalu bisa dibuka langsung.
 * Contoh: "instagram.com/kalera" -> "https://instagram.com/kalera".
 * Mengembalikan string kosong jika URL kosong atau hanya "#".
 */
export function normalizeExternalUrl(raw: string | undefined | null): string {
  const value = (raw || "").trim();
  if (!value || value === "#") return "";
  if (
    /^(https?:\/\/|mailto:|tel:|\/)/i.test(value)
  ) {
    return value;
  }
  return `https://${value.replace(/^\/+/, "")}`;
}
