import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path";
const { chromium } = createRequire("/tmp/v3/")("playwright");
const ids = JSON.parse(fs.readFileSync("/tmp/ids.json")).peluca;
const root = { "/fm/": "/tmp/fm/node_modules/@mediapipe/face_mesh/", "/a/": "/tmp/v3/public/images/armario/" };
const mime = { ".js": "text/javascript", ".wasm": "application/wasm", ".webp": "image/webp" };
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0]; const k = Object.keys(root).find((x) => u.startsWith(x)); if (!k) { r.setHeader("content-type", "text/html"); return r.end("<script src=/fm/face_mesh.js></script>"); } const f = root[k] + u.slice(k.length); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", mime[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); }).listen(8099);
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("E", e.message));
await p.goto("http://localhost:8099/");
const out = await p.evaluate(async (ids) => {
  const fm = new FaceMesh({ locateFile: (f) => "/fm/" + f }); fm.setOptions({ staticImageMode: true, maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.15 });
  let res; fm.onResults((r) => (res = r.multiFaceLandmarks && r.multiFaceLandmarks[0]));
  const out = {};
  for (const id of ids) {
    const im = new Image(); im.src = "/a/" + id + ".webp"; try { await im.decode(); } catch { out[id] = "sin"; continue; }
    const W = im.width, H = im.height; let best = null;
    // Varios encuadres: entera, y ventanas cuadradas (la cara puede ser pequeña bajo un tocado alto)
    const wins = [[0, 0, W, H]]; const s = Math.min(W, H);
    for (const q of [1, .7, .5]) { const w = s * q; for (let y = 0; y <= H - w + 1; y += w / 3) for (const x of [(W - w) / 2, (W - w) * .25, (W - w) * .75]) wins.push([x, y, w, w]); }
    for (const [x, y, w, h] of wins) {
      const c = document.createElement("canvas"); const S = 512, k = S / Math.max(w, h); c.width = S; c.height = S; const g = c.getContext("2d");
      g.fillStyle = "#8a7a80"; g.fillRect(0, 0, S, S); g.drawImage(im, x, y, w, h, 0, 0, w * k, h * k);
      res = null; await fm.send({ image: c });
      if (res) { best = res.map((l) => [(x + (l.x * S) / k) / W, (y + (l.y * S) / k) / H]); break; }
    }
    out[id] = best;
  }
  return out;
}, ids);
fs.writeFileSync("/tmp/lm.json", JSON.stringify(out));
const v = Object.entries(out); console.log("ok", v.filter(([, x]) => Array.isArray(x)).length, "sin foto", v.filter(([, x]) => x === "sin").map((x) => x[0]).join(), "nada", v.filter(([, x]) => !x).map((x) => x[0]).join());
await b.close(); srv.close();
