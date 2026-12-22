// Tu muñeca drag: se monta con las fotos del armario. De cada look se usa el maniquí entero (con la piel teñida), de
// cada peluca solo el pelo y, en medio, una cara maquillada. Las medidas y las máscaras están en images/muneca
// (salen de tools/muneca, que las calcula a partir de las fotos).
import { MODELOS, PIELES, ropaDe, type PerfilRopa } from "../core/perfil";

type RGB = [number, number, number];
interface Datos { caras: RGB[]; /** ojo izq., ojo der., mentón (x, y de 0 a 1) y ancho de la cara */ pelo: Record<string, number[]>; /** centro, altura y ancho del cuello */ look: Record<string, [number, number, number]> }
export interface Vestida extends PerfilRopa { color?: string }

const DIR = "./images/muneca/", ARM = "./images/armario/";
// La cara: 360 × 600, con los ojos y el mentón siempre en el mismo sitio
const CARA = { w: 360, h: 600, ojos: 232, menton: 424, ancho: 258, cuello: 104, base: 478 };
let datosP: Promise<Datos> | null = null;
const datos = () => (datosP ||= fetch(`${DIR}datos.json`).then((r) => r.json()).catch((e) => { datosP = null; throw e; }));

const fotos = new Map<string, Promise<HTMLImageElement | null>>();
function foto(src: string): Promise<HTMLImageElement | null> {
  let p = fotos.get(src);
  if (!p) {
    p = new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { fotos.delete(src); ok(null); }; im.src = src; });
    fotos.set(src, p);
  }
  return p;
}
const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctxDe = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

/** Piezas ya preparadas (piel teñida, maniquí quitado). Pocas: cada una ocupa memoria. */
const hechas = new Map<string, Promise<HTMLCanvasElement | null>>();
function pieza(k: string, f: () => Promise<HTMLCanvasElement | null>) {
  let p = hechas.get(k);
  if (p) { hechas.delete(k); hechas.set(k, p); return p; }
  p = f().then((c) => { if (!c) hechas.delete(k); return c; });
  hechas.set(k, p);
  if (hechas.size > 24) hechas.delete(hechas.keys().next().value!);
  return p;
}
const dePix = (im: HTMLImageElement, w: number, h: number) => { const c = lienzo(w, h), g = ctxDe(c); g.drawImage(im, 0, 0, c.width, c.height); return { c, g, d: g.getImageData(0, 0, c.width, c.height) }; };

