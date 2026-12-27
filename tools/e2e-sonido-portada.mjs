// Portada en móvil: el botón de sonido no debe tapar ningún botón de la cabecera (Amigas, perfil, etc.).
//   node tools/e2e-sonido-portada.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[375, 667], [390, 844], [412, 915], [667, 375], [820, 1180], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new URL("clasico.html", BASE).href);
  await page.waitForSelector("#btn-social", { timeout: 30000 });
  await page.waitForTimeout(800);
  const tapados = await page.evaluate(() => {
    const m = document.querySelector("#btn-mute").getBoundingClientRect();
    return [...document.querySelectorAll(".menu-top button, .menu-top-right > *")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width && !(r.right <= m.left || r.left >= m.right || r.bottom <= m.top || r.top >= m.bottom);
    }).map((e) => e.id || e.className);
  });
  if (tapados.length) fallos++;
  console.log(`${tapados.length ? "MAL" : "ok "} ${w}x${h} ${tapados.join(",")}`);
  await page.close();
}
await browser.close();
if (fallos) { console.log(`FALLO: ${fallos} tamaños con el sonido encima`); process.exit(1); }
console.log("OK: el sonido no tapa la cabecera");
