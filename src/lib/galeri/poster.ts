// Vaka çalışması verisinden tablo (afiş) ve duvar etiketi çizer.
import type { Project } from "@/lib/projects";

type Lang = "tr" | "en";

export const POSTER_COLORS = ["#0e5c2c", "#1a4c74", "#5f2567", "#8f1d4a", "#8a3a05", "#1f3a4d"];

export function localize(p: Project, lang: Lang) {
  const tr = lang === "tr";
  return {
    title: (tr ? p.titleTR : p.titleEN) || p.titleTR || "",
    category: (tr ? p.categoryTR : p.categoryEN) || p.categoryTR || "",
    result: (tr ? p.resultTR : p.resultEN) || p.resultTR || "",
    problem: (tr ? p.problemTR : p.problemEN) || p.problemTR || "",
    solution: (tr ? p.solutionTR : p.solutionEN) || p.solutionTR || "",
  };
}

function wrap(x: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && x.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Metni verilen kutuya sığan en büyük puntoyla satırlara böler. */
function fit(
  x: CanvasRenderingContext2D, text: string, font: (px: number) => string,
  width: number, maxLines: number, from: number, to: number
) {
  for (let px = from; ; px -= 4) {
    x.font = font(px);
    const lines = wrap(x, text, width);
    const ok = lines.length <= maxLines && lines.every((l) => x.measureText(l).width <= width);
    if (ok || px <= to) return { px, lines: lines.slice(0, maxLines) };
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // canvas'ı kirletmesin; CORS izni yoksa baş harf kalır
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function drawPoster(p: Project, i: number, lang: Lang, family: string, onLogo: () => void) {
  const W = 768;
  const H = 1024;
  const M = 64;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  const t = localize(p, lang);
  const locale = lang === "tr" ? "tr-TR" : "en-US";

  x.fillStyle = POSTER_COLORS[i % POSTER_COLORS.length];
  x.fillRect(0, 0, W, H);
  // Üstten gelen galeri ışığı
  const light = x.createRadialGradient(W / 2, -80, 0, W / 2, -80, H * 1.1);
  light.addColorStop(0, "rgba(255,214,150,.38)");
  light.addColorStop(1, "rgba(0,0,0,.28)");
  x.fillStyle = light;
  x.fillRect(0, 0, W, H);

  // Logo karosu
  const S = 176;
  x.fillStyle = "#fff";
  x.beginPath();
  x.roundRect(M, M, S, S, 28);
  x.fill();
  x.fillStyle = POSTER_COLORS[i % POSTER_COLORS.length];
  x.font = `800 104px ${family}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText((p.company || "?").charAt(0).toLocaleUpperCase(locale), M + S / 2, M + S / 2 + 6);
  x.textAlign = "left";
  x.textBaseline = "alphabetic";

  // Ana sonuç
  x.fillStyle = "#fff";
  const result = fit(x, t.result || p.company, (px) => `800 ${px}px ${family}`, W - 2 * M, 3, 132, 56);
  // Son satır alt çizginin üstünde sabit kalır, metin yukarı doğru büyür
  result.lines.forEach((l, k) => x.fillText(l, M, 746 - (result.lines.length - 1 - k) * result.px * 1.02));

  // Alt künye
  x.fillStyle = "rgba(255,255,255,.55)";
  x.fillRect(M, 800, W - 2 * M, 2);
  x.fillStyle = "#fff";
  const title = fit(x, t.title, (px) => `600 ${px}px ${family}`, W - 2 * M, 2, 44, 32);
  title.lines.forEach((l, k) => x.fillText(l, M, 860 + k * title.px * 1.15));
  x.fillStyle = "rgba(255,255,255,.8)";
  x.font = `500 30px ${family}`;
  x.fillText(t.category, M, H - 42, W - 2 * M);

  if (p.logo) {
    loadImage(p.logo)
      .then((img) => {
        const pad = 18;
        const w = img.naturalWidth || S;
        const h = img.naturalHeight || S;
        const k = Math.min((S - 2 * pad) / w, (S - 2 * pad) / h);
        x.fillStyle = "#fff";
        x.beginPath();
        x.roundRect(M, M, S, S, 28);
        x.fill();
        x.drawImage(img, M + (S - w * k) / 2, M + (S - h * k) / 2, w * k, h * k);
        onLogo();
      })
      .catch(() => {});
  }
  return c;
}

export function drawLabel(p: Project, lang: Lang, family: string) {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 260;
  const x = c.getContext("2d")!;
  const t = localize(p, lang);
  x.fillStyle = "#F2ECE2";
  x.font = `600 68px ${family}`;
  x.fillText(p.company, 4, 80, 950);
  x.globalAlpha = 0.75;
  x.font = `400 46px ${family}`;
  x.fillText(t.category, 4, 148, 950);
  return c;
}
