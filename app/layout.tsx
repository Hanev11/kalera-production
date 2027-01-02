import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { getCmsData } from "@/lib/cms";
import { SiteShell } from "@/components/layout/SiteShell";
import { MotionProvider } from "@/components/ui/Reveal";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(site.url);
  } catch {
    metadataBase = new URL("https://kalera.co.id");
  }

  return {
    metadataBase,
    title: {
      default: `${site.namaPerusahaan} — ${site.tagline}`,
      template: `%s | ${site.namaPerusahaan}`,
    },
    description: site.deskripsi,
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: site.url,
      siteName: site.namaPerusahaan,
      title: `${site.namaPerusahaan} — ${site.tagline}`,
      description: site.deskripsi,
    },
    twitter: {
      card: "summary_large_image",
      title: `${site.namaPerusahaan} — ${site.tagline}`,
      description: site.deskripsi,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cms = await getCmsData();
  const { site } = cms;

  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${inter.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-surface font-sans text-ink antialiased selection:bg-accent/15 selection:text-ink">
        <MotionProvider>
          <SiteShell site={site} homeMode={cms.homeMode ?? "fullpage"}>
            {children}
          </SiteShell>
        </MotionProvider>
      </body>
    </html>
  );
}
