// Recargar a mitad de episodio y pulsar Continuar no debe provocar pasos de flujo no válidos ("[flujo] paso no válido").
// Juega el modo historia y, cada cierto tiempo, recarga la página y reanuda. Falla si el juego avisa de un paso inválido.
//   node tools/e2e-reanudar.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded, deadline } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const RELOADS = Number(process.env.RELOADS || 14);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await seeded(page);
const errors = [], flujo = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (/\[flujo\]/.test(m.text())) flujo.push(m.text()); });
await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
await page.goto(new globalThis.URL("clasico.html", URL).href);
await page.waitForTimeout(800);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForTimeout(800);
await page.click("#btn-story");
await page.locator(".franchise-card").nth(0).click();
await page.locator(".season-card").nth(0).click();
await page.locator("#queen-grid > *").nth(0).click();
await page.click("#btn-start");

const time = deadline(Number(process.env.MIN || 10));
let reloads = 0, since = 0;
for (let i = 0; time() && reloads < RELOADS; i++) {
  await page.waitForTimeout(40);
  since++;
  const ep = await page.evaluate(() => { try { const d = JSON.parse(localStorage.getItem("dftc-story-save") || "null"); return d ? d.ep : 0; } catch { return 0; } });
  // Recarga a mitad de episodio, a intervalos distintos para caer en fases distintas
  if (ep >= 1 && since > 25 + (reloads * 37) % 110) {
    since = 0;
    reloads++;
    await page.reload();
    await page.waitForTimeout(700);
    await page.click("#btn-story");
    await page.waitForTimeout(300);
    const cont = page.locator("#story-continue");
    if (await cont.count()) await cont.click();
    continue;
  }
  const r = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const cp = q("#rw-cp");
    if (cp && !cp.value) { cp.value = "Una sirena en una red de pesca de lujo"; cp.form.requestSubmit(); return ""; }
    // Girl Groups: la banda necesita nombre antes del estilo (se elige una sugerencia)
    const gg = q("#gg-n"); if (gg && !gg.value) { const n = q("[data-n]"); if (n) { n.click(); return ""; } }
    const nx = q("#ls-next");
    if (nx && !nx.disabled) { nx.click(); return "look"; }
    const falta = q(".ls-sel li:not(.ok)");
    if (falta) { falta.click(); q("#ls-loan").click(); return ""; }
    if (document.querySelector("#screen-game.active") && window.Game && Game._debug) { Game._debug().win(); return ""; }
    const mem = [...document.querySelectorAll(".mem-card:not(.open):not(.done)")];
    if (mem.length) { mem[Math.floor(Math.random() * mem.length)].click(); return ""; }
    for (const s of ["#lf-classic", "#dr-go", "#story-ls", "#rw-done", "#ut-skip", ".dlg-choices button[data-k]", ".dlg", ".siren-card #story-go", "#story-go", "#story-next", "#track-next", "#hub-skip", "[data-o]", "[data-st]", "[data-p]", ".dc-opt:not(.picked):not(.dim)", ".es-opt", "#pa-go", ".mq-c", ".sg-opt", ".rw-opt", "#rw-done", "[data-j]", "[data-qa]", "#lv-done", "#mini-btn.go", "#pz-btn", ".bl-pad"]) {
      const e = q(s);
      if (e) {
        if (s === "#dr-go") window.__rwOn = true;
        if (s === "#rw-done") window.__rwOn = false;
        e.click();
        return "";
      }
    }
    const b = [...document.querySelectorAll(".story-card .btn-primary, .mg .btn-primary")].find((x) => x.offsetParent && !x.disabled);
    if (b) { b.click(); return ""; }
    // Votar (la moneda) o elegir a alguien cuando no queda otra cosa que pulsar
    const who = q(".story-card .hub-q[data-id]");
    if (who) who.click();
    return "";
  });
}
await browser.close();
const ok = reloads >= 5 && !flujo.length && !errors.length;
console.log(`Recargas: ${reloads} · pasos de flujo no válidos: ${flujo.length} · errores: ${errors.length}`);
flujo.forEach((e) => console.log("  ✖ " + e));
errors.forEach((e) => console.log("  ✖ " + e));
process.exit(ok ? 0 : 1);
