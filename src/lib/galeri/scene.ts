// 3D galeri sahnesi: kavisli, mum ışıklı koridor. Yalnızca tarayıcıda, dinamik import ile yüklenir.
//
// Ghost Gallery'den uyarlanmıştır (https://github.com/Motionsites-AI/ghost-gallery)
// MIT License — Copyright (c) 2026 MotionSites
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
// associated documentation files (the "Software"), to deal in the Software without restriction,
// including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
// and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
// subject to the following conditions: The above copyright notice and this permission notice shall be
// included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
// WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
// CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
// OTHER DEALINGS IN THE SOFTWARE.

import * as THREE from "three";

export interface GalleryOptions {
  canvas: HTMLCanvasElement;
  posters: HTMLCanvasElement[];
  labels: HTMLCanvasElement[];
  /** Baştan sona kaç tablo adımı yürünecek */
  steps: number;
  reduceMotion: boolean;
  /** Tabloya yaklaşıldığında proje sırası, geri çekilince null */
  onFocus: (index: number | null) => void;
  /** Yaklaşılmış tabloya tekrar tıklandığında */
  onOpen: (index: number) => void;
  /** Yatay sürükleme; değer tablo adımı cinsinden, pozitif = ileri */
  onDrag: (steps: number) => void;
}

export interface Gallery {
  /** 0..1 — sayfa kaydırma ilerlemesi */
  setProgress: (p: number) => void;
  focus: (index: number) => void;
  stepBack: () => void;
  refreshPoster: (index: number) => void;
  destroy: () => void;
}

type Side = "out" | "in";
type Pose = { th: number; r: number; yaw: number; y: number; pitch: number };
type Frame = { index: number; side: Side; angle: number; print: THREE.Mesh };

const R = 18;
const R_IN = 12.2;
const H = 6.2;
const OUTER = 36;
const INNER = 24;
const STEP = (Math.PI * 2) / OUTER;
const PW = 1.36;
const PH = (PW * 4) / 3;
const PY = 1.95;
const WALK_EASE = 0.36;
const GLIDE_MS = 950;

const WALK = { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
const WALK_PORTRAIT = { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 };

const mod = (n: number, m: number) => ((n % m) + m) % m;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, x: c.getContext("2d")! };
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function gradientTexture(stops: [number, string][]) {
  const { c, x } = canvas2d(4, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  return toTexture(c);
}

function floorTexture() {
  const { c, x } = canvas2d(1024, 1024);
  const g = x.createRadialGradient(512, 512, (512 * R_IN) / R, 512, 512, 512);
  g.addColorStop(0, "#16141A");
  g.addColorStop(0.55, "#1F1D24");
  g.addColorStop(1, "#18161C");
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 1024);
  return toTexture(c);
}

function shadowTexture() {
  const { c, x } = canvas2d(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,.5)");
  g.addColorStop(0.25, "rgba(0,0,0,.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

// Çerçevenin üst kenarından duvara yayılan ışık
function glowTexture() {
  const { c, x } = canvas2d(256, 512);
  x.save();
  x.translate(128, 186);
  x.scale(1, 1.3);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 128);
  g.addColorStop(0, "rgba(255,196,120,.95)");
  g.addColorStop(0.32, "rgba(255,196,120,.59)");
  g.addColorStop(0.66, "rgba(255,196,120,.19)");
  g.addColorStop(1, "rgba(255,196,120,0)");
  x.fillStyle = g;
  x.fillRect(-128, -186, 256, 512);
  x.restore();
  x.globalCompositeOperation = "destination-in";
  const v = x.createLinearGradient(0, 0, 0, 512);
  v.addColorStop(0, "rgba(0,0,0,1)");
  v.addColorStop(0.4, "rgba(0,0,0,1)");
  v.addColorStop(0.7, "rgba(0,0,0,.16)");
  v.addColorStop(0.9, "rgba(0,0,0,0)");
  x.fillStyle = v;
  x.fillRect(0, 0, 256, 512);
  return toTexture(c);
}

// Işık düzlemini duvarın kavisine uydurur (+1 dış duvar, -1 iç duvar)
function bentPlane(w: number, h: number, radius: number, sign: number) {
  const geo = new THREE.PlaneGeometry(w, h, 32, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, sign * (radius - Math.sqrt(radius * radius - x * x)));
  }
  return geo;
}

