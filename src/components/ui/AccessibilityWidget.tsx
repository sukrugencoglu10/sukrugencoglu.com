"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { pushToDataLayer } from "@/lib/gtm";
import {
  A11Y_DEFAULTS,
  A11Y_STORAGE_KEY,
  FONT_SCALES,
  applyA11y,
  loadA11y,
  type A11yPrefs,
  type ColorMode,
} from "@/lib/a11y";

type ToggleKey = Exclude<keyof A11yPrefs, "fontScale" | "color">;

const TEXT = {
  tr: {
    open: "Erişilebilirlik ayarlarını aç",
    close: "Erişilebilirlik ayarlarını kapat",
    title: "Erişilebilirlik",
    subtitle: "Siteyi kendinize göre ayarlayın",
    textSize: "Yazı boyutu",
    decrease: "Yazıyı küçült",
    increase: "Yazıyı büyüt",
    contentTitle: "İçerik ve okuma",
    colorTitle: "Renk ve kontrast",
    navTitle: "Gezinme",
    toggles: {
      lineHeight: "Satır aralığı",
      letterSpacing: "Harf aralığı",
      readableFont: "Okunabilir yazı tipi",
      highlightLinks: "Bağlantıları vurgula",
      textToSpeech: "Sesli okuma",
      readingMask: "Okuma maskesi",
      focusRing: "Belirgin odak",
      stopAnimations: "Animasyonları durdur",
      bigCursor: "Büyük imleç",
    } as Record<ToggleKey, string>,
    colors: {
      none: "Normal",
      contrast: "Yüksek kontrast",
      dark: "Koyu mod",
      grayscale: "Gri tonlama",
      lowsat: "Düşük doygunluk",
    } as Record<ColorMode, string>,
    ttsHint: "Sesli okuma açıkken okunmasını istediğiniz metne tıklayın.",
    ttsUnsupported: "Tarayıcınız sesli okumayı desteklemiyor.",
    reset: "Tüm ayarları sıfırla",
    note: "Ayarlarınız bu cihazda saklanır.",
  },
  en: {
    open: "Open accessibility settings",
    close: "Close accessibility settings",
    title: "Accessibility",
    subtitle: "Adjust the site to suit you",
    textSize: "Text size",
    decrease: "Decrease text size",
    increase: "Increase text size",
    contentTitle: "Content and reading",
    colorTitle: "Color and contrast",
    navTitle: "Navigation",
    toggles: {
      lineHeight: "Line height",
      letterSpacing: "Letter spacing",
      readableFont: "Readable font",
      highlightLinks: "Highlight links",
      textToSpeech: "Read aloud",
      readingMask: "Reading mask",
      focusRing: "Strong focus",
      stopAnimations: "Stop animations",
      bigCursor: "Big cursor",
    } as Record<ToggleKey, string>,
    colors: {
      none: "Normal",
      contrast: "High contrast",
      dark: "Dark mode",
      grayscale: "Grayscale",
      lowsat: "Low saturation",
    } as Record<ColorMode, string>,
    ttsHint: "With read aloud on, click any text to hear it.",
    ttsUnsupported: "Your browser doesn't support read aloud.",
    reset: "Reset all settings",
    note: "Your settings are saved on this device.",
  },
};

