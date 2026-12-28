// Móvil: los botones fijos (sonido y pausa) no tapan la cabecera de la portada, los avisos ni los títulos (#50 y #51),
// y siguen siendo fáciles de pulsar. Reúne las pruebas de las PR #54 y #55.
//   node tools/e2e-sonido.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0;
const ok = (c, t, extra = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + extra}`); if (!c) mal++; };
// Qué hay debajo de los botones fijos. De los títulos cuenta el texto, no la caja (que ocupa todo el ancho)
const tapado = (p, sel, por = "#hud-buttons button") => p.evaluate(([sel, por]) => {
  const cruza = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  const fijos = [...document.querySelectorAll(por)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === "visible");
  const rects = (e) => { if (!/^H\d$/.test(e.tagName)) return [e.getBoundingClientRect()]; const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
  return [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && rects(e).some((r) => fijos.some((f) => f !== e && cruza(r, f.getBoundingClientRect())))).map((e) => e.id || e.className || e.tagName);
}, [sel, por]);
const lado = (p, id) => p.evaluate((id) => { const r = document.querySelector(id).getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }, id);
const aviso = (p) => p.evaluate(() => Toast.show("🏆 Debut de una reina con nombre largo", "+50 rudollars"));

for (const [w, h] of [[375, 667], [390, 844], [412, 915], [768, 1024], [667, 375], [1366, 768]]) {
  const t = `${w}x${h}`, vertical = h > w;
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  const errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  await seeded(p);
  await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await p.goto(new URL("clasico.html", BASE).href);
  await p.waitForSelector("#btn-social", { timeout: 30000 });
  await p.waitForTimeout(800);
  let r = await tapado(p, ".menu-top button, .menu-top-right > *");
  ok(!r.length, `${t} portada: el sonido no tapa la cabecera`, r.join(", "));
  if (vertical) {
    ok(await lado(p, "#btn-mute") >= 38, `${t}: el botón de sonido mide 38 px o más`, String(await lado(p, "#btn-mute")));
    await p.evaluate(() => document.querySelector("#btn-story").click());
    await p.waitForSelector(".franchise-card");
    await p.waitForTimeout(600);
    await aviso(p); await p.waitForTimeout(500);
    r = await tapado(p, ".screen.active .title, #toasts .toast, .franchise-card");
    ok(!r.length, `${t} franquicias: ni el título ni el aviso quedan tapados`, r.join(", "));
    r = await tapado(p, ".screen.active .title", "#btn-franchise-back");
    ok(!r.length, `${t} franquicias: «Volver» no tapa el título`, r.join(", "));
    if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${t}.png` });
    await p.evaluate(() => UI.show("game")); await p.waitForTimeout(300);
    const g = await p.evaluate(() => { const e = document.querySelector("#btn-pause"); return e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible"; });
    ok(g && await lado(p, "#btn-pause") >= 38, `${t} arcade: la pausa se ve y mide 38 px o más`, String(g));
  }
  ok(!errores.length, `${t} sin errores`, errores.join(" | "));
  await p.close();
}
await browser.close();
console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien");
process.exit(mal ? 1 : 0);
