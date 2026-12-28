// Juega de verdad los 14 maxirretos (js/historia/087-jugar.js) con un robot que pulsa, arrastra y suelta con error humano.
// Comprueba que cada uno empieza, se puede jugar, acaba, da una nota coherente (mejor quien juega mejor) y no da errores.
//   node tools/e2e-jugar.mjs [http://localhost:4173/]
//   SOLO=roast,snatch  NIVEL=bueno|normal|nada  MOVIL=1  FOTO=/ruta/base
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const URL = process.argv[2] || "http://localhost:4173/";
const TODOS = ["talento", "snatch", "roast", "ball", "diseno", "rusical", "actuacion", "equipos", "makeover", "impro", "publicidad", "talkshow", "branding", "lalaparuza"];
const LISTA = process.env.SOLO ? process.env.SOLO.split(",") : TODOS, NIVELES = (process.env.NIVEL || "bueno,nada").split(","), PAR = Number(process.env.PAR || 2);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const notas = {};
const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };

// El robot, dentro de la página: mira el estado del juego (window.__jg) y manda eventos normales de puntero y teclado
const robot = (nivel) => {
  const N = { bueno: { s: 0.028, f: 0.02, r: 0.16 }, normal: { s: 0.075, f: 0.14, r: 0.3 }, nada: null }[nivel];
  const R = () => Math.random(), gauss = () => Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(6.283 * R());
  let cur = null, m = {}, abajo = false;
  const cv = () => document.querySelector("#jg-cv");
  const ev = (t, x, y) => { const c = cv(), g = window.__jg.g; if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: window.__movil ? "touch" : "mouse", bubbles: true, cancelable: true, clientX: r.left + (x / g.W) * r.width, clientY: r.top + (y / g.H) * r.height })); };
  const down = (x, y) => { abajo = true; ev("pointerdown", x, y); }, up = (x, y) => { abajo = false; ev("pointerup", x, y); }, move = (x, y) => ev("pointermove", x, y);
  const tecla = (code, on) => document.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code, bubbles: true }));
  const juega = (J) => {
    const g = J.g, cfg = J.cfg;
    if (g.notas) return g.notas.forEach((n) => { // ritmo
      if (n.b === undefined) { n.b = R() < N.f ? 99 : gauss() * N.s; }
      const K = ["KeyD", "KeyF", "KeyJ", "KeyK"][n.l];
      if (!n.dado && g.t >= n.t + n.b) { n.dado = true; tecla(K, true); if (!n.larga) tecla(K, false); }
      if (n.dado && n.larga && !n.sol && g.t > n.t + n.larga + 0.05) { n.sol = true; tecla(K, false); }
    });
    if (g.z) { // remates
      if (!g.car) { if (g.risa < 0.35 + gauss() * N.r * 0.3 && g.esp > 0.3) { if (!m.w) m.w = g.t + R() * N.r; if (g.t > m.w) { m.w = 0; const z = g.z[nivel === "bueno" ? (R() < 0.75 ? 2 : 1) : R() < 0.5 ? 1 : 0]; m.meta = (z.a + z.b) / 2 + gauss() * N.s * 0.55; down(g.W / 2, g.H / 2); } } }
      else if (g.v >= m.meta) up(g.W / 2, g.H / 2);
      return;
    }
    if (g.seg) { // plató
      const s = g.s, hueco = s && s.k !== "habla", q = hueco && g.t > s.a + N.r && g.foco < 80 && g.t < s.b - 0.05 + gauss() * N.s;
      if (hueco && s.sal === undefined) s.sal = R() < N.f;
      if (q && !s.sal && !abajo) down(g.W / 2, g.H * 0.8); if ((!q || (s && s.sal)) && abajo) up(g.W / 2, g.H * 0.8); return;
    }
    if (g.it) { // lluvia
      const py = g.H - (g.vert ? 170 : 130); let x = g.x;
      const v = g.it.filter((i) => i.y < py + 40), b = v.filter((i) => !i.mal).sort((a, c) => (py - a.y) / a.v - (py - c.y) / c.v)[0]; if (b) x = b.x + gauss() * N.s * 120;
      const mal = v.filter((i) => i.mal && i.y > py - 190).find((i) => Math.abs(i.x - x) < 100); if (mal && R() > N.f) x = mal.x + (x > mal.x ? 120 : -120);
      if (g.dec && g.dec.t > 0 && Math.abs(x - g.dec.x) < 120) x = g.dec.x + (g.dec.x > g.W / 2 ? -150 : 150);
      if (!m.t || g.t > m.t) { m.t = g.t + N.r * 0.5; if (!abajo) down(x, py); move(x, py); } return;
    }
    if (g.trazo) { if (!abajo) { m.i = 0; down(g.q[0].x, g.q[0].y); } m.i += nivel === "bueno" ? 0.24 : 0.2; const p = g.q[Math.min(g.q.length - 1, Math.floor(m.i))]; m.e = (m.e || 0) * 0.9 + gauss() * N.s * 60; move(p.x + m.e, p.y + m.e * 0.6); return; }
    if (g.pun) { // pespunte: persigue la línea con retraso
      const y = cfg.linea(g); m.y = (m.y === undefined ? y : m.y) + (y - (m.y === undefined ? y : m.y)) * (nivel === "bueno" ? 0.6 : 0.16); if (!abajo) down(g.W * 0.4, m.y); move(g.W * 0.4, m.y + gauss() * N.s * 90); return;
    }
    if (g.cel) { // maquillaje: rellena cada zona
      if (!m.p) { m.p = []; g.Z.forEach((z) => z.f.forEach((e) => { const pts = []; for (let b = -0.62; b <= 0.63; b += 0.31) for (let a = -0.8; a <= 0.81; a += 0.12) if (a * a + b * b < 0.85) pts.push([e.x + a * e.a, e.y + b * e.b]); m.p.push({ c: g.COL.indexOf(z.col), pts }); })); m.z = 0; m.k = 0; }
      const z = m.p[m.z]; if (!z) { if (abajo) up(5, 5); down(g.listo.x, g.listo.y); return; }
      const [cx, cy] = cfg.centro(g); if (!m.on) { if (abajo) up(5, 5); down(g.paleta[z.c].x, g.paleta[z.c].y); up(g.paleta[z.c].x, g.paleta[z.c].y); m.on = true; return; }
      const p = z.pts[Math.floor(m.k)]; if (!p) { up(5, 5); m.z++; m.k = 0; m.on = false; return; }
      const x = cx + p[0] * g.h + gauss() * N.s * 80, y = cy + p[1] * g.h + gauss() * N.s * 80; abajo ? move(x, y) : down(x, y); m.k += 0.5; return;
    }
    if (g.pasos !== undefined || g.pts && g.w) { if (g.par > 0) { m.d = undefined; return; } if (m.d === undefined) { m.d = gauss() * N.s * 1.1; m.pv = 0; } if (g.t > 0.3 && Math.abs(g.v - (g.a + m.d)) < 0.02) { down(g.W / 2, g.H / 2); up(g.W / 2, g.H / 2); } return; }
    if (g.fotos) { // cámara
      const x = g.sx + gauss() * N.s * 260, y = g.sy + gauss() * N.s * 260, dy = window.__movil ? 60 : 0; if (window.__movil) { abajo ? move(x, y + dy) : down(x, y + dy); } else move(x, y);
      if (m.d === undefined) m.d = 0.86 + gauss() * N.s * 0.9; const lim = !g.int.some((i) => Math.abs(i.x - g.vx) < g.fw * 0.55 && Math.abs(i.y - g.vy) < g.fh * 0.55);
      if (g.pp >= m.d && g.pp < m.d + 0.06 && (lim || nivel !== "bueno") && g.t - (m.u || 0) > 1) { m.u = g.t; m.d = undefined; if (!window.__movil) down(x, y); up(x, y + dy); } return;
    }
    if (g.pal) { const p = g.pal.find((q) => q.hit === null && !q.dado); if (!p) return; if (p.b === undefined) { p.b = R() < N.f ? 99 : gauss() * N.s * 1.2; p.q = R() < N.f ? (p.e + 1) % 3 : p.e; } if (p.b > 9 && g.t > p.t + 0.4) p.dado = true; if (g.t >= p.t + p.b) { p.dado = true; const k = `Digit${p.q + 1}`; tecla(k, true); tecla(k, false); } return; }
    if (g.T) { if (g.tit && R() < 0.05) { const t = g.tit; down(t.x, t.y); up(t.x, t.y); return; } if (!m.t || g.t > m.t) { m.t = g.t + 0.45 + N.r; const i = g.T.reduce((b, x, k) => (x.v < g.T[b].v ? k : b), 0); if (g.T[g.sel].v > 78 || g.T[i].v < 52) { const k = `Digit${(R() < N.f ? Math.floor(R() * 3) : i) + 1}`; tecla(k, true); tecla(k, false); } } }
  };
  const vuelta = () => {
    const J = window.__jg, go = document.querySelector("#jg-go"), nx = document.querySelector("#jg-next");
    if (nx) nx.click(); else if (go) go.click();
    if (J && J !== cur) { cur = J; m = {}; abajo = false; (window.__juegos = window.__juegos || []).push(J.cfg.sub || J.cfg.title); }
    // El reloj lo mueve el robot (varios pasos de 1/60 por fotograma): la prueba va más deprisa y no depende de la máquina
    if (J && J.state === "play") for (let i = 0; i < 14 && !J.g.over; i++) { if (N) juega(J); J.tic(1 / 60); }
    // Las decisiones y pantallas de alrededor: la primera opción o el botón principal
    if (!J || !document.querySelector("#jg-cv")) for (const s of ["#ball-go", "#dr-go", ".at-opt", "#rw-done", "#lz-go", ".dc-opt:not(.picked):not(.dim)", ".es-opt", ".rw-opt", ".sg-opt", "#pa-go", "[data-st]", "#story-go", ".dlg", "#story-next", ".mg .btn-primary:not(#jg-next)"]) { const e = document.querySelector(s); if (e && !e.disabled) { e.click(); break; } }
    requestAnimationFrame(vuelta);
  };
  requestAnimationFrame(vuelta);
};

