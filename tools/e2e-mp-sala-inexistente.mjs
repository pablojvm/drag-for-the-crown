// Unirse a una sala con código inexistente: debe avisar y volver al formulario del código (no quedarse en «Entrando...»).
// Uso: node tools/e2e-mp-sala-inexistente.mjs http://localhost:4173/ ws://localhost:2599
import { chromium } from "playwright";
const base = process.argv[2] || "http://localhost:4173/";
const ws = process.argv[3] || "ws://localhost:2599";
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
await p.goto(base + "clasico.html?mpfast&mpserver=" + encodeURIComponent(ws));
await p.waitForTimeout(1500);
for (let i = 0; i < 8 && !(await p.$("#mp-code")); i++) { await p.evaluate(() => document.querySelector("#btn-mp")?.click()); await p.waitForTimeout(900); }
await p.fill("#mp-code", "ZZZZZ");
await p.click("#mp-join");
let ok = false;
try { await p.waitForSelector("#mp-fail-back", { timeout: 20000 }); ok = true; } catch {}
if (!ok) { console.error("FALLO: sigue en «Entrando en la sala» sin avisar"); await b.close(); process.exit(1); }
const txt = await p.evaluate(() => document.querySelector("#story-body")?.innerText || "");
await p.click("#mp-fail-back");
await p.waitForSelector("#mp-code", { timeout: 5000 });
console.log("OK: avisa («" + txt.replace(/\s+/g, " ").slice(0, 80) + "») y vuelve al formulario");
await b.close();
