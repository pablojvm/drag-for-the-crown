// Lip sync a cuatro (y a tres): en el escenario tienen que salir TODAS las reinas, no solo tú y una rival.
// Probado en escritorio y en móvil (390x844). Falla si faltan reinas en pantalla o hay errores en la página.
//   npm run build && npm run preview   (en otra terminal)
//   node tools/e2e-mp-lipsync4.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
const errors = [];
for (const [label, vp] of [["escritorio", { width: 1000, height: 800 }], ["movil", { width: 390, height: 844 }]]) {
  for (const n of [4, 3]) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
    const p = await ctx.newPage();
    await seeded(p);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(new globalThis.URL("clasico.html?mpserver=", URL).href);
    await p.waitForTimeout(1500);
    const r = await p.evaluate(async (n) => {
      const sid = (Array.isArray(window.allSeasons) ? window.allSeasons : typeof window.allSeasons === "function" ? window.allSeasons() : Object.values(window.allSeasons)).map((s) => s.id).find((id) => window.seasonById(id).cast.length >= 8);
      const cast = window.seasonById(sid).cast;
      window.Story.mp.begin(cast[0], sid, cast.slice(1, n));
      UI.show("story");
      const el = document.createElement("div");
      el.id = "mp-test-ls";
      (document.querySelector("#story-body") || document.body).append(el);
      const rivals = cast.slice(1, n);
      window.Story.mp.lipsyncShow(el, rivals[0], { eyebrow: "t", curtain: "LIP SYNC", rivals }, () => {});
      document.querySelector("#mp-ls-go").click();
      await new Promise((ok) => setTimeout(ok, 6000));
      const stage = document.querySelector(".ls-stage");
      const imgs = [...document.querySelectorAll(".ls-stage .ls-q img")];
      await Promise.all(imgs.map((i) => i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; })));
      const box = stage ? stage.getBoundingClientRect() : null;
      const inside = imgs.filter((i) => { const b = i.getBoundingClientRect(); return b.width > 0 && box && b.left >= box.left - 2 && b.right <= box.right + 2; }).length;
      return { queens: imgs.length, inside };
    }, n);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/lipsync${n}-${label}.png` });
    const ok = r.queens === n && r.inside === n;
    if (!ok) bad++;
    console.log(`${ok ? "OK " : "FALLO"} ${label} a ${n}: reinas en el escenario ${r.queens}/${n}, dentro del escenario ${r.inside}`);
    await ctx.close();
  }
}
await browser.close();
if (errors.length) { console.log("Errores en la página:", errors.slice(0, 5)); bad++; }
process.exit(bad ? 1 : 0);
