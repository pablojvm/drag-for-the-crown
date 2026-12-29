// Jueza invitada (#52) en el modo historia: entra antes de las críticas, comenta a cada una en su turno y se ve en el veredicto lo que ha movido.
// Y la llamada de Supremme: nombra a un grupo de una en una y cada reina da un paso al frente.
// Y en «Unirse» del multijugador: código a medias (#61) y sala que no existe, con «Cancelar» (#60).
//   node tools/e2e-invitadas.mjs [http://localhost:4173/] [ws://localhost:2599]      FOTO=/ruta/base
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const URL = process.argv[2] || "http://localhost:4173/", WS = process.argv[3] || "ws://localhost:2599", CLASICO = new globalThis.URL("clasico.html", URL).href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
const clic = (p, s) => p.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s);
async function pagina(vp) { const c = await browser.newContext({ viewport: vp }); await seeded(c, 5); const p = await c.newPage(); p.err = []; p.on("pageerror", (e) => p.err.push(e.message)); await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort()); return p; }

for (const [id, nota, dice] of [["remedios", 95, /te da \+4/], ["greta", 30, /te quita 4/]]) {
  const p = await pagina(id === "greta" ? { width: 390, height: 844 } : { width: 1280, height: 860 });
  await p.goto(CLASICO); await p.waitForTimeout(800); await clic(p, "#btn-story"); await p.waitForTimeout(400); await clic(p, ".franchise-card"); await p.waitForTimeout(800); await clic(p, ".season-card"); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll("#queen-grid > *")[1].click()); await p.waitForTimeout(200); await clic(p, "#btn-start"); await p.waitForTimeout(900);
  // Hasta que haya partida guardada (la primera semana)
  for (const fin = Date.now() + 120000; Date.now() < fin && !(await p.evaluate(() => !!(JSON.parse(localStorage.getItem("dftc-story-save") || "null") || {}).phase)); ) {
    await p.evaluate(() => { const q = (s) => document.querySelector(s), nx = q("#ls-next"), f = q(".ls-sel li:not(.ok)"); if (nx && !nx.disabled) return nx.click(); if (f) { f.click(); return q("#ls-loan").click(); } const mem = q(".mem-card:not(.open):not(.done)"); if (mem) return mem.click(); for (const s of ["#dr-go", ".at-opt", "#rw-done", ".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next", "#hub-skip", "[data-o]", "[data-st]", "[data-p]", ".dc-opt:not(.picked):not(.dim)", ".es-opt", "#pa-go", ".mq-c", ".sg-opt", ".rw-opt", "[data-j]", "[data-qa]", "#lv-done", "#mini-btn.go", "#pz-btn", ".bl-pad", ".story-card .btn-primary"]) { const e = q(s); if (e) return e.click(); } });
    await p.waitForTimeout(40);
  }
  const nombre = await p.evaluate(([id, nota]) => {
    // La partida, justo después de la pasarela de la semana 3
    const d = JSON.parse(localStorage.getItem("dftc-story-save")); d.ep = 3; const quedan = id === "greta" ? 8 : 5; d.out = [...(d.out || []), ...d.rivals.slice(quedan)]; d.rivals = d.rivals.slice(0, quedan);
    Object.assign(d, { curTipo: "snatch", curEpTipo: 3, curTitulo: "Snatch Game", team: null, cGroups: null, inv: { ep: 3, id, foco: 1, rumor: true }, invs: [{ ep: 3, id }] }); d.flags = { ...d.flags, prepped: 1 };
    d.phase = { ep: 3, stage: "results", tipo: "snatch", titulo: "Snatch Game", score: nota, parts: { reto: nota, pasarela: nota }, bonus: 0 };
    localStorage.setItem("dftc-story-save", JSON.stringify(d)); return DFTC.invitadaPorId(id).n;
  }, [id, nota]);
  await p.goto(CLASICO); await p.waitForTimeout(700); await clic(p, "#btn-story"); await p.waitForTimeout(400); await clic(p, "#story-continue");
  const voces = [], frases = [], fin = Date.now() + 90000; let ver = "";
  while (Date.now() < fin && !ver) {
    const t = await p.evaluate(() => ({ n: document.querySelector(".dlg-name")?.innerText || "", paso: document.querySelectorAll(".dlg-paso img").length, call: !!document.querySelector(".call-me"), v: document.querySelector(".verdict")?.innerText || "", img: document.querySelector(".dlg-char") ? document.querySelector(".dlg-char").naturalWidth : 1 }));
    ver = t.v; if (t.n && voces.at(-1) !== t.n) voces.push(t.n);
    if (t.n) { await p.waitForTimeout(t.paso ? 650 : 0); const f = await p.evaluate(() => document.querySelector(".dlg-text")?.innerText || ""); frases.push({ n: t.n, f, paso: t.paso }); if (process.env.FOTO && t.paso && !p.foto && frases.filter((x) => x.paso).length === 3) { p.foto = 1; await p.screenshot({ path: `${process.env.FOTO}-paso-${id}.png` }); } }
    if (process.env.FOTO && t.call && !p.fotoC) { p.fotoC = 1; await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.FOTO}-llamada-${id}.png` }); }
    if (t.n.includes(nombre)) { p.img = (p.img || 0) + (t.img ? 1 : 0); p.sale = (p.sale || 0) + 1; if (process.env.FOTO && p.sale === 3) { await p.waitForTimeout(700); await p.screenshot({ path: `${process.env.FOTO}-${id}.png` }); } }
    await p.evaluate(() => { for (const s of ["#ut-skip", ".dlg-choices button[data-k]", ".dlg", "#story-next", "#story-go", "[data-o]", ".story-card .btn-primary"]) { const e = document.querySelector(s); if (e && !document.querySelector(".verdict")) { e.click(); break; } } }); await p.waitForTimeout(90);
  }
  // Habla al entrar y en el turno de cada reina: nunca dos frases suyas seguidas al final
  const suyas = voces.filter((v) => v.includes(nombre)).length;
  ok(suyas >= 4, `${nombre}: entra y comenta a cada reina en su turno (${suyas} veces)`, voces.join(" | "));
  const iCall = frases.findIndex((x) => /un paso al frente/.test(x.f)), pasos = frases.filter((x) => x.paso);
  if (id === "greta") {
    ok(iCall >= 0 && frases[iCall + 1]?.paso === 1, "la llamada empieza y sigue con un nombre", JSON.stringify(frases.slice(0, 6)));
    ok(pasos.length >= 2 && new Set(pasos.map((x) => x.f)).size === pasos.length, `nombra a las reinas de una en una (${pasos.map((x) => x.f).join(" ")})`);
    ok(frases.some((x) => /abandonar el escenario/.test(x.f)) && frases.some((x) => /mejores y las peores del programa de hoy/i.test(x.f)), "dice quién se va y quién se queda", JSON.stringify(frases.slice(iCall, iCall + 10)));
  } else ok(!pasos.length && frases.some((x) => /todas recibís la valoración/.test(x.f)), "con seis reinas no llama a nadie: hay valoración para todas", JSON.stringify(frases.slice(0, 4)));
  if (!ver) console.log("   pantalla:", await p.evaluate(() => document.querySelector("#story-body")?.innerText.slice(0, 300)), voces.join(" | "));
  ok(p.img > 0, `${nombre}: se ve su retrato`);
  ok(ver.includes(nombre) && dice.test(ver), `${nombre}: el veredicto dice lo que ha movido`, ver.slice(-250));
  ok(!p.err.length, `${nombre}: sin errores`, p.err.join(" | ")); await p.context().close();
}
const p = await pagina({ width: 390, height: 844 });
await p.goto(`${CLASICO}?mpfast&mpserver=${encodeURIComponent(WS)}`); await p.waitForTimeout(1500);
for (let i = 0; i < 8 && !(await p.$("#mp-code")); i++) { await clic(p, "#btn-mp"); await p.waitForTimeout(900); }
await clic(p, "#mp-join"); ok(/5 letras/.test(await p.innerText("#mp-code-av")), "#61 código vacío: avisa");
await p.fill("#mp-code", "ABC"); ok((await p.innerText("#mp-code-av")) === "", "#61 al escribir se quita el aviso");
await p.waitForTimeout(900); await clic(p, "#mp-join"); ok(/5 letras/.test(await p.innerText("#mp-code-av")), "#61 código a medias: avisa");
if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-codigo.png` });
await p.waitForTimeout(900); await p.fill("#mp-code", "ZZZZZ"); let t0 = Date.now(); await clic(p, "#mp-join"); await p.waitForSelector("#mp-fail-back", { timeout: 15000 }).catch(() => {});
const seg = (Date.now() - t0) / 1000; ok(seg < 6.5, `#60 sala que no existe: lo dice en ${seg.toFixed(1)} s`); await clic(p, "#mp-fail-back"); await p.waitForTimeout(300);
await p.fill("#mp-code", "ZZZZZ"); await clic(p, "#mp-join"); await p.waitForTimeout(500); ok(await clic(p, "#mp-join-no"), "#60 hay botón Cancelar"); await p.waitForTimeout(6500);
ok(!!(await p.$("#mp-code")) && !(await p.$("#mp-fail-back")), "#60 al cancelar se vuelve y no salta el error después"); ok(!p.err.length, "Unirse: sin errores", p.err.join(" | "));
await browser.close(); console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien"); process.exit(mal ? 1 : 0);
