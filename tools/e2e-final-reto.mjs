// Final por reto: valoraciones (siempre buenas) a cada finalista, quién gana el reto, quién pasa, lip sync y track record con sus ELIM.
//   node tools/e2e-final-reto.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const CLASICO = new globalThis.URL("clasico.html", process.argv[2] || "http://localhost:4173/").href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
const c = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await seeded(c, 9); const p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message)); await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
const clic = (s) => p.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s);
await p.goto(CLASICO); await p.waitForTimeout(800); await clic("#btn-story"); await p.waitForTimeout(400); await clic(".franchise-card"); await p.waitForTimeout(800); await clic(".season-card"); await p.waitForTimeout(500);
await p.evaluate(() => document.querySelectorAll("#queen-grid > *")[1].click()); await p.waitForTimeout(200); await clic("#btn-start"); await p.waitForTimeout(900);
for (const fin = Date.now() + 120000; Date.now() < fin && !(await p.evaluate(() => !!(JSON.parse(localStorage.getItem("dftc-story-save") || "null") || {}).phase)); ) {
  await p.evaluate(() => { const q = (s) => document.querySelector(s), nx = q("#ls-next"), f = q(".ls-sel li:not(.ok)"); if (nx && !nx.disabled) return nx.click(); if (f) { f.click(); return q("#ls-loan").click(); } const mem = q(".mem-card:not(.open):not(.done)"); if (mem) return mem.click(); for (const s of ["#dr-go", ".at-opt", "#rw-done", ".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next", "#hub-skip", "[data-o]", "[data-st]", "[data-p]", ".dc-opt:not(.picked):not(.dim)", ".es-opt", "#pa-go", ".mq-c", ".sg-opt", ".rw-opt", "[data-j]", "[data-qa]", "#lv-done", "#mini-btn.go", "#pz-btn", ".bl-pad", ".story-card .btn-primary"]) { const e = q(s); if (e) return e.click(); } });
  await p.waitForTimeout(40);
}
const pase = await p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem("dftc-story-save")), T = {}; d.ep = 8; d.out = [...(d.out || []), ...d.rivals.slice(3)]; d.rivals = d.rivals.slice(0, 3);
  const L = { me: ["WIN", "SAFE", "HIGH", "WIN", "HIGH", "SAFE", "HIGH", "BTM2"], [d.rivals[0]]: ["SAFE", "HIGH", "SAFE", "HIGH", "SAFE", "WIN", "WIN", "WIN"], [d.rivals[1]]: ["HIGH", "LOW", "SAFE", "SAFE", "BTM2", "BTM2", "BTM2", "HIGH"], [d.rivals[2]]: ["SAFE", "BTM2", "SAFE", "HIGH", "SAFE", "SAFE", "SAFE", "LOW"] };
  Object.entries(L).forEach(([k, l]) => (T[k] = Object.fromEntries(l.map((x, i) => [i + 1, x])))); d.track = T; d.epNames = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((e) => [e, "Reto " + e]));
  d.flags = { ...d.flags, prepped: 1, finalFmt: "reto", finalTipo: "makeover", pase: d.rivals[0] };
  d.curTipo = "rusical"; d.curEpTipo = 8; d.cGroups = null; d.team = null; d.phase = { ep: 8, stage: "results", tipo: "rusical", titulo: "El Rusical", score: 60, parts: { reto: 60, pasarela: 60 }, bonus: 0 };
  localStorage.setItem("dftc-story-save", JSON.stringify(d)); return DFTC.REINAS_ES[d.rivals[0]].name;
});
await p.goto(CLASICO); await p.waitForTimeout(700); await clic("#btn-story"); await p.waitForTimeout(400); await clic("#story-continue"); await p.waitForTimeout(2500);
await p.evaluate(() => { window.__forceScore = 96; window.__jgCalma = true; Story._finalTest("reto"); });
const frases = []; let ver = "", orden = [], tabla = null;
for (const fin = Date.now() + 150000; Date.now() < fin && !tabla; ) {
  const t = await p.evaluate(() => ({ n: document.querySelector(".dlg-name")?.innerText || "", f: document.querySelector(".dlg-text")?.innerText || "", v: document.querySelector(".verdict")?.innerText || "", ls: !!document.querySelector(".ls-stage, #ls-go, .jg-hud, .lsx, #story-ls"), fin: !!document.querySelector(".story-card.end") }));
  if (t.f) { await p.waitForTimeout(240); const f = await p.evaluate(() => document.querySelector(".dlg-text")?.innerText || ""); if (f && frases.at(-1) !== f) frases.push(f); }
  if (t.v && !ver) { ver = t.v; orden.push("veredicto"); if (process.env.FOTO) { await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.FOTO}-veredicto.png` }); } }
  if (t.fin) { await clic("#story-track"); await p.waitForTimeout(600); tabla = await p.evaluate(() => [...document.querySelectorAll(".track-modal tbody tr, .track-card tbody tr")].slice(0, 4).map((r) => [...r.children].map((x) => x.innerText.trim()))); if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-track.png` }); break; }
  await p.evaluate(() => { const q = (s) => document.querySelector(s); if (document.querySelector("#screen-game.active") && window.Game && Game._debug) return Game._debug().win(); const nx = q("#ls-next"), f = q(".ls-sel li:not(.ok)"); if (nx && !nx.disabled) return nx.click(); if (f) { f.click(); return q("#ls-loan").click(); } for (const s of ["#dr-go", ".at-opt", "#rw-done", ".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next", "#story-ls", "#rg-done", ".dc-opt:not(.picked):not(.dim)", ".rw-opt", "[data-j]", "[data-qa]", "#pa-go", "[data-o]", ".ls-opt", "[data-m]", ".story-card .btn-primary", ".mg .btn-primary"]) { const e = q(s); if (e && !e.disabled) return e.click(); } });
  await p.waitForTimeout(50);
}
// (el texto se escribe letra a letra: se quitan las frases a medias)
for (let i = frases.length - 2; i >= 0; i--) if (frases[i + 1].startsWith(frases[i].trim())) frases.splice(i, 1);
const i0 = frases.findIndex((f) => /no hay malas críticas/.test(f)), iD = frases.findIndex((f) => /La ganadora del último reto/.test(f)), val = frases.slice(i0, iD);
ok(i0 >= 0 && iD > i0 && val.filter((f) => /ablamos con .*\.$/.test(f)).length === 4, "valoraciones a las cuatro finalistas antes de decidir", frases.slice(-20).join(" | "));
ok(val.length >= 12, `les hablan del reto y de su camino (${val.length} frases)`, val.join(" | "));
ok(frases.some((f) => f.includes(pase) && /pase directo/.test(f) && !/espera en/.test(f)), "se dice quién gana el reto y quién ya tenía el pase", frases.slice(iD, iD + 5).join(" | "));
ok(/Gana el último reto/i.test(ver) && /Lip sync por la corona/i.test(ver) && /Hasta aquí/i.test(ver), "la tarjeta resume la decisión antes del lip sync", ver);
if (process.env.FOTO) console.log(val.join("\n"), "\n", frases.slice(iD, iD + 5).join("\n"));
const col = (tabla || []).map((r) => r.slice(2, -1).filter(Boolean).at(-1)).sort();
ok(JSON.stringify(col) === JSON.stringify(["ELIM", "ELIM", "GANADORA", "RUNNER-UP"]), "track record: ganadora, runner-up y dos ELIM", JSON.stringify(tabla));
ok(!errs.length, "sin errores", errs.join(" | ")); await browser.close(); console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien"); process.exit(mal ? 1 : 0);
