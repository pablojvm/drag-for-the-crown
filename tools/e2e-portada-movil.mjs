// Portada en móvil: el nombre de cada modo (sobre todo MULTIJUGADOR) no toca el borde de su tarjeta:
// debe quedar al menos 12 px de margen interior a la derecha, como en Modo historia y Arcade.
//   node tools/e2e-portada-movil.mjs [http://localhost:4173/] [carpeta-capturas]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const SHOTS = process.argv[3] || "";
const MARGEN = 12;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new URL("./", BASE).href);
  await page.waitForSelector(".nx-mode", { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const medidas = await page.evaluate(() => [...document.querySelectorAll(".nx-mode")].map((c) => {
    const n = c.querySelector(".ms-name");
    const r = document.createRange(); r.selectNodeContents(n);
    // El tamaño de la tarjeta se mide sin la escala de las no activas
    const card = c.getBoundingClientRect(), k = card.width / c.offsetWidth;
    return { nombre: n.textContent, margen: (card.right - r.getBoundingClientRect().right) / k };
  }));
  for (const m of medidas) {
    const ok = m.margen >= MARGEN;
    console.log(`${w}x${h} ${m.nombre}: margen derecho ${m.margen.toFixed(1)}px ${ok ? "ok" : "FALLA"}`);
    if (!ok) fallos++;
  }
  if (SHOTS) {
    await page.locator(".nx-mode.s-mp .ms-cta").click({ force: true }).catch(() => {});
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/portada-movil-${w}x${h}.png` });
  }
  await page.close();
}
await browser.close();
if (fallos) { console.error(`${fallos} nombre(s) sin margen`); process.exit(1); }
console.log("OK: los nombres de la portada tienen margen");
