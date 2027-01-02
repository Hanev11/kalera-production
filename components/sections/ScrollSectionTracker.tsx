"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface TrackedSection {
  id: string;
  badge: string;
}

interface ScrollSectionTrackerProps {
  sections: TrackedSection[];
}

/**
 * Indikator progres scroll emas + floating badge aktif yang beranimasi halus
 * setiap kali pengunjung menggulir berpindah section di landing page.
 */
export function ScrollSectionTracker({ sections }: ScrollSectionTrackerProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [visible, setVisible] = useState(false);
  const prevIndexRef = useRef(0);

  useEffect(() => {
    if (sections.length === 0) return;

    const handleScroll = () => {
      const y = window.scrollY;
      setVisible(y > 140);

      // Tentukan section aktif berdasarkan posisi 38% dari tinggi layar
      const anchor = window.innerHeight * 0.38;
      let nextIdx = 0;

      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(`section-${sections[i].id}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchor) {
          nextIdx = i;
        }
      }

      // Jika sudah sangat dekat dengan bagian paling bawah halaman, pilih section terakhir
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        nextIdx = sections.length - 1;
      }

      if (nextIdx !== prevIndexRef.current) {
        setDirection(nextIdx > prevIndexRef.current ? 1 : -1);
        prevIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [sections]);

  if (sections.length < 2) return null;

  const activeSection = sections[activeIndex] ?? sections[0];
  const numberLabel = String(activeIndex + 1).padStart(2, "0");

  const scrollToSection = (id: string) => {
    const el = document.getElementById(`section-${id}`);
    if (!el) return;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <>
      {/* Garis Progres Scroll Emas di Puncak Layar */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[3px] origin-left bg-gradient-to-r from-accent via-gold to-[#E2C585]"
        />
      ) : null}

      {/* Floating Pill Badge Section Aktif (Pojok Kiri Bawah) */}
      <AnimatePresence>
        {visible ? (
          <motion.nav
            aria-label="Indikator bagian halaman"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 left-4 z-40 flex items-center gap-3 rounded-full border border-gold/50 bg-ink/92 px-3.5 py-2 text-surface shadow-lg shadow-ink/15 backdrop-blur-md sm:left-6 sm:px-4"
          >
            {/* Nomor & Nama Badge yang Meluncur Saat Berganti Section */}
            <div className="flex items-center gap-2.5 overflow-hidden">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold font-heading text-[10px] font-extrabold text-ink">
                {numberLabel}
              </span>

              <div className="relative h-5 min-w-[112px] overflow-hidden sm:min-w-[140px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeSection.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: direction > 0 ? 14 : -14 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: direction > 0 ? -14 : 14 }
                    }
                    transition={{
                      duration: 0.28,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-0 flex items-center truncate font-heading text-[11px] font-bold tracking-[0.14em] text-surface uppercase"
                  >
                    {activeSection.badge}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {/* Titik Navigasi Interaktif Antar-Section (Desktop/Tablet) */}
            <div className="hidden items-center gap-1.5 border-l border-surface/15 pl-3 sm:flex">
              {sections.map((sec, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    title={sec.badge}
                    aria-label={`Pindah ke bagian ${sec.badge}`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "cursor-pointer rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                      isActive
                        ? "h-2 w-5 bg-gold"
                        : "h-2 w-2 bg-surface/35 hover:bg-surface/70"
                    )}
                  />
                );
              })}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </>
  );
}
