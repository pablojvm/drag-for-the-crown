// Regresión de los fallos que encontró el grupo agéntico y se arreglaron juntos: #7, #8, #17, #31, #34, #36, #39, #44 y #45.
//   npm run build && npm run preview   (en otra terminal)
//   node tools/e2e-issues.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const CLASICO = new globalThis.URL("clasico.html", URL).href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0;
const ok = (c, t, extra = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + extra}`); if (!c) mal++; };
async function nueva(opts = {}, ctx0) {
  const ctx = ctx0 || (await browser.newContext({ viewport: { width: 1280, height: 860 }, ...opts }));
  if (!ctx0) await seeded(ctx, 5);
  const p = await ctx.newPage();
  p.fallos = [];
  p.on("pageerror", (e) => p.fallos.push(e.message));
  p.on("console", (m) => { if (/paso no válido/.test(m.text())) p.fallos.push(m.text()); });
  await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  return p;
}
const clic = (p, s) => p.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s);
const activa = (p) => p.evaluate(() => document.querySelector(".screen.active")?.id);
const partida = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("dftc-story-save") || "null"));
async function empezar(p, reina = 1) {
  await p.goto(CLASICO);
  await p.waitForTimeout(700);
  await clic(p, "#btn-story");
  await p.waitForTimeout(300);
  if (await clic(p, "#story-new")) { await p.waitForTimeout(300); await clic(p, '.app-ask [data-v="1"]'); await p.waitForTimeout(400); }
  await clic(p, ".franchise-card"); await p.waitForTimeout(700);
  await clic(p, ".season-card"); await p.waitForTimeout(500);
  await p.evaluate((n) => document.querySelectorAll("#queen-grid > *")[n].click(), reina);
  await p.waitForTimeout(200);
  await clic(p, "#btn-start"); await p.waitForTimeout(600);
}
// Avanza la historia pulsando cada botón. doble: dos clics en el mismo instante (#39)
const paso = (p, doble) => p.evaluate((doble) => {
  const q = (s) => document.querySelector(s);
  const nx = q("#ls-next");
  if (nx && !nx.disabled) return nx.click();
  const falta = q(".ls-sel li:not(.ok)");
  if (falta) { falta.click(); return q("#ls-loan").click(); }
  if (q("#ia-classic")) return q("#ia-classic").click();
  for (const s of ["#lf-classic", "#dr-go", ".at-opt", "#story-ls", "#rw-done", ".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next", "#track-next", "#hub-skip", "[data-o]", "[data-st]", "[data-p]", ".dc-opt:not(.picked):not(.dim)", ".es-opt", "#pa-go", ".mq-c", ".sg-opt", ".rw-opt", "[data-j]", "[data-qa]", "#lv-done", "#mini-btn.go", "#pz-btn", ".bl-pad"]) {
    const e = q(s);
    if (e) { e.click(); if (doble && /story-go|dlg-choices|dc-opt/.test(s)) e.click(); return; }
  }
  const b = [...document.querySelectorAll(".story-card .btn-primary, .mg .btn-primary, .screen.active #story-body button")].filter((x) => x.offsetParent && !x.disabled);
  if (b.length) b[Math.floor(Math.random() * b.length)].click();
}, doble);
async function hastaGuardar(p, ep = 1, doble = false, seg = 150) {
  const fin = Date.now() + seg * 1000;
  while (Date.now() < fin) { await paso(p, doble); await p.waitForTimeout(35); const d = await partida(p); if (d && d.ep >= ep && d.phase) return d; }
  return partida(p);
}

// ---- #39 y #7: dobles clics y reanudar a mitad de episodio
const p = await nueva();
await empezar(p);
let d = await hastaGuardar(p, 1, true);
ok(d && d.ep >= 1 && d.phase, "#39 dos clics a la vez: la temporada avanza", JSON.stringify(d && { ep: d.ep, f: d.phase }));
ok(!p.fallos.length, "#39 sin errores ni pasos no válidos", p.fallos.slice(0, 3).join(" | "));
p.fallos.length = 0;
for (let i = 0; i < 3; i++) {
  await p.reload(); await p.waitForTimeout(700);
  await clic(p, "#btn-story"); await p.waitForTimeout(400);
  await p.locator("#story-continue").dblclick(); // doble clic de verdad
  await p.evaluate(() => { const b = document.querySelector("#story-continue"); if (b) b.click(); });
  for (let k = 0; k < 40; k++) { await paso(p, false); await p.waitForTimeout(35); }
}
ok(!p.fallos.length, "#7 recargar y continuar con doble clic no repite el episodio", p.fallos.slice(0, 3).join(" | "));

// ---- #34: dos pestañas
const antes = await partida(p);
const b = await nueva({}, p.context());
await empezar(b, 3);
let nuevaPartida = null;
for (let i = 0; i < 1500 && !nuevaPartida; i++) { await paso(b, false); await b.waitForTimeout(35); const x = await partida(b); if (x && x.queen !== antes.queen) nuevaPartida = x; }
ok(!!nuevaPartida, "#34 la pestaña nueva guarda su temporada");
await p.waitForTimeout(300);
ok(await p.locator(".app-ask", { hasText: "otra pestaña" }).count() === 1, "#34 la pestaña antigua avisa", await p.evaluate(() => JSON.stringify([document.querySelector(".app-ask")?.innerText, document.querySelector(".screen.active")?.id, document.querySelector("#story-body")?.innerText.slice(0, 80)])));
await clic(p, '.app-ask [data-v="1"]');
for (let i = 0; i < 250; i++) { await paso(p, false); await p.waitForTimeout(25); }
ok((await partida(b)).queen === nuevaPartida.queen, "#34 la pestaña antigua ya no pisa lo guardado", (await partida(b)).queen);
await b.close();

// ---- #45: partida ilegible
for (const rota of [{ v: 4, queen: "zzz", season: "zzz", ep: 3 }, { ...antes, ep: 99 }, { ...antes, ep: -4 }, { ...antes, rivals: "hola" }]) {
  await p.evaluate((r) => localStorage.setItem("dftc-story-save", JSON.stringify(r)), rota);
  await p.reload(); await p.waitForTimeout(600);
  await clic(p, "#btn-story"); await p.waitForTimeout(400);
  ok(await p.locator(".app-ask", { hasText: "Partida ilegible" }).count() === 1, `#45 avisa de la partida ilegible (ep ${rota.ep})`);
}
await clic(p, '.app-ask [data-v="1"]'); await p.waitForTimeout(400);
ok(await activa(p) === "screen-franchise" && (await partida(p)) === null && await p.evaluate(() => !!localStorage.getItem("dftc-story-save-rota")), "#45 al descartarla se empieza otra y queda una copia");
await p.context().close();

