import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { isAdminOwner } from "@/lib/admin-auth";
import { isSupabaseConfigured, uploadToSupabaseStorage } from "@/lib/supabase";

const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB untuk gambar
const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB untuk video (catatan: batas serverless Vercel ~4.5 MB)

const ALLOWED_IMAGE_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

const ALLOWED_VIDEO_MIME_EXTENSIONS: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

/**
 * Mengunggah file gambar atau video latar Hero dari panel /admin ke
 * Supabase Storage (jika aktif) atau folder lokal public/uploads/.
 */
export async function POST(request: Request) {
  const authenticated = await isAdminOwner();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 400 }
      );
    }

    const imageExt = ALLOWED_IMAGE_MIME_EXTENSIONS[file.type];
    const videoExt = ALLOWED_VIDEO_MIME_EXTENSIONS[file.type];
    const isVideo = Boolean(videoExt);
    const extension = imageExt || videoExt;

    if (!extension) {
      return NextResponse.json(
        {
          error:
            "Format file tidak didukung. Gunakan gambar (JPG, PNG, WEBP, SVG) atau video (MP4, WEBM).",
        },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error: isVideo
            ? "Ukuran video melebihi batas maksimal 25 MB. Kompres video terlebih dahulu (disarankan ≤ 4 MB untuk Vercel)."
            : "Ukuran gambar melebihi batas maksimal 8 MB.",
        },
        { status: 400 }
      );
    }

    const baseName =
      path
        .basename(file.name, path.extname(file.name))
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || (isVideo ? "video" : "gambar");

    const uniqueFileName = `${Date.now()}-${baseName}${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isSupabaseConfigured()) {
      const storagePath = isVideo
        ? `cms/videos/${uniqueFileName}`
        : `cms/${uniqueFileName}`;
      const publicUrl = await uploadToSupabaseStorage(
        storagePath,
        buffer,
        file.type
      );

      return NextResponse.json({
        success: true,
        url: publicUrl,
        fileName: uniqueFileName,
      });
    }

    const uploadsDir = isVideo
      ? path.join(process.cwd(), "public", "uploads", "videos")
      : path.join(process.cwd(), "public", "uploads");
    const targetPath = path.join(uploadsDir, uniqueFileName);
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(targetPath, buffer);

    return NextResponse.json({
      success: true,
      url: isVideo
        ? `/uploads/videos/${uniqueFileName}`
        : `/uploads/${uniqueFileName}`,
      fileName: uniqueFileName,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengunggah file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
