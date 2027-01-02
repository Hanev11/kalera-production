import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type {
  EventRegistration,
  RegistrationPaymentStatus,
} from "./cms-types";
import { isSupabaseConfigured, supabaseRest } from "./supabase";

const REGISTRATIONS_FILE = path.join(process.cwd(), "data", "registrations.json");

interface SupabaseRegistrationRow {
  id: string;
  ticket_code: string;
  event_id: string;
  event_slug: string;
  event_judul: string;
  event_tanggal: string;
  event_waktu: string;
  event_lokasi: string;
  package_id: string;
  package_nama: string;
  harga_satuan: number;
  jumlah_tiket: number;
  total_harga: number;
  nama_peserta: string;
  whatsapp: string;
  email: string;
  catatan: string;
  selected_positions: string[] | null;
  payment_status: RegistrationPaymentStatus;
  payment_proof_url: string | null;
  payment_proof_uploaded_at: string | null;
  payment_note: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
  created_at: string;
}

function fromSupabaseRow(row: SupabaseRegistrationRow): EventRegistration {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    eventId: row.event_id,
    eventSlug: row.event_slug,
    eventJudul: row.event_judul,
    eventTanggal: row.event_tanggal || "",
    eventWaktu: row.event_waktu || "",
    eventLokasi: row.event_lokasi || "",
    packageId: row.package_id,
    packageNama: row.package_nama,
    hargaSatuan: Number(row.harga_satuan) || 0,
    jumlahTiket: Number(row.jumlah_tiket) || 1,
    totalHarga: Number(row.total_harga) || 0,
    namaPeserta: row.nama_peserta,
    whatsapp: row.whatsapp,
    email: row.email || "",
    catatan: row.catatan || "",
    selectedPositions:
      Array.isArray(row.selected_positions) && row.selected_positions.length > 0
        ? row.selected_positions
        : undefined,
    paymentStatus: row.payment_status,
    paymentProofUrl: row.payment_proof_url || undefined,
    paymentProofUploadedAt: row.payment_proof_uploaded_at || undefined,
    paymentNote: row.payment_note || undefined,
    checkedIn: Boolean(row.checked_in),
    checkedInAt: row.checked_in_at || undefined,
    createdAt: row.created_at,
  };
}

function toSupabaseRow(reg: EventRegistration): SupabaseRegistrationRow {
  return {
    id: reg.id,
    ticket_code: reg.ticketCode,
    event_id: reg.eventId,
    event_slug: reg.eventSlug,
    event_judul: reg.eventJudul,
    event_tanggal: reg.eventTanggal,
    event_waktu: reg.eventWaktu,
    event_lokasi: reg.eventLokasi,
    package_id: reg.packageId,
    package_nama: reg.packageNama,
    harga_satuan: reg.hargaSatuan,
    jumlah_tiket: reg.jumlahTiket,
    total_harga: reg.totalHarga,
    nama_peserta: reg.namaPeserta,
    whatsapp: reg.whatsapp,
    email: reg.email,
    catatan: reg.catatan,
    selected_positions: reg.selectedPositions ?? [],
    payment_status: reg.paymentStatus,
    payment_proof_url: reg.paymentProofUrl ?? null,
    payment_proof_uploaded_at: reg.paymentProofUploadedAt ?? null,
    payment_note: reg.paymentNote ?? null,
    checked_in: reg.checkedIn,
    checked_in_at: reg.checkedInAt ?? null,
    created_at: reg.createdAt,
  };
}

/**
 * Menghasilkan kode tiket unik yang mudah dibaca, misalnya: KLR-7F9A2C.
 */