const ICONS: Record<ToggleKey | "access" | "close" | "reset", ReactNode> = {
  access: (
    <>
      <circle cx="12" cy="4.5" r="2" fill="currentColor" stroke="none" />
      <path d="M4 8.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2M12 9.7V15m0 0l-3 6m3-6l3 6" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  reset: <path d="M4 12a8 8 0 108-8 8.3 8.3 0 00-5.7 2.3L4 8.5M4 4v4.5h4.5" />,
  lineHeight: <path d="M11 6h9M11 12h9M11 18h9M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2" />,
  letterSpacing: <path d="M5 16l3-9 3 9M6 13.5h4M14 7h5l-5 9h5M3 20h18M3 20l2-1.5M3 20l2 1.5M21 20l-2-1.5M21 20l-2 1.5" />,
  readableFont: <path d="M4 19l5-14h1l5 14M6.5 13h7M17 19v-7m0 0a2.5 2.5 0 015 0v7m-5-3.5h5" />,
  highlightLinks: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
  textToSpeech: <path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />,
  readingMask: <path d="M3 4h18v5H3zM3 15h18v5H3zM6 12h12" />,
  focusRing: <path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M9 12h6" />,
  stopAnimations: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM10 9v6M14 9v6" />,
  bigCursor: <path d="M5 3l13 10-6 1 3.5 6.5-2.5 1.3-3.5-6.6L5 19z" />,
};

function Icon({ name, className = "w-5 h-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const CONTENT_TOGGLES: ToggleKey[] = ["lineHeight", "letterSpacing", "readableFont", "highlightLinks", "textToSpeech", "readingMask"];
const NAV_TOGGLES: ToggleKey[] = ["focusRing", "stopAnimations", "bigCursor"];
const COLOR_MODES: ColorMode[] = ["none", "contrast", "dark", "grayscale", "lowsat"];
const READABLE = "p, li, h1, h2, h3, h4, h5, h6, dd, dt, blockquote, td, th, label, summary";

function isDefault(p: A11yPrefs) {
  return (Object.keys(A11Y_DEFAULTS) as (keyof A11yPrefs)[]).every((k) => p[k] === A11Y_DEFAULTS[k]);
}

export default function AccessibilityWidget() {
  const { lang } = useLanguage();
  const t = TEXT[lang === "en" ? "en" : "tr"];
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(A11Y_DEFAULTS);
  const [ttsSupported, setTtsSupported] = useState(true);
  const [maskY, setMaskY] = useState<number | null>(null);
  // Site genelinde html { zoom: 67% } var; panel boyutları bu değere göre hesaplanır.
  const [rootZoom, setRootZoom] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Kayıtlı ayarları yükle (init script <html>'e zaten uyguladı; burada state'i eşitliyoruz)
  // (localStorage sunucuda yok; hydration uyumsuzluğu olmasın diye mount sonrası okunur)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(loadA11y());
    setTtsSupported("speechSynthesis" in window);
    setRootZoom(parseFloat(getComputedStyle(document.documentElement).zoom || "1") || 1);
  }, []);

  const commit = (next: A11yPrefs, setting: string, value: unknown) => {
    setPrefs(next);
    applyA11y(next);
    try {
      if (isDefault(next)) localStorage.removeItem(A11Y_STORAGE_KEY);
      else localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* gizli mod vb. — ayar yalnızca bu sayfada geçerli olur */
    }
    pushToDataLayer("a11y_setting_change", { a11y_setting: setting, a11y_value: String(value) });
  };

  const toggle = (k: ToggleKey) => commit({ ...prefs, [k]: !prefs[k] }, k, !prefs[k]);
  const setFont = (i: number) => commit({ ...prefs, fontScale: i }, "fontScale", FONT_SCALES[i]);
  const setColor = (c: ColorMode) => commit({ ...prefs, color: c }, "color", c);
  const reset = () => commit(A11Y_DEFAULTS, "reset", true);

  // Aç / kapat: odak yönetimi, Esc ve dışarı tıklama
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Okuma maskesi: imlecin etrafında okunacak bir şerit bırakıp gerisini karartır
  useEffect(() => {
    if (!prefs.readingMask) return;
    const zoom = parseFloat(getComputedStyle(document.documentElement).zoom || "1") || 1;
    const onMove = (e: MouseEvent | TouchEvent) => {
      const y = "touches" in e ? e.touches[0]?.clientY : e.clientY;
      if (y != null) setMaskY(y / zoom);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onMove);
    };
  }, [prefs.readingMask]);

  // Sesli okuma: açıkken tıklanan metin bloğunu okur
  useEffect(() => {
    if (!prefs.textToSpeech || !ttsSupported) return;
    const synth = window.speechSynthesis;
    let current: HTMLElement | null = null;
    const clear = () => {
      current?.classList.remove("a11y-speaking");
      current = null;
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest("#a11y-widget")) return;
      const el = target.closest<HTMLElement>(READABLE);
      const text = el?.innerText.trim();
      if (!el || !text) return;
      synth.cancel();
      clear();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "en" ? "en-US" : "tr-TR";
      const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang === "en" ? "en" : "tr"));
      if (voice) u.voice = voice;
      u.onend = clear;
      u.onerror = clear;
      current = el;
      el.classList.add("a11y-speaking");
      synth.speak(u);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      synth.cancel();
      clear();
    };
  }, [prefs.textToSpeech, ttsSupported, lang]);

  const active = !isDefault(prefs);
  const BAND = 70;
  const MASK_BG = "rgba(0, 0, 0, 0.65)";

  return (
    <div id="a11y-widget" lang={lang}>
      {prefs.readingMask && maskY !== null && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-x-0 top-0 pointer-events-none z-[2147482999]"
            style={{ height: Math.max(0, maskY - BAND), background: MASK_BG }}
          />
          <div
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 pointer-events-none z-[2147482999]"
            style={{ top: maskY + BAND, background: MASK_BG }}
          />
        </>
      )}

      <div ref={rootRef}>
        <button
          ref={buttonRef}
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            if (!open) pushToDataLayer("a11y_widget_open", {});
          }}
          aria-label={open ? t.close : t.open}
          aria-expanded={open}
          aria-controls="a11y-panel"
          title={t.title}
          className="fixed bottom-12 left-8 md:bottom-6 md:left-6 z-[2147483001] flex items-center justify-center w-[72px] h-[72px] md:w-14 md:h-14 rounded-full bg-blue text-white shadow-xl hover:bg-blue-light transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-orange"
        >
          <Icon name="access" className="w-9 h-9 md:w-7 md:h-7" />
          {active && (
            <span className="absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-orange ring-2 ring-white" aria-hidden="true" />
          )}
        </button>

        {open && (
          <div
            id="a11y-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="a11y-title"
            style={{
              // vh/vw birimleri html zoom'u ile küçüldüğü için zoom'a bölerek gerçek ekran boyutuna göre sınırlıyoruz
              width: `min(400px, calc(${100 / rootZoom}vw - 1.5rem))`,
              maxHeight: `calc(${88 / rootZoom}vh - 120px)`,
            }}
            className="fixed z-[2147483001] left-3 md:left-6 bottom-[130px] md:bottom-24 overflow-y-auto overscroll-contain rounded-2xl bg-white text-ink border border-border shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-blue text-white px-5 py-4">
              <div>
                <h2 id="a11y-title" className="text-lg font-extrabold leading-tight">
                  {t.title}
                </h2>
                <p className="text-xs text-white/80">{t.subtitle}</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => {
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                aria-label={t.close}
                className="rounded-lg p-1.5 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-5">
              {/* Yazı boyutu */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">{t.textSize}</div>
                <div className="flex items-center gap-2 rounded-xl border border-border p-1.5">
                  <button
                    type="button"
                    onClick={() => setFont(prefs.fontScale - 1)}
                    disabled={prefs.fontScale === 0}
                    aria-label={t.decrease}
                    className="h-10 w-12 rounded-lg bg-surface-secondary font-extrabold text-ink hover:bg-surface-tertiary disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    A−
                  </button>
                  <div className="flex-1 text-center text-sm font-bold tabular-nums" aria-live="polite">
                    %{FONT_SCALES[prefs.fontScale]}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFont(prefs.fontScale + 1)}
                    disabled={prefs.fontScale === FONT_SCALES.length - 1}
                    aria-label={t.increase}
                    className="h-10 w-12 rounded-lg bg-surface-secondary text-lg font-extrabold text-ink hover:bg-surface-tertiary disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    A+
                  </button>
                </div>
              </div>

              <ToggleGroup title={t.contentTitle} keys={CONTENT_TOGGLES} prefs={prefs} labels={t.toggles} onToggle={toggle} />
              {prefs.textToSpeech && (
                <p className="-mt-3 text-xs text-ink-secondary" role="status">
                  {ttsSupported ? t.ttsHint : t.ttsUnsupported}
                </p>
              )}

              {/* Renk modları */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2" id="a11y-color-title">
                  {t.colorTitle}
                </div>
                <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="a11y-color-title">
                  {COLOR_MODES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={prefs.color === c}
                      onClick={() => setColor(c)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                        prefs.color === c
                          ? "border-blue bg-blue text-white"
                          : "border-border bg-white text-ink hover:border-blue"
                      } ${c === "none" ? "col-span-2" : ""}`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                        style={{
                          background:
                            c === "none"
                              ? "linear-gradient(135deg,#ff6b00 50%,#12b347 50%)"
                              : c === "contrast"
                              ? "linear-gradient(135deg,#000 50%,#fff 50%)"
                              : c === "dark"
                              ? "#111"
                              : c === "grayscale"
                              ? "linear-gradient(135deg,#555 50%,#bbb 50%)"
                              : "linear-gradient(135deg,#c9a38a 50%,#9bbfa6 50%)",
                        }}
                      />
                      {t.colors[c]}
                    </button>
                  ))}
                </div>
              </div>

              <ToggleGroup title={t.navTitle} keys={NAV_TOGGLES} prefs={prefs} labels={t.toggles} onToggle={toggle} />

              <button
                type="button"
                onClick={reset}
                disabled={!active}
                className="flex items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-bold text-ink hover:border-orange hover:text-orange disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Icon name="reset" className="w-4 h-4" />
                {t.reset}
              </button>
              <p className="text-center text-xs text-ink-muted -mt-2">{t.note}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleGroup({
  title,
  keys,
  prefs,
  labels,
  onToggle,
}: {
  title: string;
  keys: ToggleKey[];
  prefs: A11yPrefs;
  labels: Record<ToggleKey, string>;
  onToggle: (k: ToggleKey) => void;
}) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">{title}</div>
      <div className="grid grid-cols-2 gap-2">
        {keys.map((k) => {
          const on = prefs[k];
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(k)}
              className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm font-semibold leading-tight transition-colors ${
                on ? "border-blue bg-blue text-white" : "border-border bg-white text-ink hover:border-blue"
              }`}
            >
              <Icon name={k} className="w-6 h-6" />
              {labels[k]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
