import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getCmsData } from "@/lib/cms";
import type { HomeSectionId } from "@/lib/cms-types";
import { About } from "@/components/sections/About";
import { CatalogPreview } from "@/components/sections/CatalogPreview";
import { CTA } from "@/components/sections/CTA";
import { FullPageLanding } from "@/components/sections/FullPageLanding";
import { Hero } from "@/components/sections/Hero";
import { PortfolioPreview } from "@/components/sections/PortfolioPreview";
import { Process } from "@/components/sections/Process";
import { Services } from "@/components/sections/Services";
import { Stats } from "@/components/sections/Stats";
import { Testimonials } from "@/components/sections/Testimonials";
import { UpcomingEventsPreview } from "@/components/sections/UpcomingEventsPreview";
import { WhyUs } from "@/components/sections/WhyUs";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCmsData();
  return {
    title: `${site.namaPerusahaan} — ${site.tagline}`,
    description: site.deskripsi,
    openGraph: {
      title: `${site.namaPerusahaan} — ${site.tagline}`,
      description: site.deskripsi,
      url: "/",
    },
  };
}

export default async function HomePage() {
  const data = await getCmsData();

  if ((data.homeMode ?? "fullpage") === "fullpage") {
    return (
      <FullPageLanding
        site={data.site}
        services={data.services}
        events={data.events}
        upcomingEvents={data.upcomingEvents}
        catalog={data.catalog}
      />
    );
  }

  const shortName = data.site.namaSingkat || "Kalera";

  const sectionRenderers: Record<HomeSectionId, () => ReactNode> = {
    hero: () => <Hero key="hero" site={data.site} />,
    stats: () => <Stats key="stats" statistik={data.site.statistik} />,
    about: () => (
      <About key="about" site={data.site} totalEvents={data.events.length} />
    ),
    catalog: () => (
      <CatalogPreview
        key="catalog"
        catalog={data.catalog}
        categories={data.catalogCategories}
        site={data.site}
      />
    ),
    upcoming: () => (
      <UpcomingEventsPreview
        key="upcoming"
        upcomingEvents={data.upcomingEvents}
        site={data.site}
      />
    ),
    services: () => <Services key="services" services={data.services} />,
    portfolio: () => (
      <PortfolioPreview
        key="portfolio"
        events={data.events}
        site={data.site}
      />
    ),
    whyUs: () => <WhyUs key="whyUs" companyShortName={shortName} />,
    process: () => <Process key="process" />,
    testimonials: () => (
      <Testimonials key="testimonials" testimonials={data.testimonials} />
    ),
    cta: () => <CTA key="cta" site={data.site} />,
  };

  return (
    <>
      {data.homeLayout
        .filter((section) => section.enabled)
        .map((section) => sectionRenderers[section.id]?.())}
    </>
  );
}
