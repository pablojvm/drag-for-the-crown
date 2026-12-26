// Portada en móvil vertical: el título de cada tarjeta de modo (Modo historia, Arcade, Multijugador)
// debe caber dentro de la tarjeta con margen interior. Falla si el texto queda a menos de 12 px del borde.
//   node tools/e2e-portada-movil.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const MIN = 12;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new URL("./", BASE).href);
  await page.waitForSelector(".nx-mode", { timeout: 30000 });
  await page.waitForFonts?.().catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const medidas = await page.evaluate(() =>
    [...document.querySelectorAll(".nx-mode")].map((card) => {
      const name = card.querySelector(".ms-name");
      if (!name) return null;
      const r = document.createRange();
      r.selectNodeContents(name);
      const t = r.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return { texto: name.textContent.trim(), izq: t.left - c.left, der: c.right - t.right };
    }).filter(Boolean));
  for (const m of medidas) {
    const ok = m.izq >= MIN && m.der >= MIN;
    if (!ok) fallos++;
    console.log(`${ok ? "ok " : "MAL"} ${w}x${h} ${m.texto}: izq ${m.izq.toFixed(1)} der ${m.der.toFixed(1)}`);
  }
  await page.close();
}
await browser.close();
if (fallos) { console.log(`FALLO: ${fallos} títulos sin margen`); process.exit(1); }
console.log("OK: los títulos de la portada tienen margen");