function generateTicketCode(existingCodes: Set<string>): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let attempt = 0; attempt < 20; attempt++) {
    const bytes = crypto.randomBytes(6);
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `KLR-${suffix}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `KLR-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

async function readLocalRegistrations(): Promise<EventRegistration[]> {
  try {
    const raw = await fs.readFile(REGISTRATIONS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed as EventRegistration[];
  } catch {
    return [];
  }
}

async function persistLocalRegistrations(
  list: EventRegistration[]
): Promise<void> {
  await fs.mkdir(path.dirname(REGISTRATIONS_FILE), { recursive: true });
  await fs.writeFile(
    REGISTRATIONS_FILE,
    JSON.stringify(list, null, 2),
    "utf-8"
  );
}

/**
 * Membaca seluruh data registrasi dari Supabase (jika dikonfigurasi) atau file lokal.
 * Dibungkus try/catch agar halaman publik tidak crash jika Supabase belum siap.
 */
export async function getAllRegistrations(): Promise<EventRegistration[]> {
  if (isSupabaseConfigured()) {
    try {
      const rows = await supabaseRest<SupabaseRegistrationRow[]>(
        "event_registrations?select=*&order=created_at.desc"
      );
      return Array.isArray(rows) ? rows.map(fromSupabaseRow) : [];
    } catch (error) {
      const digest =
        error && typeof error === "object" && "digest" in error
          ? String((error as { digest?: unknown }).digest)
          : "";
      if (digest !== "DYNAMIC_SERVER_USAGE") {
        console.error("Gagal membaca event_registrations dari Supabase:", error);
      }
      return [];
    }
  }
  return readLocalRegistrations();
}

/**
 * Menghitung jumlah tiket terpakai per paket (tidak termasuk yang dibatalkan).
 */
export function getSoldCountByPackage(
  registrations: EventRegistration[],
  eventId: string
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const reg of registrations) {
    if (reg.eventId !== eventId || reg.paymentStatus === "dibatalkan") continue;
    counts[reg.packageId] = (counts[reg.packageId] || 0) + reg.jumlahTiket;
  }
  return counts;
}

/**
 * Mengembalikan daftar kode posisi yang sudah terisi (tidak termasuk tiket dibatalkan).
 */
export function getOccupiedPositions(
  registrations: EventRegistration[],
  eventId: string
): string[] {
  const taken = new Set<string>();
  for (const reg of registrations) {
    if (reg.eventId !== eventId || reg.paymentStatus === "dibatalkan") continue;
    if (Array.isArray(reg.selectedPositions)) {
      for (const pos of reg.selectedPositions) {
        taken.add(pos.trim().toUpperCase());
      }
    }
  }
  return Array.from(taken);
}

export async function getRegistrationByCode(
  code: string
): Promise<EventRegistration | undefined> {
  const normalized = code.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    try {
      const encoded = encodeURIComponent(normalized);
      const rows = await supabaseRest<SupabaseRegistrationRow[]>(
        `event_registrations?ticket_code=eq.${encoded}&select=*&limit=1`
      );
      return rows?.[0] ? fromSupabaseRow(rows[0]) : undefined;
    } catch (error) {
      console.error("Gagal membaca tiket dari Supabase:", error);
      return undefined;
    }
  }

  const list = await readLocalRegistrations();
  return list.find((item) => item.ticketCode.toUpperCase() === normalized);
}

export interface CreateRegistrationInput {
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
  /** Opsional: override totalHarga bila ada potongan kode promo */
  totalHargaOverride?: number;
  /** Opsional: status pembayaran awal (mis. "lunas" untuk Walk-in / OTS admin) */
  initialPaymentStatus?: RegistrationPaymentStatus;
  /** Opsional: langsung tandai hadir untuk Walk-in / OTS admin */
  initialCheckedIn?: boolean;
  /** Opsional: catatan pembayaran / info kode promo */
  paymentNote?: string;
  namaPeserta: string;
  whatsapp: string;
  email: string;
  catatan: string;
  selectedPositions?: string[];
}

