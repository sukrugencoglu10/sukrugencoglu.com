import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DonusumPage from "@/components/sections/donusum/DonusumPage";
import { BreadcrumbLd, FaqLd, ServiceListLd } from "@/lib/seo/JsonLd";
import { siteConfig } from "@/lib/seo/config";
import { donusumContent, DONUSUM_PATHS } from "@/lib/donusum-content";

const baseUrl = siteConfig.baseUrl;
const c = donusumContent.en;

export const metadata: Metadata = {
  title: c.meta.title,
  description: c.meta.description,
  alternates: {
    canonical: `${baseUrl}${DONUSUM_PATHS.en}`,
    languages: {
      tr: `${baseUrl}${DONUSUM_PATHS.tr}`,
      en: `${baseUrl}${DONUSUM_PATHS.en}`,
      "x-default": `${baseUrl}${DONUSUM_PATHS.tr}`,
    },
  },
  openGraph: {
    title: c.meta.title,
    description: c.meta.description,
    url: `${baseUrl}${DONUSUM_PATHS.en}`,
  },
};

export default async function DigitalTransformationPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") redirect(DONUSUM_PATHS.tr);

  const services = c.outcomes.flatMap((o) =>
    o.items.map((i) => ({ name: i.name, description: i.desc, url: `${baseUrl}${DONUSUM_PATHS.en}` }))
  );

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: c.breadcrumbHome, url: `${baseUrl}/en` },
          { name: c.breadcrumbSelf, url: `${baseUrl}${DONUSUM_PATHS.en}` },
        ]}
      />
      <ServiceListLd items={services} lang="en" />
      <FaqLd items={c.faq} />
      <DonusumPage lang="en" />
    </>
  );
}
