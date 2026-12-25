// Issue #40: un doble clic en «Comprar» (maletas, modo historia) no debe comprar dos prendas.
//   node tools/e2e-doble-clic-comprar.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
await seeded(ctx, 1);
const page = await ctx.newPage();
await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
await page.goto(new globalThis.URL("clasico.html", URL).href);
await page.waitForTimeout(600);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("dftc-closet", JSON.stringify({ money: 3000, owned: {} })); });
await page.reload();
await page.waitForTimeout(600);
await page.click("#btn-story");
await page.locator(".franchise-card").nth(0).click();
await page.locator(".season-card").nth(0).click();
await page.locator("#queen-grid > *").nth(1).click();
await page.click("#btn-start");
for (let i = 0; i < 400 && !(await page.locator("#ls-next").count()); i++) {
  await page.evaluate(() => { for (const s of [".dlg", "#story-go", ".shop-buy"]) { const e = document.querySelector(s); if (e) { e.click(); return; } } });
  await page.waitForTimeout(60);
}
const own = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("dftc-closet")).owned).length);
const o0 = await own();
await page.locator(".ls-buy:not([disabled])").first().dblclick({ delay: 10 });
await page.waitForTimeout(500);
const n = (await own()) - o0;
await browser.close();
if (n !== 1) { console.error(`FALLO: el doble clic compró ${n} prendas (esperado 1)`); process.exit(1); }
console.log("OK: una sola compra por doble clic");