export async function createRegistration(
  input: CreateRegistrationInput
): Promise<EventRegistration> {
  const list = await getAllRegistrations();
  const existingCodes = new Set(list.map((r) => r.ticketCode.toUpperCase()));
  const ticketCode = generateTicketCode(existingCodes);
  const rawTotal = Math.max(0, input.hargaSatuan * input.jumlahTiket);
  const totalHarga =
    typeof input.totalHargaOverride === "number"
      ? Math.max(0, Math.round(input.totalHargaOverride))
      : rawTotal;
  const nowIso = new Date().toISOString();

  const created: EventRegistration = {
    id: `reg-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
    ticketCode,
    eventId: input.eventId,
    eventSlug: input.eventSlug,
    eventJudul: input.eventJudul,
    eventTanggal: input.eventTanggal,
    eventWaktu: input.eventWaktu,
    eventLokasi: input.eventLokasi,
    packageId: input.packageId,
    packageNama: input.packageNama,
    hargaSatuan: input.hargaSatuan,
    jumlahTiket: input.jumlahTiket,
    totalHarga,
    namaPeserta: input.namaPeserta,
    whatsapp: input.whatsapp,
    email: input.email,
    catatan: input.catatan,
    selectedPositions: input.selectedPositions,
    paymentStatus:
      input.initialPaymentStatus ??
      (totalHarga === 0 ? "lunas" : "menunggu_bayar"),
    paymentNote: input.paymentNote,
    checkedIn: Boolean(input.initialCheckedIn),
    checkedInAt: input.initialCheckedIn ? nowIso : undefined,
    createdAt: nowIso,
  };

  if (isSupabaseConfigured()) {
    const inserted = await supabaseRest<SupabaseRegistrationRow[]>(
      "event_registrations",
      {
        method: "POST",
        prefer: "return=representation",
        body: JSON.stringify(toSupabaseRow(created)),
      }
    );
    return inserted?.[0] ? fromSupabaseRow(inserted[0]) : created;
  }

  await persistLocalRegistrations([created, ...list]);
  return created;
}

export async function updateRegistrationByCode(
  code: string,
  updater: (current: EventRegistration) => EventRegistration
): Promise<EventRegistration | null> {
  const normalized = code.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    const current = await getRegistrationByCode(normalized);
    if (!current) return null;

    const updated = updater(current);
    const row = toSupabaseRow(updated);
    const encoded = encodeURIComponent(normalized);

    const rows = await supabaseRest<SupabaseRegistrationRow[]>(
      `event_registrations?ticket_code=eq.${encoded}`,
      {
        method: "PATCH",
        prefer: "return=representation",
        body: JSON.stringify({
          payment_status: row.payment_status,
          payment_proof_url: row.payment_proof_url,
          payment_proof_uploaded_at: row.payment_proof_uploaded_at,
          payment_note: row.payment_note,
          checked_in: row.checked_in,
          checked_in_at: row.checked_in_at,
          selected_positions: row.selected_positions,
        }),
      }
    );
    return rows?.[0] ? fromSupabaseRow(rows[0]) : updated;
  }

  const list = await readLocalRegistrations();
  const index = list.findIndex(
    (item) => item.ticketCode.toUpperCase() === normalized
  );
  if (index === -1) return null;

  const updated = updater(list[index]);
  const nextList = [...list];
  nextList[index] = updated;
  await persistLocalRegistrations(nextList);
  return updated;
}

export async function deleteRegistrationByCode(code: string): Promise<boolean> {
  const normalized = code.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    const existing = await getRegistrationByCode(normalized);
    if (!existing) return false;
    const encoded = encodeURIComponent(normalized);
    await supabaseRest(`event_registrations?ticket_code=eq.${encoded}`, {
      method: "DELETE",
      prefer: "return=minimal",
    });
    return true;
  }

  const list = await readLocalRegistrations();
  const filtered = list.filter(
    (item) => item.ticketCode.toUpperCase() !== normalized
  );
  if (filtered.length === list.length) return false;
  await persistLocalRegistrations(filtered);
  return true;
}

/**
 * Mengatur ulang (reset) status absensi check-in untuk satu event atau seluruh event.
 * Data pendaftaran, status bayar, dan posisi matras tetap aman tidak terhapus.
 */
export async function resetCheckIns(eventId?: string): Promise<number> {
  const normalizedEventId =
    eventId && eventId !== "all" ? eventId.trim() : undefined;

  if (isSupabaseConfigured()) {
    const all = await getAllRegistrations();
    const targets = all.filter(
      (item) =>
        item.checkedIn &&
        (!normalizedEventId || item.eventId === normalizedEventId)
    );
    if (targets.length === 0) return 0;

    const query = normalizedEventId
      ? `event_registrations?checked_in=eq.true&event_id=eq.${encodeURIComponent(normalizedEventId)}`
      : "event_registrations?checked_in=eq.true";

    await supabaseRest(query, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({
        checked_in: false,
        checked_in_at: null,
      }),
    });
    return targets.length;
  }

  const list = await readLocalRegistrations();
  let count = 0;
  const nextList = list.map((item) => {
    if (
      item.checkedIn &&
      (!normalizedEventId || item.eventId === normalizedEventId)
    ) {
      count += 1;
      return { ...item, checkedIn: false, checkedInAt: undefined };
    }
    return item;
  });

  if (count > 0) {
    await persistLocalRegistrations(nextList);
  }
  return count;
}

/**
 * Menghapus beberapa data pendaftar sekaligus (berdasarkan daftar kode tiket atau seluruh event).
 * Berguna untuk membersihkan data uji coba sebelum acara dibuka.
 */
export async function bulkDeleteRegistrations(options: {
  ticketCodes?: string[];
  eventId?: string;
}): Promise<{ deletedCount: number; affectedSlugs: string[] }> {
  const codeSet = Array.isArray(options.ticketCodes)
    ? new Set(
        options.ticketCodes
          .map((c) => c.trim().toUpperCase())
          .filter(Boolean)
      )
    : null;
  const normalizedEventId =
    options.eventId && options.eventId !== "all"
      ? options.eventId.trim()
      : undefined;

  if (isSupabaseConfigured()) {
    const all = await getAllRegistrations();
    const targets = all.filter((item) => {
      if (codeSet) return codeSet.has(item.ticketCode.toUpperCase());
      if (normalizedEventId) return item.eventId === normalizedEventId;
      return true;
    });

    if (targets.length === 0) {
      return { deletedCount: 0, affectedSlugs: [] };
    }

    const affectedSlugs = Array.from(new Set(targets.map((t) => t.eventSlug)));

    if (codeSet) {
      const inList = targets
        .map((t) => encodeURIComponent(t.ticketCode.trim().toUpperCase()))
        .join(",");
      await supabaseRest(`event_registrations?ticket_code=in.(${inList})`, {
        method: "DELETE",
        prefer: "return=minimal",
      });
    } else if (normalizedEventId) {
      await supabaseRest(
        `event_registrations?event_id=eq.${encodeURIComponent(normalizedEventId)}`,
        {
          method: "DELETE",
          prefer: "return=minimal",
        }
      );
    } else {
      // PostgREST membutuhkan minimal 1 filter pada DELETE
      await supabaseRest("event_registrations?id=not.is.null", {
        method: "DELETE",
        prefer: "return=minimal",
      });
    }

    return { deletedCount: targets.length, affectedSlugs };
  }

  const list = await readLocalRegistrations();
  const toDelete = list.filter((item) => {
    if (codeSet) return codeSet.has(item.ticketCode.toUpperCase());
    if (normalizedEventId) return item.eventId === normalizedEventId;
    return true;
  });

  if (toDelete.length === 0) {
    return { deletedCount: 0, affectedSlugs: [] };
  }

  const deleteIds = new Set(toDelete.map((t) => t.id));
  const remaining = list.filter((item) => !deleteIds.has(item.id));
  await persistLocalRegistrations(remaining);

  return {
    deletedCount: toDelete.length,
    affectedSlugs: Array.from(new Set(toDelete.map((t) => t.eventSlug))),
  };
}

export function isValidPaymentStatus(
  value: unknown
): value is RegistrationPaymentStatus {
  return (
    value === "menunggu_bayar" ||
    value === "menunggu_verifikasi" ||
    value === "lunas" ||
    value === "ditolak" ||
    value === "dibatalkan"
  );
}
