import { ImageResponse } from "next/og";
import { getCmsData } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const { site } = await getCmsData();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(140deg, #0B6B4F 0%, #064433 48%, #032B20 100%)",
          color: "#F7F4EC",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "3px",
              background: "#C9A24B",
              borderRadius: "4px",
            }}
          />
          <span
            style={{
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "4px",
              color: "#C9A24B",
              textTransform: "uppercase",
            }}
          >
            EVENT ORGANIZER &amp; PRODUCTION HOUSE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "74px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-2px",
              color: "#F7F4EC",
            }}
          >
            {site.heroHeadingLine1}
          </div>
          <div
            style={{
              fontSize: "74px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-2px",
              color: "#E8CB82",
            }}
          >
            {site.heroHeadingAccent}
          </div>
          <div
            style={{
              marginTop: "10px",
              fontSize: "24px",
              lineHeight: 1.45,
              color: "rgba(247,244,236,0.8)",
              maxWidth: "900px",
            }}
          >
            {site.tagline} — Corporate Gathering, Wellness, Seminar &amp;
            Festival.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(201,162,75,0.4)",
            paddingTop: "24px",
            fontSize: "22px",
          }}
        >
          <span style={{ fontWeight: 700, color: "#F7F4EC" }}>
            {site.namaPerusahaan}
          </span>
          <span style={{ color: "#C9A24B", fontWeight: 600 }}>
            {site.kontak.alamat}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