const vestido = (id: string, piel: RGB) => pieza(`l:${id}:${piel}`, async () => {
  const [im, ma] = await Promise.all([foto(`${ARM}${id}.webp`), foto(`${DIR}look/${id}.webp`)]);
  if (!im) return null;
  const { c, g, d } = dePix(im, im.naturalWidth, im.naturalHeight);
  if (ma) {
    const m = dePix(ma, c.width, c.height).d.data, p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const t = m[i] > 24 ? m[i] / 255 : 0;
      if (t) {
        // El maniquí es blanco: su luz (con algo más de contraste) pinta la piel
        const l = Math.min(1.06, (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 226);
        for (let k = 0; k < 3; k++) p[i + k] += (piel[k] * l - p[i + k]) * t;
      }
      if (m[i + 1] > 24) p[i + 3] *= 1 - m[i + 1] / 255;
    }
    g.putImageData(d, 0, 0);
  }
  return c;
});
const peluca = (id: string) => pieza(`p:${id}`, async () => {
  const [im, ma] = await Promise.all([foto(`${ARM}${id}.webp`), foto(`${DIR}pelo/${id}.webp`)]);
  if (!im || !ma) return null;
  const { c, g, d } = dePix(im, im.naturalWidth, im.naturalHeight), m = dePix(ma, c.width, c.height).d.data, p = d.data;
  for (let i = 0; i < p.length; i += 4) if (m[i] > 20) p[i + 3] *= 1 - Math.min(1, m[i] / 235);
  g.putImageData(d, 0, 0);
  return c;
});
/** El hueco de la cara relleno de pelo en sombra: va detrás de la cabeza para que no se vea el fondo. */
const nuca = (id: string, menton: number) => pieza(`n:${id}`, async () => {
  const [im, ma] = await Promise.all([foto(`${ARM}${id}.webp`), foto(`${DIR}pelo/${id}.webp`)]);
  if (!im || !ma) return null;
  const { c, g, d } = dePix(ma, im.naturalWidth / 2, im.naturalHeight / 2), o = dePix(im, c.width, c.height).d.data, p = d.data;
  const s = [0, 0, 0]; let n = 1;
  for (let i = 0; i < p.length; i += 40) if (p[i] < 20 && o[i + 3] > 200) { s[0] += o[i]; s[1] += o[i + 1]; s[2] += o[i + 2]; n++; }
  const col = s.map((x) => (x / n) * 0.42);
  for (let y = 0, i = 0; y < c.height; y++) {
    const f = Math.max(0, Math.min(1, (menton * c.height - y) / (c.height * 0.05) + 1));
    for (let x = 0; x < c.width; x++, i += 4) { const a = o[i + 3] > 90 && p[i] > 20 ? Math.min(255, p[i] * 1.4) * f : 0; p[i] = col[0]; p[i + 1] = col[1]; p[i + 2] = col[2]; p[i + 3] = a; }
  }
  g.putImageData(d, 0, 0);
  return c;
});
const cara = (n: number, base: RGB, piel: RGB) => pieza(`c:${n}:${piel}`, async () => {
  const im = await foto(`${DIR}cara/${n}.webp`);
  if (!im) return null;
  const { c, g, d } = dePix(im, CARA.w, CARA.h), p = d.data, k = piel.map((v, i) => v / base[i]);
  for (let i = 0; i < p.length; i += 4) {
    // Lo muy blanco (el eyeliner blanco) y lo muy oscuro cambian menos que la piel
    const l = (p[i] + p[i + 1] + p[i + 2]) / 3, sat = Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]);
    const w = l > 228 && sat < 20 && base[1] < 210 ? 0.8 : sat > 105 ? 0.6 : 1;
    for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * (1 + (k[j] - 1) * w));
  }
  g.putImageData(d, 0, 0);
  return c;
});
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** Pinta la muñeca entera (o solo el busto) en un lienzo. Devuelve si ha podido. */
export async function pinta(cv: HTMLCanvasElement, v: Vestida, o: { busto?: boolean; fondo?: boolean } = {}): Promise<boolean> {
  const vez = String(Number(cv.dataset.vez || 0) + 1);
  cv.dataset.vez = vez;
  const D = await datos();
  const n = ((Number(v.modelo) || 0) % MODELOS.length + MODELOS.length) % MODELOS.length;
  const R = ropaDe(v), piel = hex(PIELES[R.piel] || PIELES[0]);
  const idL = D.look[R.look] ? R.look : MODELOS[n].look, idP = D.pelo[R.peluca] ? R.peluca : MODELOS[n].peluca;
  const [L, P, N, C, Z, A] = await Promise.all([vestido(idL, piel), peluca(idP), nuca(idP, D.pelo[idP][5]), cara(n, D.caras[n], piel), !o.busto && R.zapatos ? foto(`${ARM}${R.zapatos}.webp`) : null, !o.busto && R.acc ? foto(`${ARM}${R.acc}.webp`) : null]);
  if (cv.dataset.vez !== vez) return false; // ya se ha pedido otra
  if (!L || !C) return false;
  const W = cv.width, H = cv.height;
  // Todo en píxeles de la foto del look; luego se encuadra
  const [nx, ny, nw] = D.look[idL], cx = nx * L.width, cy = ny * L.height;
  const s = (Math.max(0.054, Math.min(0.07, nw)) * L.height) / CARA.cuello;
  const hx = (x: number) => cx + (x - CARA.w / 2) * s, hy = (y: number) => cy + (y - CARA.base) * s;
  let pel: [number, number, number, number] | null = null;
  if (P) {
    const [ix, iy, dx, dy, mx, my, fw] = D.pelo[idP], ox = (ix + dx) / 2, oy = (iy + dy) / 2;
    const sx = (CARA.ancho * s) / (fw * P.width);
    const sy = Math.max(sx * 0.85, Math.min(sx * 1.18, ((CARA.menton - CARA.ojos) * s) / Math.max(1, (my - oy) * P.height)));
    pel = [hx(CARA.w / 2) - ((ox + mx) / 2) * P.width * sx, hy(CARA.menton) - my * P.height * sy, P.width * sx, P.height * sy];
  }
  const alto0 = Math.min(0, hy(34), pel ? pel[1] : 1e9), g = ctxDe(cv);
  let k: number, tx: number, ty: number;
  if (o.busto) {
    const arriba = Math.max(hy(424) - 760 * s, Math.min(hy(20), pel ? pel[1] : 1e9)), abajo = hy(424) + 215 * s;
    k = (H * 0.97) / (abajo - arriba); tx = W / 2 - cx * k; ty = H * 0.03 - arriba * k;
  } else {
    k = Math.min((H * 0.95) / (L.height - alto0), (W * 1.12) / L.width); tx = W / 2 - (cx * 0.6 + L.width * 0.2) * k; ty = H * 0.975 - L.height * k;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.imageSmoothingQuality = "high";
  if (o.fondo) {
    const c = hex(v.color || "#e0458f"), f = g.createRadialGradient(W / 2, H * 0.35, 10, W / 2, H * 0.45, H * 0.8);
    f.addColorStop(0, `rgb(${c.map((x) => Math.round(x * 0.55 + 90))})`); f.addColorStop(1, `rgb(${c.map((x) => Math.round(x * 0.28))})`);
    g.fillStyle = f; g.fillRect(0, 0, W, H);
  }
  if (!o.busto) {
    g.fillStyle = "rgba(20,3,31,.28)"; g.beginPath(); g.ellipse(tx + (L.width / 2) * k, H * 0.972, Math.min(W * 0.46, L.width * k * 0.5), H * 0.018, 0, 0, 7); g.fill();
  }
  g.setTransform(k, 0, 0, k, tx, ty);
  const cab = () => g.drawImage(C, hx(0), hy(0), CARA.w * s, CARA.h * s);
  if (N && pel) g.drawImage(N, ...pel);
  cab();
  g.drawImage(L, 0, 0);
  // La cara, otra vez por delante (cuellos altos y tocados del look quedan detrás)
  if (N && pel) g.drawImage(N, ...pel);
  g.save(); g.beginPath(); g.ellipse(hx(180), hy(232), 142 * s, 198 * s, 0, 0, 7); g.clip(); cab(); g.restore();
  if (P && pel) g.drawImage(P, ...pel);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const suelo = (im: HTMLImageElement, x: number, an: number) => { const q = Math.min((W * an) / im.naturalWidth, (H * 0.17) / im.naturalHeight), w = im.naturalWidth * q, h = im.naturalHeight * q; g.save(); g.shadowColor = "rgba(20,3,31,.45)"; g.shadowBlur = W * 0.02; g.shadowOffsetY = W * 0.008; g.drawImage(im, x < 0.5 ? W * x : W * x - w, H * 0.985 - h, w, h); g.restore(); };
  if (A) suelo(A, 0.03, 0.27);
  if (Z) suelo(Z, 0.97, 0.3);
  return true;
}

const retratos = new Map<string, Promise<string>>();
/** Retrato (busto) o cuerpo entero como imagen, para usarla de foto de reina. */
export function imagen(v: Vestida, cuerpo = false): Promise<string> {
  const k = JSON.stringify([v.modelo, v.ropa, v.color, cuerpo]);
  let p = retratos.get(k);
  if (!p) {
    p = (async () => {
      const c = cuerpo ? lienzo(520, 780) : lienzo(400, 480);
      if (!(await pinta(c, v, { busto: !cuerpo, fondo: !cuerpo }))) throw new Error("sin fotos");
      return c.toDataURL("image/webp", 0.86);
    })();
    p.catch(() => retratos.delete(k));
    retratos.set(k, p);
    if (retratos.size > 60) retratos.delete(retratos.keys().next().value!);
  }
  return p;
}
(window as unknown as { DFTC_MUNECA: unknown }).DFTC_MUNECA = { pinta, imagen };
