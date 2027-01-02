"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Film, Loader2, Trash2, Upload } from "lucide-react";

interface VideoUploadFieldProps {
  label: string;
  value?: string;
  accept?: string;
  placeholder?: string;
  helperText?: string;
  onChange: (nextUrl: string) => void;
}

/**
 * Uploader video latar (MP4 / WEBM) untuk panel /admin:
 * - Di Vercel + Supabase: otomatis memakai Direct Signed Upload langsung ke Supabase Storage
 *   (mendukung hingga 50 MB bebas limit 4,5 MB Vercel) lengkap dengan progress bar %.
 * - Di lokal (tanpa Supabase): otomatis fallback ke /api/upload.
 */
export function VideoUploadField({
  label,
  value = "",
  accept = "video/mp4,video/webm",
  placeholder = "Atau tempel URL video (.mp4 / .webm)...",
  helperText = "Disarankan durasi 8–15 detik tanpa audio. Di Vercel + Supabase mendukung upload langsung hingga 50 MB.",
  onChange,
}: VideoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const uploadViaXhrPut = (
    signedUrl: string,
    file: File
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", signedUrl, true);
      xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
      xhr.setRequestHeader("x-upsert", "true");

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          setProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          setProgress(100);
          resolve();
        } else {
          reject(
            new Error(
              `Gagal upload langsung ke Supabase Storage (${xhr.status}).`
            )
          );
        }
      };

      xhr.onerror = () =>
        reject(new Error("Koneksi terputus saat mengunggah video."));

      xhr.send(file);
    });
  };

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      // 1. Cek apakah Direct Signed Upload (Supabase) aktif
      const signRes = await fetch("/api/upload/signed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
        }),
      });

      const signData = (await signRes.json().catch(() => ({}))) as {
        mode?: "signed" | "local";
        signedUrl?: string;
        publicUrl?: string;
        error?: string;
      };

      if (!signRes.ok && signData.error) {
        throw new Error(signData.error);
      }

      if (signData.mode === "signed" && signData.signedUrl && signData.publicUrl) {
        await uploadViaXhrPut(signData.signedUrl, file);
        onChange(signData.publicUrl);
        return;
      }

      // 2. Fallback mode lokal melalui /api/upload
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (response.status === 413) {
        throw new Error(
          "Ukuran video melebihi batas server (4,5 MB). Aktifkan Supabase Storage atau tempel URL video di kolom bawah."
        );
      }

      if (!response.ok || !result.url) {
        throw new Error(result.error || "Gagal mengunggah video.");
      }

      onChange(result.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat upload video."
      );
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const hasVideo = Boolean(value && value.trim().length > 0);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-ink uppercase">
          {label}
        </span>
        {hasVideo ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 transition-colors hover:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Hapus Video</span>
          </button>
        ) : null}
      </div>

      {/* Pratinjau Video */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-ink/15 bg-[#032B20]">
        {hasVideo ? (
          <video
            key={value}
            src={value}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-[#F7F4EC]/75">
            <Film className="h-7 w-7 text-[#C9A24B]" strokeWidth={1.6} />
            <span className="text-xs font-medium">
              Belum ada video — Hero menampilkan gradient dark emerald &amp; gold
            </span>
          </div>
        )}
      </div>

      {/* Progress bar upload */}
      {uploading && progress > 0 ? (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-sand">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] font-semibold text-accent">
            Mengunggah langsung ke cloud... {progress}%
          </p>
        </div>
      ) : null}

      {/* Tombol Upload + Input URL Langsung */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-ink/20 bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{progress > 0 ? `${progress}%` : "Mengunggah..."}</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{hasVideo ? "Ganti Video" : "Upload Video"}</span>
            </>
          )}
        </button>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-ink/15 bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/70 focus:border-ink focus:bg-white focus:outline-none"
        />
      </div>

      {helperText ? (
        <p className="text-[11px] leading-relaxed text-muted">{helperText}</p>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
