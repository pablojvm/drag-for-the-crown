// ---------------------------------------------------------------------------
// Taller en vista isométrica: las reinas en sus mesas, que se levantan, van al espejo o al burro de ropa, charlan
// y se las puede pinchar para hablar con ellas. Todo en SVG (sin librerías); se para solo al salir de la pantalla.
//   WerkIso.mount(el, { tables, onPick(id), onJoin(i), lines })
// Tu reina anda por la sala: pincha el suelo y va hasta ahí; pincha a una compañera (o su mesa) y se acerca antes de hablar.
//   tables: [{ name, mine, join, qs: [{ id, name, photo, me, cls, tag }] }]
// ---------------------------------------------------------------------------
const WerkIso = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const ESC = 46, CX = 470, CY = 150;
  const iso = (x, y, z = 0) => [CX + (x - y) * 0.866 * ESC, CY + (x + y) * 0.5 * ESC - z * ESC];
  const pts = (a) => a.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const caja = (g, x, y, w, d, h, z0, top, izq, der) => {
    const z1 = z0 + h;
    el("polygon", { points: pts([iso(x, y + d, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x, y + d, z1)]), fill: izq }, g);
    el("polygon", { points: pts([iso(x + w, y, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x + w, y, z1)]), fill: der }, g);
    el("polygon", { points: pts([iso(x, y, z1), iso(x + w, y, z1), iso(x + w, y + d, z1), iso(x, y + d, z1)]), fill: top }, g);
  };
  const W = 12, D = 8.5, H = 3.2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Lo que se oye en el taller mientras trabajan
  const CHARLA = [
    "¿Alguien tiene lentejuelas?", "Esta costura no cierra...", "¡Me falta una pestaña!", "¿Quién me ha cogido la pistola de silicona?",
    "Hoy vengo a por todas", "¿Te queda bien así?", "Esto lo pego con fe", "¡Qué calor hace aquí!", "Necesito más purpurina",
    "¿Has visto mi peluca?", "Supremme me va a matar", "Esto es alta costura, cariño", "Me tiemblan las manos", "Uy, que se me descose",
    "Hoy me la juego", "¿Me prestas la plancha?", "Ana se va a fijar en el bajo...", "Esto pide más volumen", "¡Ay, mi madre!",
    "Concéntrate, reina", "Tengo una idea loquísima", "¿Y si lo hago en rojo?",
  ];
  const ACCION = { espejo: ["💄", "Retoque rápido", "Una pestaña más", "Perfecta"], burro: ["👗", "¿Esto o esto?", "Me lo llevo", "Faltan plumas"], sofa: ["🛋️", "Cinco minutos...", "Qué nervios", "Respira, reina"] };

  // Color del vestido: el tono medio de la parte de abajo de su retrato (se calcula una vez)
  const colorCache = {};
  const hashColor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 70% 55%)`; };
  function vestido(q, done) {
    if (colorCache[q.id]) return done(colorCache[q.id]);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = 12; c.height = 12;
        const x = c.getContext("2d"); x.drawImage(img, 0, 0, 12, 12);
        const d = x.getImageData(2, 8, 8, 4).data; let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        colorCache[q.id] = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
      } catch { colorCache[q.id] = hashColor(q.id); }
      done(colorCache[q.id]);
    };
    img.onerror = () => done((colorCache[q.id] = hashColor(q.id)));
    img.src = q.photo;
  }

  function sala(svg) {
    const g = el("g", { class: "wi-sala" }, svg);
    const defs = el("defs", {}, svg);
    const bulb = el("radialGradient", { id: "wi-bulb" }, defs);
    el("stop", { offset: "0%", "stop-color": "#fff8d0" }, bulb);
    el("stop", { offset: "100%", "stop-color": "#ffcf5c", "stop-opacity": "0" }, bulb);
    // Suelo de baldosas rosas
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++)
      el("polygon", { points: pts([iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)]), fill: (x + y) % 2 ? "#f7b6d2" : "#fbc8de" }, g);
    el("polygon", { points: pts([iso(0, D), iso(W, D), iso(W, D, -0.25), iso(0, D, -0.25)]), fill: "#b5306e" }, g);
    el("polygon", { points: pts([iso(W, 0), iso(W, D), iso(W, D, -0.25), iso(W, 0, -0.25)]), fill: "#8e2357" }, g);
    // Pared del fondo (a lo largo de x): turquesa de listones con arcos rosas y espejos con bombillas
    el("polygon", { points: pts([iso(0, 0), iso(W, 0), iso(W, 0, H), iso(0, 0, H)]), fill: "#2aaec4" }, g);
    for (let x = 0.25; x < W; x += 0.5) el("line", { x1: iso(x, 0)[0], y1: iso(x, 0)[1], x2: iso(x, 0, H)[0], y2: iso(x, 0, H)[1], stroke: "rgba(0,60,80,.18)", "stroke-width": 2 }, g);
    for (let x = 1; x < W; x += 3) {
      // arco rosa
      el("path", { d: `M${iso(x - 0.2, 0, 0.9).join(" ")} L${iso(x - 0.2, 0, 2.2).join(" ")} Q${iso(x + 1, 0, 3.4).join(" ")} ${iso(x + 2.2, 0, 2.2).join(" ")} L${iso(x + 2.2, 0, 0.9).join(" ")}`, fill: "none", stroke: "#ff4f9a", "stroke-width": 9, "stroke-linejoin": "round" }, g);
      // espejo
      el("polygon", { points: pts([iso(x + 0.3, 0, 1.25), iso(x + 1.7, 0, 1.25), iso(x + 1.7, 0, 2.3), iso(x + 0.3, 0, 2.3)]), fill: "#d9f4ff", stroke: "#f2c14e", "stroke-width": 3 }, g);
      for (let k = 0; k <= 4; k++) { const [bx, by] = iso(x + 0.3 + k * 0.35, 0, 2.42); el("circle", { cx: bx, cy: by, r: 6, fill: "url(#wi-bulb)", class: "wi-bulb" }, g); el("circle", { cx: bx, cy: by, r: 2.4, fill: "#fffbe6" }, g); }
      // tocador
      caja(g, x, 0, 2, 0.7, 0.85, 0, "#ff8cc0", "#e0609c", "#c84a86");
    }
    // Pared izquierda (a lo largo de y): rosa, con burro de ropa y maniquíes
    el("polygon", { points: pts([iso(0, 0), iso(0, D), iso(0, D, H), iso(0, 0, H)]), fill: "#ff6fae" }, g);
    for (let y = 0.5; y < D; y += 1) el("line", { x1: iso(0, y, 0.2)[0], y1: iso(0, y, 0.2)[1], x2: iso(0, y, H - 0.2)[0], y2: iso(0, y, H - 0.2)[1], stroke: "rgba(150,20,80,.15)", "stroke-width": 3 }, g);
    el("polygon", { points: pts([iso(0, 0, H), iso(W, 0, H), iso(W, 0, H + 0.12), iso(0, 0, H + 0.12)]), fill: "#f2c14e" }, g);
    el("polygon", { points: pts([iso(0, 0, H), iso(0, D, H), iso(0, D, H + 0.12), iso(0, 0, H + 0.12)]), fill: "#e0ab32" }, g);
    // burro de ropa
    const [r0x, r0y] = iso(0.6, 2, 1.9), [r1x, r1y] = iso(0.6, 6, 1.9);
    el("line", { x1: r0x, y1: r0y, x2: r1x, y2: r1y, stroke: "#c9c9d6", "stroke-width": 4 }, g);
    [[0.6, 2], [0.6, 6]].forEach(([x, y]) => { const [a, b] = iso(x, y, 0), [c, d] = iso(x, y, 1.9); el("line", { x1: a, y1: b, x2: c, y2: d, stroke: "#b8b8c6", "stroke-width": 3 }, g); });
    const ropa = ["#ffd84d", "#ff3d9a", "#7b2cff", "#2fbf71", "#ff8a3d", "#111", "#53f2ff", "#ff5e5e", "#fff", "#c8006a"];
    for (let i = 0; i < 10; i++) {
      const y = 2.3 + i * 0.37, [tx, ty] = iso(0.6, y, 1.85), [bx, by] = iso(0.6, y, 0.75);
      el("path", { d: `M${tx - 7} ${ty} L${tx + 7} ${ty + 4} L${bx + 9} ${by + 6} L${bx - 9} ${by + 1} Z`, fill: ropa[i % ropa.length], stroke: "rgba(0,0,0,.18)" }, g);
    }
    // maniquíes
    [[0.9, 7.2], [1.7, 7.9]].forEach(([x, y]) => {
      const [a, b] = iso(x, y, 0), [c, d] = iso(x, y, 1.6);
      el("line", { x1: a, y1: b, x2: c, y2: d + 20, stroke: "#6b4b2e", "stroke-width": 3 }, g);
      el("path", { d: `M${c - 11} ${d} Q${c} ${d - 8} ${c + 11} ${d} L${c + 8} ${d + 22} Q${c} ${d + 27} ${c - 8} ${d + 22} Z`, fill: "#f3e1cf", stroke: "#c9ab8c" }, g);
    });
    // sofá rosa
    caja(g, 10.6, 7.6, 1.3, 0.9, 0.45, 0, "#ff4f9a", "#d93a82", "#b82b6c");
    caja(g, 11.6, 7.6, 0.3, 0.9, 0.55, 0.45, "#ff4f9a", "#d93a82", "#b82b6c");
    return g;
  }

  // Las mesas (con su máquina de coser) y su cartel; los puestos alrededor
  // Hasta tres mesas, en una fila; con más, en dos filas. Por los huecos entre mesas (x) y el pasillo (y) andan
  const COLS = [2.6, 6.0, 9.4];
  const sitiosDe = (n) => (n <= 3 ? COLS.map((x) => [x, 4.1]) : [...COLS.map((x) => [x, 3.0]), ...COLS.map((x) => [x, 6.1])]);
  const pasilloDe = (n) => (n <= 3 ? 6.0 : 4.55);
  const HUECOS = [0.9, 4.3, 7.7, 11.1];
  const ASIENTOS = [[-0.75, 1.05], [0.75, 1.05], [-0.75, -0.95], [0.75, -0.95], [-1.75, 0.05], [1.75, 0.05], [0, 1.6]];
  function mesas(svg, tables, onJoin) {
    const marks = [], SITIOS = sitiosDe(tables.length);
    tables.slice(0, SITIOS.length).forEach((t, i) => {
      const [tx, ty] = SITIOS[i];
      const g = el("g", { class: `wi-mesa ${t.mine ? "mine" : ""}` }, svg);
      [[-1.05, -0.45], [0.95, -0.45], [-1.05, 0.4], [0.95, 0.4]].forEach(([dx, dy]) => caja(g, tx + dx, ty + dy, 0.1, 0.1, 0.62, 0, "#d8b98a", "#b9976a", "#a5835a"));
      caja(g, tx - 1.15, ty - 0.55, 2.3, 1.1, 0.1, 0.62, t.mine ? "#fff4c2" : "#fff", "#f0d9e4", "#e2c3d2");
      caja(g, tx - 0.25, ty - 0.3, 0.6, 0.35, 0.32, 0.72, "#f6f6fa", "#d9d9e3", "#c4c4d0"); // máquina de coser
      caja(g, tx + 0.25, ty - 0.3, 0.1, 0.35, 0.12, 1.04, "#ff4f9a", "#d93a82", "#b82b6c");
      const [lx, ly] = iso(tx + 0.35, ty + 1.75, 0);
      const lab = el("g", { class: "wi-lab" }, g);
      const w = Math.max(70, t.name.length * 7.2 + 20);
      el("rect", { x: lx - w / 2, y: ly + 4, width: w, height: 20, rx: 10, fill: t.mine ? "#2b0a3a" : "rgba(43,10,58,.82)" }, lab);
      const tx2 = el("text", { x: lx, y: ly + 18, "text-anchor": "middle", class: "wi-lab-t" }, lab); tx2.textContent = t.name;
      if (t.join && onJoin) {
        const b = el("g", { class: "wi-join", role: "button", tabindex: "0", "aria-label": `Sentarte con ${t.name}` }, g);
        el("rect", { x: lx - 58, y: ly + 28, width: 116, height: 22, rx: 11, fill: "#c8006a" }, b);
        const bt = el("text", { x: lx, y: ly + 43, "text-anchor": "middle", class: "wi-join-t" }, b); bt.textContent = "💬 Sentarte con ellas";
        const go = (e) => { e.stopPropagation(); onJoin(i); };
        b.addEventListener("click", go);
        b.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && go(e));
      }
      marks.push({ tx, ty });
    });
    return marks;
  }

  // Una reina: sombra, piernas, vestido de su color, cabeza con su retrato, nombre y aro según la relación
  let uid = 0;
  function reina(q, layer, onPick) {
    const g = el("g", { class: `wi-q ${q.me ? "me" : onPick ? "wi-pick" : "wi-look"} ${q.cls || ""}`, "data-id": q.id }, layer);
    if (!q.me && onPick) { g.setAttribute("role", "button"); g.setAttribute("tabindex", "0"); g.setAttribute("aria-label", `Hablar con ${q.name}`); }
    const body = el("g", { class: "wi-body" }, g);
    el("ellipse", { cx: 0, cy: 0, rx: 19, ry: 7, fill: "rgba(80,10,50,.25)" }, g).parentNode.insertBefore(g.lastChild, body);
    const legL = el("rect", { x: -6, y: -14, width: 4, height: 14, rx: 2, fill: "#3b2433" }, body);
    const legR = el("rect", { x: 2, y: -14, width: 4, height: 14, rx: 2, fill: "#3b2433" }, body);
    const dress = el("path", { d: "M-8 -40 Q0 -44 8 -40 L14 -12 Q0 -8 -14 -12 Z", fill: "#ff5fa2", stroke: "rgba(0,0,0,.2)" }, body);
    el("path", { d: "M-5 -38 Q-2 -40 0 -39 L-3 -14 Q-7 -13 -10 -14 Z", fill: "rgba(255,255,255,.22)" }, body);
    el("rect", { x: -13, y: -38, width: 4, height: 16, rx: 2, fill: "#f2c9a5", transform: "rotate(14 -11 -38)" }, body);
    el("rect", { x: 9, y: -38, width: 4, height: 16, rx: 2, fill: "#f2c9a5", transform: "rotate(-14 11 -38)" }, body);
    const cid = `wi-c${++uid}`;
    const cp = el("clipPath", { id: cid }, g);
    el("circle", { cx: 0, cy: -58, r: 17 }, cp);
    el("circle", { cx: 0, cy: -58, r: 19, fill: q.me ? "#ffd84d" : q.cls === "ally" ? "#2fbf71" : q.cls === "enemy" ? "#ff4d5e" : q.cls === "player" ? "#ff3d9a" : "#fff", class: "wi-ring" }, body);
    el("image", { href: q.photo, x: -24, y: -80, width: 48, height: 48, "clip-path": `url(#${cid})`, preserveAspectRatio: "xMidYMin slice" }, body);
    const tag = el("g", { class: "wi-tag" }, g);
    const label = q.me ? "Tú" : q.name;
    const w = Math.max(34, label.length * 6.6 + 14);
    el("rect", { x: -w / 2, y: 6, width: w, height: 17, rx: 8.5, fill: q.me ? "#ffd84d" : "rgba(43,10,58,.88)" }, tag);
    const t = el("text", { x: 0, y: 18, "text-anchor": "middle", class: `wi-tag-t ${q.me ? "me" : ""}` }, tag); t.textContent = label;
    if (q.tag) { const e = el("text", { x: w / 2 + 2, y: 18, class: "wi-tag-e" }, tag); e.textContent = q.tag; }
    vestido(q, (c) => dress.setAttribute("fill", c));
    if (!q.me && onPick) {
      g.addEventListener("click", () => onPick(q.id));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(q.id); } });
    }
    return { g, body, legL, legR };
  }

  function burbuja(layer, x, y, txt, quien) {
    const b = el("g", { class: "wi-bub" }, layer);
    const words = String(txt).split(" ");
    const lines = [""];
    words.forEach((w) => { if ((lines[lines.length - 1] + " " + w).trim().length > 22) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + " " + w).trim(); });
    const L = lines.slice(0, 3);
    if (quien) L.unshift(quien);
    const w = Math.max(...L.map((l) => l.length)) * 6.4 + 18, h = L.length * 14 + 10;
    el("rect", { x: x - w / 2, y: y - h - 10, width: w, height: h, rx: 10, fill: "#fff", stroke: "rgba(200,0,106,.35)" }, b);
    el("path", { d: `M${x - 6} ${y - 11} L${x} ${y - 2} L${x + 6} ${y - 11} Z`, fill: "#fff" }, b);
    L.forEach((l, i) => { const t = el("text", { x, y: y - h - 10 + 18 + i * 14, "text-anchor": "middle", class: `wi-bub-t ${quien && !i ? "who" : ""}` }, b); t.textContent = l; });
    return b;
  }

  // Por dónde se puede andar: una cuadrícula de medio paso, sin mesas ni muebles
  const PASO = 0.5, NX = Math.floor(W / PASO), NY = Math.floor(D / PASO);
  function plano(sitios) {
    const ocupado = (x, y) => x < 0.35 || y < 0.95 || x > W - 0.3 || y > D - 0.25 || (x < 1.0 && y > 1.7 && y < 6.4) || (x < 2.1 && y > 6.8) || (x > 10.3 && y > 7.3)
      || sitios.some((m) => Math.abs(x - m.tx) < 1.35 && Math.abs(y - m.ty) < 0.8);
    const libre = (i, j) => i > 0 && j > 0 && i < NX && j < NY && !ocupado(i * PASO, j * PASO);
    const celda = ([x, y]) => { let b = null, bd = 1e9; for (let i = 1; i < NX; i++) for (let j = 1; j < NY; j++) { if (!libre(i, j)) continue; const d = Math.hypot(i * PASO - x, j * PASO - y); if (d < bd) { bd = d; b = [i, j]; } } return b; };
    const recto = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let k = 1; k < n; k++) if (ocupado(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)) return false; return true; };
    // El camino más corto por la cuadrícula y, después, sin las esquinas que sobran
    const camino = (desde, hasta) => {
      const fin = ocupado(...hasta) ? celda(hasta).map((v) => v * PASO) : hasta;
      if (!ocupado(...desde) && recto(desde, fin)) return [fin];
      const a = celda(desde), z = celda(fin), K = (c) => c[0] * 100 + c[1], de = new Map([[K(a), null]]), cola = [a];
      while (cola.length) { const c = cola.shift(); if (c[0] === z[0] && c[1] === z[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (!libre(...n) || de.has(K(n)) || (dx && dy && (!libre(c[0] + dx, c[1]) || !libre(c[0], c[1] + dy)))) continue; de.set(K(n), c); cola.push(n); } }
      if (!de.has(K(z))) return [fin];
      const P = [fin]; for (let c = z; c; c = de.get(K(c))) P.unshift([c[0] * PASO, c[1] * PASO]);
      const out = []; let p = desde, i = 0; while (i < P.length) { let j = P.length - 1; while (j > i && !recto(p, P[j])) j--; out.push(P[j]); p = P[j]; i = j + 1; } return out;
    };
    return { ocupado, camino };
  }
  // Dónde se quedó tu reina, para que no vuelva a su silla cada vez que se repinta la pantalla
  let donde = null;

  function mount(host, { tables = [], onPick, onJoin, lines = [] } = {}) {
    host.innerHTML = "";
    const x0 = iso(0, D)[0] - 14, x1 = iso(W, 0)[0] + 14, y0 = iso(0, 0, H + 0.2)[1] - 12, y1 = iso(W, D, -0.3)[1] + 12;
    const svg = el("svg", { viewBox: `${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1 - x0).toFixed(0)} ${(y1 - y0).toFixed(0)}`, class: "wi-svg", role: "img", "aria-label": "El taller: tus compañeras trabajando en sus mesas" }, null);
    host.appendChild(svg);
    sala(svg);
    const marks = mesas(svg, tables, onJoin && ((i) => sentarse(i)));
    const layer = el("g", { class: "wi-reinas" }, svg);
    // Carteles de las mesas por encima de las reinas (que no los tapen)
    const labs = el("g", { class: "wi-labs" }, svg);
    svg.querySelectorAll(".wi-lab, .wi-join").forEach((n) => labs.appendChild(n));
    const bubs = el("g", { class: "wi-bubs" }, svg);
    // Cada reina en su puesto de su mesa
    const Q = [];
    tables.slice(0, marks.length).forEach((t, i) => t.qs.forEach((q, k) => {
      const [dx, dy] = ASIENTOS[k % ASIENTOS.length];
      const home = [marks[i].tx + dx + (k >= ASIENTOS.length ? 0.3 : 0), marks[i].ty + dy];
      Q.push({ q, home, pos: home.slice(), path: [], state: "sitio", until: 0, phase: Math.random() * 6, ...reina(q, layer, onPick && ((id) => acercarse(id))) });
    }));
    const ESTACIONES = [
      ...[4.3, 7.7, 11.1].map((x) => ({ p: [x, 1.1], k: "espejo" })),
      ...[2.6, 4.1, 5.6].map((y) => ({ p: [1.0, y], k: "burro" })),
      { p: [11.1, 7.3], k: "sofa" },
    ];
    const ocupadas = new Set();
    let bub = null, bubUntil = 0, nextBub = performance.now() + 1200, nextWalk = performance.now() + rnd(2500, 4500);
    const extra = lines.slice();
    const hueco = (x) => HUECOS.reduce((m, h) => (Math.abs(h - x) < Math.abs(m - x) ? h : m), HUECOS[0]);
    // Sale de entre las mesas por el hueco más cercano, cruza por el pasillo y entra por el hueco de destino
    const ruta = (a, b) => { const ga = hueco(a[0]), gb = hueco(b[0]); const P = pasilloDe(tables.length); return [[ga, a[1]], [ga, P], [gb, P], [gb, b[1]], b]; };
    const hablar = (r, txt, ms = 2800) => {
      if (bub) bub.remove();
      const [x, y] = iso(r.pos[0], r.pos[1]);
      bub = burbuja(bubs, x, y - 100, txt, r.q.name);
      bubUntil = performance.now() + ms;
    };
    let raf = 0, last = performance.now(), orden = "";
    // ---- Tu reina ----
    const yo = Q.find((r) => r.q.me), mapa = plano(marks), clave = tables.map((t) => t.name).join("|");
    if (yo && donde && donde.clave === clave && donde.id === yo.q.id) yo.pos = donde.pos.slice();
    let alLlegar = null, meta = null;
    const suelo = el("g", { class: "wi-meta" }, null);
    svg.insertBefore(suelo, layer);
    const mover = (a, luego, quien) => {
      if (reduce) { yo.pos = mapa.camino(yo.pos, a).pop(); yo.path = []; } else yo.path = mapa.camino(yo.pos, a);
      Q.forEach((r) => (r.quieta = r === quien)); // a quien vas a ver, te espera
      alLlegar = luego || null; meta = quien ? quien.q.id : null;
      suelo.innerHTML = "";
      if (yo.path.length) { const [x, y] = iso(...yo.path[yo.path.length - 1]); el("ellipse", { cx: x, cy: y, rx: 20, ry: 9 }, suelo); }
      if (!yo.path.length) llegar();
    };
    function llegar() {
      suelo.innerHTML = ""; donde = { clave, id: yo.q.id, pos: yo.pos.slice() };
      const f = alLlegar; alLlegar = null; meta = null; if (f) f();
    }
    function acercarse(id) {
      const r = Q.find((x) => x.q.id === id);
      if (!yo || !r || meta === id) { alLlegar = null; return onPick(id); } // segundo toque: sin esperar
      const L = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, p = [r.pos[0] + Math.cos(a) * 0.95, r.pos[1] + Math.sin(a) * 0.95]; if (!mapa.ocupado(...p) && Q.every((o) => o === yo || o === r || Math.hypot(o.pos[0] - p[0], o.pos[1] - p[1]) > 0.6)) L.push(p); }
      const a = L.sort((p, q) => Math.hypot(p[0] - yo.pos[0], p[1] - yo.pos[1]) - Math.hypot(q[0] - yo.pos[0], q[1] - yo.pos[1]))[0] || r.pos;
      const ya = Math.hypot(r.pos[0] - yo.pos[0], r.pos[1] - yo.pos[1]) < 1.15;
      mover(ya ? yo.pos : a, () => {
        const m = iso(...yo.pos)[0] < iso(...r.pos)[0] ? 1 : -1; yo.face = m; r.face = -m;
        setTimeout(() => svg.isConnected && onPick(id), reduce ? 0 : 280);
      }, r);
    }
    function sentarse(i) { if (!yo || meta === `mesa${i}`) return onJoin(i); mover([marks[i].tx, marks[i].ty + 1.35], () => onJoin(i)); meta = `mesa${i}`; }
    if (yo) svg.addEventListener("click", (e) => {
      if (e.target.closest(".wi-pick, .wi-join")) return;
      const m = svg.getScreenCTM(); if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), u = (p.x - CX) / (0.866 * ESC), v = (p.y - CY) / (0.5 * ESC);
      const a = [Math.max(0, Math.min(W, (u + v) / 2)), Math.max(0, Math.min(D, (v - u) / 2))];
      // Si es el espejo, el burro o el sofá, al llegar hace lo suyo
      const est = ESTACIONES.map((s) => [Math.hypot(s.p[0] - a[0], s.p[1] - a[1]), s]).sort((x, y) => x[0] - y[0])[0];
      if (est[0] < 1.1) mover(est[1].p, () => { const A = ACCION[est[1].k]; hablar(yo, `${A[0]} ${pickOne(A.slice(1))}`, 2000); }); else mover(a);
    });
    const step = (now) => {
      if (!svg.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // De vez en cuando, una se levanta: al espejo, al burro de ropa o al sofá (y vuelve a su sitio)
      if (!reduce && now > nextWalk) {
        nextWalk = now + rnd(3500, 6500);
        const libres = Q.filter((r) => !r.q.me && r.state === "sitio");
        const est = ESTACIONES.filter((e) => !ocupadas.has(e));
        if (libres.length && est.length && Q.filter((r) => r.state !== "sitio").length < 2) {
          const r = pickOne(libres), e = pickOne(est);
          ocupadas.add(e); r.est = e; r.state = "va"; r.path = ruta(r.pos, e.p);
        }
      }
      Q.forEach((r) => {
        const moving = r.path.length > 0 && !r.quieta;
        if (moving) {
          const [tx, ty] = r.path[0], dx = tx - r.pos[0], dy = ty - r.pos[1], d = Math.hypot(dx, dy), v = (r === yo ? 4.6 : 1.9) * dt;
          if (d <= v) { r.pos = [tx, ty]; r.path.shift(); } else { r.pos = [r.pos[0] + (dx / d) * v, r.pos[1] + (dy / d) * v]; r.face = dx - dy < 0 ? -1 : 1; }
          if (!r.path.length) {
            if (r === yo) llegar();
            else if (r.state === "va") { r.state = "alli"; r.until = now + rnd(3000, 5000); const A = ACCION[r.est.k]; if (!bub || now > bubUntil - 800) hablar(r, `${A[0]} ${pickOne(A.slice(1))}`, 2200); }
            else if (r.state === "vuelve") { r.state = "sitio"; r.face = 1; }
          }
        } else if (r.state === "alli" && now > r.until && !r.quieta) { ocupadas.delete(r.est); r.state = "vuelve"; r.path = ruta(r.pos, r.home); }
        const t = now / 1000 + r.phase;
        const walk = moving && r.path.length > 0;
        const bob = reduce ? 0 : walk ? Math.abs(Math.sin(t * 10)) * -3 : Math.sin(t * 2) * 0.8;
        const [x, y] = iso(r.pos[0], r.pos[1]);
        r.g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        r.body.setAttribute("transform", `translate(0 ${bob.toFixed(1)}) scale(${(r.face || 1) * 1.25} 1.25)`);
        const sw = walk ? Math.sin(t * 10) * 3 : 0;
        r.legL.setAttribute("transform", `translate(0 ${Math.max(0, sw).toFixed(1)})`);
        r.legR.setAttribute("transform", `translate(0 ${Math.max(0, -sw).toFixed(1)})`);
      });
      // Orden de dibujo: las de delante tapan a las de detrás
      const enc = (r) => (r.g.matches(":hover, :focus-visible") ? 100 : 0);
      const o = Q.slice().sort((a, b) => enc(a) - enc(b) || a.pos[0] + a.pos[1] - (b.pos[0] + b.pos[1]));
      const key = o.map((r) => r.q.id).join();
      if (key !== orden) { orden = key; o.forEach((r) => layer.appendChild(r.g)); }
      // Charla de fondo (y lo que suena en la radio del taller)
      if (bub && now > bubUntil) { bub.remove(); bub = null; }
      if (!bub && now > nextBub) {
        nextBub = now + rnd(2200, 4200);
        const quien = Q.filter((r) => !r.q.me && !r.path.length);
        if (quien.length) hablar(pickOne(quien), extra.length && Math.random() < 0.35 ? extra.shift() : pickOne(CHARLA));
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return { destroy: () => { cancelAnimationFrame(raf); host.innerHTML = ""; } };
  }
  return { mount };
})();
