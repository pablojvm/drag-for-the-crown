// Multijugador con los maxirretos que se juegan y con la jueza invitada (#52): dos jugadoras sin servidor.
// Las dos eligen cómo hacerlo, juegan, entregan su nota; la invitada comenta igual en las dos pantallas y sale en el veredicto.
//   node tools/e2e-mp-jugar.mjs [http://localhost:4173/]      FOTO=/ruta/base
import { chromium } from "playwright";
import { seeded, SEED } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 } });
// Sin servidor: la sala va por BroadcastChannel entre pestañas
await ctx.addInitScript(() => {
  Object.defineProperty(window, "DFTC_NET", { configurable: true, set(v) { this._n = v; if (v) Object.defineProperty(v, "enabled", { value: false, configurable: true }); }, get() { return this._n; } });
});
const errors = [];
await ctx.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
let nOpen = 0;
const open = async () => {
  const p = await ctx.newPage();
  // Cada pestaña con su semilla (si no, las dos serían la misma jugadora)
  await seeded(p, SEED + nOpen++);
  await p.addInitScript(() => { window.__jgCalma = false; window.__jgManual = true; });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(new globalThis.URL("clasico.html?mpserver=", URL).href); // la versión clásica, sin servidor de salas
  await p.waitForTimeout(1500);
  // Abrir la pantalla del multijugador (el primer clic centra la tarjeta en el carrusel, el segundo entra)
  for (let i = 0; i < 2; i++) { await p.evaluate(() => document.querySelector("#btn-mp").click()); await p.waitForTimeout(900); }
  return p;
};
const A = await open(), B = await open();
// Crear la sala con el botón de la pantalla (no solo desde la consola): antes fallaba al leer el nombre
await A.fill("#mp-name", "Ana");
await A.click("#mp-create");
await A.waitForFunction(() => window.__mpRoom.state && window.__mpRoom.state.code, null, { timeout: 15000 });
const byButton = await A.evaluate(() => window.__mpRoom.state.players[0]?.name);
await A.evaluate(() => window.__mpRoom.leave());
const sid = await A.evaluate(() => {
  const a = typeof window.allSeasons === "function" ? window.allSeasons() : window.allSeasons;
  return (Array.isArray(a) ? a : Object.values(a)).map((s) => s.id).find((id) => window.Story.mp.formato(id) === "normal" && window.seasonById(id).cast.length >= 8);
});
const code = await A.evaluate((sid) => window.__mpRoom.create("Ana", sid, "rapido", { fmt: "normal", ia: false }), sid);
await B.evaluate((c) => window.__mpRoom.join(c, "Bea"), code);
await B.waitForTimeout(3000);
const cast = await A.evaluate(() => window.seasonById(window.__mpRoom.state.season).cast);
await A.evaluate((q) => window.__mpRoom.pick(q), cast[0]);
await B.evaluate((q) => window.__mpRoom.pick(q), cast[1]);
await A.waitForTimeout(1500);
const joined = await A.evaluate(() => window.__mpRoom.state.players.filter((p) => p.queen).length);
await A.evaluate(() => window.__mpRoom.start());
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
ok(byButton === "Ana" && joined === 2, "sala con dos jugadoras");
const est = (p, f, x) => p.evaluate(f, x);
const salta = () => est(A, () => { const r = window.__mpRoom, s = r.state; if (["anuncio", "resultados", "untucked", "veredicto", "sorpresa", "pintalabios", "track", "cajas"].includes(s.phase)) r.next(); else r.hostDo((x) => ({ ...x, deadline: 1, v: x.v + 1 })); });
for (let i = 0; i < 200 && (await est(A, () => window.__mpRoom.state.phase)) !== "reto"; i++) {
  // El reto se fija en el anuncio (con una sola decisión al principio, para que cada pestaña mantenga su modo)
  await est(A, () => window.__mpRoom.state.phase === "anuncio" && window.__mpRoom.hostDo((x) => ({ ...x, reto: { ...x.reto, ...Story.mp.retos().find((r) => r.tipo === "roast"), cat: (x.reto || {}).cat || { n: "Flores", d: "" } }, inv: { ep: x.ep, id: "pilu" }, v: x.v + 1 })));
  await salta(); await A.waitForTimeout(80);
}
await est(A, () => window.__mpRoom.hostDo((x) => ({ ...x, deadline: Date.now() + 240000, v: x.v + 1 })));
await A.waitForTimeout(900);
ok(await est(B, () => !!document.querySelector('.jg-modo [data-jg="0"].on') && !!document.querySelector("#story-go")), "antes del reto se elige: Jugar o Modo tranquilo", await est(B, () => document.querySelector("#story-body").innerText.slice(0, 200)));
if (process.env.FOTO) await B.screenshot({ path: `${process.env.FOTO}-elige.png` });
await est(B, () => document.querySelector('[data-jg="1"]').click()); await B.waitForTimeout(200);
ok(await est(B, () => !!document.querySelector('.jg-modo [data-jg="1"].on')), "Bea prefiere el modo tranquilo; Ana juega");
// (las dos pestañas comparten el almacenamiento: Bea empieza y luego Ana elige lo suyo)
await est(B, () => document.querySelector("#story-go").click()); await B.waitForSelector(".dc-opt", { timeout: 5000 }).catch(() => {}); await est(A, () => { document.querySelector('[data-jg="1"]').click(); document.querySelector('[data-jg="0"]').click(); });
// Cada una a lo suyo: Ana con el juego (el reloj, acelerado), Bea con las opciones
const juega = (p) => est(p, () => { const q = (s) => document.querySelector(s), J = window.__jg; if (J && J.state === "play" && q("#jg-cv")) { window.__jugado = J.cfg.title; for (let i = 0; i < 500; i++) J.tic(1 / 60); return; } for (const s of ["#story-go", ".dc-opt:not(.picked):not(.dim)", "#jg-go", "#jg-next", "#dr-go", ".at-opt", "#rw-done", ".dlg", ".es-opt", ".rw-opt"]) { const e = q(s); if (e) { e.click(); return; } } });
for (const fin = Date.now() + 90000; Date.now() < fin && !["resultados"].includes(await est(A, () => window.__mpRoom.state.phase)); ) { await juega(A); await juega(B); if (await est(A, () => window.__mpRoom.state.phase === "pasarela")) await salta(); await A.waitForTimeout(120); }
ok(!!(await est(A, () => window.__jugado)) && !(await est(B, () => window.__jugado)), "Ana lo ha jugado y Bea no", JSON.stringify([await est(A, () => window.__jugado), await est(B, () => window.__jugado)]));
const r = await est(A, () => { const s = window.__mpRoom.state; return { f: s.phase, subs: Object.values(s.subs).map((x) => x.reto), ef: s.inv && s.inv.ef, n: (s.rows || []).length }; });
ok(r.f === "resultados" && r.subs.length === 2 && r.subs.every((x) => typeof x === "number"), "las dos notas llegan a la sala", JSON.stringify(r));
ok(r.ef && Object.keys(r.ef).length === r.n, "la invitada mueve la nota de todas", JSON.stringify(r));
const oye = async (p) => est(p, () => document.querySelector(".mp-dlg .dlg-name")?.innerText.includes("Pilu") ? document.querySelector(".mp-dlg .dlg-text")?.innerText || document.querySelector(".mp-dlg").innerText : "");
// La llamada de Supremme y el turno de cada reina, tal como lo ven todas (el guion de la sala)
await A.waitForFunction(() => window.__mpRoom.state.script, null, { timeout: 8000 }).catch(() => {});
const guion = await est(B, () => window.__mpRoom.state.script?.lines || []), pasos = guion.filter(([k]) => k.startsWith("paso:")), iPrim = guion.findIndex(([k]) => k.startsWith("paso:"));
ok(pasos.length >= 2 && new Set(pasos.map((x) => x[1])).size === pasos.length && /un paso al frente/.test(guion[iPrim - 1][1]) && guion.some((x) => /abandonar el escenario/.test(x[1])), `Supremme nombra a las reinas de una en una (${pasos.length})`, JSON.stringify(guion.slice(0, 12)));
const turnosInv = guion.map(([k], i) => (k === "inv-pilu" ? i : -1)).filter((i) => i >= 0);
ok(turnosInv.length >= 3 && turnosInv.every((i, j) => !j || i - turnosInv[j - 1] > 1), "Pilu habla en el turno de cada reina, no de seguido", JSON.stringify(turnosInv));
if (process.env.FOTO) { for (let i = 0; i < 25 && !(await B.$(".dlg-paso")); i++) { await est(A, () => window.__mpRoom.next()); await A.waitForTimeout(300); } await B.waitForTimeout(900); await B.screenshot({ path: `${process.env.FOTO}-paso.png` }); }
const a = new Set(), b = new Set();
for (let i = 0; i < 120 && (await est(A, () => window.__mpRoom.state.phase)) === "resultados"; i++) { await A.waitForTimeout(350); const x = await oye(A), y = await oye(B); if (x) a.add(await est(A, () => window.__mpRoom.state.script.i)); if (y) b.add(await est(B, () => window.__mpRoom.state.script.i)); if (y && process.env.FOTO && b.size === 2) await B.screenshot({ path: `${process.env.FOTO}-pilu.png` }); await est(A, () => document.querySelector("#mp-next")?.click()); }
ok(a.size >= 3 && b.size >= 3 && [...a].join() === [...b].join(), "Pilu entra y comenta, a la vez en las dos pantallas", JSON.stringify([[...a], [...b]]));
let ver = ""; for (let i = 0; i < 80 && !ver; i++) { const f = await est(A, () => window.__mpRoom.state.phase); if (f === "untucked") await est(A, () => window.__mpRoom.next()); else await est(A, () => document.querySelector("#mp-next")?.click()); await A.waitForTimeout(250); ver = await est(B, () => (window.__mpRoom.state.phase === "veredicto" && /Pilu Prime Time/.test(document.querySelector("#story-body").innerText) ? document.querySelector("#story-body").innerText : "")); }
ok(/Pilu Prime Time se ha fijado en la comedia/.test(ver), "el veredicto dice cuánto ha movido", ver.slice(0, 300));
// Todos los retos de la sala se pueden jugar de principio a fin
for (const t of await est(A, () => Story.mp.retos().map((x) => x.tipo))) {
  await est(A, (t) => { window.__n = null; window.__jugado = ""; document.body.insertAdjacentHTML("beforeend", '<div id="banco" style="position:fixed;inset:0;z-index:9999;background:#fff"></div>'); document.querySelectorAll("#story-body").forEach((e) => (e.innerHTML = "")); Story.mp.play(t, "Prueba", document.querySelector("#banco"), (x) => (window.__n = x)); }, t);
  let n = null; for (const fin = Date.now() + 40000; Date.now() < fin && n === null; ) { await juega(A); await A.waitForTimeout(90); n = await est(A, () => window.__n); }
  ok(n !== null && n >= 0 && n <= 100 && (await est(A, () => !!window.__jugado)), `en la sala se juega: ${t}`, String(n)); await est(A, () => { Story.mp.abort(); document.querySelector("#banco")?.remove(); });
}
ok(!errors.length, "sin errores", errors.join(" | "));
await browser.close(); console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien"); process.exit(mal ? 1 : 0);
