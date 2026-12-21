// Avisos del «Préstamo de producción» en las maletas: se ve uno solo a la vez, entero (sin cortar)
// y sin tapar botones (sonido, cabecera, «Siguiente pasarela»), en móvil vertical y apaisado.
//   node tools/e2e-avisos-prestamo.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded, deadline } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const SHOT = process.env.SHOT || "";
const SIZES = [[375, 667], [667, 375], [390, 844], [820, 1180], [1366, 768]];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new globalThis.URL("clasico.html", URL).href);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(600);
  await page.click("#btn-story");
  await page.locator(".franchise-card").nth(0).click();
  await page.locator(".season-card").nth(0).click();
  await page.locator("#queen-grid > *").nth(0).click();
  await page.click("#btn-start");
  const time = deadline(3);
  while (time() && !(await page.$("#ls-loan"))) {
    await page.waitForTimeout(40);
    await page.evaluate(() => {
      for (const s of ["#story-ls", "#story-go", "#story-next", ".dlg", "[data-o]", ".story-card .btn-primary"]) { const e = document.querySelector(s); if (e && e.offsetParent && !e.disabled) { e.click(); return; } }
    });
  }
  if (!(await page.$("#ls-loan"))) { console.log(`FALLA ${w}x${h}: no se llegó a las maletas`); bad++; await page.close(); continue; }
  // Pulsar varias veces seguidas el préstamo (cada vez con un hueco sin elegir)
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => { const f = document.querySelector(".ls-sel li:not(.ok)"); if (f) f.click(); document.querySelector("#ls-loan").click(); });
    await page.waitForTimeout(150);
  }
  if (SHOT) await page.screenshot({ path: `${SHOT}/avisos-${w}x${h}.png` });
  const r = await page.evaluate(() => {
    const ts = [...document.querySelectorAll("#toasts .toast")].filter((t) => getComputedStyle(t).display !== "none");
    const rect = (e) => e.getBoundingClientRect();
    const hit = [];
    const btns = [...document.querySelectorAll("#btn-mute, .story-hud, #ls-next, #ls-back, #story-news, h1, h2")].filter((b) => !b.closest("#toasts") && b.offsetParent !== null && rect(b).width > 0);
    ts.forEach((t) => {
      const a = rect(t);
      btns.forEach((b) => { const c = rect(b); if (a.left < c.right - 2 && a.right > c.left + 2 && a.top < c.bottom - 2 && a.bottom > c.top + 2) hit.push((b.id || b.className || b.tagName).toString().slice(0, 30)); });
    });
    const cut = ts.some((t) => [...t.children].some((c) => c.scrollWidth > c.clientWidth + 1));
    const out = ts.some((t) => { const a = rect(t); return a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight; });
    return { n: ts.length, hit: [...new Set(hit)], cut, out };
  });
  const ok = r.n <= 1 && !r.hit.length && !r.cut && !r.out;
  console.log(`${ok ? "OK   " : "FALLA"} ${w}x${h}: avisos=${r.n} tapa=[${r.hit}] cortado=${r.cut} fuera=${r.out}`);
  if (!ok) bad++;
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
