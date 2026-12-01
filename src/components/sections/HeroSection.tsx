'use client';

import { useLanguage } from '@/context/LanguageContext';
import MasonryGallery from '@/components/ui/MasonryGallery';
import HeroServiceCards from '@/components/ui/HeroServiceCards';
import Link from 'next/link';
import { getSlug } from '@/lib/slugs';
import { trackWhatsAppClick } from '@/lib/gtm';

export default function HeroSection() {
  const { t, lang } = useLanguage();

  return (
    <section
      id='home'
      className="flex flex-col h-[calc(100vh/0.67-65px)] border-b border-[#e879a0]/25"
    >
      {/* Ana içerik satırı */}
      <div className="flex flex-row items-center justify-between gap-4 max-w-[1440px] mx-auto px-[5%] flex-1 w-full overflow-hidden">

      {/* Sol: Metin */}
      <div className={`${lang === 'en' ? 'w-[65%] lg:w-[55%]' : 'w-[50%] lg:w-[42%]'} z-10 relative flex flex-col items-start text-left shrink-0`}>
        <p
          className="text-[0.72rem] font-bold text-[#666] tracking-[1.5px] uppercase mb-6 block"
        >
          {t.hero.eyebrow}
        </p>

        <h1
          className="font-extrabold leading-[1.1] tracking-tight mb-8 text-[#111] text-[clamp(1.875rem,3.5vw,3.375rem)]"
        >
          <span className={lang === 'tr' ? "md:whitespace-nowrap" : ""}>
            {t.hero.headline_start}{" "}
            {/* Kayan kelimeler sadece görsel; arama motorları ve ekran okuyucular tek kelimeyi okur */}
            <span className="scrolling-words text-[#b38600]" aria-hidden="true">
              <span className="scrolling-words-inner">
                <span className="word">{t.hero.word1}</span>
                <span className="word">{t.hero.word2}</span>
                <span className="word">{t.hero.word1}</span>
              </span>
            </span>
            <span className="sr-only">{t.hero.word1}</span>
          </span>
          {lang === 'tr' ? (
            <>
              <br className="hidden md:block" />
              <span className="md:hidden"> </span>
            </>
          ) : (
            " "
          )}
          {t.hero.headline_end.includes('<br />') ? (
            <span dangerouslySetInnerHTML={{ __html: t.hero.headline_end }} />
          ) : (
            t.hero.headline_end
          )}
        </h1>

        <div className="flex items-center justify-start gap-4 lg:gap-6">
          <a
            href={`https://wa.me/905324072694?text=${encodeURIComponent(t.contact.whatsapp_message)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick({
              click_location: "hero_cta",
              click_text: t.hero.cta_primary,
            })}
            className="bg-[#0b8032] text-white py-[13px] px-[26px] rounded-[4px] no-underline font-semibold text-[0.9rem] inline-block transition-all duration-200 hover:bg-[#096b29] hover:-translate-y-[2px] whitespace-nowrap"
          >
            {t.hero.cta_primary}
          </a>

          <Link
            href="#hizmetlerimiz"
            className="text-[#666] underline text-[0.85rem] font-medium transition-colors duration-200 hover:text-[#111] whitespace-nowrap"
          >
            {t.hero.cta_secondary}
          </Link>
        </div>
      </div>

      {/* Sağ: Görsel kolaj — mobil için de görünür, biraz küçültülmüş */}
      <div className={`w-[50%] lg:w-[52%] flex justify-center lg:block origin-center ${lang === 'en' ? 'scale-[1.38] sm:scale-[1.15]' : 'scale-[1.20] sm:scale-100'} -ml-16 pr-8 sm:ml-0 sm:pr-0`}>
        <div className="w-full relative">
          <MasonryGallery />
          <div className="hidden md:block">
            <HeroServiceCards />
          </div>
        </div>
      </div>

      </div>{/* /Ana içerik satırı */}
    </section>
  );
}
