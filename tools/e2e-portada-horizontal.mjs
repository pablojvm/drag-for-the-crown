// Portada en móvil horizontal bajo (667x375, iPhone SE): los botones de la tarjeta activa
// deben verse enteros dentro de la pantalla. Falla si alguno queda cortado por abajo.
//   node tools/e2e-portada-horizontal.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[667, 375], [844, 390], [915, 412]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new URL("./", BASE).href);
  await page.waitForSelector(".nx-mode.active .ms-cta", { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const botones = await page.evaluate(() =>
    [...document.querySelectorAll(".nx-mode.active .ms-cta")].map((b) => {
      const r = b.getBoundingClientRect();
      return { texto: b.textContent.trim(), top: r.top, bottom: r.bottom, alto: innerHeight };
    }));
  if (!botones.length) { fallos++; console.log(`MAL ${w}x${h}: no hay botones`); }
  for (const b of botones) {
    const ok = b.top >= 0 && b.bottom <= b.alto;
    if (!ok) fallos++;
    console.log(`${ok ? "ok " : "MAL"} ${w}x${h} ${b.texto}: top ${b.top.toFixed(0)} bottom ${b.bottom.toFixed(0)} de ${b.alto}`);
  }
  // En los muy bajos, la reina va entera dentro de la tarjeta (antes se quedaba sin cabeza)
  if (h <= 380) {
    const corta = await page.evaluate(() => [...document.querySelectorAll(".nx-mode .ms-art")].filter((a) => a.getBoundingClientRect().top < a.closest(".nx-modes-track").getBoundingClientRect().top).length);
    if (corta) fallos++;
    console.log(`${corta ? "MAL" : "ok "} ${w}x${h} reinas cortadas por arriba: ${corta}`);
  }
  await page.close();
}
await browser.close();
if (fallos) { console.log(`FALLO: ${fallos} botones cortados`); process.exit(1); }
console.log("OK: los botones de la portada caben en horizontal");
