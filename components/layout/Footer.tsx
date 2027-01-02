import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Settings } from "lucide-react";
import { siteConfig } from "@/data/site";
import type { CmsSiteSettings } from "@/lib/cms-types";
import { normalizeExternalUrl } from "@/lib/utils";

function getBrandInitials(name: string): string {
  const clean = name.replace(/^pt\.?\s*/i, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "KA";
}

interface FooterProps {
  site: CmsSiteSettings;
}

/**
 * Footer editorial bersih dengan logo/nama PT dinamis, navigasi, kontak, dan tautan /admin.
 */
export function Footer({ site }: FooterProps) {
  const tahun = new Date().getFullYear();
  const initials = getBrandInitials(site.namaSingkat || site.namaPerusahaan);

  return (
    <footer className="relative border-t border-ink/10 bg-surface">
      <div aria-hidden="true" className="gold-hairline h-[2px] w-full opacity-75" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Identitas Perusahaan */}
          <div className="lg:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-accent font-heading text-xs font-bold text-surface ring-1 ring-gold/60"
                >
                  {initials}
                </span>
              )}
              <span className="font-heading text-lg font-bold tracking-tight text-ink">
                {site.namaPerusahaan}
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              {site.deskripsi}
            </p>

            <p className="mt-5 text-xs font-medium text-muted">
              {site.kontak.alamat}
            </p>
          </div>

          {/* Navigasi */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">
              Navigasi
            </h3>
            <ul className="mt-4 space-y-2.5">
              {siteConfig.navigasi.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-ink/80 transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kontak & Sosial Media */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">
              Kontak &amp; Sosial Media
            </h3>
            <div className="mt-4 space-y-2 text-sm text-ink/85">
              <p>
                <a
                  href={`mailto:${site.kontak.email}`}
                  className="transition-colors hover:text-accent"
                >
                  {site.kontak.email}
                </a>
              </p>
              <p>{site.kontak.whatsappDisplay}</p>
              <p className="text-xs text-muted">{site.kontak.jamOperasional}</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {site.sosialMedia
                .map((sosmed) => ({
                  label: sosmed.label.trim(),
                  href: normalizeExternalUrl(sosmed.href),
                }))
                .filter((item) => item.label && item.href)
                .map((sosmed, idx) => (
                  <a
                    key={`${sosmed.label}-${idx}`}
                    href={sosmed.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-sand"
                  >
                    <span>{sosmed.label}</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.8} />
                  </a>
                ))}
            </div>
          </div>
        </div>

        {/* Baris Bawah */}
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-ink/10 pt-7 text-xs text-muted sm:flex-row sm:items-center">
          <p>
            &copy; {tahun} {site.namaPerusahaan}. Seluruh hak cipta dilindungi.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <span>Event Organizer — Corporate Gathering, Seminar &amp; Festival.</span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-ink"
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Kelola Konten</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