// ---- #8: botón atrás del navegador (juego de siempre y versión nueva)
const a = await nueva();
await a.goto(CLASICO); await a.waitForTimeout(700);
await a.locator("#btn-story").click(); await a.waitForTimeout(200);
if (await activa(a) === "screen-menu") { await a.locator("#btn-story").click(); await a.waitForTimeout(200); }
await a.locator(".franchise-card").first().click(); await a.waitForTimeout(900);
await a.locator(".season-card").first().click(); await a.waitForTimeout(500);
await a.goBack(); await a.waitForTimeout(400);
ok(await activa(a) === "screen-season", "#8 atrás desde las reinas vuelve a las temporadas", await activa(a));
await a.locator(".season-card").first().click(); await a.waitForTimeout(500);
await a.locator("#queen-grid > *").first().click(); await a.waitForTimeout(200);
await a.locator("#btn-start").click(); await a.waitForTimeout(1200);
await a.goBack(); await a.waitForTimeout(400);
ok(/clasico/.test(a.url()) && await a.locator(".app-ask", { hasText: "¿Salir al menú?" }).count() === 1, "#8 atrás en plena temporada pregunta antes de salir", a.url());
await a.locator('.app-ask [data-v="0"]').click(); await a.waitForTimeout(300);
ok(await activa(a) === "screen-story", "#8 «Seguir jugando» te deja donde estabas");
await a.goto(URL); await a.waitForSelector(".ms-cta", { timeout: 60000 }); await a.waitForTimeout(1500);
await a.locator(".ms-cta").first().click();
const marco = a.frameLocator(".nx-historia iframe");
await marco.locator(".franchise-card").first().waitFor({ timeout: 60000 }); await a.waitForTimeout(800);
await marco.locator(".franchise-card").first().click(); await a.waitForTimeout(1000);
await a.goBack(); await a.waitForTimeout(600);
ok(await marco.locator("#screen-franchise.active").count() === 1, "#8 en la versión nueva, atrás vuelve una pantalla");
await marco.locator(".franchise-card").first().hover();
await a.goBack(); await a.waitForTimeout(1200);
ok(await a.locator(".ms-cta").count() > 0, "#8 en la versión nueva, atrás otra vez vuelve a la portada", a.url());
ok(!a.fallos.length, "#8 sin errores", a.fallos.join(" | "));
await a.context().close();

