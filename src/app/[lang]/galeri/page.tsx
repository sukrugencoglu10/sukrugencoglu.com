import type { Metadata } from "next";
import { redirect } from "next/navigation";
import GaleriPage from "@/components/sections/galeri/GaleriPage";
import { BreadcrumbLd } from "@/lib/seo/JsonLd";
import { siteConfig } from "@/lib/seo/config";
import { getProjects } from "@/lib/projects-server";
import { galeriContent, GALERI_PATHS } from "@/lib/galeri/content";

const baseUrl = siteConfig.baseUrl;
const c = galeriContent.tr;
const url = `${baseUrl}${GALERI_PATHS.tr}`;

export const metadata: Metadata = {
  title: c.meta.title,
  description: c.meta.description,
  alternates: {
    canonical: url,
    languages: {
      tr: `${baseUrl}${GALERI_PATHS.tr}`,
      en: `${baseUrl}${GALERI_PATHS.en}`,
      "x-default": `${baseUrl}${GALERI_PATHS.tr}`,
    },
  },
  openGraph: { title: c.meta.title, description: c.meta.description, url },
};

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (lang !== "tr") redirect(GALERI_PATHS.en);

  const projects = await getProjects();

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: c.home, url: `${baseUrl}/tr` },
          { name: c.heading, url },
        ]}
      />
      <GaleriPage lang="tr" projects={projects} />
    </>
  );
}
