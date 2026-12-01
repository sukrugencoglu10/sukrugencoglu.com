"use client";

import { useState } from "react";
import Link from "next/link";
import PaketCard, { type Paket } from "@/components/ui/PaketCard";

export default function PaketlerClient({
  initialPaketler,
  lang = "tr",
}: {
  initialPaketler: Paket[];
  lang?: string;
}) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = Array.from(
    new Set(initialPaketler.map((p) => p.category).filter(Boolean) as string[])
  );
  const filtered = activeCategory
    ? initialPaketler.filter((p) => p.category === activeCategory)
    : initialPaketler;

  return (
    <div className="min-h-screen bg-surface-secondary/20">
      <div className="container-site py-12 sm:py-16">
        <nav className="text-xs text-ink-secondary mb-6">
          <Link href={`/${lang}`} className="hover:text-orange">
            Ana Sayfa
          </Link>
          <span className="mx-2">/</span>
          <span>Paketler</span>
        </nav>

        <header className="max-w-2xl mb-10">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight mb-3">
            {lang === "tr" ? "Hazır Paketler" : "Productized Packages"}
          </h1>
          <p className="text-base text-ink-secondary leading-relaxed">
            {lang === "tr"
              ? "Sabit kapsam, şeffaf fiyat. Tek seferlik kurulum + aylık bakım modeli. Online ödeme yok — onay sonrası fatura + EFT."
              : "Fixed scope, transparent pricing. One-time setup + monthly maintenance. No online payment — invoice + bank transfer after approval."}
          </p>
        </header>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                activeCategory === null
                  ? "bg-ink text-white border-ink"
                  : "bg-white text-ink-secondary border-border hover:border-orange hover:text-orange"
              }`}
            >
              Tümü
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition uppercase tracking-wider cursor-pointer ${
                  activeCategory === cat
                    ? "bg-ink text-white border-ink"
                    : "bg-white text-ink-secondary border-border hover:border-orange hover:text-orange"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="py-20 text-center text-ink-secondary text-sm bg-white rounded-2xl border border-dashed border-border">
            {lang === "tr"
              ? "Şu an yayında paket bulunmuyor."
              : "No packages available right now."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filtered.map((p, idx) => (
              <PaketCard key={p.slug} paket={p} lang={lang} priority={idx < 2} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
