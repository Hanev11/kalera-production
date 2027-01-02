"use client";

import { useMemo, useState } from "react";
import {
  ArrowRightCircle,
  ArrowUpRight,
  Calendar,
  Copy,
  FileText,
  Grid2x2,
  Lock,
  MapPin,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Wand2,
} from "lucide-react";
import type { PlaceholderTone } from "@/components/ui/Placeholder";
import type {
  CmsPromoCode,
  CmsSeatRow,
  CmsTicketPackage,
  CmsUpcomingEvent,
  SeatSelectionMode,
  UpcomingEventStatus,
} from "@/lib/cms-types";
import { cn, formatRupiah, slugify } from "@/lib/utils";
import { ImageUploadField } from "./ImageUploadField";

const statusOptions: UpcomingEventStatus[] = [
  "Segera Hadir",
  "Pendaftaran Dibuka",
  "Open Tenant",
  "Ditutup",
];

const statusBadgeStyle: Record<UpcomingEventStatus, string> = {
  "Segera Hadir": "border-gold/60 bg-gold-soft text-gold-dark",
  "Pendaftaran Dibuka": "border-emerald-200 bg-emerald-50 text-emerald-800",
  "Open Tenant": "border-accent/30 bg-accent/10 text-accent",
  Ditutup: "border-ink/15 bg-sand text-muted",
};