// ---- #17 y #31: botones táctiles y volver del minijuego de coser
for (const [w, h] of [[375, 667], [390, 844], [667, 375]]) {
  const m = await nueva({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  await empezar(m, 0);
  const min = h > w ? 38 : 30;
  const mide = (sels) => m.evaluate((sels) => sels.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => [s, Math.round(e.getBoundingClientRect().height)])), sels);
  let r = await mide(["#dlg-skip", "#story-exit", "#story-board"]);
  ok(r.length >= 3 && r.every(([, x]) => x >= min), `#17 ${w}x${h}: diálogo con botones de ${min} px o más`, JSON.stringify(r));
  for (let i = 0; i < 60 && !(await m.locator("#ls-next").count()); i++) { await clic(m, "#dlg-skip"); await m.waitForTimeout(120); await clic(m, ".dlg-choices button"); await m.waitForTimeout(120); await clic(m, "#story-go"); await m.waitForTimeout(120); }
  await m.waitForTimeout(500);
  r = await mide(["#ls-next", "#ls-loan", "#ls-taller", ".shop-f", "#story-exit"]);
  ok(r.length >= 5 && r.every(([, x]) => x >= min), `#17 ${w}x${h}: maletas con botones de ${min} px o más`, JSON.stringify(r));
  await m.evaluate(() => { const c = JSON.parse(localStorage.getItem("dftc-closet") || "{}"); localStorage.setItem("dftc-closet", JSON.stringify({ owned: {}, ...c, money: 5000 })); });
  const dinero = await m.evaluate(() => JSON.parse(localStorage.getItem("dftc-closet")).money);
  await clic(m, "#ls-taller"); await m.waitForTimeout(300);
  await clic(m, '[data-sh="mini"]'); await clic(m, "#tl-sew"); await m.waitForTimeout(300);
  const v = m.locator("#sg-back");
  ok(await v.isVisible(), `#31 ${w}x${h}: el minijuego de coser tiene «Volver al taller»`);
  await v.scrollIntoViewIfNeeded(); await v.tap(); await m.waitForTimeout(300);
  ok(await m.locator('[data-sh="mini"].on').count() === 1 && await m.evaluate(() => JSON.parse(localStorage.getItem("dftc-closet")).money) === dinero, `#31 ${w}x${h}: se vuelve con el diseño puesto y sin cobrar`);
  ok(!m.fallos.length, `${w}x${h} sin errores`, m.fallos.join(" | "));
  await m.context().close();
}

