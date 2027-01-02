"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SectionLabelProps {
  children: string;
  className?: string;
  inverted?: boolean;
}

/**
 * Label section editorial huruf kapital kecil dengan animasi garis emas saat masuk viewport.
 */
export function SectionLabel({
  children,
  className,
  inverted = false,
}: SectionLabelProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase",
          inverted ? "text-gold" : "text-accent",
          className
        )}
      >
        <span
          aria-hidden="true"
          className="h-[2px] w-8 shrink-0 rounded-full bg-gradient-to-r from-gold via-[#E0C17E] to-gold/50"
        />
        <span>{children}</span>
      </div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.45 }}
      className={cn(
        "inline-flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase",
        inverted ? "text-gold" : "text-accent",
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        variants={{
          hidden: { scaleX: 0, opacity: 0.3 },
          visible: {
            scaleX: 1,
            opacity: 1,
            transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          },
        }}
        className="h-[2px] w-8 shrink-0 origin-left rounded-full bg-gradient-to-r from-gold via-[#E0C17E] to-gold/50"
      />
      <motion.span
        variants={{
          hidden: { opacity: 0, x: -10 },
          visible: {
            opacity: 1,
            x: 0,
            transition: {
              duration: 0.45,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            },
          },
        }}
      >
        {children}
      </motion.span>
    </motion.div>
  );
}