const toneOptions: { value: PlaceholderTone; label: string }[] = [
  { value: "accent", label: "Hijau Emerald Lembut" },
  { value: "ink", label: "Emerald Gelap & Emas" },
  { value: "sand", label: "Off-White & Emas" },
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/30";
const labelClass =
  "block text-xs font-semibold tracking-wide text-ink uppercase";

type EditorSubTab = "info" | "tiket" | "denah";

interface UpcomingEventsTabProps {
  upcomingEvents: CmsUpcomingEvent[];
  onChange: (nextEvents: CmsUpcomingEvent[]) => void;
  onMoveToPortfolio: (eventIndex: number) => void;
}

/**
 * Tab pengelolaan Event Mendatang dengan tampilan 2 Kolom (Daftar Event di kiri + Editor Detail di kanan).
 * Memudahkan manajemen banyak event, duplikasi, hapus cepat, serta pembuatan event Coming Soon dalam 1 klik.
 */
export function UpcomingEventsTab({
  upcomingEvents,
  onChange,
  onMoveToPortfolio,
}: UpcomingEventsTabProps) {
  const [selectedId, setSelectedId] = useState<string>(
    upcomingEvents[0]?.id ?? ""
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | UpcomingEventStatus
  >("all");
  const [search, setSearch] = useState("");
  const [editorTab, setEditorTab] = useState<EditorSubTab>("info");
  const [genRows, setGenRows] = useState(4);
  const [genCols, setGenCols] = useState(8);
  const [genUnit, setGenUnit] = useState("Kursi");
  const [genPrefix, setGenPrefix] = useState("");

  // Pastikan selalu ada event terpilih yang valid jika daftar tidak kosong
  const activeIndex = useMemo(() => {
    if (upcomingEvents.length === 0) return -1;
    const found = upcomingEvents.findIndex((ev) => ev.id === selectedId);
    return found >= 0 ? found : 0;
  }, [upcomingEvents, selectedId]);

  const activeEvent = activeIndex >= 0 ? upcomingEvents[activeIndex] : null;

  const statusCounts = useMemo(
    () => ({
      all: upcomingEvents.length,
      "Pendaftaran Dibuka": upcomingEvents.filter(
        (e) => e.status === "Pendaftaran Dibuka"
      ).length,
      "Segera Hadir": upcomingEvents.filter((e) => e.status === "Segera Hadir")
        .length,
      "Open Tenant": upcomingEvents.filter((e) => e.status === "Open Tenant")
        .length,
      Ditutup: upcomingEvents.filter((e) => e.status === "Ditutup").length,
    }),
    [upcomingEvents]
  );

  const filteredList = useMemo(() => {
    return upcomingEvents
      .map((ev, index) => ({ ev, index }))
      .filter(({ ev }) => {
        if (statusFilter !== "all" && ev.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const hay =
            `${ev.judul} ${ev.kategori} ${ev.lokasi} ${ev.tanggal} ${ev.status}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [upcomingEvents, statusFilter, search]);

  const handleAddEvent = (mode: "open" | "coming_soon") => {
    const num = upcomingEvents.length + 1;
    const now = Date.now();
    const isComingSoon = mode === "coming_soon";

    const newItem: CmsUpcomingEvent = {
      id: `upcoming-${now}`,
      slug: isComingSoon
        ? `coming-soon-event-${num}`
        : `event-mendatang-${num}`,
      judul: isComingSoon
        ? `Coming Soon — Event Baru ${num}`
        : `Nama Event Mendatang ${num}`,
      kategori: isComingSoon ? "Event Terbaru" : "Wellness / Yoga / Release",
      status: isComingSoon ? "Segera Hadir" : "Pendaftaran Dibuka",
      tanggal: "Segera Diumumkan",
      waktu: isComingSoon ? "Segera Diumumkan" : "07.00 – 10.30 WIB",
      lokasi: "Madiun / Surabaya, Jawa Timur",
      deskripsi: isComingSoon
        ? "Nantikan informasi resmi jadwal, lokasi, dan pembukaan pendaftaran acara terbaru dari Kalera Production."
        : "Jelaskan konsep acara, rangkaian kegiatan, dan pengalaman yang akan didapatkan peserta.",
      ctaLabel: isComingSoon
        ? "Daftar Waiting List via WA"
        : "Daftar & Pilih Paket",
      ctaUrl: "",
      tone: isComingSoon ? "sand" : "accent",
      posterLabel: isComingSoon
        ? `Teaser Coming Soon — Event ${num}`
        : `Poster — Event Mendatang ${num}`,
      posterImageUrl: "",
      registrasiAktif: !isComingSoon,
      instruksiPembayaran:
        "Transfer ke rekening resmi Kalera Production, lalu unggah bukti bayar di halaman E-Ticket atau kirim via WhatsApp.",
      paketTiket: [
        {
          id: `pkg-${now}-1`,
          nama: "Reguler Pass",
          harga: 0,
          kuota: 30,
          posisiPerTiket: 1,
          deskripsi: "Akses penuh seluruh sesi acara.",
          fasilitas: [
            "Akses seluruh sesi utama",
            "E-Ticket QR Code check-in",
          ],
        },
      ],
      denahAktif: false,
      denahMode: "tanpa_denah",
      denahLabelDepan: "Area Instruktur & Panggung",
      denahLabelUnit: "Matras",
      denahTerkunci: [],
      promoCodes: [],
      denahBaris: [
        {
          id: `row-${now}-a`,
          label: "A",
          jumlahKursi: 8,
          packageId: "all",
          zonaLabel: "Baris Depan",
        },
      ],
    };

    onChange([newItem, ...upcomingEvents]);
    setSelectedId(newItem.id);
    setStatusFilter("all");
    setSearch("");
    setEditorTab("info");
  };

  const handleDuplicate = (idx: number) => {
    const source = upcomingEvents[idx];
    if (!source) return;
    const now = Date.now();
    const copy: CmsUpcomingEvent = {
      ...source,
      id: `upcoming-${now}`,
      slug: `${source.slug}-salinan`,
      judul: `${source.judul} (Salinan)`,
      paketTiket: source.paketTiket.map((p, i) => ({
        ...p,
        id: `pkg-${now}-${i + 1}`,
        fasilitas: [...p.fasilitas],
      })),
      denahBaris: (source.denahBaris || []).map((r, i) => ({
        ...r,
        id: `row-${now}-${i + 1}`,
      })),
    };

    const next = [...upcomingEvents];
    next.splice(idx + 1, 0, copy);
    onChange(next);
    setSelectedId(copy.id);
    setEditorTab("info");
  };

  const updateItem = (
    idx: number,
    updater: (item: CmsUpcomingEvent) => CmsUpcomingEvent
  ) => {
    onChange(
      upcomingEvents.map((item, i) => (i === idx ? updater(item) : item))
    );
  };

  const handleDelete = (idx: number) => {
    const target = upcomingEvents[idx];
    if (!target) return;
    if (!window.confirm(`Hapus agenda "${target.judul}"?`)) return;

    const next = upcomingEvents.filter((_, i) => i !== idx);
    onChange(next);
    if (selectedId === target.id) {
      setSelectedId(next[0]?.id ?? "");
    }
  };

  const handleQuickStatusChange = (
    idx: number,
    nextStatus: UpcomingEventStatus
  ) => {
    updateItem(idx, (cur) => ({
      ...cur,
      status: nextStatus,
      // Jika diubah ke Segera Hadir (Coming Soon), beri label CTA ramah bila masih default
      ctaLabel:
        nextStatus === "Segera Hadir" &&
        (!cur.ctaLabel || cur.ctaLabel === "Daftar & Pilih Paket")
          ? "Daftar Waiting List via WA"
          : nextStatus === "Pendaftaran Dibuka" &&
              cur.ctaLabel === "Daftar Waiting List via WA"
            ? "Daftar & Pilih Paket"
            : cur.ctaLabel,
    }));
  };

  const activeSeatMode: SeatSelectionMode =
    activeEvent?.denahMode ||
    (activeEvent?.denahAktif ? "pilih_sendiri" : "tanpa_denah");

  const applySeatPreset = (
    preset: "yoga" | "seminar" | "bazar" | "gala" | "custom"
  ) => {
    if (activeIndex < 0) return;
    const now = Date.now();
    let labelDepan = "Panggung Utama";
    let unit = "Kursi";
    let rows: CmsSeatRow[] = [];

    if (preset === "yoga") {
      labelDepan = "Area Instruktur & Panggung";
      unit = "Matras";
      rows = ["A", "B", "C", "D"].map((ch, i) => ({
        id: `row-${now}-${i}`,
        label: ch,
        jumlahKursi: 8,
        packageId: "all",
        zonaLabel: i === 0 ? "Zona Depan" : `Baris ${ch}`,
      }));
    } else if (preset === "seminar") {
      labelDepan = "Panggung & Layar Utama";
      unit = "Kursi";
      rows = ["VIP", "A", "B", "C", "D", "E"].map((ch, i) => ({
        id: `row-${now}-${i}`,
        label: ch,
        jumlahKursi: 12,
        packageId: "all",
        zonaLabel: ch === "VIP" ? "Zona VIP Depan" : `Baris Reguler ${ch}`,
      }));
    } else if (preset === "bazar") {
      labelDepan = "Gerbang Utama & Panggung Hiburan";
      unit = "Booth";
      rows = [
        {
          id: `row-${now}-0`,
          label: "B",
          jumlahKursi: 12,
          packageId: "all",
          zonaLabel: "Zona Booth Utama",
        },
        {
          id: `row-${now}-1`,
          label: "K",
          jumlahKursi: 10,
          packageId: "all",
          zonaLabel: "Zona Kuliner / F&B",
        },
      ];
    } else if (preset === "gala") {
      labelDepan = "Main Stage Gala Dinner";
      unit = "Meja";
      rows = [
        {
          id: `row-${now}-0`,
          label: "VIP-",
          jumlahKursi: 6,
          packageId: "all",
          zonaLabel: "Meja VIP Depan",
        },
        {
          id: `row-${now}-1`,
          label: "M",
          jumlahKursi: 12,
          packageId: "all",
          zonaLabel: "Meja Reguler",
        },
      ];
    } else {
      const countRows = Math.max(1, Math.min(20, Math.floor(genRows) || 1));
      const countCols = Math.max(1, Math.min(30, Math.floor(genCols) || 1));
      const cleanPref = genPrefix.trim().toUpperCase().slice(0, 4);
      unit = genUnit.trim() || "Tempat";
      labelDepan = activeEvent?.denahLabelDepan || "Panggung / Area Depan";
      rows = Array.from({ length: countRows }, (_, i) => {
        const letter = String.fromCharCode(65 + (i % 26));
        const lbl = cleanPref
          ? countRows === 1
            ? cleanPref
            : `${cleanPref}${letter}`
          : letter;
        return {
          id: `row-${now}-${i}`,
          label: lbl,
          jumlahKursi: countCols,
          packageId: "all",
          zonaLabel: `Baris ${lbl}`,
        };
      });
    }

    updateItem(activeIndex, (cur) => ({
      ...cur,
      denahAktif: true,
      denahMode:
        cur.denahMode === "otomatis_sistem"
          ? "otomatis_sistem"
          : "pilih_sendiri",
      denahLabelDepan: labelDepan,
      denahLabelUnit: unit,
      denahBaris: rows,
      denahTerkunci: [],
    }));
  };

  const toggleLockedPosition = (code: string) => {
    if (activeIndex < 0) return;
    const normalized = code.toUpperCase();
    updateItem(activeIndex, (cur) => {
      const current = cur.denahTerkunci || [];
      const exists = current.includes(normalized);
      return {
        ...cur,
        denahTerkunci: exists
          ? current.filter((c) => c !== normalized)
          : [...current, normalized],
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Utama & Tombol Cepat */}
      <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-bold text-ink">
              Event Mendatang &amp; Tiket ({upcomingEvents.length})
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Pilih event dari daftar kolom di kiri untuk mengedit detail, paket
              tiket, maupun denah. Gunakan{" "}
              <strong className="text-ink">Event Coming Soon</strong> untuk
              membuat teaser acara baru dalam 1 klik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleAddEvent("coming_soon")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/70 bg-gold-soft px-4 py-2 font-heading text-xs font-bold text-accent transition-colors hover:bg-gold/30"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-dark" strokeWidth={2.2} />
              <span>+ Event Coming Soon</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddEvent("open")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Tambah Event Baru</span>
            </button>
          </div>
        </div>
      </section>

      {upcomingEvents.length === 0 ? (
        <div className="rounded-2xl border border-ink/10 bg-white p-10 text-center">
          <p className="font-heading text-base font-bold text-ink">
            Belum ada agenda event mendatang.
          </p>
          <p className="mt-1 text-sm text-muted">
            Klik &ldquo;+ Event Coming Soon&rdquo; untuk membuat teaser cepat,
            atau &ldquo;Tambah Event Baru&rdquo; untuk event lengkap dengan
            tiket &amp; QR Code.
          </p>
        </div>
      ) : (
        /* LAYOUT 2 KOLOM: DAFTAR EVENT (KIRI) + EDITOR DETAIL (KANAN) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* KOLOM KIRI: Daftar Event Ringkas */}
          <aside className="rounded-2xl border border-ink/10 bg-white p-4 lg:sticky lg:top-24 lg:col-span-4">
            {/* Pencarian Event */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari event atau lokasi..."
                className="w-full rounded-xl border border-ink/15 bg-surface py-2 pr-3 pl-9 text-xs text-ink placeholder:text-muted/70 focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>

            {/* Filter Status Cepat */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "Pendaftaran Dibuka", label: "Dibuka" },
                  { id: "Segera Hadir", label: "Coming Soon" },
                  { id: "Open Tenant", label: "Tenant" },
                  { id: "Ditutup", label: "Ditutup" },
                ] as Array<{ id: "all" | UpcomingEventStatus; label: string }>
              ).map((tab) => {
                const count = statusCounts[tab.id];
                const isActive = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      isActive
                        ? "border-accent bg-accent text-surface"
                        : "border-ink/15 bg-surface text-muted hover:border-gold hover:text-ink"
                    )}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Daftar Kolom Kartu Event */}
            <div className="mt-4 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
              {filteredList.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink/15 bg-surface p-5 text-center text-xs text-muted">
                  Tidak ada event yang cocok dengan filter ini.
                </p>
              ) : (
                filteredList.map(({ ev, index }) => {
                  const isSelected = index === activeIndex;
                  return (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedId(ev.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(ev.id);
                        }
                      }}
                      className={cn(
                        "group cursor-pointer rounded-xl border p-3.5 transition-all",
                        isSelected
                          ? "border-accent bg-accent/[0.04] ring-2 ring-gold/40"
                          : "border-ink/10 bg-surface/50 hover:border-gold/70 hover:bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                            statusBadgeStyle[ev.status]
                          )}
                        >
                          {ev.status === "Segera Hadir"
                            ? "Coming Soon"
                            : ev.status}
                        </span>

                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleDuplicate(index)}
                            title="Duplikat event"
                            aria-label={`Duplikat ${ev.judul}`}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-ink/10 bg-white text-muted hover:border-gold hover:text-accent"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(index)}
                            title="Hapus event"
                            aria-label={`Hapus ${ev.judul}`}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-2 line-clamp-2 font-heading text-sm font-bold text-ink">
                        {ev.judul}
                      </h3>

                      <div className="mt-2 space-y-1 text-[11px] text-muted">
                        <p className="flex items-center gap-1.5 truncate">
                          <Calendar className="h-3 w-3 shrink-0 text-gold-dark" />
                          <span className="truncate">{ev.tanggal}</span>
                        </p>
                        <p className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-gold-dark" />
                          <span className="truncate">{ev.lokasi}</span>
                        </p>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-ink/10 pt-2 text-[10px] font-semibold">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5",
                            ev.registrasiAktif
                              ? "bg-accent/10 text-accent"
                              : "bg-sand text-muted"
                          )}
                        >
                          {ev.registrasiAktif
                            ? `${ev.paketTiket.length} Paket Tiket`
                            : "Mode Teaser / WA"}
                        </span>
                        {ev.registrasiAktif && ev.denahAktif ? (
                          <span className="rounded-md bg-gold-soft px-2 py-0.5 text-gold-dark">
                            Denah Aktif
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* KOLOM KANAN: Panel Editor Detail Event Terpilih */}
          {activeEvent ? (
            <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-7 lg:col-span-8">
              {/* Header Event Terpilih */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/10 pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                        statusBadgeStyle[activeEvent.status]
                      )}
                    >
                      {activeEvent.status === "Segera Hadir"
                        ? "Segera Hadir (Coming Soon)"
                        : activeEvent.status}
                    </span>
                    <a
                      href={`/event/${activeEvent.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                    >
                      <span>/event/{activeEvent.slug}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                  <h3 className="mt-2 font-heading text-xl font-bold text-ink">
                    {activeEvent.judul}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onMoveToPortfolio(activeIndex)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/60 bg-gold-soft/70 px-3.5 py-1.5 font-heading text-xs font-semibold text-accent transition-colors hover:bg-gold-soft"
                  >
                    <ArrowRightCircle className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Selesai → Portofolio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicate(activeIndex)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplikat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(activeIndex)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>

              {/* Pengalih Status Cepat (1-Klik Coming Soon / Dibuka / Ditutup) */}
              <div className="mt-4 rounded-xl border border-gold/35 bg-surface/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-muted uppercase">
                    Status Cepat Event:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {statusOptions.map((st) => {
                      const isCurrent = activeEvent.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            handleQuickStatusChange(activeIndex, st)
                          }
                          className={cn(
                            "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                            isCurrent
                              ? "border-accent bg-accent text-surface"
                              : "border-ink/15 bg-white text-ink hover:border-gold"
                          )}
                        >
                          {st === "Segera Hadir" ? "Coming Soon" : st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeEvent.status === "Segera Hadir" ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2.5 text-xs text-muted">
                    <span>
                      Mode <strong className="text-gold-dark">Coming Soon</strong>{" "}
                      aktif — cocok untuk teaser sebelum pendaftaran dibuka.
                    </span>
                    {activeEvent.registrasiAktif ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            registrasiAktif: false,
                          }))
                        }
                        className="cursor-pointer rounded-full border border-gold/60 bg-gold-soft px-3 py-1 text-[11px] font-bold text-accent hover:bg-gold/30"
                      >
                        Sembunyikan Form Tiket Dulu
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            registrasiAktif: true,
                            status: "Pendaftaran Dibuka",
                          }))
                        }
                        className="cursor-pointer rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-surface hover:bg-accent-dark"
                      >
                        Buka Pendaftaran Sekarang →
                      </button>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Sub-Tab Internal Editor (Info | Paket Tiket | Denah) */}
              <div className="mt-5 flex flex-wrap gap-2 border-b border-ink/10 pb-3">
                {(
                  [
                    {
                      id: "info",
                      label: "Info & Poster",
                      icon: FileText,
                    },
                    {
                      id: "tiket",
                      label: `Tiket & Registrasi (${activeEvent.paketTiket.length})`,
                      icon: Ticket,
                    },
                    {
                      id: "denah",
                      label: activeEvent.denahAktif
                        ? `Denah Posisi (${(activeEvent.denahBaris || []).length} Baris)`
                        : "Denah Posisi",
                      icon: Grid2x2,
                    },
                  ] as Array<{
                    id: EditorSubTab;
                    label: string;
                    icon: typeof FileText;
                  }>
                ).map((tab) => {
                  const Icon = tab.icon;
                  const isActive = editorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEditorTab(tab.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 font-heading text-xs font-semibold transition-colors",
                        isActive
                          ? "bg-accent text-surface"
                          : "bg-surface text-muted hover:text-ink"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* SUB-TAB 1: INFO & POSTER */}
              {editorTab === "info" ? (
                <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="space-y-4 xl:col-span-5">
                    <ImageUploadField
                      label="Poster / Banner Event"
                      value={activeEvent.posterImageUrl}
                      onChange={(url) =>
                        updateItem(activeIndex, (cur) => ({
                          ...cur,
                          posterImageUrl: url,
                        }))
                      }
                      aspectClass="aspect-[4/3]"
                    />
                    <div>
                      <label className={labelClass}>Label / Alt Poster</label>
                      <input
                        type="text"
                        value={activeEvent.posterLabel}
                        onChange={(e) =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            posterLabel: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>
                        Warna Placeholder (Jika Poster Kosong)
                      </label>
                      <select
                        value={activeEvent.tone}
                        onChange={(e) =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            tone: e.target.value as PlaceholderTone,
                          }))
                        }
                        className={inputClass}
                      >
                        {toneOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4 xl:col-span-7">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Nama Event</label>
                        <input
                          type="text"
                          value={activeEvent.judul}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              judul: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          Slug URL (/event/...)
                        </label>
                        <input
                          type="text"
                          value={activeEvent.slug}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              slug: slugify(e.target.value, cur.slug),
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Kategori Acara</label>
                        <input
                          type="text"
                          value={activeEvent.kategori}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              kategori: e.target.value,
                            }))
                          }
                          placeholder="Wellness, Yoga, Seminar, Bazar..."
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Tanggal Pelaksanaan</label>
                        <input
                          type="text"
                          value={activeEvent.tanggal}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              tanggal: e.target.value,
                            }))
                          }
                          placeholder="Mis. 31 Januari 2027 / Segera Diumumkan"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Waktu / Jam</label>
                        <input
                          type="text"
                          value={activeEvent.waktu}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              waktu: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Lokasi / Venue</label>
                        <input
                          type="text"
                          value={activeEvent.lokasi}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              lokasi: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Deskripsi Event</label>
                      <textarea
                        rows={3}
                        value={activeEvent.deskripsi}
                        onChange={(e) =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            deskripsi: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 rounded-xl border border-ink/10 bg-surface/60 p-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Teks Tombol Utama</label>
                        <input
                          type="text"
                          value={activeEvent.ctaLabel}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              ctaLabel: e.target.value,
                            }))
                          }
                          placeholder="Daftar & Pilih Paket / Waiting List WA"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          Link Tombol Khusus (Opsional)
                        </label>
                        <input
                          type="text"
                          value={activeEvent.ctaUrl || ""}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              ctaUrl: e.target.value,
                            }))
                          }
                          placeholder="Kosongkan agar otomatis ke WhatsApp"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* SUB-TAB 2: REGISTRASI & PAKET TIKET */}
              {editorTab === "tiket" ? (
                <div className="mt-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-surface/70 p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-surface">
                        <QrCode className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div>
                        <h4 className="font-heading text-sm font-bold text-ink sm:text-base">
                          Form Registrasi &amp; E-Ticket QR Code
                        </h4>
                        <p className="text-xs text-muted">
                          Aktifkan untuk membuka pemilihan paket &amp; QR Code.
                          Matikan untuk event Coming Soon / teaser.
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={activeEvent.registrasiAktif}
                        onChange={(e) =>
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            registrasiAktif: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        {activeEvent.registrasiAktif
                          ? "Registrasi QR Aktif"
                          : "Registrasi Nonaktif"}
                      </span>
                    </label>
                  </div>

                  {activeEvent.registrasiAktif ? (
                    <div className="space-y-5">
                      <div>
                        <label className={labelClass}>
                          Instruksi Pembayaran (Tampil di E-Ticket)
                        </label>
                        <textarea
                          rows={2}
                          value={activeEvent.instruksiPembayaran}
                          onChange={(e) =>
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              instruksiPembayaran: e.target.value,
                            }))
                          }
                          placeholder="Contoh: Transfer BCA 1234567890 a.n. Kalera Production lalu unggah bukti bayar."
                          className={inputClass}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-ink">
                          <Ticket className="h-4 w-4 text-accent" />
                          <span>
                            Pilihan Paket Pembelian (
                            {activeEvent.paketTiket.length} Paket)
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            const newPkg: CmsTicketPackage = {
                              id: `pkg-${Date.now()}`,
                              nama: `Paket Baru ${activeEvent.paketTiket.length + 1}`,
                              harga: 0,
                              kuota: 30,
                              posisiPerTiket: 1,
                              deskripsi: "Deskripsi singkat paket tiket.",
                              fasilitas: ["Akses penuh sesi acara"],
                            };
                            updateItem(activeIndex, (cur) => ({
                              ...cur,
                              paketTiket: [...cur.paketTiket, newPkg],
                            }));
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah Paket Tiket</span>
                        </button>
                      </div>

                      <div className="space-y-4">
                        {activeEvent.paketTiket.map((pkg, pIdx) => (
                          <div
                            key={pkg.id}
                            className="space-y-3 rounded-xl border border-ink/10 bg-surface/40 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-gold-dark">
                                  Paket #{pIdx + 1} • {formatRupiah(pkg.harga)}
                                </span>
                                {pkg.hargaCoret && pkg.hargaCoret > pkg.harga ? (
                                  <span className="inline-flex items-center gap-1.5 text-[11px]">
                                    <span className="text-muted line-through">
                                      {formatRupiah(pkg.hargaCoret)}
                                    </span>
                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                      Hemat{" "}
                                      {Math.round(
                                        ((pkg.hargaCoret - pkg.harga) /
                                          pkg.hargaCoret) *
                                          100
                                      )}
                                      %
                                    </span>
                                  </span>
                                ) : null}
                              </div>

                              <div className="flex items-center gap-3">
                                <label className="inline-flex items-center gap-1.5 text-xs text-muted">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(pkg.unggulan)}
                                    onChange={(e) =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        paketTiket: cur.paketTiket.map((p, i) =>
                                          i === pIdx
                                            ? {
                                                ...p,
                                                unggulan: e.target.checked,
                                              }
                                            : p
                                        ),
                                      }))
                                    }
                                  />
                                  <span>Rekomendasi</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.filter(
                                        (_, i) => i !== pIdx
                                      ),
                                    }))
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <div>
                                <label className={labelClass}>Nama Paket</label>
                                <input
                                  type="text"
                                  value={pkg.nama}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? { ...p, nama: e.target.value }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Harga Jual Aktif (Rp, 0 = Gratis)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  step={5000}
                                  value={pkg.harga}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? {
                                              ...p,
                                              harga: Math.max(
                                                0,
                                                Number(e.target.value) || 0
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Harga Coret / Promo (Rp, Opsional)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  step={5000}
                                  placeholder="Mis. 250000"
                                  value={pkg.hargaCoret || ""}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? {
                                              ...p,
                                              hargaCoret: Math.max(
                                                0,
                                                Number(e.target.value) || 0
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Label Promo (Opsional)
                                </label>
                                <input
                                  type="text"
                                  placeholder="Mis. Early Bird"
                                  value={pkg.labelPromo || ""}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? { ...p, labelPromo: e.target.value }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Kuota (0 = Bebas)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={pkg.kuota}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? {
                                              ...p,
                                              kuota: Math.max(
                                                0,
                                                Number(e.target.value) || 0
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Posisi / Paket
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={6}
                                  value={pkg.posisiPerTiket || 1}
                                  onChange={(e) =>
                                    updateItem(activeIndex, (cur) => ({
                                      ...cur,
                                      paketTiket: cur.paketTiket.map((p, i) =>
                                        i === pIdx
                                          ? {
                                              ...p,
                                              posisiPerTiket: Math.max(
                                                1,
                                                Math.min(
                                                  6,
                                                  Number(e.target.value) || 1
                                                )
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            <div>
                              <label className={labelClass}>
                                Deskripsi Singkat Paket
                              </label>
                              <input
                                type="text"
                                value={pkg.deskripsi}
                                onChange={(e) =>
                                  updateItem(activeIndex, (cur) => ({
                                    ...cur,
                                    paketTiket: cur.paketTiket.map((p, i) =>
                                      i === pIdx
                                        ? { ...p, deskripsi: e.target.value }
                                        : p
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label className={labelClass}>
                                Fasilitas / Benefit (1 baris = 1 poin)
                              </label>
                              <textarea
                                rows={3}
                                value={pkg.fasilitas.join("\n")}
                                onChange={(e) =>
                                  updateItem(activeIndex, (cur) => ({
                                    ...cur,
                                    paketTiket: cur.paketTiket.map((p, i) =>
                                      i === pIdx
                                        ? {
                                            ...p,
                                            fasilitas: e.target.value
                                              .split("\n")
                                              .map((line) => line.trim())
                                              .filter(Boolean),
                                          }
                                        : p
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* KODE PROMO / VOUCHER DISKON */}
                      <div className="rounded-2xl border border-gold/40 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/50 bg-gold-soft/60 text-accent">
                              <Tag className="h-4 w-4" />
                            </span>
                            <div>
                              <h5 className="font-heading text-sm font-bold text-ink">
                                Kode Promo / Voucher (
                                {(activeEvent.promoCodes || []).length})
                              </h5>
                              <p className="text-xs text-muted">
                                Buat kode diskon Early Bird / Komunitas yang
                                bisa dimasukkan peserta saat mendaftar.
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const newPromo: CmsPromoCode = {
                                id: `promo-${Date.now()}`,
                                kode: `EARLYBIRD${(activeEvent.promoCodes || []).length + 1}`,
                                tipe: "persen",
                                nilai: 10,
                                kuota: 20,
                                aktif: true,
                                keterangan: "Diskon Early Bird",
                              };
                              updateItem(activeIndex, (cur) => ({
                                ...cur,
                                promoCodes: [
                                  ...(cur.promoCodes || []),
                                  newPromo,
                                ],
                              }));
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Kode Promo</span>
                          </button>
                        </div>

                        {(activeEvent.promoCodes || []).length > 0 ? (
                          <div className="mt-4 space-y-3">
                            {(activeEvent.promoCodes || []).map(
                              (promo, prIdx) => (
                                <div
                                  key={promo.id}
                                  className="grid grid-cols-1 gap-3 rounded-xl border border-ink/10 bg-surface/60 p-3.5 sm:grid-cols-12 sm:items-end"
                                >
                                  <div className="sm:col-span-3">
                                    <label className={labelClass}>
                                      Kode Voucher
                                    </label>
                                    <input
                                      type="text"
                                      value={promo.kode}
                                      onChange={(e) =>
                                        updateItem(activeIndex, (cur) => ({
                                          ...cur,
                                          promoCodes: (
                                            cur.promoCodes || []
                                          ).map((p, i) =>
                                            i === prIdx
                                              ? {
                                                  ...p,
                                                  kode: e.target.value
                                                    .toUpperCase()
                                                    .replace(/\s+/g, ""),
                                                }
                                              : p
                                          ),
                                        }))
                                      }
                                      className={`${inputClass} font-mono uppercase`}
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={labelClass}>Tipe</label>
                                    <select
                                      value={promo.tipe}
                                      onChange={(e) =>
                                        updateItem(activeIndex, (cur) => ({
                                          ...cur,
                                          promoCodes: (
                                            cur.promoCodes || []
                                          ).map((p, i) =>
                                            i === prIdx
                                              ? {
                                                  ...p,
                                                  tipe: e.target.value as
                                                    | "persen"
                                                    | "nominal",
                                                }
                                              : p
                                          ),
                                        }))
                                      }
                                      className={inputClass}
                                    >
                                      <option value="persen">Persen (%)</option>
                                      <option value="nominal">
                                        Nominal (Rp)
                                      </option>
                                    </select>
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={labelClass}>
                                      Nilai{" "}
                                      {promo.tipe === "persen" ? "(%)" : "(Rp)"}
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={promo.nilai}
                                      onChange={(e) =>
                                        updateItem(activeIndex, (cur) => ({
                                          ...cur,
                                          promoCodes: (
                                            cur.promoCodes || []
                                          ).map((p, i) =>
                                            i === prIdx
                                              ? {
                                                  ...p,
                                                  nilai: Math.max(
                                                    0,
                                                    Number(e.target.value) || 0
                                                  ),
                                                }
                                              : p
                                          ),
                                        }))
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className={labelClass}>
                                      Kuota (0=Bebas)
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={promo.kuota}
                                      onChange={(e) =>
                                        updateItem(activeIndex, (cur) => ({
                                          ...cur,
                                          promoCodes: (
                                            cur.promoCodes || []
                                          ).map((p, i) =>
                                            i === prIdx
                                              ? {
                                                  ...p,
                                                  kuota: Math.max(
                                                    0,
                                                    Number(e.target.value) || 0
                                                  ),
                                                }
                                              : p
                                          ),
                                        }))
                                      }
                                      className={inputClass}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between gap-2 sm:col-span-3">
                                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink">
                                      <input
                                        type="checkbox"
                                        checked={promo.aktif}
                                        onChange={(e) =>
                                          updateItem(activeIndex, (cur) => ({
                                            ...cur,
                                            promoCodes: (
                                              cur.promoCodes || []
                                            ).map((p, i) =>
                                              i === prIdx
                                                ? {
                                                    ...p,
                                                    aktif: e.target.checked,
                                                  }
                                                : p
                                            ),
                                          }))
                                        }
                                        className="h-4 w-4 accent-accent"
                                      />
                                      <span>Aktif</span>
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(activeIndex, (cur) => ({
                                          ...cur,
                                          promoCodes: (
                                            cur.promoCodes || []
                                          ).filter((_, i) => i !== prIdx),
                                        }))
                                      }
                                      aria-label="Hapus promo"
                                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              )
                            )}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-ink/20 bg-surface p-8 text-center">
                      <p className="font-heading text-sm font-bold text-ink">
                        Form Registrasi Tiket Sedang Dinonaktifkan
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Cocok untuk event <strong>Coming Soon</strong> atau
                        teaser. Pengunjung akan melihat detail acara dan tombol
                        hubungi WhatsApp. Aktifkan centang di atas kapan pun
                        siap membuka penjualan tiket.
                      </p>
                    </div>
                  )}
                </div>
              ) : null}

              {/* SUB-TAB 3: DENAH POSISI FLEKSIBEL (3 MODE + GENERATOR + KUNCI POSISI) */}
              {editorTab === "denah" ? (
                <div className="mt-6 space-y-5">
                  {!activeEvent.registrasiAktif ? (
                    <div className="rounded-xl border border-dashed border-ink/20 bg-surface p-8 text-center">
                      <p className="font-heading text-sm font-bold text-ink">
                        Aktifkan Registrasi Tiket Terlebih Dahulu
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Pengaturan kode tempat (matras / kursi / booth / meja)
                        digunakan saat form registrasi tiket aktif.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          updateItem(activeIndex, (cur) => ({
                            ...cur,
                            registrasiAktif: true,
                            denahAktif: true,
                            denahMode: "pilih_sendiri",
                          }));
                        }}
                        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                      >
                        <Grid2x2 className="h-3.5 w-3.5" />
                        <span>Aktifkan Registrasi &amp; Denah Sekarang</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {/* 1. PILIH 3 MODE PENOMORAN TEMPAT */}
                      <div className="rounded-2xl border border-gold/40 bg-white p-5">
                        <h5 className="font-heading text-sm font-bold text-ink">
                          Mode Kode Tempat / Posisi untuk Event Ini
                        </h5>
                        <p className="mt-0.5 text-xs text-muted">
                          Setiap event dapat menggunakan mode berbeda sesuai
                          kebutuhan acara.
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {(
                            [
                              {
                                id: "tanpa_denah",
                                title: "Tanpa Kode Tempat",
                                desc: "Bebas duduk / open area (Fun Run, Bazar, Webinar).",
                              },
                              {
                                id: "pilih_sendiri",
                                title: "Peserta Pilih Sendiri",
                                desc: "Peta visual interaktif (Yoga, Kursi VIP, Booth).",
                              },
                              {
                                id: "otomatis_sistem",
                                title: "Otomatis oleh Sistem",
                                desc: "Nomor urut dibagi otomatis di E-Ticket (Seminar besar).",
                              },
                            ] as Array<{
                              id: SeatSelectionMode;
                              title: string;
                              desc: string;
                            }>
                          ).map((modeOpt) => {
                            const isSelected = activeSeatMode === modeOpt.id;
                            return (
                              <button
                                key={modeOpt.id}
                                type="button"
                                onClick={() =>
                                  updateItem(activeIndex, (cur) => ({
                                    ...cur,
                                    denahMode: modeOpt.id,
                                    denahAktif: modeOpt.id !== "tanpa_denah",
                                  }))
                                }
                                className={cn(
                                  "cursor-pointer rounded-xl border p-3.5 text-left transition-all",
                                  isSelected
                                    ? "border-accent bg-accent/[0.05] ring-2 ring-gold/45"
                                    : "border-ink/15 bg-surface/50 hover:border-gold"
                                )}
                              >
                                <p className="font-heading text-xs font-bold text-ink">
                                  {modeOpt.title}
                                </p>
                                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                                  {modeOpt.desc}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeSeatMode !== "tanpa_denah" ? (
                        <div className="space-y-5 rounded-2xl border border-ink/10 bg-surface/40 p-5">
                          {/* 2. GENERATOR DENAH CEPAT (PRESET 1-KLIK + CUSTOM) */}
                          <div className="rounded-xl border border-gold/40 bg-white p-4">
                            <div className="flex items-center gap-2">
                              <Wand2 className="h-4 w-4 text-accent" />
                              <span className="font-heading text-xs font-bold tracking-wide text-ink uppercase">
                                Generator Denah Cepat (1-Klik)
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => applySeatPreset("yoga")}
                                className="cursor-pointer rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold hover:text-accent"
                              >
                                Preset Yoga (4×8 Matras)
                              </button>
                              <button
                                type="button"
                                onClick={() => applySeatPreset("seminar")}
                                className="cursor-pointer rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold hover:text-accent"
                              >
                                Preset Seminar (VIP + 5×12 Kursi)
                              </button>
                              <button
                                type="button"
                                onClick={() => applySeatPreset("bazar")}
                                className="cursor-pointer rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold hover:text-accent"
                              >
                                Preset Bazar (22 Booth)
                              </button>
                              <button
                                type="button"
                                onClick={() => applySeatPreset("gala")}
                                className="cursor-pointer rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold hover:text-accent"
                              >
                                Preset Gala (18 Meja)
                              </button>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-ink/10 pt-3.5 sm:grid-cols-5 sm:items-end">
                              <div>
                                <label className={labelClass}>Jml Baris</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={genRows}
                                  onChange={(e) =>
                                    setGenRows(Number(e.target.value) || 1)
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Tempat/Baris
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={30}
                                  value={genCols}
                                  onChange={(e) =>
                                    setGenCols(Number(e.target.value) || 1)
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Satuan</label>
                                <input
                                  type="text"
                                  value={genUnit}
                                  onChange={(e) => setGenUnit(e.target.value)}
                                  placeholder="Kursi/Booth"
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>
                                  Awalan (Ops.)
                                </label>
                                <input
                                  type="text"
                                  maxLength={4}
                                  value={genPrefix}
                                  onChange={(e) => setGenPrefix(e.target.value)}
                                  placeholder="Mis. B-"
                                  className={inputClass}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => applySeatPreset("custom")}
                                className="col-span-2 inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-3 font-heading text-xs font-semibold text-surface hover:bg-accent-dark sm:col-span-1"
                              >
                                <Wand2 className="h-3.5 w-3.5" />
                                <span>Buat</span>
                              </button>
                            </div>
                          </div>

                          {/* 3. LABEL & DAFTAR BARIS */}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className={labelClass}>
                                Label Area Depan
                              </label>
                              <input
                                type="text"
                                value={
                                  activeEvent.denahLabelDepan ||
                                  "Area Instruktur & Panggung"
                                }
                                onChange={(e) =>
                                  updateItem(activeIndex, (cur) => ({
                                    ...cur,
                                    denahLabelDepan: e.target.value,
                                  }))
                                }
                                placeholder="Contoh: Area Instruktur & Panggung"
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>
                                Nama Satuan Posisi
                              </label>
                              <input
                                type="text"
                                value={activeEvent.denahLabelUnit || "Matras"}
                                onChange={(e) =>
                                  updateItem(activeIndex, (cur) => ({
                                    ...cur,
                                    denahLabelUnit: e.target.value,
                                  }))
                                }
                                placeholder="Contoh: Matras, Kursi, Booth, atau Meja"
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-xs font-bold tracking-wide text-ink uppercase">
                              Susunan Baris &amp; Zona Paket (
                              {(activeEvent.denahBaris || []).length} Baris)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const rows = activeEvent.denahBaris || [];
                                const nextChar = String.fromCharCode(
                                  65 + (rows.length % 26)
                                );
                                const newRow: CmsSeatRow = {
                                  id: `row-${Date.now()}`,
                                  label: nextChar,
                                  jumlahKursi: 8,
                                  packageId: "all",
                                  zonaLabel: `Baris ${nextChar}`,
                                };
                                updateItem(activeIndex, (cur) => ({
                                  ...cur,
                                  denahBaris: [
                                    ...(cur.denahBaris || []),
                                    newRow,
                                  ],
                                }));
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-semibold text-ink hover:border-gold"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah Baris</span>
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {(activeEvent.denahBaris || []).map((row, rIdx) => (
                              <div
                                key={row.id}
                                className="grid grid-cols-1 gap-2.5 rounded-xl border border-ink/10 bg-white p-3 sm:grid-cols-12 sm:items-end"
                              >
                                <div className="sm:col-span-2">
                                  <label className={labelClass}>Baris</label>
                                  <input
                                    type="text"
                                    maxLength={6}
                                    value={row.label}
                                    onChange={(e) =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahBaris: (cur.denahBaris || []).map(
                                          (r, i) =>
                                            i === rIdx
                                              ? {
                                                  ...r,
                                                  label:
                                                    e.target.value.toUpperCase(),
                                                }
                                              : r
                                        ),
                                      }))
                                    }
                                    className={inputClass}
                                  />
                                </div>

                                <div className="sm:col-span-2">
                                  <label className={labelClass}>Jumlah</label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    value={row.jumlahKursi}
                                    onChange={(e) =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahBaris: (cur.denahBaris || []).map(
                                          (r, i) =>
                                            i === rIdx
                                              ? {
                                                  ...r,
                                                  jumlahKursi: Math.max(
                                                    1,
                                                    Math.min(
                                                      30,
                                                      Number(e.target.value) ||
                                                        1
                                                    )
                                                  ),
                                                }
                                              : r
                                        ),
                                      }))
                                    }
                                    className={inputClass}
                                  />
                                </div>

                                <div className="sm:col-span-4">
                                  <label className={labelClass}>
                                    Khusus Paket
                                  </label>
                                  <select
                                    value={row.packageId}
                                    onChange={(e) =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahBaris: (cur.denahBaris || []).map(
                                          (r, i) =>
                                            i === rIdx
                                              ? {
                                                  ...r,
                                                  packageId: e.target.value,
                                                }
                                              : r
                                        ),
                                      }))
                                    }
                                    className={inputClass}
                                  >
                                    <option value="all">Semua Paket</option>
                                    {activeEvent.paketTiket.map((pkg) => (
                                      <option key={pkg.id} value={pkg.id}>
                                        {pkg.nama}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="sm:col-span-3">
                                  <label className={labelClass}>
                                    Label Zona
                                  </label>
                                  <input
                                    type="text"
                                    value={row.zonaLabel || ""}
                                    onChange={(e) =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahBaris: (cur.denahBaris || []).map(
                                          (r, i) =>
                                            i === rIdx
                                              ? {
                                                  ...r,
                                                  zonaLabel: e.target.value,
                                                }
                                              : r
                                        ),
                                      }))
                                    }
                                    placeholder="Zona Depan"
                                    className={inputClass}
                                  />
                                </div>

                                <div className="flex justify-end sm:col-span-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahBaris: (
                                          cur.denahBaris || []
                                        ).filter((_, i) => i !== rIdx),
                                      }))
                                    }
                                    aria-label="Hapus baris denah"
                                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-ink/15 bg-surface text-muted hover:border-red-500 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* 4. PRATINJAU INTERAKTIF & KUNCI POSISI (RESERVED / LORONG) */}
                          {(activeEvent.denahBaris || []).length > 0 ? (
                            <div className="rounded-xl border border-ink/10 bg-white p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="inline-flex items-center gap-1.5 font-heading text-xs font-bold text-ink uppercase">
                                    <Lock className="h-3.5 w-3.5 text-gold-dark" />
                                    <span>
                                      Pratinjau &amp; Kunci Nomor Khusus (
                                      {(activeEvent.denahTerkunci || []).length}{" "}
                                      Terkunci)
                                    </span>
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-muted">
                                    Klik nomor tempat di bawah untuk mengunci
                                    (mis. kursi VIP sponsor / panitia / lorong)
                                    agar tidak bisa dipilih peserta.
                                  </p>
                                </div>
                                {(activeEvent.denahTerkunci || []).length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItem(activeIndex, (cur) => ({
                                        ...cur,
                                        denahTerkunci: [],
                                      }))
                                    }
                                    className="cursor-pointer text-[11px] font-semibold text-red-600 hover:underline"
                                  >
                                    Buka Semua Kunci
                                  </button>
                                ) : null}
                              </div>

                              <div className="mt-3.5 space-y-2.5 overflow-x-auto pb-1">
                                {(activeEvent.denahBaris || []).map((row) => {
                                  const lockedSet = new Set(
                                    activeEvent.denahTerkunci || []
                                  );
                                  const cols = Array.from(
                                    {
                                      length: Math.max(
                                        1,
                                        Math.min(30, row.jumlahKursi)
                                      ),
                                    },
                                    (_, i) => i + 1
                                  );
                                  return (
                                    <div
                                      key={row.id}
                                      className="flex items-center gap-2"
                                    >
                                      <span className="w-10 shrink-0 rounded-md bg-surface px-1.5 py-1 text-center font-mono text-[11px] font-bold text-ink">
                                        {row.label}
                                      </span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {cols.map((col) => {
                                          const code = `${row.label.toUpperCase()}${col}`;
                                          const isLocked = lockedSet.has(code);
                                          return (
                                            <button
                                              key={code}
                                              type="button"
                                              onClick={() =>
                                                toggleLockedPosition(code)
                                              }
                                              title={
                                                isLocked
                                                  ? `${code} terkunci — klik untuk buka`
                                                  : `${code} tersedia — klik untuk kunci`
                                              }
                                              className={cn(
                                                "inline-flex h-8 min-w-[2.5rem] cursor-pointer items-center justify-center rounded-lg border px-1.5 font-mono text-[10px] font-bold transition-colors",
                                                isLocked
                                                  ? "border-amber-400 bg-amber-100 text-amber-900"
                                                  : "border-accent/30 bg-surface text-ink hover:border-gold"
                                              )}
                                            >
                                              {isLocked ? `🔒${code}` : code}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