// ---- #44: Lalaparuza. Quien pierde el último duelo se va, sin críticas ni Untucked
for (const meAbajo of [true, false]) {
  const l = await nueva();
  await empezar(l);
  await hastaGuardar(l);
  // La partida se deja justo al acabar el torneo, con ocho reinas
  const [bajo, vivas] = await l.evaluate((meAbajo) => {
    const d = JSON.parse(localStorage.getItem("dftc-story-save"));
    d.out = [...(d.out || []), ...d.rivals.slice(7)]; d.rivals = d.rivals.slice(0, 7);
    const todas = ["me", ...d.rivals], bajo = meAbajo ? ["me", d.rivals[0]] : [d.rivals[0], d.rivals[1]];
    const score = Object.fromEntries(todas.map((k, i) => [k, bajo.includes(k) ? 20 + i : 90 - i * 3]));
    d.curTipo = "lalaparuza"; d.curEpTipo = d.ep; d.team = null; d.cGroups = null;
    d.lalaRes = { ep: d.ep, done: true, score, bottom: bajo };
    d.phase = { ep: d.ep, stage: "results", tipo: "lalaparuza", titulo: "Lalaparuza", score: score.me, parts: {}, bonus: 0 };
    localStorage.setItem("dftc-story-save", JSON.stringify(d));
    return [bajo, d.rivals];
  }, meAbajo);
  await l.goto(CLASICO); await l.waitForTimeout(700);
  await clic(l, "#btn-story"); await l.waitForTimeout(400); await clic(l, "#story-continue");
  const visto = [];
  let d = null;
  for (const fin = Date.now() + 90000; Date.now() < fin; ) {
    const t = await l.evaluate(() => document.querySelector("#story-body")?.innerText || "");
    if (t && visto.at(-1) !== t) visto.push(t);
    if (process.env.FOTO && /último duelo/i.test(t) && !l.foto) { l.foto = 1; await l.waitForTimeout(900); await l.screenshot({ path: `${process.env.FOTO}-${meAbajo}.png` }); }
    d = await partida(l);
    if (d && !d.phase && visto.length > 1) break;
    await paso(l); await l.waitForTimeout(60);
  }
  const txt = visto.join("\n"), t = meAbajo ? "tú en el último duelo" : "dos rivales";
  ok(/último duelo/i.test(txt), `#44 ${t}: el veredicto lleva al último duelo`, txt.slice(0, 300));
  ok(!/valoración|deliberando|Untucked/i.test(txt), `#44 ${t}: sin críticas ni Untucked`, (txt.match(/.*(valoración|deliberando|Untucked).*/i) || [""])[0]);
  const fuera = d ? [...(d.meOut ? ["me"] : []), ...vivas.filter((k) => !d.rivals.includes(k))] : [];
  ok(fuera.length === 1 && bajo.includes(fuera[0]), `#44 ${t}: se va una de las dos`, JSON.stringify({ fuera, bajo, visto: visto.length }));
  ok(!l.fallos.length, `#44 ${t}: sin errores`, l.fallos.join(" | "));
  await l.context().close();
}

// ---- #36: el pie del perfil no tapa el camerino
for (const [w, h, t] of [[768, 1024, true], [375, 667, true], [1366, 768, false]]) {
  const m = await nueva({ viewport: { width: w, height: h }, hasTouch: t, isMobile: t });
  await m.goto(CLASICO); await m.waitForTimeout(800);
  await m.evaluate(() => { const N = window.DFTC_PERFIL; Object.defineProperty(N, "disponible", { get: () => true }); Object.defineProperty(N, "yo", { get: () => "u" }); N.miPerfil = async () => null; N.local = () => null; N.pendientes = async () => 0; Perfil.open("drag"); });
  await m.waitForTimeout(1500);
  const r = await m.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(); return { cam: Math.round(b(".cam").bottom), pie: Math.round(b(".pf-pie .btn").top), fin: Math.round(b(".pf-pie .btn").bottom), alto: innerHeight }; });
  ok(r.cam <= r.pie + 1 && r.fin <= r.alto, `#36 ${w}x${h}: el camerino acaba antes del botón y todo cabe`, JSON.stringify(r));
  await m.context().close();
}
await browser.close();
console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien");
process.exit(mal ? 1 : 0);
