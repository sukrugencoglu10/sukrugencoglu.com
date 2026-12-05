// Erişilebilirlik paneli ayarları: tip, varsayılanlar, <html>'e uygulama ve
// sayfa boyanmadan önce çalışan init script'i.

export const A11Y_STORAGE_KEY = "a11y-prefs-v1";

export type ColorMode = "none" | "contrast" | "dark" | "grayscale" | "lowsat";

export type A11yPrefs = {
  fontScale: number; // 0..4
  lineHeight: boolean;
  letterSpacing: boolean;
  readableFont: boolean;
  highlightLinks: boolean;
  focusRing: boolean;
  stopAnimations: boolean;
  bigCursor: boolean;
  readingMask: boolean;
  textToSpeech: boolean;
  color: ColorMode;
};

export const A11Y_DEFAULTS: A11yPrefs = {
  fontScale: 0,
  lineHeight: false,
  letterSpacing: false,
  readableFont: false,
  highlightLinks: false,
  focusRing: false,
  stopAnimations: false,
  bigCursor: false,
  readingMask: false,
  textToSpeech: false,
  color: "none",
};

export const FONT_SCALES = [100, 110, 120, 135, 150];

// prefs anahtarı → <html> üzerindeki sınıf
export const A11Y_CLASS_MAP = {
  lineHeight: "a11y-lh",
  letterSpacing: "a11y-ls",
  readableFont: "a11y-font",
  highlightLinks: "a11y-links",
  focusRing: "a11y-focus",
  stopAnimations: "a11y-motion",
  bigCursor: "a11y-cursor",
  textToSpeech: "a11y-tts",
} as const;

export function applyA11y(p: A11yPrefs) {
  const root = document.documentElement;
  (Object.keys(A11Y_CLASS_MAP) as (keyof typeof A11Y_CLASS_MAP)[]).forEach((k) => {
    root.classList.toggle(A11Y_CLASS_MAP[k], Boolean(p[k]));
  });
  root.style.fontSize = p.fontScale > 0 ? `${FONT_SCALES[p.fontScale]}%` : "";
  if (p.color !== "none") root.setAttribute("data-a11y-color", p.color);
  else root.removeAttribute("data-a11y-color");
}

export function loadA11y(): A11yPrefs {
  try {
    const raw = localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return A11Y_DEFAULTS;
    return { ...A11Y_DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return A11Y_DEFAULTS;
  }
}

// applyA11y'nin bağımsız kopyası: kayıtlı ayarlar ilk boyamadan önce uygulanır,
// böylece yazı boyutu veya renk modu sayfa açılırken "zıplamaz".
export const A11Y_INIT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  A11Y_STORAGE_KEY
)})||"null");if(!p)return;var r=document.documentElement,m=${JSON.stringify(
  A11Y_CLASS_MAP
)},s=${JSON.stringify(FONT_SCALES)};for(var k in m){if(p[k])r.classList.add(m[k]);}if(p.fontScale>0&&s[p.fontScale])r.style.fontSize=s[p.fontScale]+"%";if(p.color&&p.color!=="none")r.setAttribute("data-a11y-color",p.color);}catch(e){}})();`;
