import Link from "next/link";
import Badge from "@/components/ui/Badge";
import RoiCalculator from "./RoiCalculator";
import WhatsAppCta from "./WhatsAppCta";
import { donusumContent, type Outcome } from "@/lib/donusum-content";

const OUTCOME_STYLE: Record<Outcome["key"], { dot: string; ring: string; text: string }> = {
  cost: { dot: "bg-accent", ring: "border-accent/30", text: "text-accent-dark" },
  efficiency: { dot: "bg-blue", ring: "border-blue/30", text: "text-blue" },
  revenue: { dot: "bg-orange", ring: "border-orange/30", text: "text-orange-dark" },
};

export default function DonusumPage({ lang }: { lang: "tr" | "en" }) {
  const c = donusumContent[lang];
  const packagesHref = `/${lang}/paketler`;

  return (
    <>
      {/* Hero */}
      <section className="bg-white border-b border-border">
        <div className="container-site py-14 sm:py-20">
          <nav className="text-xs text-ink-secondary mb-8" aria-label="Breadcrumb">
            <Link href={`/${lang}`} className="hover:text-orange">
              {c.breadcrumbHome}
            </Link>
            <span className="mx-2">/</span>
            <span>{c.breadcrumbSelf}</span>
          </nav>
          <div className="max-w-3xl">
            <Badge color="orange">{c.hero.badge}</Badge>
            <h1 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
              {c.hero.title} <span className="text-orange">{c.hero.highlight}</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-ink-secondary leading-relaxed max-w-2xl">
              {c.hero.subtitle}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <WhatsAppCta
                label={c.hero.primaryCta}
                message={c.cta.whatsappMessage}
                location="donusum_hero"
              />
              <a
                href="#hesapla"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-border bg-white text-ink text-sm font-semibold hover:border-orange hover:text-orange transition-colors"
              >
                {c.hero.secondaryCta} ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Beceri ve altyapı açığı */}
      <section className="bg-surface-secondary border-b border-border py-14 sm:py-20">
        <div className="container-site grid lg:grid-cols-2 gap-8 lg:gap-14 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-6">
              {c.gap.title}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {c.gap.stats.map((s) => (
                <div key={s.value} className="bg-white rounded-2xl border border-border p-5">
                  <div className="text-4xl sm:text-5xl font-extrabold text-orange tabular-nums">
                    {s.value}
                  </div>
                  <p className="mt-2 text-sm text-ink-secondary leading-relaxed">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-muted">{c.gap.source}</p>
          </div>
          <div className="bg-ink text-white rounded-2xl p-6 sm:p-8">
            <h3 className="text-xl sm:text-2xl font-extrabold mb-3">{c.gap.answerTitle}</h3>
            <p className="text-white/85 leading-relaxed">{c.gap.answer}</p>
          </div>
        </div>
      </section>

      {/* Üç sonuç */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-site">
          <header className="max-w-3xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-3">
              {c.outcomesTitle}
            </h2>
            <p className="text-ink-secondary leading-relaxed">{c.outcomesSubtitle}</p>
          </header>
          <div className="grid lg:grid-cols-3 gap-6">
            {c.outcomes.map((o) => {
              const s = OUTCOME_STYLE[o.key];
              return (
                <article
                  key={o.key}
                  className={`rounded-2xl border ${s.ring} bg-white p-6 flex flex-col gap-5`}
                >
                  <div>
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
                      <h3 className="text-xl font-extrabold text-ink">{o.title}</h3>
                    </div>
                    <p className="text-sm text-ink-secondary">{o.tagline}</p>
                  </div>
                  <ul className="flex flex-col gap-4">
                    {o.items.map((it) => (
                      <li key={it.name} className="border-t border-border pt-4">
                        <h4 className="font-bold text-ink mb-1">{it.name}</h4>
                        <p className="text-sm text-ink-secondary leading-relaxed mb-2">{it.desc}</p>
                        <p className={`text-sm font-semibold ${s.text}`}>
                          {c.resultLabel}: {it.result}
                        </p>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ROI hesaplayıcı */}
      <section id="hesapla" className="bg-surface-secondary border-y border-border py-14 sm:py-20 scroll-mt-20">
        <div className="container-site">
          <header className="max-w-3xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-3">
              {c.roi.title}
            </h2>
            <p className="text-ink-secondary leading-relaxed">{c.roi.subtitle}</p>
          </header>
          <RoiCalculator t={c.roi} lang={lang} />
        </div>
      </section>

      {/* Sektörler */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-site">
          <header className="max-w-3xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-3">
              {c.sectorsTitle}
            </h2>
            <p className="text-ink-secondary leading-relaxed">{c.sectorsSubtitle}</p>
          </header>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {c.sectors.map((s) => (
              <div key={s.name} className="rounded-2xl border border-border bg-surface-secondary/50 p-5">
                <h3 className="font-extrabold text-ink mb-3">{s.name}</h3>
                <ul className="flex flex-col gap-2.5">
                  {s.items.map((i) => (
                    <li key={i} className="flex gap-2 text-sm text-ink-secondary leading-relaxed">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Süreç + çalışma modelleri */}
      <section className="bg-surface-secondary border-y border-border py-14 sm:py-20">
        <div className="container-site">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-8">
            {c.processTitle}
          </h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
            {c.process.map((p) => (
              <li key={p.step} className="bg-white rounded-2xl border border-border p-5">
                <div className="text-sm font-extrabold text-orange mb-2 tabular-nums">{p.step}</div>
                <h3 className="font-extrabold text-ink mb-1.5">{p.name}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{p.desc}</p>
              </li>
            ))}
          </ol>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-8">
            {c.modelsTitle}
          </h2>
          <div className="grid lg:grid-cols-3 gap-5">
            {c.models.map((m) => (
              <div
                key={m.name}
                className={`rounded-2xl p-6 ${
                  m.tag ? "bg-ink text-white" : "bg-white border border-border"
                }`}
              >
                {m.tag && (
                  <span className="inline-block mb-3 rounded-full bg-orange px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                    {m.tag}
                  </span>
                )}
                <h3 className={`text-lg font-extrabold mb-2 ${m.tag ? "text-white" : "text-ink"}`}>
                  {m.name}
                </h3>
                <p className={`text-sm leading-relaxed ${m.tag ? "text-white/80" : "text-ink-secondary"}`}>
                  {m.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SSS */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-site max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-6">
            {c.faqTitle}
          </h2>
          <div className="divide-y divide-border border-y border-border">
            {c.faq.map((f) => (
              <details key={f.question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
                  {f.question}
                  <span className="text-orange text-xl leading-none transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-ink-secondary leading-relaxed">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink py-14 sm:py-20">
        <div className="container-site max-w-3xl text-center">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            {c.cta.title}
          </h2>
          <p className="text-white/80 leading-relaxed mb-8">{c.cta.subtitle}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <WhatsAppCta label={c.cta.whatsapp} message={c.cta.whatsappMessage} location="donusum_footer" />
            <Link
              href={packagesHref}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-white/40 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              {c.cta.packages} →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
