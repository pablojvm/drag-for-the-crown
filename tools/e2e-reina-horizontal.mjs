// Arcade "Elige a tu reina" en móvil horizontal: el panel no puede quedar cortado por arriba
// (top negativo sin scroll). Debe caber o poder desplazarse.
//   node tools/e2e-reina-horizontal.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[667, 375], [844, 390], [915, 412], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await seeded(page);
  await page.goto(new URL("./", BASE).href);
  await page.waitForSelector(".nx-mode", { timeout: 30000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 20 && !(await page.$(".nx-queens button")); i++) {
    await page.locator(".nx-mode.s-arcade .ms-cta").click().catch(() => {});
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const m = document.querySelector(".nx-menu"), p = m.querySelector(".nx-panel");
    const pr = p.getBoundingClientRect(), mr = m.getBoundingClientRect();
    const scroll = /auto|scroll/.test(getComputedStyle(m).overflowY) && m.scrollHeight > m.clientHeight;
    return { top: pr.top, bottom: pr.bottom, vh: innerHeight, scroll, menuTop: mr.top };
  });
  // Cabe entero, o el contenedor se desplaza y su borde superior está dentro de la pantalla
  const ok = (r.top >= 0 && r.bottom <= r.vh + 1) || (r.scroll && r.menuTop >= 0);
  console.log(`${w}x${h}: panel ${Math.round(r.top)}..${Math.round(r.bottom)} scroll=${r.scroll} ${ok ? "OK" : "FALLO"}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/reina-${w}x${h}.png` });
  if (!ok) fallos++;
  await ctx.close();
}
await browser.close();
process.exit(fallos ? 1 : 0);
