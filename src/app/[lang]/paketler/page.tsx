import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import PaketlerClient from "@/components/sections/PaketlerClient";
import type { Paket } from "@/components/ui/PaketCard";
import { siteConfig } from "@/lib/seo/config";

const baseUrl = siteConfig.baseUrl;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const isTR = lang === "tr";
  const title = isTR
    ? "Hazır Paketler | Şükrü Gençoğlu"
    : "Productized Packages | Şükrü Gençoğlu";
  const description = isTR
    ? "Sabit kapsam, şeffaf fiyat. Veri analizi, sunucu taraflı takip, raporlama ve SEO paketleri."
    : "Fixed scope, transparent pricing. Data analytics, server-side tracking, reporting, and SEO packages.";

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}/${lang}/paketler`,
      languages: {
        tr: `${baseUrl}/tr/paketler`,
        en: `${baseUrl}/en/paketler`,
        "x-default": `${baseUrl}/tr/paketler`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/${lang}/paketler`,
    },
  };
}

const getPublishedPaketler = unstable_cache(
  async (): Promise<Paket[]> => {
    try {
      const supabase = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      const { data } = await supabase
        .from("paketler")
        .select("items")
        .eq("id", 1)
        .maybeSingle();

      if (!Array.isArray(data?.items)) return [];
      return (data.items as Paket[])
        .filter((p) => p.published)
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    } catch {
      return [];
    }
  },
  ["paketler-published"],
  { revalidate: 300 }
);

export default async function PaketlerPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const paketler = await getPublishedPaketler();

  return <PaketlerClient initialPaketler={paketler} lang={lang} />;
}
