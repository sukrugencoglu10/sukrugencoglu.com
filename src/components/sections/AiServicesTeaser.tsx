"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import Badge from "@/components/ui/Badge";
import { getSlug } from "@/lib/slugs";

export default function AiServicesTeaser({ inline = false, showCta = true, badge }: { inline?: boolean; showCta?: boolean; badge?: string }) {
  const { t, lang } = useLanguage();

  const content = (
    <div className={`flex flex-col items-center text-center gap-5 ${inline ? "" : "max-w-3xl mx-auto"}`}>
      <Badge color="orange">{badge ?? t.services.badge}</Badge>

      {/* Logolar */}
      <div className="flex justify-center items-center gap-4 sm:gap-6 flex-wrap opacity-90">
        <img src="/Claude_AI_logo.svg" alt="Claude AI" width={186} height={40} loading="lazy" decoding="async" className="h-8 sm:h-10 w-auto object-contain transition-transform hover:scale-110" />
        <img src="/Google_Gemini_logo_2025.svg" alt="Google Gemini" width={177} height={40} loading="lazy" decoding="async" className="h-8 sm:h-10 w-auto object-contain transition-transform hover:scale-110" />
        <img src="/antigravity-color.svg" alt="Google Antigravity" width={28} height={28} loading="lazy" decoding="async" className="h-6 sm:h-7 w-auto object-contain transition-transform hover:scale-110" />
        <img src="/ChatGPT-Logo.svg" alt="ChatGPT" width={36} height={36} loading="lazy" decoding="async" className="h-7 sm:h-9 w-auto object-contain transition-transform hover:scale-110" />
        <img src="/illustrator.svg" alt="Adobe Illustrator" width={40} height={40} loading="lazy" decoding="async" className="h-8 sm:h-10 w-auto object-contain transition-transform hover:scale-110 rounded-lg" />
      </div>

      {/* Başlık */}
      <h2 className={`font-extrabold text-ink tracking-tight leading-snug ${inline ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"}`}>
        {lang === "tr" ? (
          <>
            İşletmenizin İhtiyacına Özel<br />
            Yapay Zeka Tabanlı<br className="sm:hidden" /> Yazılım Altyapıları<br />
            <span className="text-orange">Kuruyoruz</span>
          </>
        ) : (
          <>
            Custom AI-Powered Software<br />
            Infrastructures Built<br />
            <span className="text-orange">for Your Business</span>
          </>
        )}
      </h2>

      {/* Buton */}
      {showCta && (
        <Link
          href={`/${lang}/${getSlug(lang, "contact")}`}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-orange bg-white text-ink text-sm font-semibold hover:text-orange transition-colors duration-200"
        >
          {t.nav.cta}
        </Link>
      )}
    </div>
  );

  // inline modda section wrapper olmadan döner
  if (inline) return content;

  return (
    <section className="bg-white border-b border-border py-16 sm:py-20">
      <div className="container-site">{content}</div>
    </section>
  );
}
