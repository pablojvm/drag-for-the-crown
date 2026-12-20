// Issue #15: un doble clic en la tarjeta de franquicia (modo historia) no debe saltarse la pantalla de temporadas.
//   node tools/e2e-doble-clic-franquicia.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
await seeded(ctx);
const page = await ctx.newPage();
await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
await page.goto(new globalThis.URL("clasico.html", URL).href);
await page.waitForTimeout(800);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForTimeout(800);
await page.click("#btn-story");
await page.locator(".franchise-card").nth(0).dblclick();
await page.waitForTimeout(600);
const active = await page.evaluate(() => document.querySelector(".screen.active")?.id);
await browser.close();
if (active !== "screen-season") {
  console.log(`FALLO: tras el doble clic la pantalla activa es ${active} (se esperaba screen-season)`);
  process.exit(1);
}
console.log("OK: el doble clic en la franquicia se queda en la pantalla de temporadas");
