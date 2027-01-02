"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { siteConfig } from "@/data/site";
import type { CmsSiteSettings } from "@/lib/cms-types";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

function getBrandInitials(name: string): string {
  const clean = name.replace(/^pt\.?\s*/i, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "KA";
}

interface NavbarProps {
  site: CmsSiteSettings;
  fixedOverlay?: boolean;
}

/**
 * Navbar sticky/fixed dengan efek blur saat scroll, logo dinamis, dan menu hamburger di mobile.
 */
export function Navbar({ site, fixedOverlay = false }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    if (mobileOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", onKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const waUrl = buildWhatsAppUrl(
    site.kontak.whatsappNumber,
    site.kontak.whatsappDefaultMessage
  );
  const initials = getBrandInitials(site.namaSingkat || site.namaPerusahaan);

  return (
    <>
      <header
        className={cn(
          fixedOverlay ? "fixed top-0 right-0 left-0" : "sticky top-0",
          "z-40 w-full transition-all duration-300",
          scrolled || fixedOverlay
            ? "border-b border-ink/10 bg-surface/85 backdrop-blur-md"
            : "border-b border-transparent bg-surface/70 backdrop-blur-xs"
        )}
      >
        {/* Goresan tipis warna emas di tepi paling atas */}
        <div aria-hidden="true" className="gold-hairline h-[2px] w-full" />
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo & Nama PT */}
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {site.logoUrl ? (
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-white">
                <Image
                  src={site.logoUrl}
                  alt={`Logo ${site.namaPerusahaan}`}
                  fill
                  sizes="36px"
                  className="object-contain p-0.5"
                />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent font-heading text-xs font-bold tracking-tight text-surface ring-1 ring-gold/60 transition-colors duration-200 group-hover:bg-accent-dark"
              >
                {initials}
              </span>
            )}
            <span className="font-heading text-base font-bold tracking-tight text-ink">
              {site.namaPerusahaan}
            </span>
          </Link>

          {/* Navigasi Desktop */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 md:flex"
          >
            {siteConfig.navigasi.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : !item.href.startsWith("/#") &&
                    pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    isActive ? "bg-sand text-ink" : "text-muted hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* CTA Desktop */}
          <div className="hidden items-center gap-3 md:flex">
            <Button href={waUrl} external variant="accent" size="sm">
              <span>Konsultasi</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Button>
          </div>

          {/* Tombol Hamburger Mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ink/15 bg-white text-ink transition-colors hover:border-ink md:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* Drawer Mobile */}
      <div
        aria-hidden={!mobileOpen}
        className={cn(
          "fixed inset-0 z-50 transition-opacity duration-200 md:hidden",
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
          className={cn(
            "absolute top-0 right-0 flex h-full w-full max-w-xs flex-col border-l border-ink/10 bg-surface p-6 transition-transform duration-300 ease-out",
            mobileOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-ink/10 pb-5">
            <span className="font-heading text-base font-bold tracking-tight text-ink">
              {site.namaPerusahaan}
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-ink/15 text-ink hover:border-ink"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          <nav
            aria-label="Navigasi mobile"
            className="mt-6 flex flex-1 flex-col gap-1"
          >
            {siteConfig.navigasi.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-3 font-heading text-lg font-semibold text-ink transition-colors hover:bg-sand"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-4 w-4 text-muted" strokeWidth={1.8} />
              </Link>
            ))}
          </nav>

          <div className="border-t border-ink/10 pt-5">
            <Button
              href={waUrl}
              external
              variant="accent"
              size="md"
              className="w-full"
              onClick={() => setMobileOpen(false)}
            >
              <span>Hubungi via WhatsApp</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
            </Button>
            <p className="mt-3 text-center text-xs text-muted">
              {site.kontak.jamOperasional}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
