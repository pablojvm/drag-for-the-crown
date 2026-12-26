// Taller del modo historia en pantallas pequeñas: se pueden elegir tela y color.
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const URL = process.argv[2] || "http://localhost:4173/";
const SIZES = [[390, 800], [375, 667], [360, 640], [768, 1024], [844, 390]];
let fail = 0;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [w, h] of SIZES) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(URL + "clasico.html"); await page.waitForTimeout(800);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  await page.click("#btn-story");
  await page.locator(".franchise-card").nth(0).click();
  await page.locator(".season-card").first().click();
  await page.locator("#queen-grid > *").nth(0).click();
  await page.click("#btn-start");
  for (let i = 0; i < 150; i++) {
    await page.waitForTimeout(150);
    const f = await page.evaluate(() => { const q = (s) => document.querySelector(s); if (q("#ls-next")) return true;
      for (const s of [".dlg-choices button[data-k]", ".dlg", "#story-go", "#story-next"]) { const e = q(s); if (e) { e.click(); return false; } } return false; });
    if (f) break;
  }
  await page.click("#ls-taller"); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => { const f = document.querySelector(".tl-form"); return { formH: f.clientHeight, scroll: f.scrollHeight }; });
  const ok = r.formH >= r.scroll - 2;
  // la tela debe poder pulsarse con ratón real
  await page.locator("[data-te]").nth(1).scrollIntoViewIfNeeded();
  let click = true; try { await page.locator("[data-te]").nth(1).click({ timeout: 3000 }); } catch { click = false; }
  console.log(`${ok && click ? "OK  " : "FAIL"} ${w}x${h} form=${r.formH}/${r.scroll} click=${click}`);
  if (!(ok && click)) fail++;
  await page.close();
}
await b.close();
process.exit(fail ? 1 : 0);