async function prueba(tipo, nivel) {
  const movil = !!process.env.MOVIL, ctx = await browser.newContext(movil ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 860 } });
  await seeded(ctx, 7 + TODOS.indexOf(tipo)); await ctx.addInitScript((mv) => { window.__jgCalma = false; window.__jgManual = true; window.__movil = mv; }, movil);
  const p = await ctx.newPage(), errores = []; p.on("pageerror", (e) => errores.push(e.message));
  await p.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await p.goto(new globalThis.URL("clasico.html", URL).href); await p.waitForTimeout(900);
  const clic = (s) => p.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); }, s);
  await clic("#btn-story"); await p.waitForTimeout(400); await clic(".franchise-card"); await p.waitForTimeout(800); await clic(".season-card"); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll("#queen-grid > *")[1].click()); await p.waitForTimeout(200); await clic("#btn-start"); await p.waitForTimeout(900);
  await p.evaluate((t) => { window.__nota = null; Story._test(t, (s) => (window.__nota = s)); }, tipo);
  await p.evaluate(robot, nivel);
  let nota = null; const t0 = Date.now(); let foto = 0;
  while (Date.now() - t0 < (tipo === "ball" || tipo === "lalaparuza" ? 420000 : 200000)) {
    await p.waitForTimeout(400); nota = await p.evaluate(() => window.__nota); if (nota !== null) break;
    if (process.env.FOTO && foto < 6) { const e = await p.evaluate(() => window.__jg && window.__jg.state === "play" ? `${(window.__juegos || []).length}-${window.__jg.g.t > 11 ? 1 : 0}` : ""); if (e.endsWith("-1") && e !== p.uf) { p.uf = e; foto++; await p.screenshot({ path: `${process.env.FOTO}-${tipo}-${e}.png` }); } }
  }
  const j = await p.evaluate(() => ({ j: window.__juegos || [], txt: document.querySelector("#story-body")?.innerText.slice(0, 200) }));
  (notas[tipo] = notas[tipo] || {})[nivel] = nota;
  ok(nota !== null && nota >= 0 && nota <= 100, `${tipo} (${nivel}): acaba con un ${nota === null ? "?" : Math.round(nota)} · ${j.j.join(" → ")}`, j.txt);
  ok(!errores.length, `${tipo} (${nivel}): sin errores`, errores.join(" | "));
  await ctx.close();
}
const cola = LISTA.flatMap((t) => NIVELES.map((n) => [t, n]));
await Promise.all(Array.from({ length: PAR }, async () => { while (cola.length) await prueba(...cola.shift()); }));
await browser.close();
for (const t of LISTA) { const x = notas[t] || {}; if (x.bueno != null && x.nada != null && t !== "ball" && t !== "lalaparuza") ok(x.bueno >= 65 && x.nada <= 45 && x.bueno > x.nada + 25, `${t}: jugar bien se nota (${Math.round(x.bueno)} frente a ${Math.round(x.nada)})`); }
console.log(JSON.stringify(Object.fromEntries(Object.entries(notas).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, b === null ? null : Math.round(b)]))]))));
console.log(mal ? `✖ ${mal} fallos` : "✔ todo bien");
process.exit(mal ? 1 : 0);
