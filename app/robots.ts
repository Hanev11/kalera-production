import type { MetadataRoute } from "next";
import { getCmsData } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { site } = await getCmsData();
  const baseUrl = (site.url || "https://kalera.co.id").replace(/\/+$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/tiket/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
