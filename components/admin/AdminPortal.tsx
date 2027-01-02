"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  Grid2x2,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutList,
  Link2,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Save,
  ScanLine,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import type { PlaceholderTone } from "@/components/ui/Placeholder";
import type { EventCategory } from "@/data/events";
import type { AdminRole } from "@/lib/admin-auth";
import type {
  CmsData,
  CmsEventGalleryItem,
  CmsEventItem,
  EventRegistration,
  HomeSectionConfig,
} from "@/lib/cms-types";
import { cn, normalizeExternalUrl } from "@/lib/utils";
import { AdminLogin } from "./AdminLogin";
import { CatalogTab } from "./CatalogTab";
import { ImageUploadField } from "./ImageUploadField";
import { LayoutTab } from "./LayoutTab";
import { PaymentHistoryTab } from "./PaymentHistoryTab";
import { PaymentVerificationTab } from "./PaymentVerificationTab";
import { RegistrationsTab } from "./RegistrationsTab";
import { ScannerDeskTab } from "./ScannerDeskTab";
import { SeatMonitorTab } from "./SeatMonitorTab";
import { UpcomingEventsTab } from "./UpcomingEventsTab";
import { VideoUploadField } from "./VideoUploadField";

type AdminPageId =
  | "dashboard"
  | "identitas"
  | "layout"
  | "beranda"
  | "katalog"
  | "layanan"
  | "upcoming"
  | "portofolio"
  | "peserta"
  | "verifikasi"
  | "riwayat_bayar"
  | "monitor_denah"
  | "scanner"
  | "backup";

type GroupId = "tampilan" | "konten" | "event" | "peserta";

interface AdminPortalProps {
  initialAuthenticated: boolean;
  initialRole: AdminRole;
  usingDefaultPassword: boolean;
  supabaseEnabled: boolean;
  initialData: CmsData;
  defaultHomeLayout: HomeSectionConfig[];
}

const categoryOptions: EventCategory[] = [
  "Corporate Gathering",
  "Seminar",
  "Festival/Bazar",
];

