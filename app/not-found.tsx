import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <section className="flex min-h-[75vh] items-center justify-center bg-surface px-4 py-20 sm:px-6 lg:px-8">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-gold/40 bg-white p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="gold-hairline pointer-events-none absolute top-0 right-10 left-10 h-[2px]"
        />

        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/50 bg-gold-soft/70 text-accent">
          <Compass className="h-7 w-7" strokeWidth={1.8} />
        </span>

        <p className="mt-6 font-heading text-xs font-bold tracking-[0.22em] text-gold-dark uppercase">
          Halaman Tidak Ditemukan • 404
        </p>

        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Tautan yang Anda tuju tidak tersedia.
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          Halaman mungkin telah dipindahkan atau alamat URL kurang tepat.
          Silakan kembali ke beranda atau jelajahi katalog &amp; agenda event
          Kalera Production.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-heading text-sm font-semibold text-surface transition-colors hover:bg-accent-dark"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            <span>Kembali ke Beranda</span>
          </Link>

          <Link
            href="/event"
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-surface px-6 py-3 font-heading text-sm font-semibold text-ink transition-colors hover:border-gold hover:text-accent"
          >
            <span>Lihat Agenda Event</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
