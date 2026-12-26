// Perfil en móvil: los botones − y + de las habilidades, las pestañas Muñeca/Estadísticas y Volver
// deben medir unos 40 px reales en pantalla (no 13 a 28) y no desbordar. Uso: node tools/e2e-perfil-tactil.mjs http://localhost:4173/
import { chromium } from "playwright";
const URL = process.argv[2] || "http://localhost:4173/";
const MIN = 36;
const V = { "iPhone SE": [375, 667], "iPhone 14": [390, 844], "Pixel 7": [412, 915] };
const stub = () => {
  let real;
  const H = (v) => ({ maquillaje: v, baile: v, canto: v, costura: v, comedia: v, interpretacion: v, improvisacion: v, lipsync: v, carisma: v, moda: v });
  const perfil = { user_id: "u-me", username: "pablojvm", drag_name: "Paca Garla", frase: "Hola", estilo: "Rara", ciudad: "Granada", color: "#7b3fc4", modelo: 2, marco: "liso", habilidades: H(2), ropa: {}, updated_at: "2026-01-01" };
  const amiga = { ...perfil, user_id: "u2", username: "beatricia", drag_name: "Bea Tricia", habilidades: H(3) };
  Object.defineProperty(window, "DFTC_PERFIL", { configurable: true, get() { return real; }, set(v) {
    real = v;
    Object.defineProperty(v, "disponible", { get() { return true; } });
    v.miPerfil = async () => perfil;
    v.guardar = async (p) => ({ ok: true, perfil: { ...perfil, ...p } });
    v.libre = async () => true;
    v.amigas = async () => [amiga];
    v.perfil = async () => amiga;
    v.amistades = async () => []; v.bloqueos = async () => []; v.sinLeer = async () => ({}); v.avisos = async () => []; v.pendientes = async () => 0; v.chat = async () => []; v.buscar = async () => [];
  } });
};
const medir = (sel) => (s) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return { n: (e.dataset.k || e.dataset.pag || e.id) + (e.dataset.d || ""), w: Math.round(r.width), h: Math.round(r.height), der: Math.round(r.right) }; });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const fallos = [];
for (const [nombre, [w, h]] of Object.entries(V)) for (const horiz of [false, true]) {
  const vw = horiz ? h : w, vh = horiz ? w : h, tag = `${nombre}${horiz ? " horizontal" : " vertical"}`;
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(stub);
  const p = await ctx.newPage();
  const marco = async () => { for (let i = 0; i < 40; i++) { const f = p.frames().find((x) => x.url().includes("clasico")); if (f) return f; await p.waitForTimeout(100); } };
  const abrir = async (sec) => { await p.goto(URL); await p.waitForTimeout(1800); await p.click(".nx-menu-btn"); await p.waitForTimeout(300); await p.getByText(sec).first().click(); await p.waitForTimeout(1500); return marco(); };
  const revisa = async (f, sel, que) => {
    const r = await f.evaluate(medir(sel), sel);
    if (!r.length) fallos.push(`${tag}: no hay ${que}`);
    for (const x of r) { if (x.w < MIN || x.h < MIN) fallos.push(`${tag}: ${que} ${x.n} mide ${x.w}x${x.h}`); if (x.der > vw + 1) fallos.push(`${tag}: ${que} ${x.n} se sale (${x.der} > ${vw})`); }
  };
  let f = await abrir("Perfil");
  await f.locator('[data-pag="stats"]').click();
  await p.waitForTimeout(500);
  await revisa(f, "[data-pag]", "pestaña");
  await revisa(f, ".pf-mas", "botón − o +");
  if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fallos.push(`${tag}: desborda en horizontal`);
  f = await abrir("Social");
  await f.locator("[data-uid]").first().click();
  await p.waitForTimeout(600);
  await revisa(f, "#pf-back", "Volver");
  await ctx.close();
}
await b.close();
if (fallos.length) { console.log("FALLA:\n" + fallos.join("\n")); process.exit(1); }
console.log("OK: objetivos táctiles de 36 px o más en todas las vistas");
