"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface HeroVideoBackgroundProps {
  mp4Src?: string;
  webmSrc?: string;
  posterSrc?: string;
}

/**
 * Daftar kecil partikel bokeh gold yang naik perlahan (ringan & elegan).
 * Pada layar HP hanya 3 partikel pertama yang ditampilkan agar tetap hemat baterai & GPU.
 */
const BOKEH_PARTICLES = [
  { left: "14%", size: 6, duration: "19s", delay: "-3s", mobileVisible: true },
  { left: "58%", size: 5, duration: "22s", delay: "-11s", mobileVisible: true },
  { left: "82%", size: 7, duration: "17s", delay: "-6s", mobileVisible: true },
  { left: "34%", size: 4, duration: "24s", delay: "-15s", mobileVisible: false },
  { left: "69%", size: 8, duration: "20s", delay: "-9s", mobileVisible: false },
  { left: "91%", size: 5, duration: "25s", delay: "-18s", mobileVisible: false },
  { left: "48%", size: 6, duration: "21s", delay: "-4s", mobileVisible: false },
  { left: "75%", size: 4, duration: "18s", delay: "-13s", mobileVisible: false },
];

/**
 * Latar cahaya panggung sinematik (pure CSS transform & opacity) untuk Hero Kalera Production:
 * - Gradient dasar emerald gelap (#0B6B4F -> #032B20).
 * - 3 sorot lampu panggung dari bagian atas (gold #C9A24B & emerald terang) berayun pelan.
 * - 3 bola cahaya blur besar melayang sangat pelan.
 * - Partikel bokeh gold kecil naik perlahan (dikurangi di HP).
 * - Tetap mendukung video/poster opsional bila diunggah lewat /admin.
 * - Seluruh efek pointer-events-none dan mati otomatis pada prefers-reduced-motion.
 */
