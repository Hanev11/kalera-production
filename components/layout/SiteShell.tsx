"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { CmsSiteSettings, HomeMode } from "@/lib/cms-types";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { WhatsAppButton } from "./WhatsAppButton";

interface SiteShellProps {
  site: CmsSiteSettings;
  homeMode?: HomeMode;
  children: ReactNode;
}

/**
 * Menampilkan Navbar, Footer, dan tombol WhatsApp pada halaman publik.
 * - Pada /admin: menyembunyikan shell publik sepenuhnya.
 * - Pada / dengan homeMode === "fullpage": Navbar fixed overlay & Footer terintegrasi di slide Kontak.
 * - Pada / dengan homeMode === "classic" atau halaman lainnya: Navbar sticky + Footer klasik.
 */
export function SiteShell({
  site,
  homeMode = "fullpage",
  children,
}: SiteShellProps) {
  const pathname = usePathname();
  const isAdminRoute = (pathname ?? "").startsWith("/admin");
  const isFullPageHome = pathname === "/" && homeMode === "fullpage";

  if (isAdminRoute) {
    return <>{children}</>;
  }

  if (isFullPageHome) {
    return (
      <>
        <Navbar site={site} fixedOverlay />
        <main className="h-[100dvh] w-full overflow-hidden">{children}</main>
        <WhatsAppButton site={site} />
      </>
    );
  }

  return (
    <>
      <Navbar site={site} />
      <main className="flex-1">{children}</main>
      <Footer site={site} />
      <WhatsAppButton site={site} />
    </>
  );
}