export function createGallery(o: GalleryOptions): Gallery {
  const { canvas, posters, labels } = o;
  const count = posters.length;

  // WebGL yoksa burada hata fırlatır; çağıran liste görünümüne düşer
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#26232C");
  scene.fog = new THREE.Fog("#26232C", 10, 46);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);

  /* ── oda ── */
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, H, 160, 1, true),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      map: gradientTexture([[0, "#1C1A21"], [0.2, "#2A2730"], [0.6, "#2A2730"], [0.86, "#25222B"], [1, "#18161C"]]),
    })
  );
  outerWall.position.y = H / 2;
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R_IN, R_IN, H, 120, 1, true),
    new THREE.MeshBasicMaterial({
      map: gradientTexture([[0, "#1E1C23"], [0.3, "#2E2B35"], [0.8, "#2A2730"], [1, "#1A181F"]]),
    })
  );
  innerWall.position.y = H / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 160), new THREE.MeshBasicMaterial({ map: floorTexture() }));
  floor.rotation.x = -Math.PI / 2;
  const ceiling = new THREE.Mesh(
    new THREE.CircleGeometry(R, 160),
    new THREE.MeshBasicMaterial({ color: "#211E26", side: THREE.BackSide })
  );
  ceiling.rotation.x = -Math.PI / 2;
  ceiling.position.y = H;
  scene.add(outerWall, innerWall, floor, ceiling);

  /* ── tablolar ── */
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const posterTextures = posters.map((c) => {
    const t = toTexture(c);
    t.anisotropy = anisotropy;
    return t;
  });
  const posterMats = posterTextures.map((map) => new THREE.MeshBasicMaterial({ map }));
  const labelMats = labels.map((c) => {
    const map = toTexture(c);
    map.anisotropy = anisotropy;
    return new THREE.MeshBasicMaterial({ map, transparent: true });
  });
  const frameMat = new THREE.MeshBasicMaterial({ color: "#B8893E" });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
  const printGeo = new THREE.PlaneGeometry(PW, PH);
  const shadowGeo = new THREE.PlaneGeometry(PW * 1.25, PH * 1.18);
  const labelGeo = new THREE.PlaneGeometry(PW, (PW * 260) / 960);
  const glowGeo = {
    out: bentPlane(PW * 1.75, PH * 1.6, R - 0.02, 1),
    in: bentPlane(PW * 1.75, PH * 1.6, R_IN + 0.02, -1),
  };

  const frames: Frame[] = [];
  function hang(side: Side, angle: number, index: number) {
    const g = new THREE.Group();
    const r = side === "out" ? R - 0.02 : R_IN + 0.02;
    g.position.set(r * Math.cos(angle), 0, r * Math.sin(angle));
    if (side === "out") g.lookAt(0, 0, 0);
    else g.lookAt(2 * g.position.x, 0, 2 * g.position.z);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    add(glowGeo[side], glowMat, 0, PY + PH * 0.276, 0.005);
    add(shadowGeo, shadowMat, 0.05, PY - 0.06, 0.01);
    add(frameGeo, frameMat, 0, PY, 0.045);
    const print = add(printGeo, posterMats[index], 0, PY, 0.077);
    add(labelGeo, labelMats[index], 0, PY - PH / 2 - 0.3, 0.02);
    scene.add(g);
    frames.push({ index, side, angle, print });
  }
  // İleri yürümek açıyı azaltır; projeler yürüyüş yönünde 0, 1, 2… sırasıyla dizilir
  for (let k = 0; k < OUTER; k++) hang("out", -k * STEP, k % count);
  for (let k = 0; k < INNER; k++) hang("in", -((k + 0.5) * Math.PI * 2) / INNER, (k + Math.ceil(count / 2)) % count);
  const prints = frames.map((f) => f.print);

  /* ── kamera ── */
  let portrait = false;
  // Yürürken seçili tablo sağ önde kalsın diye açı payı
  const lead = () => 0.14 + STEP * (portrait ? 2.9 : 1);
  const walkPose = (th: number): Pose => ({ th, ...(portrait ? WALK_PORTRAIT : WALK) });
  const focusPose = (th: number, side: Side): Pose => {
    const d = portrait ? 3.5 : 4.26;
    return {
      th,
      r: side === "out" ? R - d : R_IN + d,
      yaw: side === "out" ? Math.PI / 2 : -Math.PI / 2,
      y: PY - (portrait ? 0.68 : 0.45),
      pitch: 0,
    };
  };
  const look = new THREE.Vector3();
  function applyPose(p: Pose) {
    const c = Math.cos(p.th);
    const s = Math.sin(p.th);
    camera.position.set(p.r * c, p.y, p.r * s);
    look.set(
      p.r * c + Math.cos(p.yaw) * s + Math.sin(p.yaw) * c,
      p.y + p.pitch,
      p.r * s - Math.cos(p.yaw) * c + Math.sin(p.yaw) * s
    );
    camera.lookAt(look);
  }

  /* ── durum ── */
  let mode: "walk" | "glide" | "focus" = "walk";
  let progress = 0;
  let th = 0;
  let pose: Pose = walkPose(0);
  let glide: { from: Pose; to: () => Pose; t0: number; done: () => void } | null = null;
  let focused: Frame | null = null;
  let dirty = true;
  const target = () => lead() - progress * o.steps * STEP;

  function startGlide(to: () => Pose, done: () => void) {
    glide = { from: { ...pose }, to, t0: performance.now(), done };
    mode = "glide";
  }
  function focusFrame(f: Frame) {
    // Kameranın kısa yoldan gitmesi için en yakın eş açı
    const a = f.angle + Math.round((pose.th - f.angle) / (Math.PI * 2)) * Math.PI * 2;
    focused = f;
    startGlide(() => focusPose(a, f.side), () => (mode = "focus"));
    o.onFocus(f.index);
  }
  function stepBack() {
    if (!focused) return;
    focused = null;
    th = target();
    startGlide(() => walkPose(target()), () => {
      th = target();
      mode = "walk";
    });
    o.onFocus(null);
  }

  /* ── girdi ── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(e: PointerEvent): Frame | null {
    // Oran kullanıldığı için <html> üzerindeki zoom sonucu etkilemez
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([innerWall, ...prints], false)[0];
    return frames.find((f) => f.print === hit?.object) ?? null;
  }
  let drag: { id: number; x: number; y: number; last: number; moved: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button === 0) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) {
      if (e.pointerType === "mouse") canvas.style.cursor = pick(e) ? "pointer" : "grab";
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      drag.moved = true;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      stepBack();
    }
    if (drag.moved) {
      o.onDrag(((drag.last - e.clientX) / canvas.getBoundingClientRect().width) * (portrait ? 4 : 8));
      drag.last = e.clientX;
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.moved;
    drag = null;
    canvas.style.cursor = "grab";
    if (moved) return;
    const f = pick(e);
    if (focused) {
      if (f === focused) o.onOpen(f.index);
      else if (f) focusFrame(f);
      else stepBack();
    } else if (f) focusFrame(f);
  };
  const onCancel = () => (drag = null);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  /* ── boyut ve döngü ── */
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const zoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * zoom);
    renderer.setSize(w, h, false);
    portrait = w < h;
    camera.aspect = w / h;
    camera.fov = portrait ? 70 : 56;
    camera.updateProjectionMatrix();
    if (mode === "focus" && focused) pose = focusPose(pose.th, focused.side);
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  th = target();

  let raf = 0;
  let last = 0;
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (mode === "walk") {
      const d = target() - th;
      if (Math.abs(d) > 1e-5) {
        th += d * (o.reduceMotion ? 1 : 1 - Math.exp(-dt / WALK_EASE));
        dirty = true;
      }
      pose = walkPose(th);
    } else if (mode === "glide" && glide) {
      const t = o.reduceMotion ? 1 : Math.min(1, Math.max(0, now - glide.t0) / GLIDE_MS);
      const a = glide.from;
      const b = glide.to();
      const travel = 1 - Math.pow(1 - t, 4);
      const settle = 1 - Math.pow(1 - t, 3);
      pose = {
        th: lerp(a.th, b.th, travel),
        r: lerp(a.r, b.r, settle),
        yaw: lerp(a.yaw, b.yaw, 1 - Math.pow(1 - t, 2)),
        y: lerp(a.y, b.y, settle),
        pitch: lerp(a.pitch, b.pitch, settle),
      };
      dirty = true;
      if (t >= 1) {
        const { done } = glide;
        glide = null;
        done();
      }
    }
    // Hareket yokken GPU'yu yorma
    if (dirty) {
      dirty = false;
      applyPose(pose);
      renderer.render(scene, camera);
    }
  }
  // Galeri ekranda değilken döngüyü durdur
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(canvas);

  return {
    setProgress(p) {
      if (p === progress) return;
      progress = p;
      if (focused) stepBack();
    },
    focus(index) {
      const here = mod(-pose.th, Math.PI * 2);
      const dist = (f: Frame) => {
        const d = Math.abs(mod(-f.angle, Math.PI * 2) - here);
        return Math.min(d, Math.PI * 2 - d);
      };
      const best = frames
        .filter((f) => f.side === "out" && f.index === index)
        .sort((a, b) => dist(a) - dist(b))[0];
      if (best) focusFrame(best);
    },
    stepBack,
    refreshPoster(index) {
      posterTextures[index].needsUpdate = true;
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.geometry.dispose();
        const mat = obj.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      renderer.dispose();
    },
  };
}