export function HeroVideoBackground({
  mp4Src = "/videos/hero.mp4",
  webmSrc = "/videos/hero.webm",
  posterSrc = "/images/hero-poster.jpg",
}: HeroVideoBackgroundProps) {
  const prefersReducedMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterLoaded, setPosterLoaded] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const failedSourcesRef = useRef(0);

  const cleanWebm = (webmSrc || "").trim();
  const cleanMp4 = (mp4Src || "").trim();
  const cleanPoster = (posterSrc || "").trim();
  const totalSources = (cleanWebm ? 1 : 0) + (cleanMp4 ? 1 : 0);

  useEffect(() => {
    failedSourcesRef.current = 0;
    setVideoFailed(false);
    setVideoReady(false);
  }, [cleanWebm, cleanMp4]);

  useEffect(() => {
    setPosterFailed(!cleanPoster);
    setPosterLoaded(false);
  }, [cleanPoster]);

  // Tunda pemuatan video opsional hingga render awal selesai & hormati Save-Data / reduced-motion
  useEffect(() => {
    if (prefersReducedMotion || totalSources === 0) {
      setShouldLoadVideo(false);
      return;
    }

    const nav = navigator as Navigator & {
      connection?: NetworkInformationLike;
      mozConnection?: NetworkInformationLike;
      webkitConnection?: NetworkInformationLike;
    };
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
    const isSaveData = Boolean(conn?.saveData);
    const isVerySlowNetwork =
      conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";

    if (isSaveData || isVerySlowNetwork) {
      setShouldLoadVideo(false);
      return;
    }

    let cancelled = false;
    const activateVideo = () => {
      if (!cancelled) setShouldLoadVideo(true);
    };

    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout?: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(activateVideo, { timeout: 900 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timer = window.setTimeout(activateVideo, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [prefersReducedMotion, totalSources]);

  useEffect(() => {
    if (!shouldLoadVideo || videoFailed) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  }, [shouldLoadVideo, videoFailed]);

  const handleSourceError = () => {
    failedSourcesRef.current += 1;
    if (failedSourcesRef.current >= Math.max(1, totalSources)) {
      setVideoFailed(true);
      setVideoReady(false);
    }
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* 1. Latar Dasar Gradient Emerald Gelap (#0B6B4F -> #032B20) */}
      <div className="absolute inset-0 bg-[linear-gradient(145deg,#0B6B4F_0%,#064433_46%,#032B20_100%)]" />

      {/* 2. Poster & Video Opsional (jika tersedia / diunggah via /admin) */}
      {cleanPoster && !posterFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanPoster}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setPosterLoaded(true)}
          onError={() => setPosterFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
            posterLoaded ? "opacity-100" : "opacity-0"
          )}
        />
      ) : null}

      {shouldLoadVideo && totalSources > 0 && !videoFailed ? (
        <video
          key={`${cleanWebm}|${cleanMp4}`}
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster={cleanPoster && !posterFailed ? cleanPoster : undefined}
          onCanPlay={() => setVideoReady(true)}
          onPlaying={() => setVideoReady(true)}
          onError={() => {
            setVideoFailed(true);
            setVideoReady(false);
          }}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000",
            videoReady ? "opacity-100" : "opacity-0"
          )}
        >
          {cleanWebm ? (
            <source
              src={cleanWebm}
              type="video/webm"
              onError={handleSourceError}
            />
          ) : null}
          {cleanMp4 ? (
            <source
              src={cleanMp4}
              type="video/mp4"
              onError={handleSourceError}
            />
          ) : null}
        </video>
      ) : null}

      {/* Overlay Penjaga Kontras di Atas Video/Poster */}
      {videoReady || posterLoaded ? (
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,43,32,0.72)_0%,rgba(6,68,51,0.56)_50%,rgba(3,43,32,0.82)_100%)] lg:bg-[linear-gradient(95deg,rgba(3,43,32,0.88)_0%,rgba(6,68,51,0.68)_46%,rgba(3,43,32,0.34)_100%)]" />
      ) : null}

      {/* 3. Tiga Gumpalan Cahaya Radial Besar (50-70vw, blur 100px, tanpa tepi, animasi transform saja) */}
      {/* Gumpalan 1: Emerald Terang (#12A37A), opacity 0.35 */}
      <div
        className="hero-blob-emerald absolute -bottom-[18%] -left-[12%] h-[62vw] w-[62vw] min-h-[360px] min-w-[360px] max-h-[820px] max-w-[820px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, #12A37A 0%, rgba(18,163,122,0) 70%)",
          opacity: 0.35,
          filter: "blur(100px)",
        }}
      />

      {/* Gumpalan 2: Gold (#C9A24B), opacity 0.20 */}
      <div
        className="hero-blob-gold absolute -top-[18%] -right-[10%] h-[56vw] w-[56vw] min-h-[320px] min-w-[320px] max-h-[760px] max-w-[760px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, #C9A24B 0%, rgba(201,162,75,0) 70%)",
          opacity: 0.2,
          filter: "blur(100px)",
        }}
      />

      {/* Gumpalan 3: Teal (#0E7C66), opacity 0.30 */}
      <div
        className="hero-blob-teal absolute top-[18%] right-[14%] h-[66vw] w-[66vw] min-h-[380px] min-w-[380px] max-h-[880px] max-w-[880px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, #0E7C66 0%, rgba(14,124,102,0) 70%)",
          opacity: 0.3,
          filter: "blur(100px)",
        }}
      />

      {/* 4. Partikel Bokeh Gold Kecil Naik Perlahan (3 di HP, 8 di Desktop) */}
      {!prefersReducedMotion ? (
        <div className="absolute inset-0 overflow-hidden">
          {BOKEH_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className={cn(
                "hero-bokeh absolute -bottom-6 rounded-full bg-[radial-gradient(circle,#F5DFA4_0%,#C9A24B_55%,transparent_100%)] blur-[0.8px]",
                !p.mobileVisible && "hidden sm:block"
              )}
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      ) : null}

      {/* 5. Veil Lembut Sisi Kiri Agar Keterbacaan Teks Tetap Tajam */}
      <div className="absolute inset-0 bg-[linear-gradient(95deg,rgba(3,43,32,0.48)_0%,rgba(3,43,32,0.18)_45%,transparent_78%)]" />

      {/* 6. Tekstur Grain Tipis Agar Gradient Halus Tanpa Garis Banding */}
      <div className="hero-grain-overlay absolute inset-0 opacity-[0.06] mix-blend-overlay" />
    </div>
  );
}
