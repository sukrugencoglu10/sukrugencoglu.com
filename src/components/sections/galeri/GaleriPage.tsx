"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import type { Gallery } from "@/lib/galeri/scene";
import { drawLabel, drawPoster, localize, POSTER_COLORS } from "@/lib/galeri/poster";
import { trackProjectView, trackWhatsAppClick } from "@/lib/gtm";
import { getSlug } from "@/lib/slugs";
import { galeriContent } from "@/lib/galeri/content";
import s from "./galeri.module.css";

type Lang = "tr" | "en";

export default function GaleriPage({ lang, projects }: { lang: Lang; projects: Project[] }) {
  const c = galeriContent[lang];
  const count = projects.length;
  // Az proje olsa da salonda biraz yürünebilsin
  const steps = Math.max(count - 1, 5);

  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const galleryRef = useRef<Gallery | null>(null);
  // Yürüyüş ilerlemesi (0..1) sayfa kaydırmasından bağımsız tutulur; galeri gezilirken sayfa yerinde kalır
  const progressRef = useRef(0);

  const open = useCallback(
    (i: number) => {
      const p = projects[i];
      const t = localize(p, lang);
      setOpenIndex(i);
      dialogRef.current?.showModal();
      trackProjectView({
        project_id: p.id,
        project_company: p.company,
        project_title: t.title,
        project_category: t.category,
      });
    },
    [projects, lang]
  );

  const setProgress = useCallback(
    (p: number) => {
      const next = Math.min(1, Math.max(0, p));
      progressRef.current = next;
      galleryRef.current?.setProgress(next);
      setStep(Math.round(next * steps));
    },
    [steps]
  );

  const scrollSteps = useCallback(
    (n: number) => setProgress(progressRef.current + n / steps),
    [setProgress, steps]
  );

  // Oklar her zaman tam bir tablonun önünde durur; kamera yumuşak geçişi sahne kendisi yapar
  const goToStep = (n: number) => setProgress(n / steps);

  useEffect(() => {
    if (view !== "gallery" || !count) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    let cancelled = false;
    let gallery: Gallery | null = null;

    // Fare tekerleği salonda yürütür; sayfa yalnızca salonun başında/sonunda kayar
    const onWheel = (e: WheelEvent) => {
      if (dialogRef.current?.open || e.ctrlKey) return;
      const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      const p = progressRef.current;
      if ((delta > 0 && p >= 1) || (delta < 0 && p <= 0) || !delta) return;
      e.preventDefault();
      // Bir tablo adımı ≈ ekran yüksekliğinin %40'ı kadar tekerlek
      scrollSteps(delta / (window.innerHeight * 0.4));
    };
    const onKey = (e: KeyboardEvent) => {
      if (dialogRef.current?.open) return;
      if (e.key === "Escape") gallery?.stepBack();
    };

    (async () => {
      try {
        const family = getComputedStyle(document.body).fontFamily;
        const [{ createGallery }] = await Promise.all([
          import("@/lib/galeri/scene"),
          // Afişler canvas'a çizildiği için yazı tipi önceden hazır olmalı
          ...[400, 500, 600, 800].map((w) => document.fonts.load(`${w} 40px ${family}`, "Şğıİ").catch(() => [])),
        ]);
        if (cancelled) return;
        gallery = createGallery({
          canvas,
          posters: projects.map((p, i) => drawPoster(p, i, lang, family, () => gallery?.refreshPoster(i))),
          labels: projects.map((p) => drawLabel(p, lang, family)),
          steps,
          reduceMotion:
            matchMedia("(prefers-reduced-motion: reduce)").matches ||
            document.documentElement.classList.contains("a11y-motion"),
          onFocus: setFocused,
          onOpen: open,
          onDrag: scrollSteps,
        });
        galleryRef.current = gallery;
        gallery.setProgress(progressRef.current);
        stage.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("keydown", onKey);
        setReady(true);
      } catch {
        // WebGL yok ya da sahne yüklenemedi
        if (!cancelled) setView("list");
      }
    })();

    return () => {
      cancelled = true;
      stage.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      gallery?.destroy();
      galleryRef.current = null;
      setReady(false);
      setFocused(null);
    };
  }, [view, count, projects, lang, steps, open, scrollSteps]);

  const switchView = (v: "gallery" | "list") => {
    setView(v);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (!count) {
    return (
      <section className={s.root}>
        <div className={s.list}>
          <h1 className="text-4xl font-extrabold mb-4">{c.heading}</h1>
          <p className="text-lg mb-6">{c.empty}</p>
          <Link href={`/${lang}/${getSlug(lang, "work")}`} className="underline text-lg">
            {c.emptyLink}
          </Link>
        </div>
      </section>
    );
  }

  const toggle = (
    <div className={s.toggle} role="group" aria-label={c.viewLabel}>
      <button aria-pressed={view === "gallery"} onClick={() => switchView("gallery")}>{c.gallery}</button>
      <button aria-pressed={view === "list"} onClick={() => switchView("list")}>{c.list}</button>
    </div>
  );
  const ListTitle = view === "list" ? "h1" : "h2";
  const current = step % count;
  const project = openIndex === null ? null : projects[openIndex];
  const detail = project && localize(project, lang);

  return (
    <section className={s.root}>
      {view === "gallery" && (
        <div>
          <div ref={stageRef} className={s.stage}>
            <canvas ref={canvasRef} className={`${s.canvas} ${ready ? s.ready : ""}`} aria-hidden="true" />
            <div className={s.overlay}>
              <div className={s.arrows}>
                <button className={s.round} aria-label={c.prev} disabled={step === 0} onClick={() => goToStep(step - 1)}>←</button>
                <button className={s.round} aria-label={c.next} disabled={step === steps} onClick={() => goToStep(step + 1)}>→</button>
              </div>
              <div className={s.side}>
                {toggle}
                <p className={`${s.hint} hidden md:block`}>
                  {(focused === null ? c.hintWalk : c.hintFocus).map((l) => (
                    <span key={l} className="block">{l}</span>
                  ))}
                </p>
              </div>
              <div className={s.caption}>
                <div>
                  <p className={s.kicker}>{projects[focused ?? current].company}</p>
                  <h1 className={s.title}>{c.heading}</h1>
                </div>
                {focused === null ? (
                  <button className={s.look} disabled={!ready} onClick={() => galleryRef.current?.focus(current)}>{c.look}</button>
                ) : (
                  <button className={s.look} onClick={() => open(focused)}>{c.open}</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Galeri açıkken gizli ama HTML'de durur: arama motorları içeriği okuyabilir */}
      <div className={s.list} hidden={view !== "list"}>
        <div className={s.listHead}>
          <ListTitle>{c.listHeading}</ListTitle>
          {toggle}
        </div>
        <ul className={s.cards}>
          {projects.map((p, i) => {
            const t = localize(p, lang);
            return (
              <li key={p.id}>
                <button className={s.card} style={{ background: POSTER_COLORS[i % POSTER_COLORS.length] }} onClick={() => open(i)}>
                  <span className="text-xl font-bold">{p.company}</span>
                  <span className={s.cardResult}>{t.result}</span>
                  <span className="text-lg font-semibold mt-8">{t.title}</span>
                  <span className="text-base mt-1">{t.category}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <dialog
        ref={dialogRef}
        className={s.dialog}
        aria-labelledby="galeri-detay"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {project && detail && (
          <>
            <div className="flex items-start justify-between gap-6 mb-8">
              <div>
                <p className="text-lg text-ink-muted">{project.company} · {detail.category}</p>
                <h2 id="galeri-detay" className="text-4xl font-extrabold leading-tight mt-1">{detail.title}</h2>
              </div>
              <button className="text-4xl leading-none w-12 h-12 shrink-0 cursor-pointer" aria-label={c.close} onClick={() => dialogRef.current?.close()}>×</button>
            </div>
            <p className="text-3xl font-extrabold text-accent-dark mb-8">{detail.result}</p>
            {!!project.metrics?.length && (
              <dl className="flex flex-wrap gap-x-12 gap-y-6 py-6 mb-8 border-y border-border">
                {project.metrics.map((m, i) => (
                  <div key={i} className="flex flex-col-reverse">
                    <dt className="text-base text-ink-muted">{(lang === "tr" ? m.labelTR : m.labelEN) || m.labelTR}</dt>
                    <dd className="text-3xl font-extrabold">{m.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {detail.problem && (
              <>
                <h3 className="text-xl font-bold mb-2">{c.problem}</h3>
                <p className="text-lg text-ink-secondary leading-relaxed whitespace-pre-line mb-6">{detail.problem}</p>
              </>
            )}
            {detail.solution && (
              <>
                <h3 className="text-xl font-bold mb-2">{c.solution}</h3>
                <p className="text-lg text-ink-secondary leading-relaxed whitespace-pre-line mb-6">{detail.solution}</p>
              </>
            )}
            {!!project.tags?.length && (
              <p className="text-base text-ink-muted mb-10">{project.tags.join(" · ")}</p>
            )}
            <a
              href={`https://wa.me/905324072694?text=${encodeURIComponent(c.whatsappMessage(project.company))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-full bg-[#086327] text-white text-lg font-semibold px-8 py-4 hover:bg-[#064d1e] transition-colors"
              onClick={() => trackWhatsAppClick({ click_location: "galeri_detay", click_text: c.cta, service_interest: detail.category })}
            >
              {c.cta}
            </a>
          </>
        )}
      </dialog>
    </section>
  );
}