const toneOptions: { value: PlaceholderTone; label: string }[] = [
  { value: "accent", label: "Hijau Emerald Lembut" },
  { value: "ink", label: "Emerald Gelap & Emas" },
  { value: "sand", label: "Off-White & Emas" },
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/30";
const labelClass =
  "block text-xs font-semibold tracking-wide text-ink uppercase";

export function AdminPortal({
  initialAuthenticated,
  initialRole,
  usingDefaultPassword,
  supabaseEnabled,
  initialData,
  defaultHomeLayout,
}: AdminPortalProps) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [role, setRole] = useState<AdminRole>(initialRole);
  const [data, setData] = useState<CmsData>(initialData);
  const [activePage, setActivePage] = useState<AdminPageId>(
    initialRole === "scanner" ? "scanner" : "dashboard"
  );
  const [openGroups, setOpenGroups] = useState<Record<GroupId, boolean>>({
    tampilan: true,
    konten: true,
    event: true,
    peserta: true,
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // State data pendaftar (dibagikan ke Dashboard, Data Peserta, Verifikasi, dan Scanner)
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);

  const [selectedEventIndex, setSelectedEventIndex] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const loadRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    try {
      const response = await fetch("/api/registrations", { cache: "no-store" });
      if (!response.ok) return;
      const result = (await response.json()) as {
        registrations?: EventRegistration[];
      };
      setRegistrations(result.registrations ?? []);
    } finally {
      setLoadingRegs(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadRegistrations();
    }
  }, [authenticated, loadRegistrations]);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  };

  const updateData = (updater: (prev: CmsData) => CmsData) => {
    setData((prev) => updater(prev));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setToast(null);
    try {
      const response = await fetch("/api/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = (await response.json()) as {
        success?: boolean;
        data?: CmsData;
        error?: string;
      };
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.error || "Gagal menyimpan perubahan.");
      }
      setData(result.data);
      setDirty(false);
      router.refresh();
      showToast(
        "success",
        "Semua perubahan berhasil disimpan dan langsung aktif di website."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal menyimpan data."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `backup-kalera-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as CmsData;
      if (!parsed?.site?.namaPerusahaan || !Array.isArray(parsed.events)) {
        throw new Error("Format file backup JSON tidak sesuai.");
      }
      setData({
        ...parsed,
        homeLayout: Array.isArray(parsed.homeLayout)
          ? parsed.homeLayout
          : defaultHomeLayout,
        catalogCategories: Array.isArray(parsed.catalogCategories)
          ? parsed.catalogCategories
          : data.catalogCategories,
        catalog: Array.isArray(parsed.catalog) ? parsed.catalog : data.catalog,
        upcomingEvents: Array.isArray(parsed.upcomingEvents)
          ? parsed.upcomingEvents
          : [],
      });
      setSelectedEventIndex(0);
      setDirty(true);
      showToast(
        "success",
        "Backup JSON dimuat. Klik 'Simpan Perubahan' untuk menerapkannya."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal membaca file JSON."
      );
    } finally {
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const handleAddPortfolioEvent = () => {
    const nextNumber = data.events.length + 1;
    const newEvent: CmsEventItem = {
      slug: `event-${nextNumber}`,
      judul: `Event ${nextNumber} – Judul Acara`,
      kategori: "Corporate Gathering",
      klien: "Nama Klien / Penyelenggara",
      lokasi: "Madiun / Surabaya",
      tanggal: String(new Date().getFullYear()),
      skala: "Acara Perusahaan",
      tone: "accent",
      coverLabel: `Foto Utama — Event ${nextNumber}`,
      coverImageUrl: "",
      deskripsiSingkat: "Tulis ringkasan singkat acara di sini.",
      deskripsi:
        "Jelaskan latar belakang acara, konsep yang dijalankan, dan hasil eksekusi di lapangan.",
      peran: [
        "Perencanaan konsep dan rundown acara",
        "Koordinasi teknis dan tim lapangan",
      ],
      galeri: [
        {
          id: `ev-${Date.now()}-1`,
          label: `Foto Galeri 1 — Event ${nextNumber}`,
          keterangan: "Keterangan singkat momen foto.",
          tone: "sand",
          imageUrl: "",
        },
      ],
    };
    updateData((prev) => ({ ...prev, events: [...prev.events, newEvent] }));
    setSelectedEventIndex(data.events.length);
  };

  const handleDeletePortfolioEvent = (indexToDelete: number) => {
    const target = data.events[indexToDelete];
    if (!target) return;
    if (!window.confirm(`Hapus "${target.judul}" dari portofolio?`)) return;
    updateData((prev) => ({
      ...prev,
      events: prev.events.filter((_, i) => i !== indexToDelete),
    }));
    setSelectedEventIndex(Math.max(0, indexToDelete - 1));
  };

  const handleMoveUpcomingToPortfolio = (upcomingIndex: number) => {
    const source = data.upcomingEvents[upcomingIndex];
    if (!source) return;
    if (
      !window.confirm(
        `Pindahkan "${source.judul}" dari Event Mendatang ke Portofolio (Selesai)?`
      )
    ) {
      return;
    }

    const mappedCategory: EventCategory =
      source.kategori === "Seminar"
        ? "Seminar"
        : source.kategori === "Corporate Gathering"
          ? "Corporate Gathering"
          : "Festival/Bazar";

    const slugBase =
      source.judul
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `event-${Date.now()}`;

    const converted: CmsEventItem = {
      slug: slugBase,
      judul: source.judul,
      kategori: mappedCategory,
      klien: data.site.namaPerusahaan,
      lokasi: source.lokasi,
      tanggal: source.tanggal,
      skala: source.kategori,
      tone: source.tone,
      coverLabel: source.posterLabel || `Foto Utama — ${source.judul}`,
      coverImageUrl: source.posterImageUrl || "",
      deskripsiSingkat: source.deskripsi,
      deskripsi: source.deskripsi,
      peran: [
        "Perencanaan konsep, jadwal, dan operasional acara",
        "Produksi lapangan dan koordinasi teknis",
      ],
      galeri: [
        {
          id: `gal-${Date.now()}-1`,
          label: `Dokumentasi — ${source.judul}`,
          keterangan: "Unggah foto dokumentasi pelaksanaan acara.",
          tone: "sand",
          imageUrl: "",
        },
      ],
    };

    const nextIdx = data.events.length;
    updateData((prev) => ({
      ...prev,
      upcomingEvents: prev.upcomingEvents.filter((_, i) => i !== upcomingIndex),
      events: [...prev.events, converted],
    }));
    setSelectedEventIndex(nextIdx);
    setActivePage("portofolio");
    showToast(
      "success",
      `"${source.judul}" dipindahkan ke Portofolio. Tambahkan foto dokumentasi lalu klik Simpan Perubahan.`
    );
  };

  const updateCurrentEvent = (updater: (ev: CmsEventItem) => CmsEventItem) => {
    updateData((prev) => ({
      ...prev,
      events: prev.events.map((ev, idx) =>
        idx === selectedEventIndex ? updater(ev) : ev
      ),
    }));
  };

  const regStats = useMemo(() => {
    const active = registrations.filter((r) => r.paymentStatus !== "dibatalkan");
    return {
      total: active.length,
      pendingVerify: registrations.filter(
        (r) => r.paymentStatus === "menunggu_verifikasi"
      ).length,
      unpaid: registrations.filter((r) => r.paymentStatus === "menunggu_bayar")
        .length,
      paid: registrations.filter((r) => r.paymentStatus === "lunas").length,
      checkedIn: registrations.filter((r) => r.checkedIn).length,
    };
  }, [registrations]);

  if (!authenticated) {
    return (
      <AdminLogin
        companyName={data.site.namaPerusahaan}
        usingDefaultPassword={usingDefaultPassword}
        onSuccess={(loggedRole) => {
          setRole(loggedRole);
          setActivePage(loggedRole === "scanner" ? "scanner" : "dashboard");
          setAuthenticated(true);
        }}
      />
    );
  }

  const isScannerOnly = role === "scanner";
  const currentEvent = data.events[selectedEventIndex] ?? data.events[0];

  const allMenuGroups: Array<{
    id: GroupId;
    title: string;
    items: Array<{
      id: AdminPageId;
      label: string;
      icon: typeof Building2;
      badge?: number;
    }>;
  }> = [
    {
      id: "tampilan",
      title: "Tampilan & Landing Page",
      items: [
        { id: "identitas", label: "Identitas & Logo", icon: Building2 },
        { id: "layout", label: "Layout Beranda", icon: LayoutList },
        { id: "beranda", label: "Hero & Tentang Kami", icon: ImageIcon },
      ],
    },
    {
      id: "konten",
      title: "Konten & Penawaran",
      items: [
        { id: "katalog", label: "Katalog Paket", icon: BookOpen },
        { id: "layanan", label: "Layanan & Testimoni", icon: Layers },
      ],
    },
    {
      id: "event",
      title: "Event & Portofolio",
      items: [
        { id: "upcoming", label: "Event Mendatang & Tiket", icon: CalendarClock },
        { id: "portofolio", label: "Portofolio (Selesai)", icon: Briefcase },
      ],
    },
    {
      id: "peserta",
      title: "Peserta & Hari H",
      items: [
        {
          id: "peserta",
          label: "Data Peserta",
          icon: Users,
          badge: regStats.total > 0 ? regStats.total : undefined,
        },
        {
          id: "verifikasi",
          label: "Verifikasi Pembayaran",
          icon: Receipt,
          badge: regStats.pendingVerify > 0 ? regStats.pendingVerify : undefined,
        },
        {
          id: "riwayat_bayar",
          label: "Riwayat Pembayaran",
          icon: History,
        },
        { id: "monitor_denah", label: "Monitor Denah", icon: Grid2x2 },
        { id: "scanner", label: "Absensi Scanner QR", icon: ScanLine },
      ],
    },
  ];

  const menuGroups = isScannerOnly
    ? [
        {
          id: "peserta" as GroupId,
          title: "Operasional Hari H",
          items: [
            { id: "scanner" as AdminPageId, label: "Absensi Scanner QR", icon: ScanLine },
            { id: "monitor_denah" as AdminPageId, label: "Monitor Denah", icon: Grid2x2 },
          ],
        },
      ]
    : allMenuGroups;

  const selectPage = (id: AdminPageId) => {
    setActivePage(id);
    setMobileSidebarOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand Sidebar Header */}
      <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          {data.site.logoUrl ? (
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-surface">
              <Image
                src={data.site.logoUrl}
                alt={data.site.namaPerusahaan}
                fill
                sizes="36px"
                className="object-contain p-0.5"
              />
            </span>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-xs font-bold text-surface ring-1 ring-gold/60">
              {(data.site.namaSingkat || data.site.namaPerusahaan)
                .trim()
                .slice(0, 2)
                .toUpperCase() || "KA"}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-bold text-ink">
              {data.site.namaPerusahaan}
            </p>
            <p className="text-[11px] text-muted">
              {isScannerOnly ? "Mode Kru Scanner Hari H" : "Admin Workspace"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Tutup sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink/15 text-ink lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Menu Navigasi */}
      <nav
        aria-label="Sidebar panel admin"
        className="flex-1 space-y-4 overflow-y-auto px-3 py-4"
      >
        {/* Item Dashboard Utama (Hanya Owner) */}
        {!isScannerOnly ? (
          <button
            type="button"
            onClick={() => selectPage("dashboard")}
            className={cn(
              "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-heading text-sm font-semibold transition-colors",
              activePage === "dashboard"
                ? "bg-accent text-surface"
                : "text-ink hover:bg-surface"
            )}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>Dashboard</span>
          </button>
        ) : null}

        {/* Grup Menu & Sub-Menu */}
        {menuGroups.map((group) => {
          const isOpen = openGroups[group.id];
          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((prev) => ({
                    ...prev,
                    [group.id]: !prev[group.id],
                  }))
                }
                className="flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase hover:text-ink"
              >
                <span>{group.title}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    !isOpen && "-rotate-90"
                  )}
                />
              </button>

              {isOpen ? (
                <div className="space-y-0.5 pl-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectPage(item.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors sm:text-[13px]",
                          isActive
                            ? "bg-accent text-surface"
                            : "text-ink/85 hover:bg-surface hover:text-ink"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                          <span>{item.label}</span>
                        </span>

                        {item.badge !== undefined ? (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold",
                              isActive
                                ? "bg-gold text-ink"
                                : item.id === "verifikasi"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-surface text-muted"
                            )}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Backup Data (Hanya Owner) */}
        {!isScannerOnly ? (
          <div className="border-t border-ink/10 pt-3">
            <button
              type="button"
              onClick={() => selectPage("backup")}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors sm:text-[13px]",
                activePage === "backup"
                  ? "bg-accent text-surface"
                  : "text-muted hover:bg-surface hover:text-ink"
              )}
            >
              <Database className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>Backup &amp; Restore</span>
            </button>
          </div>
        ) : null}
      </nav>

      {/* Footer Sidebar */}
      <div className="border-t border-ink/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-ink/15 bg-surface px-3 py-2 text-xs font-semibold text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar Admin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Sidebar Desktop Tetap */}
      <aside className="hidden w-68 shrink-0 border-r border-ink/10 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Sidebar Drawer Mobile */}
      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 h-full w-72 bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Kolom Kanan: Top Bar + Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/95 backdrop-blur-md">
          <div aria-hidden="true" className="gold-hairline h-[2px] w-full" />
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Buka menu sidebar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ink/15 bg-surface text-ink lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div>
                <p className="font-heading text-sm font-bold text-ink sm:text-base">
                  Panel Kelola Konten &amp; Operasional
                </p>
                <p className="text-xs text-muted">
                  {dirty ? (
                    <span className="font-semibold text-gold-dark">
                      Ada perubahan konten yang belum disimpan
                    </span>
                  ) : (
                    <span>Semua pengaturan konten tersimpan</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-2 font-heading text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                <span>Lihat Website</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </a>

              {!isScannerOnly ? (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/50 bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark disabled:opacity-60 sm:px-5"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft/70 px-3.5 py-1.5 text-xs font-bold text-accent">
                  <ScanLine className="h-3.5 w-3.5" />
                  <span>Akses Kru Scanner</span>
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Notifikasi Toast */}
        {toast ? (
          <div className="px-4 pt-5 sm:px-6 lg:px-8">
            <div
              role="status"
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium",
                toast.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-900"
              )}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{toast.message}</span>
            </div>
          </div>
        ) : null}

        {/* Area Konten Aktif */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 sm:px-6 lg:px-8">
          {/* DASHBOARD OVERVIEW */}
          {activePage === "dashboard" ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-gold/40 bg-gradient-to-br from-[#065F46] via-[#054E3A] to-[#043729] p-6 text-surface sm:p-8">
                <p className="text-xs font-bold tracking-[0.16em] text-gold uppercase">
                  Selamat Datang
                </p>
                <h1 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                  Pusat Kendali {data.site.namaPerusahaan}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-surface/80">
                  Atur tampilan landing page, kelola paket katalog &amp; event
                  mendatang, verifikasi bukti transfer peserta, dan jalankan
                  absensi alat QR Scanner dari satu tempat.
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectPage("scanner")}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-4 py-2.5 font-heading text-xs font-bold text-ink hover:bg-[#D5B26E]"
                  >
                    <ScanLine className="h-4 w-4" />
                    <span>Buka Absensi Scanner QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPage("verifikasi")}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/50 bg-white/10 px-4 py-2.5 font-heading text-xs font-semibold text-surface hover:bg-white/20"
                  >
                    <Receipt className="h-4 w-4 text-gold" />
                    <span>
                      Verifikasi Pembayaran ({regStats.pendingVerify})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPage("layout")}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-surface/25 px-4 py-2.5 font-heading text-xs font-semibold text-surface hover:bg-white/10"
                  >
                    <LayoutList className="h-4 w-4" />
                    <span>Atur Layout Beranda</span>
                  </button>
                </div>
              </section>

              {/* Ringkasan Statistik */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-ink/10 bg-white p-5">
                  <p className="text-xs font-semibold text-muted uppercase">
                    Total Pendaftar
                  </p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink">
                    {regStats.total}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {regStats.paid} Lunas • {regStats.unpaid} Belum Bayar
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => selectPage("verifikasi")}
                  className="cursor-pointer rounded-2xl border border-gold/45 bg-gold-soft/45 p-5 text-left transition-colors hover:border-gold"
                >
                  <p className="text-xs font-semibold text-gold-dark uppercase">
                    Perlu Verifikasi Bukti
                  </p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-accent">
                    {regStats.pendingVerify}
                  </p>
                  <p className="mt-1 text-xs font-medium text-accent">
                    Klik untuk tinjau struk →
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => selectPage("scanner")}
                  className="cursor-pointer rounded-2xl border border-ink/10 bg-white p-5 text-left transition-colors hover:border-gold"
                >
                  <p className="text-xs font-semibold text-muted uppercase">
                    Peserta Sudah Hadir
                  </p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-emerald-700">
                    {regStats.checkedIn}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Buka meja scan QR →
                  </p>
                </button>

                <div className="rounded-2xl border border-ink/10 bg-white p-5">
                  <p className="text-xs font-semibold text-muted uppercase">
                    Konten Aktif
                  </p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink">
                    {data.upcomingEvents.length}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Event Mendatang • {data.catalog.length} Katalog
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* IDENTITAS & LOGO */}
          {activePage === "identitas" ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Logo &amp; Identitas Brand
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Perubahan nama brand dan logo akan otomatis tampil di Navbar,
                  Footer, judul tab browser, dan seluruh halaman website.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <ImageUploadField
                      label="Logo Brand"
                      value={data.site.logoUrl}
                      onChange={(url) =>
                        updateData((prev) => ({
                          ...prev,
                          site: { ...prev.site, logoUrl: url },
                        }))
                      }
                      aspectClass="aspect-square max-w-[220px]"
                      objectFit="contain"
                      helperText="Format PNG transparan atau SVG rasio 1:1. Jika kosong, tampil monogram inisial otomatis."
                    />
                  </div>

                  <div className="space-y-4 md:col-span-7">
                    <div>
                      <label className={labelClass} htmlFor="site-nama">
                        Nama Brand / Usaha
                      </label>
                      <input
                        id="site-nama"
                        type="text"
                        value={data.site.namaPerusahaan}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              namaPerusahaan: e.target.value,
                            },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass} htmlFor="site-singkat">
                          Nama Singkat
                        </label>
                        <input
                          id="site-singkat"
                          type="text"
                          value={data.site.namaSingkat}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              site: {
                                ...prev.site,
                                namaSingkat: e.target.value,
                              },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass} htmlFor="site-tagline">
                          Tagline
                        </label>
                        <input
                          id="site-tagline"
                          type="text"
                          value={data.site.tagline}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              site: { ...prev.site, tagline: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="site-deskripsi">
                        Deskripsi Singkat (SEO &amp; Footer)
                      </label>
                      <textarea
                        id="site-deskripsi"
                        rows={3}
                        value={data.site.deskripsi}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: { ...prev.site, deskripsi: e.target.value },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Kontak &amp; WhatsApp
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="wa-num">
                      Nomor WhatsApp (Format 628...)
                    </label>
                    <input
                      id="wa-num"
                      type="text"
                      value={data.site.kontak.whatsappNumber}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              whatsappNumber: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="wa-display">
                      Tampilan Nomor WhatsApp
                    </label>
                    <input
                      id="wa-display"
                      type="text"
                      value={data.site.kontak.whatsappDisplay}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              whatsappDisplay: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="site-email">
                      Email Resmi
                    </label>
                    <input
                      id="site-email"
                      type="email"
                      value={data.site.kontak.email}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              email: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="site-hours">
                      Jam Operasional
                    </label>
                    <input
                      id="site-hours"
                      type="text"
                      value={data.site.kontak.jamOperasional}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              jamOperasional: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="site-alamat">
                      Alamat / Wilayah Layanan
                    </label>
                    <input
                      id="site-alamat"
                      type="text"
                      value={data.site.kontak.alamat}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              alamat: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="wa-msg">
                      Pesan Otomatis Tombol WhatsApp
                    </label>
                    <input
                      id="wa-msg"
                      type="text"
                      value={data.site.kontak.whatsappDefaultMessage}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            kontak: {
                              ...prev.site.kontak,
                              whatsappDefaultMessage: e.target.value,
                            },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* Tautan & Sosial Media (Tambah / Edit / Hapus Link) */}
              <section className="rounded-2xl border border-gold/40 bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="inline-flex items-center gap-2 font-heading text-xl font-bold text-ink">
                      <Link2 className="h-5 w-5 text-accent" />
                      <span>
                        Tautan &amp; Sosial Media ({data.site.sosialMedia.length})
                      </span>
                    </h2>
                    <p className="mt-1 text-xs text-muted sm:text-sm">
                      Tambahkan atau hapus link yang terhubung (Instagram,
                      TikTok, LinkedIn, Linktree, Google Maps, Proposal, dll.).
                      Link akan tampil langsung di Footer &amp; halaman Kontak
                      dan otomatis mengarah ke alamat tujuan saat diklik.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        site: {
                          ...prev.site,
                          sosialMedia: [
                            ...prev.site.sosialMedia,
                            { label: "Instagram", href: "https://" },
                          ],
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Tambah Link</span>
                  </button>
                </div>

                {data.site.sosialMedia.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-ink/20 bg-surface p-6 text-center text-xs text-muted">
                    Belum ada link sosial media atau tautan eksternal. Klik{" "}
                    <strong className="text-ink">&ldquo;Tambah Link&rdquo;</strong>{" "}
                    untuk menambahkan.
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {data.site.sosialMedia.map((linkItem, idx) => {
                      const normalizedHref = normalizeExternalUrl(linkItem.href);
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 gap-3 rounded-xl border border-ink/10 bg-surface/60 p-4 sm:grid-cols-12 sm:items-end"
                        >
                          <div className="sm:col-span-4">
                            <label className={labelClass}>Label Tautan</label>
                            <input
                              type="text"
                              value={linkItem.label}
                              placeholder="Mis. Instagram / TikTok / Maps"
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  site: {
                                    ...prev.site,
                                    sosialMedia: prev.site.sosialMedia.map(
                                      (item, i) =>
                                        i === idx
                                          ? { ...item, label: e.target.value }
                                          : item
                                    ),
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>

                          <div className="sm:col-span-6">
                            <label className={labelClass}>
                              URL Tujuan (Otomatis https://)
                            </label>
                            <input
                              type="text"
                              value={linkItem.href}
                              placeholder="https://instagram.com/kaleraproduction"
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  site: {
                                    ...prev.site,
                                    sosialMedia: prev.site.sosialMedia.map(
                                      (item, i) =>
                                        i === idx
                                          ? { ...item, href: e.target.value }
                                          : item
                                    ),
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2 sm:col-span-2">
                            {normalizedHref ? (
                              <a
                                href={normalizedHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Uji buka ${normalizedHref}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-ink/15 bg-white text-accent transition-colors hover:border-gold hover:bg-gold-soft/50"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            ) : null}

                            <button
                              type="button"
                              onClick={() =>
                                updateData((prev) => ({
                                  ...prev,
                                  site: {
                                    ...prev.site,
                                    sosialMedia: prev.site.sosialMedia.filter(
                                      (_, i) => i !== idx
                                    ),
                                  },
                                }))
                              }
                              aria-label={`Hapus link ${linkItem.label || idx + 1}`}
                              title="Hapus link"
                              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition-colors hover:bg-red-100"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Angka Sorotan Beranda
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.site.statistik.map((stat, idx) => (
                    <div
                      key={idx}
                      className="space-y-3 rounded-xl border border-ink/10 bg-surface/60 p-4"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={labelClass}>Angka</label>
                          <input
                            type="number"
                            value={stat.nilai}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                site: {
                                  ...prev.site,
                                  statistik: prev.site.statistik.map((s, i) =>
                                    i === idx
                                      ? {
                                          ...s,
                                          nilai: Number(e.target.value) || 0,
                                        }
                                      : s
                                  ),
                                },
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Akhiran</label>
                          <input
                            type="text"
                            value={stat.suffix}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                site: {
                                  ...prev.site,
                                  statistik: prev.site.statistik.map((s, i) =>
                                    i === idx
                                      ? { ...s, suffix: e.target.value }
                                      : s
                                  ),
                                },
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>Label</label>
                        <input
                          type="text"
                          value={stat.label}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              site: {
                                ...prev.site,
                                statistik: prev.site.statistik.map((s, i) =>
                                  i === idx ? { ...s, label: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Keterangan</label>
                        <textarea
                          rows={2}
                          value={stat.keterangan}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              site: {
                                ...prev.site,
                                statistik: prev.site.statistik.map((s, i) =>
                                  i === idx
                                    ? { ...s, keterangan: e.target.value }
                                    : s
                                ),
                              },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {/* LAYOUT LANDING PAGE */}
          {activePage === "layout" ? (
            <LayoutTab
              homeMode={data.homeMode ?? "fullpage"}
              onHomeModeChange={(nextMode) =>
                updateData((prev) => ({ ...prev, homeMode: nextMode }))
              }
              layout={data.homeLayout}
              onChange={(nextLayout) =>
                updateData((prev) => ({ ...prev, homeLayout: nextLayout }))
              }
              onResetDefault={() =>
                updateData((prev) => ({
                  ...prev,
                  homeLayout: defaultHomeLayout.map((s) => ({ ...s })),
                }))
              }
            />
          ) : null}

          {/* HERO & TENTANG KAMI */}
          {activePage === "beranda" ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Teks &amp; Video Latar Hero
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Atur judul utama, subjudul, serta video latar sinematik &amp;
                  poster Hero yang tampil di halaman depan.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="hero-h1">
                      Judul Hero (Bagian Utama)
                    </label>
                    <input
                      id="hero-h1"
                      type="text"
                      value={data.site.heroHeadingLine1}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            heroHeadingLine1: e.target.value,
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="hero-accent">
                      Judul Hero (Sorotan Emerald &amp; Emas)
                    </label>
                    <input
                      id="hero-accent"
                      type="text"
                      value={data.site.heroHeadingAccent}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: {
                            ...prev.site,
                            heroHeadingAccent: e.target.value,
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="hero-sub">
                      Subjudul Hero
                    </label>
                    <textarea
                      id="hero-sub"
                      rows={2}
                      value={data.site.heroSubtitle}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          site: { ...prev.site, heroSubtitle: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Video Latar Sinematik & Gambar Poster Hero */}
                <div className="mt-7 border-t border-ink/10 pt-6">
                  <div className="mb-5">
                    <h3 className="font-heading text-base font-bold text-ink">
                      Video Latar Sinematik &amp; Poster Hero
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Unggah video latar (.mp4 / .webm) dan gambar poster
                      langsung dari sini, lalu klik{" "}
                      <strong className="text-ink">Simpan Perubahan</strong> di
                      pojok kanan atas. Jika dikosongkan, Hero otomatis
                      menampilkan latar gradient emerald gelap &amp; cahaya
                      emas.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-5 rounded-2xl border border-ink/10 bg-surface/50 p-4 sm:p-5 lg:col-span-7">
                      <VideoUploadField
                        label="Video Latar Hero — MP4 (Utama)"
                        value={data.site.heroVideoMp4Url ?? ""}
                        accept="video/mp4"
                        placeholder="URL .mp4 (mis. hasil upload atau /videos/hero.mp4)"
                        onChange={(url) =>
                          updateData((prev) => ({
                            ...prev,
                            site: { ...prev.site, heroVideoMp4Url: url },
                          }))
                        }
                      />

                      <div className="border-t border-ink/10 pt-4">
                        <VideoUploadField
                          label="Video Latar Hero — WebM (Opsional / Lebih Ringan)"
                          value={data.site.heroVideoWebmUrl ?? ""}
                          accept="video/webm"
                          placeholder="Opsional — URL .webm untuk ukuran lebih hemat"
                          helperText="Opsional. Jika diisi, browser modern akan memprioritaskan versi WebM yang lebih hemat kuota."
                          onChange={(url) =>
                            updateData((prev) => ({
                              ...prev,
                              site: { ...prev.site, heroVideoWebmUrl: url },
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-ink/10 bg-surface/50 p-4 sm:p-5 lg:col-span-5">
                      <ImageUploadField
                        label="Gambar Poster Hero (Cover Awal & Mode Hemat Data)"
                        value={data.site.heroPosterUrl ?? ""}
                        onChange={(url) =>
                          updateData((prev) => ({
                            ...prev,
                            site: { ...prev.site, heroPosterUrl: url },
                          }))
                        }
                        aspectClass="aspect-video"
                        helperText="Tampil saat video sedang dimuat dan di HP dengan mode hemat data atau reduced-motion."
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-gold-soft/40 px-4 py-3 text-xs">
                    <span className="text-ink">
                      Untuk menambahkan{" "}
                      <strong>foto dokumentasi event yang sudah selesai</strong>{" "}
                      agar tampil di Landing Page (bagian Portofolio), gunakan
                      menu <strong>Portofolio (Selesai)</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => selectPage("portofolio")}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                    >
                      <span>Kelola Foto Event Selesai</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </section>

              {/* GALERI MOMEN EVENT — SLIDE ASIMETRIS SETELAH HERO */}
              <section className="rounded-2xl border border-gold/40 bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink">
                      Galeri Momen Event — Slide Setelah Hero (
                      {(data.site.landingGallery || []).filter((g) =>
                        g.imageUrl?.trim()
                      ).length}
                      /6 Foto)
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                      Tampil sebagai slide kolase foto asimetris tepat setelah
                      Hero di mode Full-Page Sinematik (berbeda dengan halaman
                      Portofolio).{" "}
                      <strong className="text-ink">
                        Jika belum ada foto yang diunggah, slide ini otomatis
                        disembunyikan.
                      </strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={(data.site.landingGallery || []).length >= 6}
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        site: {
                          ...prev.site,
                          landingGallery: [
                            ...(prev.site.landingGallery || []),
                            {
                              id: `lg-${Date.now()}`,
                              imageUrl: "",
                              caption: "",
                              tag: "Momen Event",
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Tambah Foto Galeri</span>
                  </button>
                </div>

                {(data.site.landingGallery || []).length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-ink/20 bg-surface p-6 text-center text-xs text-muted">
                    Belum ada foto galeri momen. Slide Galeri setelah Hero
                    sedang <strong>tidak ditampilkan</strong>. Klik{" "}
                    <strong className="text-ink">
                      &ldquo;Tambah Foto Galeri&rdquo;
                    </strong>{" "}
                    kapan pun Anda siap menampilkan dokumentasi visual (ideal
                    3–6 foto untuk kolase asimetris terbaik).
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                    {(data.site.landingGallery || []).map((photo, pIdx) => (
                      <div
                        key={photo.id}
                        className="space-y-3 rounded-2xl border border-ink/10 bg-surface/50 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gold-dark uppercase">
                            Foto Kolase #{pIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                site: {
                                  ...prev.site,
                                  landingGallery: (
                                    prev.site.landingGallery || []
                                  ).filter((_, i) => i !== pIdx),
                                },
                              }))
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>

                        <ImageUploadField
                          label={`Upload Foto #${pIdx + 1}`}
                          value={photo.imageUrl}
                          onChange={(url) =>
                            updateData((prev) => ({
                              ...prev,
                              site: {
                                ...prev.site,
                                landingGallery: (
                                  prev.site.landingGallery || []
                                ).map((item, i) =>
                                  i === pIdx ? { ...item, imageUrl: url } : item
                                ),
                              },
                            }))
                          }
                          aspectClass="aspect-video"
                        />

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>
                              Keterangan Singkat
                            </label>
                            <input
                              type="text"
                              value={photo.caption}
                              placeholder="Mis. Sesi Panggung Utama"
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  site: {
                                    ...prev.site,
                                    landingGallery: (
                                      prev.site.landingGallery || []
                                    ).map((item, i) =>
                                      i === pIdx
                                        ? { ...item, caption: e.target.value }
                                        : item
                                    ),
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>
                              Tag / Kategori (Opsional)
                            </label>
                            <input
                              type="text"
                              value={photo.tag || ""}
                              placeholder="Mis. Corporate / Wellness"
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  site: {
                                    ...prev.site,
                                    landingGallery: (
                                      prev.site.landingGallery || []
                                    ).map((item, i) =>
                                      i === pIdx
                                        ? { ...item, tag: e.target.value }
                                        : item
                                    ),
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Section Tentang Kami
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-7">
                    <div>
                      <label className={labelClass} htmlFor="about-title">
                        Judul Tentang Kami
                      </label>
                      <input
                        id="about-title"
                        type="text"
                        value={data.site.aboutTitle}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: { ...prev.site, aboutTitle: e.target.value },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="about-p1">
                        Deskripsi Paragraf 1
                      </label>
                      <textarea
                        id="about-p1"
                        rows={4}
                        value={data.site.aboutParagraph1}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              aboutParagraph1: e.target.value,
                            },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="about-p2">
                        Deskripsi Paragraf 2
                      </label>
                      <textarea
                        id="about-p2"
                        rows={4}
                        value={data.site.aboutParagraph2}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              aboutParagraph2: e.target.value,
                            },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 lg:col-span-5">
                    <ImageUploadField
                      label="Foto Tentang Kami"
                      value={data.site.aboutImageUrl}
                      onChange={(url) =>
                        updateData((prev) => ({
                          ...prev,
                          site: { ...prev.site, aboutImageUrl: url },
                        }))
                      }
                      aspectClass="aspect-[4/3]"
                      helperText="Otomatis muncul di landing page saat foto asli sudah diunggah."
                    />
                    <div>
                      <label className={labelClass} htmlFor="about-img-label">
                        Alt Teks / Label Foto
                      </label>
                      <input
                        id="about-img-label"
                        type="text"
                        value={data.site.aboutImageLabel}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            site: {
                              ...prev.site,
                              aboutImageLabel: e.target.value,
                            },
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {/* KATALOG PAKET */}
          {activePage === "katalog" ? (
            <CatalogTab
              catalog={data.catalog}
              categories={data.catalogCategories ?? []}
              onChange={(nextCatalog) =>
                updateData((prev) => ({ ...prev, catalog: nextCatalog }))
              }
              onCategoriesChange={(nextCategories) =>
                updateData((prev) => ({
                  ...prev,
                  catalogCategories: nextCategories,
                }))
              }
            />
          ) : null}

          {/* EVENT MENDATANG */}
          {activePage === "upcoming" ? (
            <UpcomingEventsTab
              upcomingEvents={data.upcomingEvents}
              onChange={(nextEvents) =>
                updateData((prev) => ({ ...prev, upcomingEvents: nextEvents }))
              }
              onMoveToPortfolio={handleMoveUpcomingToPortfolio}
            />
          ) : null}

          {/* DATA PESERTA */}
          {activePage === "peserta" ? (
            <RegistrationsTab
              upcomingEvents={data.upcomingEvents}
              registrations={registrations}
              loading={loadingRegs}
              onRefresh={loadRegistrations}
            />
          ) : null}

          {/* VERIFIKASI BUKTI PEMBAYARAN */}
          {activePage === "verifikasi" ? (
            <PaymentVerificationTab
              registrations={registrations}
              loading={loadingRegs}
              onRefresh={loadRegistrations}
            />
          ) : null}

          {/* RIWAYAT PEMBAYARAN & BUKTI BAYAR */}
          {activePage === "riwayat_bayar" ? (
            <PaymentHistoryTab
              upcomingEvents={data.upcomingEvents}
              registrations={registrations}
              loading={loadingRegs}
              onRefresh={loadRegistrations}
            />
          ) : null}

          {/* MONITOR DENAH REAL-TIME */}
          {activePage === "monitor_denah" ? (
            <SeatMonitorTab
              upcomingEvents={data.upcomingEvents}
              registrations={registrations}
              loading={loadingRegs}
              onRefresh={loadRegistrations}
            />
          ) : null}

          {/* MEJA ABSENSI SCANNER QR */}
          {activePage === "scanner" ? (
            <ScannerDeskTab
              upcomingEvents={data.upcomingEvents}
              registrations={registrations}
              onRefresh={loadRegistrations}
            />
          ) : null}

          {/* PORTOFOLIO (SELESAI) */}
          {activePage === "portofolio" ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      Arsip Portofolio Event Selesai ({data.events.length})
                    </h2>
                    <p className="text-xs text-muted">
                      Tambahkan event yang sudah terlaksana beserta foto
                      dokumentasinya.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPortfolioEvent}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface transition-colors hover:bg-accent-dark"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Tambah Portofolio Event</span>
                  </button>
                </div>

                {data.events.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.events.map((ev, idx) => (
                      <button
                        key={`${ev.slug}-${idx}`}
                        type="button"
                        onClick={() => setSelectedEventIndex(idx)}
                        className={cn(
                          "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                          idx === selectedEventIndex
                            ? "border-accent bg-accent text-surface"
                            : "border-ink/15 bg-surface text-ink hover:border-gold"
                        )}
                      >
                        {ev.judul}
                      </button>
                    ))}
                  </div>
                ) : null}
              </section>

              {!currentEvent ? (
                <div className="rounded-2xl border border-ink/10 bg-white p-10 text-center">
                  <p className="font-heading text-base font-bold text-ink">
                    Portofolio dimulai bersih dari 0 event.
                  </p>
                  <p className="mt-1.5 text-sm text-muted">
                    Setelah event pertama selesai, klik &ldquo;Tambah Portofolio
                    Event&rdquo; atau pindahkan langsung dari menu Event
                    Mendatang.
                  </p>
                </div>
              ) : (
                <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
                    <h3 className="font-heading text-xl font-bold text-ink">
                      Edit: {currentEvent.judul}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeletePortfolioEvent(selectedEventIndex)
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                      <span>Hapus Event</span>
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-5">
                      <ImageUploadField
                        label="Foto Utama (Cover Event)"
                        value={currentEvent.coverImageUrl}
                        onChange={(url) =>
                          updateCurrentEvent((ev) => ({
                            ...ev,
                            coverImageUrl: url,
                          }))
                        }
                        aspectClass="aspect-video"
                      />
                      <div>
                        <label className={labelClass}>
                          Label / Alt Foto Cover
                        </label>
                        <input
                          type="text"
                          value={currentEvent.coverLabel}
                          onChange={(e) =>
                            updateCurrentEvent((ev) => ({
                              ...ev,
                              coverLabel: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Tone Placeholder</label>
                        <select
                          value={currentEvent.tone}
                          onChange={(e) =>
                            updateCurrentEvent((ev) => ({
                              ...ev,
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

                    <div className="space-y-4 lg:col-span-7">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>Judul Event</label>
                          <input
                            type="text"
                            value={currentEvent.judul}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                judul: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Kategori</label>
                          <select
                            value={currentEvent.kategori}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                kategori: e.target.value as EventCategory,
                              }))
                            }
                            className={inputClass}
                          >
                            {categoryOptions.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Nama Klien</label>
                          <input
                            type="text"
                            value={currentEvent.klien}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                klien: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Lokasi</label>
                          <input
                            type="text"
                            value={currentEvent.lokasi}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                lokasi: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Tanggal / Tahun</label>
                          <input
                            type="text"
                            value={currentEvent.tanggal}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                tanggal: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Format / Skala</label>
                          <input
                            type="text"
                            value={currentEvent.skala}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                skala: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Deskripsi Singkat</label>
                        <textarea
                          rows={2}
                          value={currentEvent.deskripsiSingkat}
                          onChange={(e) =>
                            updateCurrentEvent((ev) => ({
                              ...ev,
                              deskripsiSingkat: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Deskripsi Lengkap</label>
                        <textarea
                          rows={4}
                          value={currentEvent.deskripsi}
                          onChange={(e) =>
                            updateCurrentEvent((ev) => ({
                              ...ev,
                              deskripsi: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Daftar Peran */}
                  <div className="mt-7 border-t border-ink/10 pt-6">
                    <div className="flex items-center justify-between">
                      <h4 className="font-heading text-base font-bold text-ink">
                        Peran {data.site.namaPerusahaan}
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentEvent((ev) => ({
                            ...ev,
                            peran: [...ev.peran, "Poin peran baru..."],
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-xs font-semibold text-ink hover:border-gold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah Poin</span>
                      </button>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {currentEvent.peran.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item}
                            onChange={(e) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                peran: ev.peran.map((p, i) =>
                                  i === idx ? e.target.value : p
                                ),
                              }))
                            }
                            className="w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                peran: ev.peran.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Hapus poin peran"
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-ink/15 text-muted hover:border-red-500 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Galeri Foto Event */}
                  <div className="mt-8 border-t border-ink/10 pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h4 className="font-heading text-base font-bold text-ink">
                        Galeri Foto Event ({currentEvent.galeri.length} Foto)
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          const newPhoto: CmsEventGalleryItem = {
                            id: `gal-${Date.now()}`,
                            label: `Foto Dokumentasi ${currentEvent.galeri.length + 1}`,
                            keterangan: "Keterangan momen acara.",
                            tone: "sand",
                            imageUrl: "",
                          };
                          updateCurrentEvent((ev) => ({
                            ...ev,
                            galeri: [...ev.galeri, newPhoto],
                          }));
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                        <span>Tambah Foto Galeri</span>
                      </button>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                      {currentEvent.galeri.map((foto, gIdx) => (
                        <div
                          key={foto.id}
                          className="space-y-3 rounded-2xl border border-ink/10 bg-surface/50 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-muted uppercase">
                              Slot Galeri #{gIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentEvent((ev) => ({
                                  ...ev,
                                  galeri: ev.galeri.filter(
                                    (_, i) => i !== gIdx
                                  ),
                                }))
                              }
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus Slot</span>
                            </button>
                          </div>

                          <ImageUploadField
                            label={`Gambar Galeri ${gIdx + 1}`}
                            value={foto.imageUrl}
                            onChange={(url) =>
                              updateCurrentEvent((ev) => ({
                                ...ev,
                                galeri: ev.galeri.map((g, i) =>
                                  i === gIdx ? { ...g, imageUrl: url } : g
                                ),
                              }))
                            }
                            aspectClass="aspect-[4/3]"
                          />

                          <div>
                            <label className={labelClass}>
                              Judul / Alt Foto
                            </label>
                            <input
                              type="text"
                              value={foto.label}
                              onChange={(e) =>
                                updateCurrentEvent((ev) => ({
                                  ...ev,
                                  galeri: ev.galeri.map((g, i) =>
                                    i === gIdx
                                      ? { ...g, label: e.target.value }
                                      : g
                                  ),
                                }))
                              }
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>
                              Keterangan / Caption
                            </label>
                            <input
                              type="text"
                              value={foto.keterangan}
                              onChange={(e) =>
                                updateCurrentEvent((ev) => ({
                                  ...ev,
                                  galeri: ev.galeri.map((g, i) =>
                                    i === gIdx
                                      ? { ...g, keterangan: e.target.value }
                                      : g
                                  ),
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          ) : null}

          {/* LAYANAN & TESTIMONI */}
          {activePage === "layanan" ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Deskripsi 6 Layanan Utama
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {data.services.map((service, idx) => (
                    <div
                      key={service.id}
                      className="space-y-3 rounded-xl border border-ink/10 bg-surface/50 p-4"
                    >
                      <span className="text-xs font-bold text-gold-dark">
                        Layanan {service.nomor}
                      </span>
                      <div>
                        <label className={labelClass}>Judul Layanan</label>
                        <input
                          type="text"
                          value={service.judul}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              services: prev.services.map((s, i) =>
                                i === idx ? { ...s, judul: e.target.value } : s
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Deskripsi</label>
                        <textarea
                          rows={3}
                          value={service.deskripsi}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              services: prev.services.map((s, i) =>
                                i === idx
                                  ? { ...s, deskripsi: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink">
                      Testimoni Klien ({data.testimonials.length})
                    </h2>
                    <p className="text-xs text-muted">
                      Otomatis tersembunyi di beranda jika masih 0.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        testimonials: [
                          ...prev.testimonials,
                          {
                            id: `testi-${Date.now()}`,
                            kutipan: "Tulis ulasan klien di sini...",
                            nama: "Nama Klien",
                            jabatan: "Jabatan / Perusahaan",
                            acara: "Nama Event",
                            isPlaceholder: false,
                          },
                        ],
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Testimoni</span>
                  </button>
                </div>

                {data.testimonials.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-ink/10 bg-surface p-5 text-center text-sm text-muted">
                    Belum ada testimoni.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {data.testimonials.map((item, idx) => (
                      <div
                        key={item.id}
                        className="space-y-3 rounded-xl border border-ink/10 bg-surface/50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-muted uppercase">
                            Testimoni #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                testimonials: prev.testimonials.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>

                        <div>
                          <label className={labelClass}>Kutipan Ulasan</label>
                          <textarea
                            rows={3}
                            value={item.kutipan}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                testimonials: prev.testimonials.map((t, i) =>
                                  i === idx
                                    ? { ...t, kutipan: e.target.value }
                                    : t
                                ),
                              }))
                            }
                            className={inputClass}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className={labelClass}>Nama Klien</label>
                            <input
                              type="text"
                              value={item.nama}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.map((t, i) =>
                                    i === idx
                                      ? { ...t, nama: e.target.value }
                                      : t
                                  ),
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Jabatan</label>
                            <input
                              type="text"
                              value={item.jabatan}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.map((t, i) =>
                                    i === idx
                                      ? { ...t, jabatan: e.target.value }
                                      : t
                                  ),
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Nama Acara</label>
                            <input
                              type="text"
                              value={item.acara}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.map((t, i) =>
                                    i === idx
                                      ? { ...t, acara: e.target.value }
                                      : t
                                  ),
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {/* BACKUP & RESTORE */}
          {activePage === "backup" ? (
            <section className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-ink">
                  Backup &amp; Restore Konten
                </h2>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                    supabaseEnabled
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-gold/50 bg-gold-soft/60 text-gold-dark"
                  )}
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    {supabaseEnabled
                      ? "Storage Aktif: Supabase Cloud"
                      : "Storage Aktif: File Lokal"}
                  </span>
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {supabaseEnabled ? (
                  <>
                    Seluruh pengaturan CMS, data peserta, denah matras, serta
                    foto &amp; bukti transfer tersimpan otomatis di{" "}
                    <strong className="text-ink">
                      Supabase Postgres &amp; Storage
                    </strong>{" "}
                    (siap untuk deployment Vercel).
                  </>
                ) : (
                  <>
                    Saat ini berjalan dalam mode lokal (
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">
                      data/cms-data.json
                    </code>{" "}
                    &amp;{" "}
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">
                      public/uploads/
                    </code>
                    ). Tambahkan{" "}
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">
                      SUPABASE_URL
                    </code>{" "}
                    dan{" "}
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">
                      SUPABASE_SERVICE_ROLE_KEY
                    </code>{" "}
                    agar terhubung ke Supabase.
                  </>
                )}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-heading text-xs font-semibold text-surface hover:bg-accent-dark"
                >
                  <Download className="h-4 w-4" strokeWidth={2} />
                  <span>Download Backup (.json)</span>
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 font-heading text-xs font-semibold text-ink hover:border-gold"
                >
                  <Upload className="h-4 w-4" strokeWidth={2} />
                  <span>Restore dari Backup (.json)</span>
                </button>
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}
