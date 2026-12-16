// Lip sync a tres y a cuatro en el motor nuevo: llegan los ids a ls.extras y la escena pone una Performer por reina
// (tú, la rival y las demás). Un duelo de 2 no tiene extras y sigue con 2 reinas. Sin errores en la página.
//   node tools/e2e-mp-lipsync4-nueva.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
let bad = 0;
for (const [label, vp] of [["escritorio", { width: 1200, height: 800 }], ["movil", { width: 390, height: 844 }]]) {
  for (const n of [2, 3, 4]) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
    const p = await ctx.newPage();
    await seeded(p);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(new globalThis.URL("?mpserver=", URL).href);
    await p.waitForSelector(".nx-mode.s-mp", { timeout: 30000 });
    for (let i = 0; i < 6 && !(await p.$(".nx-historia")); i++) { await p.click(".nx-mode.s-mp .ms-cta").catch(() => {}); await p.waitForTimeout(600); }
    await p.waitForSelector(".nx-historia iframe.on", { timeout: 30000 });
    const fr = p.frames().find((x) => x.url().includes("clasico.html"));
    await fr.evaluate((n) => {
      const sid = (Array.isArray(window.allSeasons) ? window.allSeasons : typeof window.allSeasons === "function" ? window.allSeasons() : Object.values(window.allSeasons)).map((s) => s.id).find((id) => window.seasonById(id).cast.length >= 8);
      const cast = window.seasonById(sid).cast;
      const rivals = cast.slice(1, n);
      window.Story.mp.begin(cast[0], sid, rivals);
      UI.show("story");
      const el = document.createElement("div");
      document.querySelector("#story-body").append(el);
      window.Story.mp.lipsyncShow(el, rivals[0], { eyebrow: "t", curtain: "LIP SYNC", rivals }, () => {});
    }, n);
    await p.bringToFront();
    await fr.locator("#mp-ls-go").click({ timeout: 10000 });
    await p.waitForFunction(() => window.__dftcNext.getState().hist.scene === "lipsync", null, { timeout: 15000 });
    await p.waitForFunction(() => { const g = window.__dftcGame; return g && g.scene.isActive("LipSync") && g.scene.getScene("LipSync").children.length > 3; }, null, { timeout: 20000 });
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const sc = window.__dftcGame.scene.getScene("LipSync");
      const perf = sc.children.list.filter((c) => c.type === "Container" && c.list.some((i) => i.texture && /^q-/.test(i.texture.key))).length;
      return { extras: window.__dftcNext.getState().ls.extras || [], perf };
    });
    const want = Math.max(0, n - 2);
    const good = r.perf === n && r.extras.length === want;
    if (!good) bad++;
    console.log(`${good ? "OK " : "FALLO"} ${label} a ${n}: reinas en la escena ${r.perf}/${n}, ls.extras ${r.extras.length}/${want}`);
    await ctx.close();
  }
}
await browser.close();
if (errors.length) { console.log("Errores en la página:", errors.slice(0, 5)); bad++; }
process.exit(bad ? 1 : 0);
