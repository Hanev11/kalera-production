"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  MapPin,
  Presentation,
  QrCode,
  Settings,
  Sliders,
  Sparkles,
  Store,
  Users,
  X,
} from "lucide-react";
import { siteConfig } from "@/data/site";
import type { ServiceIconKey, ServiceItem } from "@/data/services";
import type {
  CmsCatalogItem,
  CmsEventItem,
  CmsSiteSettings,
  CmsUpcomingEvent,
} from "@/lib/cms-types";
import { buildWhatsAppUrl, cn, normalizeExternalUrl } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { HeroVideoBackground } from "./HeroVideoBackground";

interface FullPageLandingProps {
  site: CmsSiteSettings;
  services: ServiceItem[];
  events: CmsEventItem[];
  upcomingEvents: CmsUpcomingEvent[];
  catalog: CmsCatalogItem[];
}

/**
 * Mengembalikan kelas grid asimetris editorial (bentuk & proporsi berbeda-beda)
 * sesuai jumlah foto yang diunggah (1 hingga 6 foto).
 */
function getBentoSpanClass(total: number, index: number): string {
  if (total === 1) {
    return "col-span-12 row-span-2";
  }
  if (total === 2) {
    return index === 0
      ? "col-span-12 row-span-1 md:col-span-7 md:row-span-2"
      : "col-span-12 row-span-1 md:col-span-5 md:row-span-2";
  }
  if (total === 3) {
    if (index === 0) return "col-span-12 row-span-1 md:col-span-7 md:row-span-2";
    return "col-span-6 row-span-1 md:col-span-5 md:row-span-1";
  }
  if (total === 4) {
    if (index === 0) return "col-span-12 row-span-1 md:col-span-5 md:row-span-2";
    if (index === 1) return "col-span-12 row-span-1 md:col-span-7 md:row-span-1";
    if (index === 2) return "col-span-6 row-span-1 md:col-span-3 md:row-span-1";
    return "col-span-6 row-span-1 md:col-span-4 md:row-span-1";
  }
  if (total === 5) {
    if (index === 0) return "col-span-12 row-span-1 md:col-span-4 md:row-span-2";
    if (index === 1) return "col-span-6 row-span-1 md:col-span-5 md:row-span-1";
    if (index === 2) return "col-span-6 row-span-1 md:col-span-3 md:row-span-1";
    if (index === 3) return "col-span-6 row-span-1 md:col-span-3 md:row-span-1";
    return "col-span-6 row-span-1 md:col-span-5 md:row-span-1";
  }
  // 6 foto: 2 baris penuh dengan variasi proporsi berbeda di tiap baris
  const balancedSix = [
    "col-span-7 md:col-span-5",
    "col-span-5 md:col-span-3",
    "col-span-12 md:col-span-4",
    "col-span-5 md:col-span-3",
    "col-span-7 md:col-span-5",
    "col-span-12 md:col-span-4",
  ];
  return balancedSix[index] || "col-span-6 md:col-span-4";
}

