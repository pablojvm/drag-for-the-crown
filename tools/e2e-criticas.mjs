// Las críticas a tu reina son de esta semana: aunque la IA copie lo que le dijo en el capítulo 1, no se repite.
//   node tools/e2e-criticas.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const CLASICO = new globalThis.URL("clasico.html", process.argv[2] || "http://localhost:4173/").href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
const c = await browser.newContext({ viewport: { width: 1280, height: 860 } }); await seeded(c, 7); const p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message)); await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
const clic = (s) => p.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s);
await p.goto(CLASICO); await p.waitForTimeout(800); await clic("#btn-story"); await p.waitForTimeout(400); await clic(".franchise-card"); await p.waitForTimeout(800); await clic(".season-card"); await p.waitForTimeout(500);
await p.evaluate(() => document.querySelectorAll("#queen-grid > *")[1].click()); await p.waitForTimeout(200); await clic("#btn-start"); await p.waitForTimeout(900);
for (const fin = Date.now() + 120000; Date.now() < fin && !(await p.evaluate(() => !!(JSON.parse(localStorage.getItem("dftc-story-save") || "null") || {}).phase)); ) {
  await p.evaluate(() => { const q = (s) => document.querySelector(s), nx = q("#ls-next"), f = q(".ls-sel li:not(.ok)"); if (nx && !nx.disabled) return nx.click(); if (f) { f.click(); return q("#ls-loan").click(); } const mem = q(".mem-card:not(.open):not(.done)"); if (mem) return mem.click(); for (const s of ["#dr-go", ".at-opt", "#rw-done", ".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next", "#hub-skip", "[data-o]", "[data-st]", "[data-p]", ".dc-opt:not(.picked):not(.dim)", ".es-opt", "#pa-go", ".mq-c", ".sg-opt", ".rw-opt", "[data-j]", "[data-qa]", "#lv-done", "#mini-btn.go", "#pz-btn", ".bl-pad", ".story-card .btn-primary"]) { const e = q(s); if (e) return e.click(); } });
  await p.waitForTimeout(40);
}
const VIEJA = "Tu elección del lote de materiales fue floja y ese patrón de cartón no aguantaba la costura.";
await p.evaluate((VIEJA) => {
  const d = JSON.parse(localStorage.getItem("dftc-story-save")); d.ep = 3; d.out = [...(d.out || []), ...d.rivals.slice(5)]; d.rivals = d.rivals.slice(0, 5);
  const r = (j) => [{ ep: 1, op: "dudas", t: VIEJA, consejo: "Más costura" }, { ep: 2, op: "dudas", t: VIEJA, consejo: "Más costura" }];
  Object.assign(d, { curTipo: "rusical", curEpTipo: 3, curTitulo: "El Rusical", team: null, cGroups: null, inv: null, jueces: { mem: { host: r(), judge: r(), ambrossi: r(), calvo: r() }, sim: {} }, lastLook: { cat: "España en Eurovisión", best: "Body de Chanel", worst: "Body de Chanel", piezas: ["Body de Chanel"], concepto: "SloMo" } }); d.flags = { ...d.flags, prepped: 1 };
  d.phase = { ep: 3, stage: "results", tipo: "rusical", titulo: "El Rusical", score: 60, parts: { reto: 60, pasarela: 60 }, bonus: 0 }; localStorage.setItem("dftc-story-save", JSON.stringify(d));
}, VIEJA);
await p.goto(CLASICO); await p.waitForTimeout(700);
// Una IA que hace lo peor: devolver tal cual lo de otra semana
await p.evaluate((VIEJA) => { window.__peticiones = []; IA.ready = () => true; IA.chat = async (s, u) => { window.__peticiones.push(s + "\n" + u); return /Devuelve JSON con "supreme"/.test(u) ? { supreme: { t: VIEJA }, ana: { t: VIEJA }, javi: { t: VIEJA } } : null; }; }, VIEJA);
await clic("#btn-story"); await p.waitForTimeout(400); await clic("#story-continue");
const frases = []; for (const fin = Date.now() + 90000; Date.now() < fin; ) {
  const t = await p.evaluate(() => ({ f: document.querySelector(".dlg-text")?.innerText || "", v: !!document.querySelector(".verdict") })); if (t.v) break;
  await p.waitForTimeout(260); const f = await p.evaluate(() => document.querySelector(".dlg-text")?.innerText || ""); if (f && frases.at(-1) !== f) frases.push(f);
  await p.evaluate(() => { for (const s of ["#ut-skip", ".dlg-choices button[data-k]", ".dlg", "#story-next", "#story-go", "[data-o]", ".story-card .btn-primary"]) { const e = document.querySelector(s); if (e && !document.querySelector(".verdict")) { e.click(); break; } } });
}
const pet = await p.evaluate(() => window.__peticiones.find((x) => /Devuelve JSON con "supreme"/.test(x)) || "");
ok(!!pet && /Body de Chanel/.test(pet) && /España en Eurovisión/.test(pet), "a los jueces se les cuenta lo de esta semana (pasarela y lo que llevas)", pet.slice(0, 400));
ok(!/lote de materiales/.test(pet), "y no se les enseñan sus críticas de otras semanas");
ok(frases.length > 6 && !frases.some((f) => /lote de materiales/.test(f)), "si la IA repite la crítica del capítulo 1, no llega a decirse", frases.join(" | ").slice(0, 900));
ok(!errs.length, "sin errores", errs.join(" | ")); await browser.close(); console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien"); process.exit(mal ? 1 : 0);
