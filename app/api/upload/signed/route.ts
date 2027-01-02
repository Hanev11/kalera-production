import path from "path";
import { NextResponse } from "next/server";
import { isAdminOwner } from "@/lib/admin-auth";
import {
  createSupabaseSignedUploadUrl,
  isSupabaseConfigured,
} from "@/lib/supabase";

const ALLOWED_VIDEO_MIME: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

/**
 * Mengembalikan Signed Upload URL Supabase Storage agar admin dapat mengunggah
 * video besar (> 4,5 MB) langsung dari browser tanpa mentok limit serverless Vercel.
 */
export async function POST(request: Request) {
  const authenticated = await isAdminOwner();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const body = (await request.json()) as {
      fileName?: string;
      contentType?: string;
      fileSize?: number;
    };

    const contentType = (body.contentType || "").trim();
    const ext = ALLOWED_VIDEO_MIME[contentType];
    if (!ext) {
      return NextResponse.json(
        { error: "Format video harus MP4 atau WEBM." },
        { status: 400 }
      );
    }

    const maxBytes = 50 * 1024 * 1024; // 50 MB
    if (typeof body.fileSize === "number" && body.fileSize > maxBytes) {
      return NextResponse.json(
        { error: "Ukuran video melebihi batas maksimal 50 MB." },
        { status: 400 }
      );
    }

    const baseName =
      path
        .basename(body.fileName || "hero-video", path.extname(body.fileName || ""))
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "hero-video";

    const uniqueFileName = `${Date.now()}-${baseName}${ext}`;
    const signed = await createSupabaseSignedUploadUrl(
      `cms/videos/${uniqueFileName}`
    );

    return NextResponse.json({
      mode: "signed",
      signedUrl: signed.signedUrl,
      publicUrl: signed.publicUrl,
      token: signed.token,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyiapkan jalur upload video.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