function getBrandInitials(name: string): string {
  const clean = name.replace(/^pt\.?\s*/i, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "KA";
}

function renderServiceIcon(icon: ServiceIconKey) {
  const props = {
    className:
      "h-4 w-4 text-accent transition-colors duration-300 group-hover:text-gold-dark sm:h-5 sm:w-5",
    strokeWidth: 1.75,
  };

  switch (icon) {
    case "Users":
      return <Users {...props} />;
    case "Presentation":
      return <Presentation {...props} />;
    case "Store":
      return <Store {...props} />;
    case "Sparkles":
      return <Sparkles {...props} />;
    case "Sliders":
      return <Sliders {...props} />;
    case "ClipboardCheck":
      return <ClipboardCheck {...props} />;
  }
}

/**
 * Wrapper animasi fade-in & slide-up halus saat section aktif.
 */
function SlideReveal({
  isActive,
  delay = 0,
  className,
  children,
}: {
  isActive: boolean;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={false}
      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{
        duration: 0.58,
        delay: isActive ? delay : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Label section editorial dengan animasi garis emas halus saat section aktif.
 */
function SlideBadge({
  isActive,
  inverted = false,
  children,
}: {
  isActive: boolean;
  inverted?: boolean;
  children: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.2em] uppercase sm:text-xs",
        inverted ? "text-gold" : "text-accent"
      )}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={
          prefersReducedMotion || isActive
            ? { scaleX: 1, opacity: 1 }
            : { scaleX: 0, opacity: 0.25 }
        }
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="h-[2px] w-8 shrink-0 origin-left rounded-full bg-gradient-to-r from-gold via-[#E0C17E] to-gold/40"
      />
      <motion.span
        initial={false}
        animate={
          prefersReducedMotion || isActive
            ? { opacity: 1, x: 0 }
            : { opacity: 0, x: -10 }
        }
        transition={{
          duration: 0.45,
          delay: isActive ? 0.08 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.span>
    </div>
  );
}

/**
 * Landing page Full-Page Scroll Snapping (100dvh per section) bergaya editorial elegan & bersih:
 * 01 Hero → 02 Tentang Kami → 03 Layanan → 04 Portofolio → 05 Kontak (CTA + Footer klasik).
 */
export function FullPageLanding({
  site,
  services,
  events,
  upcomingEvents,
}: FullPageLandingProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Galeri foto asimetris setelah Hero (hanya tampil jika minimal 1 foto sudah diunggah di /admin)
  const galleryPhotos = (site.landingGallery || [])
    .filter((item) => Boolean(item.imageUrl && item.imageUrl.trim().length > 0))
    .slice(0, 6);
  const hasGallerySlide = galleryPhotos.length > 0;
  const slideCount = hasGallerySlide ? 6 : 5;

  const idxHero = 0;
  const idxGallery = hasGallerySlide ? 1 : -1;
  const idxAbout = hasGallerySlide ? 2 : 1;
  const idxServices = hasGallerySlide ? 3 : 2;
  const idxPortfolio = hasGallerySlide ? 4 : 3;
  const idxContact = hasGallerySlide ? 5 : 4;

  const activeIndexRef = useRef(0);
  const lockRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const lightboxOpenRef = useRef(false);

  useEffect(() => {
    lightboxOpenRef.current = lightboxIndex !== null;
  }, [lightboxIndex]);

  const scrollToSlide = useCallback(
    (targetIndex: number) => {
      const container = containerRef.current;
      if (!container) return;

      const clamped = Math.max(0, Math.min(slideCount - 1, targetIndex));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);

      lockRef.current = true;
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);

      container.scrollTo({
        top: clamped * container.clientHeight,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });

      lockTimerRef.current = setTimeout(() => {
        lockRef.current = false;
      }, 680);
    },
    [prefersReducedMotion, slideCount]
  );

  // Sinkronisasi slide aktif via IntersectionObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number(
              (entry.target as HTMLElement).dataset.slideIndex ?? "0"
            );
            if (!Number.isNaN(idx) && idx !== activeIndexRef.current) {
              activeIndexRef.current = idx;
              setActiveIndex(idx);
            }
          }
        }
      },
      { root: container, threshold: [0.55, 0.75] }
    );

    for (const el of sectionRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [slideCount]);

  // Kontrol 1-scroll & 1-swipe agar langsung pindah tepat 1 section tanpa berhenti di tengah
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (event: WheelEvent) => {
      if (lightboxOpenRef.current) return;
      if (Math.abs(event.deltaY) < 12) return;
      event.preventDefault();

      if (lockRef.current) return;
      const dir = event.deltaY > 0 ? 1 : -1;
      const next = activeIndexRef.current + dir;
      if (next >= 0 && next < slideCount) {
        scrollToSlide(next);
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (lightboxOpenRef.current) return;
      if (event.touches.length !== 1) return;
      touchStartYRef.current = event.touches[0].clientY;
      touchStartXRef.current = event.touches[0].clientX;
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (lightboxOpenRef.current) return;
      if (
        touchStartYRef.current === null ||
        touchStartXRef.current === null ||
        event.changedTouches.length === 0
      ) {
        return;
      }

      const deltaY = touchStartYRef.current - event.changedTouches[0].clientY;
      const deltaX = Math.abs(
        touchStartXRef.current - event.changedTouches[0].clientX
      );
      touchStartYRef.current = null;
      touchStartXRef.current = null;

      if (Math.abs(deltaY) < 42 || Math.abs(deltaY) < deltaX) return;
      if (lockRef.current) return;

      const dir = deltaY > 0 ? 1 : -1;
      const next = activeIndexRef.current + dir;
      if (next >= 0 && next < slideCount) {
        scrollToSlide(next);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (lightboxOpenRef.current) {
        if (event.key === "Escape") {
          setLightboxIndex(null);
        } else if (event.key === "ArrowRight") {
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % galleryPhotos.length
          );
        } else if (event.key === "ArrowLeft") {
          setLightboxIndex((prev) =>
            prev === null
              ? null
              : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
          );
        }
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        scrollToSlide(activeIndexRef.current + 1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        scrollToSlide(activeIndexRef.current - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        scrollToSlide(0);
      } else if (event.key === "End") {
        event.preventDefault();
        scrollToSlide(slideCount - 1);
      }
    };

    const onResize = () => {
      container.scrollTo({
        top: activeIndexRef.current * container.clientHeight,
        behavior: "auto",
      });
    };

    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    return () => {
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [scrollToSlide, slideCount, galleryPhotos.length]);

  const waUrl = buildWhatsAppUrl(
    site.kontak.whatsappNumber,
    site.kontak.whatsappDefaultMessage
  );

  const hasAboutImage = Boolean(
    site.aboutImageUrl && site.aboutImageUrl.trim().length > 0
  );
  const activeSocialLinks = site.sosialMedia
    .map((item) => ({
      label: item.label.trim(),
      href: normalizeExternalUrl(item.href),
    }))
    .filter((item) => item.label && item.href);

  const featuredUpcoming = upcomingEvents[0];
  const initials = getBrandInitials(site.namaSingkat || site.namaPerusahaan);
  const tahun = new Date().getFullYear();

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      {/* Garis Progres Emas Ultra-Tipis di Tepi Paling Atas */}
      <motion.div
        aria-hidden="true"
        animate={{ scaleX: (activeIndex + 1) / slideCount }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-accent via-gold to-[#E2C585]"
      />

      {/* CONTAINER FULL-PAGE SCROLL SNAPPING (TANPA SIDE RAIL AGAR CLEAN) */}
      <div
        ref={containerRef}
        className="h-[100dvh] w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* ============================================================
            SLIDE 01 — HERO (DARK EMERALD GRADIENT, 1 KOLOM TENGAH)
           ============================================================ */}
        <section
          id="hero"
          data-slide-index={0}
          ref={(el) => {
            sectionRefs.current[0] = el;
          }}
          className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col overflow-hidden bg-[#032B20] pt-20"
        >
          {/* Area Hero Utama (Setinggi Layar Dikurangi Navbar + Strip Statistik) */}
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6 lg:px-8">
            {/* Latar Video Sinematik + Fallback Gradient Dark Emerald & Gold */}
            <HeroVideoBackground
              mp4Src={
                site.heroVideoMp4Url?.trim() ||
                (!site.heroVideoWebmUrl?.trim() ? "/videos/hero.mp4" : "")
              }
              webmSrc={
                site.heroVideoWebmUrl?.trim() ||
                (!site.heroVideoMp4Url?.trim() ? "/videos/hero.webm" : "")
              }
              posterSrc={
                site.heroPosterUrl?.trim() || "/images/hero-poster.jpg"
              }
            />

            {/* Konten Rata Kiri (Agar Area Video di Kanan Lebih Clean & Terlihat) */}
            <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start text-left">
              <div className="max-w-3xl">
                <SlideBadge isActive={activeIndex === 0} inverted>
                  {`Event Organizer — ${site.namaPerusahaan}`}
                </SlideBadge>

                <SlideReveal isActive={activeIndex === 0} delay={0.12}>
                  <h1 className="mt-5 font-heading text-[clamp(2.35rem,6vw,5.3rem)] font-extrabold leading-[1.08] tracking-[-0.035em] text-[#F7F4EC] sm:mt-6">
                    <span className="block">{site.heroHeadingLine1}</span>
                    <span className="mt-1 block bg-gradient-to-r from-[#E8CB82] via-[#C9A24B] to-[#F3DC9B] bg-clip-text pb-[0.15em] leading-[1.18] text-transparent">
                      {site.heroHeadingAccent}
                    </span>
                  </h1>
                </SlideReveal>

                <SlideReveal isActive={activeIndex === 0} delay={0.2}>
                  <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#F7F4EC]/75 sm:mt-6 sm:text-base lg:text-lg">
                    {site.heroSubtitle}
                  </p>
                </SlideReveal>

                <SlideReveal isActive={activeIndex === 0} delay={0.28}>
                  <div className="mt-7 flex flex-wrap items-center justify-start gap-3.5 sm:mt-9">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C9A24B] px-6 py-3.5 font-heading text-sm font-bold tracking-tight text-[#032B20] shadow-lg shadow-[#032B20]/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D9B664] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8CB82] focus-visible:ring-offset-2 focus-visible:ring-offset-[#032B20] sm:px-7"
                    >
                      <span>Konsultasi Event</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                    </a>

                    <Link
                      href="/katalog"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#F7F4EC]/30 bg-white/[0.08] px-6 py-3.5 font-heading text-sm font-semibold tracking-tight text-[#F7F4EC] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A24B] hover:bg-white/[0.15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#032B20] sm:px-7"
                    >
                      <span>Lihat Katalog</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </Link>
                  </div>
                </SlideReveal>

                {/* Petunjuk "Tentang Kami" Rata Kiri Bawah (Jauh dari Tombol WhatsApp Kanan Bawah) */}
                <SlideReveal
                  isActive={activeIndex === 0}
                  delay={0.36}
                  className="mt-8 sm:mt-10"
                >
                  <button
                    type="button"
                    onClick={() => scrollToSlide(1)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F7F4EC]/20 bg-white/[0.06] px-4 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#F7F4EC]/85 uppercase backdrop-blur-sm transition-colors hover:border-[#C9A24B]/70 hover:text-[#E8CB82]"
                  >
                    <span>{hasGallerySlide ? "Galeri Momen" : "Tentang Kami"}</span>
                    <ArrowDown
                      className={cn(
                        "h-3.5 w-3.5 text-[#C9A24B]",
                        !prefersReducedMotion && "animate-bounce"
                      )}
                    />
                  </button>
                </SlideReveal>
              </div>
            </div>
          </div>

          {/* Strip Statistik Bawah Hero Berlatar Off-White (Padding Kanan Aman dari Tombol WhatsApp) */}
          <SlideReveal
            isActive={activeIndex === idxHero}
            delay={0.32}
            className="relative shrink-0 border-t border-[#C9A24B]/35 bg-[#F7F4EC]"
          >
            <div className="mx-auto max-w-7xl px-4 py-4 pr-16 sm:px-6 sm:py-5 sm:pr-48 lg:px-8">
              <div className="grid grid-cols-3 gap-3 sm:gap-8">
                {site.statistik.slice(0, 3).map((stat, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5"
                  >
                    <span className="font-heading text-xl font-extrabold tracking-tight text-[#065F46] sm:text-2xl lg:text-3xl">
                      {stat.nilai}
                      <span className="text-[#9E7A38]">{stat.suffix}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#0E1F1A]/85 sm:text-xs">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SlideReveal>
        </section>

        {/* ============================================================
            SLIDE GALERI MOMEN EVENT (OTOMATIS TAMPIL HANYA JIKA ADA FOTO)
           ============================================================ */}
        {hasGallerySlide ? (
          <section
            id="galeri-momen"
            data-slide-index={idxGallery}
            ref={(el) => {
              sectionRefs.current[idxGallery] = el;
            }}
            className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden border-t border-ink/10 bg-surface"
          >
            <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 pt-22 pb-6 sm:px-6 sm:pt-24 sm:pb-8 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <SlideBadge isActive={activeIndex === idxGallery}>
                    Galeri Momen
                  </SlideBadge>
                  <SlideReveal isActive={activeIndex === idxGallery} delay={0.08}>
                    <h2 className="mt-2.5 font-heading text-2xl font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:mt-3 sm:text-4xl">
                      Cuplikan atmosfer &amp; detail di setiap acara.
                    </h2>
                  </SlideReveal>
                </div>

                <SlideReveal
                  isActive={activeIndex === idxGallery}
                  delay={0.14}
                  className="hidden sm:block"
                >
                  <button
                    type="button"
                    onClick={() => scrollToSlide(idxAbout)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2 font-heading text-xs font-semibold text-ink transition-colors hover:border-gold hover:text-accent"
                  >
                    <span>Tentang Kami</span>
                    <ArrowDown className="h-3.5 w-3.5 text-gold-dark" />
                  </button>
                </SlideReveal>
              </div>

              {/* Kolase Asimetris Berbagai Bentuk & Proporsi (Bento Lookbook) */}
              <div className="mt-5 grid min-h-0 flex-1 grid-cols-12 grid-rows-2 gap-2.5 sm:mt-6 sm:gap-4">
                {galleryPhotos.map((photo, pIdx) => (
                  <SlideReveal
                    key={photo.id}
                    isActive={activeIndex === idxGallery}
                    delay={0.08 + pIdx * 0.06}
                    className={cn(
                      "h-full min-h-[120px]",
                      getBentoSpanClass(galleryPhotos.length, pIdx)
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(pIdx)}
                      className="group relative block h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-gold/30 bg-ink text-left shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <Image
                        src={photo.imageUrl}
                        alt={photo.caption || `Momen event ${site.namaPerusahaan}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 45vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#032B20]/85 via-[#032B20]/15 to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-95"
                      />
                      <div className="absolute right-0 bottom-0 left-0 p-3 sm:p-4">
                        {photo.tag ? (
                          <span className="inline-block rounded-full border border-gold/50 bg-[#032B20]/65 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-gold uppercase backdrop-blur-xs">
                            {photo.tag}
                          </span>
                        ) : null}
                        {photo.caption ? (
                          <p className="mt-1 line-clamp-1 font-heading text-xs font-bold text-[#F7F4EC] sm:text-sm">
                            {photo.caption}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  </SlideReveal>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* ============================================================
            SLIDE — TENTANG KAMI (EDITORIAL ELEGAN)
           ============================================================ */}
        <section
          id="tentang"
          data-slide-index={idxAbout}
          ref={(el) => {
            sectionRefs.current[idxAbout] = el;
          }}
          className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden border-t border-ink/10 bg-white"
        >
          <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 pt-20 pb-8 sm:px-6 sm:pt-24 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <SlideBadge isActive={activeIndex === idxAbout}>
                  Tentang Kami
                </SlideBadge>

                <SlideReveal isActive={activeIndex === idxAbout} delay={0.08}>
                  <h2 className="mt-4 font-heading text-2xl font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:mt-5 sm:text-4xl lg:text-[2.75rem]">
                    {site.aboutTitle}
                  </h2>
                </SlideReveal>

                <SlideReveal isActive={activeIndex === idxAbout} delay={0.16}>
                  <div className="mt-5 border-l-2 border-gold/60 pl-4 sm:mt-6 sm:pl-5">
                    <p className="text-sm leading-relaxed text-muted sm:text-base lg:text-[17px]">
                      {site.aboutParagraph1}
                    </p>
                    <p className="mt-3 hidden text-sm leading-relaxed text-muted sm:block sm:text-base">
                      {site.aboutParagraph2}
                    </p>
                  </div>
                </SlideReveal>

                <SlideReveal isActive={activeIndex === idxAbout} delay={0.24}>
                  <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
                    <Button href="/katalog" variant="primary" size="md">
                      <span>Lihat Katalog Paket</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </Button>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(idxServices)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2.5 font-heading text-xs font-semibold text-ink transition-colors hover:border-gold hover:text-accent sm:text-sm"
                    >
                      <span>Eksplorasi Layanan</span>
                      <ArrowDown className="h-3.5 w-3.5 text-gold-dark" />
                    </button>
                  </div>
                </SlideReveal>
              </div>

              <SlideReveal
                isActive={activeIndex === idxAbout}
                delay={0.2}
                className="lg:col-span-6"
              >
                {hasAboutImage ? (
                  <Placeholder
                    ratio="4/3"
                    label={site.aboutImageLabel}
                    sublabel={site.aboutImageSublabel}
                    tone="ink"
                    src={site.aboutImageUrl}
                  />
                ) : (
                  <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-surface p-6 sm:p-8 lg:p-9">
                    <div
                      aria-hidden="true"
                      className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px]"
                    />
                    <p className="font-heading text-[11px] font-bold tracking-[0.2em] text-gold-dark uppercase">
                      Prinsip Kerja {site.namaPerusahaan}
                    </p>

                    <div className="mt-5 space-y-4 sm:mt-6 sm:space-y-5">
                      {[
                        {
                          no: "01",
                          title: "Fokus Penuh oleh Tim Inti",
                          desc: "Setiap kolaborasi ditangani langsung oleh tim inti dengan satu jalur komunikasi yang ringkas dan responsif.",
                        },
                        {
                          no: "02",
                          title: "Anggaran Transparan & Realistis",
                          desc: "Rincian RAB disusun secara terbuka dan proporsional agar kualitas acara tetap terjaga sesuai kapasitas klien.",
                        },
                        {
                          no: "03",
                          title: "Disiplin Teknis Hingga Evaluasi",
                          desc: "Rundown detail, technical rehearsal, pengendalian lapangan yang tenang, hingga dokumentasi pasca-acara.",
                        },
                      ].map((item) => (
                        <div
                          key={item.no}
                          className="flex items-start gap-4 border-b border-ink/10 pb-4 last:border-b-0 last:pb-0"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-white font-heading text-xs font-extrabold text-accent">
                            {item.no}
                          </span>
                          <div>
                            <h3 className="font-heading text-sm font-bold text-ink sm:text-base">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </SlideReveal>
            </div>
          </div>
        </section>

        {/* ============================================================
            SLIDE — LAYANAN (ARSITEKTURAL & ELEGAN)
           ============================================================ */}
        <section
          id="layanan"
          data-slide-index={idxServices}
          ref={(el) => {
            sectionRefs.current[idxServices] = el;
          }}
          className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden border-t border-ink/10 bg-surface"
        >
          <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 pt-20 pb-8 sm:px-6 sm:pt-24 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SlideBadge isActive={activeIndex === idxServices}>Layanan</SlideBadge>
                <SlideReveal isActive={activeIndex === idxServices} delay={0.08}>
                  <h2 className="mt-3 font-heading text-2xl font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:mt-4 sm:text-4xl lg:text-5xl">
                    Solusi terpadu untuk setiap format acara.
                  </h2>
                </SlideReveal>
              </div>

              <SlideReveal
                isActive={activeIndex === idxServices}
                delay={0.14}
                className="shrink-0"
              >
                <Button href="/katalog" variant="outline" size="md">
                  <span>Lihat Katalog Paket</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Button>
              </SlideReveal>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-9 sm:gap-5 lg:grid-cols-3">
              {services.slice(0, 6).map((service, idx) => (
                <SlideReveal
                  key={service.id}
                  isActive={activeIndex === idxServices}
                  delay={0.08 + idx * 0.05}
                  className="h-full"
                >
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/75 hover:shadow-md hover:shadow-ink/[0.04] sm:p-6">
                    <span
                      aria-hidden="true"
                      className="gold-hairline pointer-events-none absolute top-0 right-6 left-6 h-[2px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/45 bg-gold-soft/60 transition-colors duration-300 group-hover:border-accent/30 group-hover:bg-accent/10 sm:h-11 sm:w-11">
                        {renderServiceIcon(service.icon)}
                      </span>
                      <span className="font-heading text-xs font-bold tracking-[0.16em] text-gold-dark/75">
                        0{idx + 1}
                      </span>
                    </div>

                    <h3 className="mt-3 font-heading text-xs font-bold leading-snug text-ink sm:mt-5 sm:text-base lg:text-lg">
                      {service.judul}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted sm:mt-2 sm:line-clamp-3 sm:text-xs lg:text-sm">
                      {service.deskripsi}
                    </p>
                  </article>
                </SlideReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SLIDE — PORTOFOLIO (& SOROTAN EVENT MENDATANG)
           ============================================================ */}
        <section
          id="portofolio"
          data-slide-index={idxPortfolio}
          ref={(el) => {
            sectionRefs.current[idxPortfolio] = el;
          }}
          className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden border-t border-ink/10 bg-white"
        >
          <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 pt-20 pb-8 sm:px-6 sm:pt-24 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SlideBadge isActive={activeIndex === idxPortfolio}>Portofolio</SlideBadge>
                <SlideReveal isActive={activeIndex === idxPortfolio} delay={0.08}>
                  <h2 className="mt-3 font-heading text-2xl font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:mt-4 sm:text-4xl lg:text-5xl">
                    {events.length > 0
                      ? "Karya & dokumentasi event terlaksana."
                      : "Menuju karya perdana dengan standar terbaik."}
                  </h2>
                </SlideReveal>
              </div>

              <SlideReveal
                isActive={activeIndex === idxPortfolio}
                delay={0.14}
                className="flex flex-wrap gap-2.5"
              >
                <Button href="/portofolio" variant="outline" size="md">
                  <span>Halaman Portofolio</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Button>
                {upcomingEvents.length > 0 ? (
                  <Button href="/event" variant="accent" size="md">
                    <span>Semua Event</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Button>
                ) : null}
              </SlideReveal>
            </div>

            {events.length > 0 ? (
              <div
                className={cn(
                  "mt-6 grid grid-cols-1 gap-5 sm:mt-9",
                  events.length === 1
                    ? "max-w-4xl"
                    : events.length === 2
                      ? "md:grid-cols-2"
                      : "md:grid-cols-3"
                )}
              >
                {events.slice(0, 3).map((ev, idx) => {
                  const firstGalleryPhoto = ev.galeri.find(
                    (g) => Boolean(g.imageUrl && g.imageUrl.trim().length > 0)
                  )?.imageUrl;
                  const displayImage =
                    (ev.coverImageUrl && ev.coverImageUrl.trim()) ||
                    firstGalleryPhoto ||
                    "";
                  const totalPhotos =
                    (ev.coverImageUrl?.trim() ? 1 : 0) +
                    ev.galeri.filter((g) => Boolean(g.imageUrl?.trim())).length;

                  return (
                    <SlideReveal
                      key={ev.slug}
                      isActive={activeIndex === idxPortfolio}
                      delay={0.1 + idx * 0.08}
                      className="h-full"
                    >
                      <Link
                        href={`/portofolio/${ev.slug}`}
                        className={cn(
                          "group relative flex h-full overflow-hidden rounded-2xl border border-ink/10 bg-surface/60 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/80 hover:bg-white sm:p-6",
                          events.length === 1
                            ? "flex-col gap-5 md:flex-row md:items-center md:gap-8"
                            : "flex-col"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="gold-hairline pointer-events-none absolute top-0 right-8 left-8 h-[2px] opacity-60"
                        />
                        {displayImage ? (
                          <div
                            className={cn(
                              events.length === 1
                                ? "w-full shrink-0 md:w-1/2"
                                : "mb-3.5 w-full"
                            )}
                          >
                            <Placeholder
                              ratio="16/9"
                              label={ev.coverLabel}
                              sublabel={ev.kategori}
                              tone={ev.tone}
                              src={displayImage}
                            />
                          </div>
                        ) : null}

                        <div className="flex flex-1 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-fit rounded-full border border-gold/40 bg-gold-soft/60 px-3 py-0.5 text-[11px] font-semibold text-accent">
                              {ev.kategori}
                            </span>
                            {totalPhotos > 0 ? (
                              <span className="rounded-full border border-ink/10 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                                {totalPhotos} Foto
                              </span>
                            ) : null}
                          </div>
                          <h3 className="mt-2.5 font-heading text-base font-bold text-ink transition-colors group-hover:text-accent sm:text-xl">
                            {ev.judul}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted sm:text-sm">
                            {ev.deskripsiSingkat}
                          </p>
                          <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3 text-xs font-semibold text-accent">
                            <span>
                              {ev.lokasi} • {ev.tanggal}
                            </span>
                            <ArrowUpRight className="h-4 w-4" />
                          </div>
                        </div>
                      </Link>
                    </SlideReveal>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-9 lg:grid-cols-12 lg:gap-7">
                {featuredUpcoming ? (
                  <SlideReveal
                    isActive={activeIndex === idxPortfolio}
                    delay={0.14}
                    className="lg:col-span-7"
                  >
                    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-gold/45 bg-gradient-to-br from-[#065F46] via-[#054E3A] to-[#043729] p-6 text-surface sm:p-8">
                      <div
                        aria-hidden="true"
                        className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px]"
                      />
                      <div
                        aria-hidden="true"
                        className="placeholder-pattern-dots-light pointer-events-none absolute inset-0 opacity-40"
                      />

                      <div className="relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/15 px-3 py-1 text-[11px] font-semibold text-gold">
                            <Sparkles className="h-3 w-3" />
                            <span>
                              {featuredUpcoming.status === "Segera Hadir"
                                ? "Coming Soon • Segera Hadir"
                                : featuredUpcoming.status}
                            </span>
                          </span>
                          <span className="rounded-full border border-surface/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-surface/85">
                            {featuredUpcoming.kategori}
                          </span>
                        </div>

                        <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-surface sm:text-3xl">
                          {featuredUpcoming.judul}
                        </h3>

                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-surface/80 sm:line-clamp-3 sm:text-sm">
                          {featuredUpcoming.deskripsi}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-surface/90">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-gold" />
                            {featuredUpcoming.tanggal}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-gold" />
                            {featuredUpcoming.lokasi}
                          </span>
                        </div>
                      </div>

                      <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-surface/15 pt-5">
                        <Button
                          href={`/event/${featuredUpcoming.slug}`}
                          variant="gold"
                          size="md"
                        >
                          <QrCode className="h-4 w-4" />
                          <span>
                            {featuredUpcoming.registrasiAktif
                              ? featuredUpcoming.ctaLabel ||
                                "Daftar & Pilih Paket"
                              : "Lihat Detail Event"}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                        {featuredUpcoming.registrasiAktif ? (
                          <span className="text-xs font-medium text-gold/90">
                            {featuredUpcoming.paketTiket.length} Paket •
                            E-Ticket QR
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </SlideReveal>
                ) : null}

                <SlideReveal
                  isActive={activeIndex === idxPortfolio}
                  delay={0.22}
                  className={featuredUpcoming ? "lg:col-span-5" : "lg:col-span-12"}
                >
                  <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-ink/10 bg-surface p-6 sm:p-8">
                    <span
                      aria-hidden="true"
                      className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px] opacity-75"
                    />
                    <div>
                      <span className="inline-flex items-center rounded-full border border-gold/45 bg-white px-3 py-1 text-[11px] font-semibold text-accent">
                        Rekam Jejak Jujur &amp; Terbuka
                      </span>
                      <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-ink sm:text-2xl">
                        Setiap dokumentasi di sini adalah karya nyata kami.
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-muted sm:text-sm">
                        Kami memilih memulai dengan transparan tanpa klaim
                        fiktif. Begitu sebuah event selesai ditangani{" "}
                        {site.namaPerusahaan}, studi kasus dan galeri resminya
                        akan tampil lengkap di sini.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2.5 border-t border-ink/10 pt-5">
                      <Button href={waUrl} external variant="accent" size="sm">
                        <span>Rancang Event Bersama</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                      <Button href="/katalog" variant="outline" size="sm">
                        <span>Lihat Katalog</span>
                      </Button>
                    </div>
                  </div>
                </SlideReveal>
              </div>
            )}
          </div>
        </section>

        {/* ============================================================
            SLIDE — KONTAK (CTA CARD + FOOTER KLASIK SEPERTI SEBELUMNYA)
           ============================================================ */}
        <section
          id="kontak"
          data-slide-index={idxContact}
          ref={(el) => {
            sectionRefs.current[idxContact] = el;
          }}
          className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-between overflow-hidden border-t border-ink/10 bg-surface"
        >
          {/* Bagian Atas/Tengah: Kartu CTA Emerald & Emas Persis Seperti Sebelumnya */}
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-22 pb-4 sm:px-6 lg:px-8">
            <SlideReveal isActive={activeIndex === idxContact} delay={0.08}>
              <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-[#065F46] via-[#054E3A] to-[#043729] px-6 py-8 text-surface sm:px-10 sm:py-12 lg:px-14 lg:py-14">
                <div
                  aria-hidden="true"
                  className="gold-hairline pointer-events-none absolute top-0 right-12 left-12 h-[2px]"
                />
                <div
                  aria-hidden="true"
                  className="placeholder-pattern-dots-light pointer-events-none absolute inset-0 opacity-55"
                />

                <div className="relative z-10 grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
                  <div className="lg:col-span-8">
                    <SlideBadge isActive={activeIndex === idxContact} inverted>
                      Mulai Diskusi
                    </SlideBadge>
                    <h2 className="mt-4 font-heading text-2xl font-extrabold leading-[1.06] tracking-[-0.03em] text-surface sm:mt-5 sm:text-4xl lg:text-5xl">
                      Punya rencana event dalam waktu dekat? Mari bicarakan.
                    </h2>
                    <p className="mt-3 max-w-xl text-xs leading-relaxed text-surface/80 sm:mt-4 sm:text-base">
                      Ceritakan gambaran singkat acara Anda—mulai dari corporate
                      gathering, wellness, seminar, hingga festival. Tim{" "}
                      {site.namaPerusahaan} siap membantu menyusun rencana awal
                      tanpa komitmen awal.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
                    <Button
                      href={waUrl}
                      external
                      variant="gold"
                      size="md"
                      className="w-full sm:w-auto lg:w-full"
                    >
                      <span>Chat WhatsApp Sekarang</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                    </Button>

                    <Button
                      href="/kontak"
                      variant="outline"
                      size="md"
                      className="w-full border-gold/40 text-surface hover:border-gold hover:bg-white/10 hover:text-surface sm:w-auto lg:w-full"
                    >
                      <span>Isi Form Kontak</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </Button>
                  </div>
                </div>
              </div>
            </SlideReveal>
          </div>

          {/* Bagian Bawah: Footer Editorial Klasik Seperti Sebelumnya */}
          <footer className="relative border-t border-ink/10 bg-white">
            <div
              aria-hidden="true"
              className="gold-hairline h-[2px] w-full opacity-75"
            />
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
                {/* Identitas Perusahaan */}
                <div className="lg:col-span-5">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {site.logoUrl ? (
                      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-white">
                        <Image
                          src={site.logoUrl}
                          alt={`Logo ${site.namaPerusahaan}`}
                          fill
                          sizes="32px"
                          className="object-contain p-0.5"
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-accent font-heading text-xs font-bold text-surface ring-1 ring-gold/60"
                      >
                        {initials}
                      </span>
                    )}
                    <span className="font-heading text-base font-bold tracking-tight text-ink">
                      {site.namaPerusahaan}
                    </span>
                  </Link>
                  <p className="mt-2 hidden max-w-sm text-xs leading-relaxed text-muted sm:block">
                    {site.deskripsi}
                  </p>
                  <p className="mt-2 text-xs font-medium text-muted">
                    {site.kontak.alamat}
                  </p>
                </div>

                {/* Navigasi */}
                <div className="hidden lg:col-span-3 lg:block">
                  <h3 className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
                    Navigasi
                  </h3>
                  <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
                    {siteConfig.navigasi.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="text-xs font-medium text-ink/80 transition-colors hover:text-accent"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Kontak & Sosial Media */}
                <div className="lg:col-span-4">
                  <h3 className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
                    Kontak &amp; Sosial Media
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/85">
                    <a
                      href={`mailto:${site.kontak.email}`}
                      className="transition-colors hover:text-accent"
                    >
                      {site.kontak.email}
                    </a>
                    <span>•</span>
                    <span>{site.kontak.whatsappDisplay}</span>
                  </div>

                  {activeSocialLinks.length > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {activeSocialLinks.map((sosmed, idx) => (
                        <a
                          key={`${sosmed.label}-${idx}`}
                          href={sosmed.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-[11px] font-medium text-ink transition-colors hover:border-ink hover:bg-sand"
                        >
                          <span>{sosmed.label}</span>
                          <ArrowUpRight className="h-3 w-3" strokeWidth={1.8} />
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Baris Copyright Bawah */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-4 pr-16 text-[11px] text-muted sm:pr-44 sm:text-xs">
                <p>
                  &copy; {tahun} {site.namaPerusahaan}. Seluruh hak cipta
                  dilindungi.
                </p>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-ink"
                >
                  <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Kelola Konten</span>
                </Link>
              </div>
            </div>
          </footer>
        </section>
      </div>

      {/* Lightbox Zoom Foto Galeri Momen */}
      {lightboxIndex !== null && galleryPhotos[lightboxIndex] ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#032B20]/90 p-4 backdrop-blur-md"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Tutup pratinjau foto"
              className="absolute -top-11 right-0 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-surface/25 bg-white/10 text-surface hover:border-gold hover:text-gold"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-gold/40 bg-ink">
              <Image
                src={galleryPhotos[lightboxIndex].imageUrl}
                alt={
                  galleryPhotos[lightboxIndex].caption ||
                  `Momen event ${site.namaPerusahaan}`
                }
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <div className="mt-4 flex w-full items-center justify-between gap-4 text-surface">
              <div>
                {galleryPhotos[lightboxIndex].tag ? (
                  <span className="text-[11px] font-bold tracking-wider text-gold uppercase">
                    {galleryPhotos[lightboxIndex].tag}
                  </span>
                ) : null}
                <p className="font-heading text-sm font-bold sm:text-base">
                  {galleryPhotos[lightboxIndex].caption ||
                    `Momen ${site.namaPerusahaan}`}
                </p>
              </div>

              {galleryPhotos.length > 1 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + galleryPhotos.length) %
                          galleryPhotos.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-surface/25 bg-white/10 text-surface hover:border-gold hover:text-gold"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-xs text-surface/75">
                    {lightboxIndex + 1}/{galleryPhotos.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex + 1) % galleryPhotos.length
                      )
                    }
                    aria-label="Foto berikutnya"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-surface/25 bg-white/10 text-surface hover:border-gold hover:text-gold"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
