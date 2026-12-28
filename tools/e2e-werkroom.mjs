// Werkroom: tu reina va adonde pinchas, rodeando las mesas, y se acerca a la compañera antes de hablar con ella.
//   node tools/e2e-werkroom.mjs [http://localhost:4173/]      FOTO=/ruta/base
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const URL = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
for (const [w, h, movil] of [[1280, 860, false], [390, 844, true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: movil, isMobile: movil }); await seeded(ctx, 5);
  const p = await ctx.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message));
  await p.goto(new globalThis.URL("clasico.html", URL).href); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const R = Object.entries(DFTC.REINAS_ES).slice(0, 8).map(([id, q]) => ({ id, name: q.name || id, portrait: q.portrait })), Q = (q, me) => ({ id: q.id, name: q.name, photo: q.portrait || "", me }), T = (n, a, mine) => ({ name: n, mine, join: true, qs: a });
    document.body.insertAdjacentHTML("beforeend", `<div id="prueba" style="position:fixed;inset:0;z-index:9999;background:#fff;display:grid;place-items:center"><div class="wr-iso" id="sala" style="width:min(100%,900px)"></div></div>`);
    window.__pick = null; window.__join = null;
    WerkIso.mount(document.querySelector("#sala"), { tables: [T("Mesa uno", [Q(R[0], true), Q(R[1]), Q(R[2])], true), T("Mesa dos", [Q(R[3]), Q(R[4])]), T("Mesa tres", [Q(R[5]), Q(R[6]), Q(R[7])])], onPick: (id) => (window.__pick = { id, yo: window.__yo(), ella: window.__de(id) }), onJoin: (i) => (window.__join = i) });
    window.__de = (id) => { const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(document.querySelector(`#sala [data-id="${id}"]`).getAttribute("transform") || "translate(0 0)"); return [+m[1], +m[2]]; };
    window.__yo = () => window.__de(document.querySelector("#sala .wi-q.me").dataset.id);
  });
  await p.waitForTimeout(400);
  // Un punto del suelo: el centro del pasillo de delante, en coordenadas del dibujo
  const pantalla = (x, y) => p.evaluate(([a, b]) => { const s = document.querySelector("#sala svg"), q = new DOMPoint(470 + (a - b) * 0.866 * 46, 150 + (a + b) * 0.5 * 46).matrixTransform(s.getScreenCTM()); return [q.x, q.y, 470 + (a - b) * 0.866 * 46, 150 + (a + b) * 0.5 * 46]; }, [x, y]);
  const quieta = async () => { let a = null; for (let i = 0; i < 60; i++) { const b = await p.evaluate(() => window.__yo()); if (a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) return b; a = b; await p.waitForTimeout(250); } return a; };
  const [sx, sy, dx, dy] = await pantalla(7.7, 7.2); const antes = await p.evaluate(() => window.__yo());
  await p.mouse.click(sx, sy); await p.waitForTimeout(500); if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${w}.png` });
  const b = await quieta(); ok(Math.hypot(b[0] - dx, b[1] - dy) < 25 && Math.hypot(b[0] - antes[0], b[1] - antes[1]) > 60, `${w}px: pincho el suelo y va hasta ahí`, JSON.stringify({ antes, b, dx, dy }));
  ok(await p.evaluate(() => !window.__pick && window.__join === null), `${w}px: pinchar el suelo no abre ninguna charla`);
  // Pinchar una mesa por la que no se puede pasar: se queda al lado, sin meterse dentro
  const [mx, my, m2, m3] = await pantalla(6, 4.1); await p.mouse.click(mx, my); const c = await quieta(); ok(Math.hypot(c[0] - m2, c[1] - m3) > 12, `${w}px: no se sube a las mesas`, JSON.stringify(c));
  await p.waitForTimeout(700); await p.evaluate(() => (window.__pick = null)); // (en el sitio pinchado podía haber una reina)
  const id = await p.evaluate(() => { const y = window.__yo(), g = [...document.querySelectorAll("#sala .wi-pick")].sort((a, b) => { const d = (e) => { const q = window.__de(e.dataset.id); return Math.hypot(q[0] - y[0], q[1] - y[1]); }; return d(b) - d(a); })[0]; g.dispatchEvent(new MouseEvent("click", { bubbles: true })); return g.dataset.id; });
  ok(await p.evaluate(() => !window.__pick), `${w}px: antes de hablar, se acerca`);
  await p.waitForFunction(() => window.__pick, null, { timeout: 15000 }).catch(() => {});
  const k = await p.evaluate(() => window.__pick); ok(k && k.id === id && Math.hypot(k.yo[0] - k.ella[0], k.yo[1] - k.ella[1]) < 60, `${w}px: llega a su lado y entonces hablan`, JSON.stringify(k));
  await p.evaluate(() => document.querySelector("#sala .wi-join").dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForFunction(() => window.__join !== null, null, { timeout: 15000 }).catch(() => {});
  ok(await p.evaluate(() => window.__join === 0), `${w}px: va a la mesa y se sienta con ellas`);
  ok(!err.length, `${w}px: sin errores`, err.join(" | ")); await ctx.close();
}
await browser.close(); console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien"); process.exit(mal ? 1 : 0);
