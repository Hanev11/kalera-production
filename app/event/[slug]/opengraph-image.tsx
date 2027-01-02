import { ImageResponse } from "next/og";
import { findUpcomingEventBySlug, getCmsData } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function EventOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCmsData();
  const event = findUpcomingEventBySlug(data.upcomingEvents, slug);

  const title = event?.judul || data.site.namaPerusahaan;
  const kategori = event?.kategori || "Agenda Event";
  const status =
    event?.status === "Segera Hadir"
      ? "COMING SOON"
      : event?.status?.toUpperCase() || "EVENT";
  const tanggal = event?.tanggal || "Segera Diumumkan";
  const lokasi = event?.lokasi || data.site.kontak.alamat;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background:
            "linear-gradient(145deg, #0B6B4F 0%, #054432 50%, #032B20 100%)",
          color: "#F7F4EC",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              background: "#C9A24B",
              color: "#032B20",
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "2px",
            }}
          >
            {status}
          </span>
          <span
            style={{
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "3px",
              color: "#E8CB82",
              textTransform: "uppercase",
            }}
          >
            {kategori}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-1.5px",
              color: "#F7F4EC",
            }}
          >
            {title}
          </div>

          <div
            style={{
              display: "flex",
              gap: "36px",
              fontSize: "24px",
              color: "rgba(247,244,236,0.88)",
            }}
          >
            <span>Tanggal: {tanggal}</span>
            <span>•</span>
            <span>Lokasi: {lokasi}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(201,162,75,0.45)",
            paddingTop: "24px",
            fontSize: "22px",
          }}
        >
          <span style={{ fontWeight: 700 }}>{data.site.namaPerusahaan}</span>
          <span style={{ color: "#E8CB82", fontWeight: 600 }}>
            {event?.registrasiAktif
              ? "Registrasi Online & E-Ticket QR"
              : "Info & Kolaborasi Resmi"}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
