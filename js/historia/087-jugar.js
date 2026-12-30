  // ============================== Maxirretos que se juegan ==============================
  // Cada maxirreto es: una decisión (con las tarjetas de siempre), una parte de habilidad con su propia mecánica
  // y un momento de arriesgar o asegurar que se hace con las manos. Todas devuelven una nota de 0 a 100, igual que
  // la versión con opciones, así que el jurado, las relaciones y la eliminación no notan la diferencia.
  // Los atributos no deciden: dan margen (la ventana de acierto, el pulso de la aguja, el ancho del remate...).
  // «Modo tranquilo»: la versión con opciones, sin reflejos. Cada jugadora elige la suya, también en el multijugador.
  const JG_KEY = "dftc-modo-tranquilo";
  const jgCalm = () => !!window.__jgCalma || !!store.get(JG_KEY, false);
  const jgSetCalm = (v) => { window.__jgCalma = false; store.set(JG_KEY, !!v); };
  // Qué se hace en cada uno (lo enseña la tarjeta del reto)
  const JG_TXT = {
    talento: ["Elige tu talento y hazlo de verdad: cada uno se juega de una manera.", "Dedo, ratón o teclado"],
    snatch: ["Mantén pulsado para hablar. Cuélate en los huecos, no pises a nadie y no dejes que el Foco se salga de la zona buena.", "Mantén pulsado (o Espacio)"],
    roast: ["Mantén pulsado para crear tensión y suelta para soltar el remate. Cuanto más aguantes, más bestia... y más fácil pasarte. No pises las risas.", "Mantén y suelta (o Espacio)"],
    ball: ["Dos looks de casa y uno que coses tú: recoges el material, cortas el patrón y pasas la máquina sin salirte.", "Dedo o ratón"],
    diseno: ["Elige lote, recoge el material, corta siguiendo el patrón y cose sin salirte de la línea. Si se descose, se rompe en la pasarela.", "Dedo o ratón"],
    rusical: ["Pide papel y clava el número a ritmo. En el final hay notas doradas: son el truco. Si empiezas, acábalo.", "Toca los carriles (o D, F, J y K)"],
    actuacion: ["Las palabras del guion pasan por el teleprónter: di cada una a tiempo y con la emoción que pide.", "Toca la emoción (o 1, 2 y 3)"],
    equipos: ["Tu estrofa, el estribillo juntas y la coreografía. Si una compañera se pierde, puedes tapar sus notas.", "Toca los carriles (o D, F, J y K)"],
    makeover: ["Maquilla a tu modelo copiando tu cara: elige color, pinta sin salirte y clava las pestañas.", "Dedo o ratón"],
    impro: ["En directo te cae de todo: coge lo que da juego y esquiva lo que rompe la escena.", "Arrastra (o flechas)"],
    publicidad: ["Diriges el anuncio: encuadra y dispara justo en la pose, sin que se cuele nadie.", "Apunta y suelta (o clic)"],
    talkshow: ["Invitada, público y reloj piden atención a la vez. Reparte el plano para que ninguno se te caiga.", "Toca a quién atiendes (o 1, 2 y 3)"],
    branding: ["Lanza tu marca y haz la foto de campaña: encuadra y dispara en la pose.", "Apunta y suelta (o clic)"],
    lalaparuza: ["Duelos de lip sync con todo el reparto. Quien gana se salva; las dos que lo pierdan todo se la juegan en el último duelo.", "Toca los carriles (o D, F, J y K)"],
  };
  /** El selector «Jugar / Modo tranquilo»; al cambiar, se guarda y se vuelve a pintar la tarjeta. */
  const jgModoHTML = () => { const c = jgCalm(); return `<div class="jg-modo" role="group" aria-label="Cómo jugar los retos"><button data-jg="0" class="${c ? "" : "on"}">🎮 Jugar</button><button data-jg="1" class="${c ? "on" : ""}">🧘 Modo tranquilo</button><small>${c ? "Con opciones, sin reflejos ni tiempo." : "Con las manos: ritmo, pulso y puntería."}</small></div>`; };
  const jgModoBind = (el, repinta) => el.querySelectorAll("[data-jg]").forEach((b) => b.addEventListener("click", () => { jgSetCalm(b.dataset.jg === "1"); repinta(); }));
  /** En la sala no hay tarjeta del reto: se elige aquí cómo hacerlo y se empieza. */
  function jgEntrada(el, tipo, titulo, empieza) {
    if (window.__jgCalma || !JG_TXT[tipo]) return empieza();
    const t = jgCalm() ? [RETOS[tipo].desc, RETOS[tipo].ctrl] : JG_TXT[tipo];
    el.innerHTML = `<div class="story-card"><p class="eyebrow">Maxirreto</p><h3>${esc(titulo)}</h3><p>${t[0]}</p><p class="muted">🎮 ${t[1]}</p>${jgModoHTML()}<button class="btn btn-primary" id="story-go">¡Empezar!</button></div>`;
    jgModoBind(el, () => jgEntrada(el, tipo, titulo, empieza));
    el.querySelector("#story-go").addEventListener("click", () => { el.innerHTML = ""; empieza(); }, { once: true });
  }
  /** Una sola pregunta con las tarjetas de siempre; then recibe lo que has elegido. */
  const jgDecide = (el, title, icon, step, then) => runSteps(el, { title, icon, steps: [].concat(step), finish: (st, base) => (st.wsum ? base : 0) }, (sc, st) => { cleanup = null; el.innerHTML = ""; then(st, sc); });
  const jgImgs = {};
  const jgImg = (src) => { if (!src) return null; if (!jgImgs[src]) { const i = new Image(); i.src = src; jgImgs[src] = i; } return jgImgs[src]; };
  const jgMargen = (keys) => clamp(keys.reduce((a, k) => a + A(k), 0) / keys.length, 1, 10); // 1 a 10
  const JGC = { pink: "#ff3d9a", gold: "#ffb800", ink: "#3b0d4a", cyan: "#35c6e8", green: "#3fc46b", red: "#e5384f", lila: "#a35bff", gris: "#b9a8c4" };

  // ---------- Música: una base inventada con Web Audio que va con el reloj del juego ----------
  let jgAC = null;
  const jgAudio = () => { try { jgAC = jgAC || new (window.AudioContext || window.webkitAudioContext)(); if (jgAC.state === "suspended") jgAC.resume(); } catch (e) { jgAC = null; } return jgAC; };
  function jgTono(f, at, dur, type = "sine", vol = 0.05, to = 0) {
    if (!jgAC || Sound.muted) return;
    try {
      const t = jgAC.currentTime + Math.max(0, at), o = jgAC.createOscillator(), g = jgAC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(jgAC.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* sin audio */ }
  }
  const JG_ACORDES = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]];
  const jgHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function jgMusica(g, bpm, fuerza) {
    const paso = 60 / bpm / 2; // corcheas
    g.mus = g.mus || 0;
    while (g.mus * paso < g.t + 0.12) {
      const n = g.mus++, at = n * paso - g.t, c = JG_ACORDES[Math.floor(n / 8) % 4];
      if (at < -0.05) continue;
      if (n % 2 === 0) jgTono(150, at, 0.16, "sine", 0.16, 45);
      else jgTono(7000, at, 0.03, "square", 0.012);
      if (n % 4 === 2) jgTono(220, at, 0.09, "sawtooth", 0.035, 110);
      jgTono(jgHz(c[0] - 12), at, paso * 0.9, "triangle", 0.07);
      if (fuerza > 0) jgTono(jgHz(c[n % 3] + 12), at, paso * 0.8, "square", 0.012 + 0.008 * fuerza);
    }
  }

  // ---------- El tablero: tarjeta de cómo se juega, cuenta atrás, partida, pausa y resultado ----------
  function jgGame(el, cfg, done) {
    if (cleanup) cleanup();
    const vert = document.body.classList.contains("portrait");
    // Con botones en la pantalla, en vertical el tablero es más bajo para que quepan
    const conBot = vert && cfg.botones && window.matchMedia && matchMedia("(any-pointer: coarse)").matches ? 170 : 0;
    const W = vert ? 660 : 940, H = vert ? (innerHeight / innerWidth > 1.9 ? 960 : 800) - conBot : 570; // en móviles altos se aprovecha el hueco
    el.innerHTML = `
      <div class="mg jg">
        <div class="jg-top"><b>${cfg.icon} ${esc(cfg.title)}</b><span class="jg-pub" title="Público"><i id="jg-pub"></i></span><em id="jg-t"></em></div>
        <div class="jg-box">
          <canvas id="jg-cv" aria-label="${esc(cfg.title)}"></canvas>
          <div class="jg-over" id="jg-over"></div>
        </div>
        ${cfg.botones ? `<div class="jg-btns">${cfg.botones.map(([k, ic, n]) => `<button type="button" class="jg-b" data-k="${k}" aria-label="${n}">${ic}</button>`).join("")}</div>` : ""}
        <p class="jg-keys">${cfg.keys || ""}</p>
      </div>`;
    const cv = el.querySelector("#jg-cv"), over = el.querySelector("#jg-over"), pubEl = el.querySelector("#jg-pub"), tEl = el.querySelector("#jg-t");
    const K = 1.5;
    cv.width = W * K; cv.height = H * K;
    const c = cv.getContext("2d");
    const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = {
      W, H, vert, t: 0, dur: cfg.dur || 0, pub: 50, combo: 0, best: 0, fx: [], shake: 0, bounce: 0, held: false, px: W / 2, py: H / 2, keys: {}, over: false,
      me: jgImg(sprite(S.queen)),
      say(txt, col = JGC.ink, x = W / 2, y = H * 0.3, size = 30) { this.fx.push({ k: "t", txt, col, x, y, size, t: 0, d: 1 }); if (this.fx.length > 90) this.fx.splice(0, 20); },
      burst(x, y, col, n = 12) { if (calm) n = 4; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 220; this.fx.push({ k: "p", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, col, r: 3 + Math.random() * 5, t: 0, d: 0.7 }); } },
      ok(big) { this.combo++; this.best = Math.max(this.best, this.combo); this.pub = clamp(this.pub + (big ? 5 : 2.5), 0, 100); this.bounce = 1; },
      ko(hard) { this.combo = 0; this.pub = clamp(this.pub - (hard ? 9 : 5), 0, 100); if (hard && !calm) this.shake = 0.25; },
      end() { this.over = true; },
    };
    let raf = 0, last = 0, state = "intro", timers = [];
    window.__jg = { cfg, g, tic: (dt) => state === "play" && tic(dt), get state() { return state; } }; // para las pruebas
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    const fondo = () => {
      const gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, "#4a1263"); gr.addColorStop(0.65, "#8d1f7d"); gr.addColorStop(1, "#ff5fa8");
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.1 + g.pub / 900; c.fillStyle = "#fff";
      [0.18, 0.5, 0.82].forEach((f, i) => { const x = W * f + Math.sin(g.t * 0.7 + i * 2) * W * 0.07; c.beginPath(); c.moveTo(W * f - 12, 0); c.lineTo(W * f + 12, 0); c.lineTo(x + W * 0.12, H); c.lineTo(x - W * 0.12, H); c.fill(); });
      c.globalAlpha = 1;
    };
    function pinta() {
      c.setTransform(K, 0, 0, K, 0, 0);
      if (g.shake > 0) c.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10);
      (cfg.fondo || fondo)(c, g);
      cfg.draw(g, c);
      g.fx.forEach((f) => {
        const p = f.t / f.d;
        c.globalAlpha = Math.max(0, 1 - p * p);
        if (f.k === "p") { c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); }
        else jgText(c, f.txt, f.x, f.y - p * 46, f.size * (p < 0.15 ? 0.7 + p * 2 : 1), f.col, "center", true);
      });
      c.globalAlpha = 1;
      pubEl.style.width = `${g.pub}%`;
      tEl.textContent = g.dur ? `${Math.max(0, Math.ceil(g.dur - g.t))} s` : cfg.marca ? cfg.marca(g) : "";
    }
    function tic(dt) {
      if (g.over) return;
      g.t += dt;
      g.bounce = Math.max(0, g.bounce - dt * 4); g.shake = Math.max(0, g.shake - dt);
      cfg.step(g, dt);
      if (g.dur && g.t >= g.dur) g.over = true;
    }
    function frame(ts) {
      if (!document.body.contains(cv)) return stop();
      const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
      last = ts;
      if (state === "play") {
        if (!window.__jgManual) tic(dt);
        if (g.over) return fin();
      }
      g.fx.forEach((f) => { f.t += dt; if (f.k === "p") { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 420 * dt; } });
      g.fx = g.fx.filter((f) => f.t < f.d);
      pinta();
      raf = requestAnimationFrame(frame);
    }
    function cuenta(n) {
      state = "cuenta";
      over.className = "jg-over cuenta";
      over.innerHTML = `<b class="jg-n">${n || "¡Ya!"}</b>`;
      jgTono(n ? 520 : 880, 0, n ? 0.12 : 0.3, "sine", 0.08);
      if (n) return later(() => cuenta(n - 1), 620);
      later(() => { over.className = "jg-over off"; over.innerHTML = ""; state = "play"; last = 0; }, 420);
    }
    function intro() {
      over.className = "jg-over";
      over.innerHTML = `<div class="jg-card"><h4>${cfg.icon} ${esc(cfg.sub || cfg.title)}</h4>${cfg.how.map((h) => `<p>${h}</p>`).join("")}<button class="btn btn-primary" id="jg-go">🎮 ¡Dentro!</button></div>`;
      over.querySelector("#jg-go").addEventListener("click", () => { jgAudio(); Music.stop(); cuenta(3); }, { once: true });
    }
    function pausa() {
      if (state !== "play") return;
      state = "pausa"; suelta();
      over.className = "jg-over";
      over.innerHTML = `<div class="jg-card"><h4>⏸ En pausa</h4><button class="btn btn-primary" id="jg-go">Seguir</button></div>`;
      over.querySelector("#jg-go").addEventListener("click", () => { jgAudio(); cuenta(3); }, { once: true });
    }
    function fin() {
      state = "fin"; pinta();
      const r = cfg.finish(g), sc = clamp(Math.round(r.score), 0, 100);
      const T = sc >= 90 ? ["¡Ovación!", 5] : sc >= 75 ? ["¡Muy bien!", 4] : sc >= 58 ? ["Bien", 3] : sc >= 38 ? ["Regular", 2] : ["Uy...", 1];
      if (cfg.auto) { over.className = "jg-over cuenta"; over.innerHTML = `<b class="jg-n corta">${T[0]}</b>`; return later(() => { stop(); done(sc, g); }, 900); }
      over.className = "jg-over";
      over.innerHTML = `<div class="jg-card"><h4>${T[0]}</h4><p class="jg-stars">${"★".repeat(T[1])}<i>${"★".repeat(5 - T[1])}</i></p>${(r.lines || []).map((x) => `<p>${x}</p>`).join("")}<button class="btn btn-primary" id="jg-next">Continuar</button></div>`;
      if (sc >= 75) { Sound.powerup(); Confetti.burst(900); } else if (sc < 38) Sound.impact();
      over.querySelector("#jg-next").addEventListener("click", () => { stop(); done(sc, g); }, { once: true });
    }
    const dedos = new Set();
    const TECLAS = { Space: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
    const kd = (e) => {
      if (state !== "play" || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName || "")) return;
      if (TECLAS[e.code]) e.preventDefault();
      if (e.repeat) return;
      g.keys[e.code] = true;
      if (e.code === "Space" && cfg.down && cfg.espacio !== false) { g.held = true; cfg.down(g, g.px, g.py); } else if (cfg.key) cfg.key(g, e.code, true);
    };
    const ku = (e) => { delete g.keys[e.code]; if (state !== "play") return; if (e.code === "Space" && cfg.espacio !== false) { if (g.held) { g.held = false; if (cfg.up) cfg.up(g, g.px, g.py); } } else if (cfg.key) cfg.key(g, e.code, false); };
    function suelta() { if (g.held) { g.held = false; if (cfg.up) cfg.up(g, g.px, g.py); } dedos.clear(); g.keys = {}; if (g.puls) g.puls = {}; }
    const pd = (e) => { if (state !== "play") return; e.preventDefault(); [g.px, g.py] = pos(e); dedos.add(e.pointerId); g.held = true; g.touch = e.pointerType !== "mouse"; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ya suelto */ } if (cfg.down) cfg.down(g, g.px, g.py, e.pointerId); };
    const pm = (e) => { if (state !== "play") return; [g.px, g.py] = pos(e); if (cfg.move) cfg.move(g, g.px, g.py); };
    const pu = (e) => { if (state !== "play") return; if (e.type === "pointerup") [g.px, g.py] = pos(e); if (!dedos.delete(e.pointerId)) return; g.held = dedos.size > 0; if (cfg.up) cfg.up(g, g.px, g.py, e.pointerId); };
    // Botones grandes para jugar con los dedos (tablet y móvil): mantener pulsado es como mantener la tecla
    el.querySelectorAll(".jg-b").forEach((b) => {
      const on = (e) => { e.preventDefault(); if (state !== "play") return; g.keys[b.dataset.k] = true; b.classList.add("on"); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ya suelto */ } };
      const off = () => { delete g.keys[b.dataset.k]; b.classList.remove("on"); };
      b.addEventListener("pointerdown", on); ["pointerup", "pointercancel", "lostpointercapture"].forEach((x) => b.addEventListener(x, off));
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    const vis = () => { if (document.hidden) pausa(); };
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    docOn("keydown", kd); docOn("keyup", ku); docOn("visibilitychange", vis);
    function stop() { state = "fuera"; cancelAnimationFrame(raf); timers.forEach(clearTimeout); docOff("keydown", kd); docOff("keyup", ku); docOff("visibilitychange", vis); if (cleanup === stop) cleanup = null; }
    cleanup = stop;
    cfg.init(g);
    if (window.__retoJugado) window.__retoJugado(cfg.title);
    if (cfg.auto) { jgAudio(); over.className = "jg-over cuenta"; over.innerHTML = `<b class="jg-n corta">${esc(cfg.sub || cfg.title)}</b><p>${cfg.how[0]}</p>`; later(() => { over.className = "jg-over off"; over.innerHTML = ""; state = "play"; last = 0; }, 1900); }
    else intro();
    raf = requestAnimationFrame(frame);
  }
  // ---------- Dibujo ----------
  function jgText(c, txt, x, y, size, col, al = "center", borde = false, max = 0) {
    c.font = `${borde ? 400 : 700} ${size}px ${borde ? "Bungee, Poppins" : "Poppins"}, sans-serif`;
    c.textAlign = al; c.textBaseline = "middle";
    if (borde) { c.lineWidth = Math.max(4, size / 5); c.lineJoin = "round"; c.strokeStyle = "#fff"; c.strokeText(txt, x, y, max || undefined); }
    c.fillStyle = col; c.fillText(txt, x, y, max || undefined);
  }
  function jgLineas(c, txt, x, y, w, size, col) {
    c.font = `700 ${size}px Poppins, sans-serif`;
    const L = []; let l = "";
    String(txt).split(" ").forEach((p) => { if (l && c.measureText(`${l} ${p}`).width > w) { L.push(l); l = p; } else l = l ? `${l} ${p}` : p; });
    if (l) L.push(l);
    L.forEach((s, i) => jgText(c, s, x, y + (i - (L.length - 1) / 2) * size * 1.25, size, col));
    return L.length;
  }
  const jgCaja = (c, x, y, w, h, r, col, bor = "") => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fillStyle = col; c.fill(); if (bor) { c.strokeStyle = bor; c.lineWidth = 3; c.stroke(); } };
  function jgReina(c, img, x, pie, h, b = 0, giro = 0, al = 1) {
    if (!img || !img.complete || !img.naturalWidth) return;
    const w = (h * img.naturalWidth) / img.naturalHeight, k = 1 + b * 0.06;
    c.save(); c.globalAlpha *= al; c.translate(x, pie - b * 14); c.rotate(giro); c.scale(2 - k, k); c.drawImage(img, -w / 2, -h, w, h); c.restore();
  }
  const jgEmoji = (c, e, x, y, s, giro = 0) => { c.save(); c.translate(x, y); c.rotate(giro); c.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#000"; c.fillText(e, 0, 0); c.restore(); };
  function jgGlobo(c, txt, x, y, w, col = "#fff", tinta = JGC.ink, size = 19) {
    c.font = `700 ${size}px Poppins, sans-serif`;
    let n = 1, l = ""; String(txt).split(" ").forEach((p) => { if (l && c.measureText(`${l} ${p}`).width > w - 36) { n++; l = p; } else l = l ? `${l} ${p}` : p; });
    const h = n * size * 1.25 + 26;
    jgCaja(c, x - w / 2, y - h / 2, w, h, 20, col);
    jgLineas(c, txt, x, y, w - 36, size, tinta);
    return h;
  }

  // ============================== 1. Ritmo (Rusical, Girl Groups, talentos y duelos) ==============================
  // partes: [{ n: nombre, bars, dens (0 a 1), gold, mate, letra }]
  function jgRitmo(el, o, done) {
    const m = jgMargen(o.attrs), PERF = 0.045 + m * 0.0035, OKW = 0.12 + m * 0.006, bpm = o.bpm || 116, beat = 60 / bpm, FALL = 1.65;
    const COL = [JGC.pink, JGC.gold, JGC.cyan, JGC.green], KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
    const notas = [], secc = [];
    let t = beat * 4, prev = -1;
    o.partes.forEach((p) => {
      secc.push({ ...p, a: t, b: t + p.bars * 4 * beat });
      for (let b = 0; b < p.bars * 4; b += 0.5) {
        const fuerte = b % 1 === 0, x = Math.random();
        if (p.gold ? !(fuerte || x < 0.35) : x > (fuerte ? p.dens : p.dens * 0.38)) continue;
        let l = Math.floor(Math.random() * 4); if (l === prev) l = (l + 1 + Math.floor(Math.random() * 3)) % 4; prev = l;
        const larga = !p.gold && fuerte && Math.random() < 0.13 ? beat : 0;
        notas.push({ t: t + b * beat, l, larga, tipo: p.gold ? "oro" : p.mate && Math.random() < 0.28 ? "mate" : "n", hit: null });
        if (larga) b += 1;
      }
      t += p.bars * 4 * beat;
      if (p.gold) t += beat * 2;
    });
    const fin = t + 0.8, base = notas.filter((n) => n.tipo === "n"), oro = notas.filter((n) => n.tipo === "oro"), mt = notas.filter((n) => n.tipo === "mate");
    const riv = o.rival ? jgImg(sprite(o.rival)) : null, coro = !o.rival && !o.mate && S.rivals.length ? jgImg(sprite(pick1(S.rivals))) : null, mimg = o.mate ? jgImg(sprite(o.mate)) : coro;
    const G = (g) => { const w = g.vert ? g.W * 0.94 : 420; return { x: g.vert ? g.W * 0.03 : g.W / 2 - w / 2, w, y: g.H - (g.vert ? 90 : 74) }; };
    const nota = (g) => {
      const ac = base.reduce((a, n) => a + (n.hit || 0), 0) / Math.max(1, base.length), go = oro.reduce((a, n) => a + (n.hit ? 1 : 0), 0), gf = oro.length ? go / oro.length : 0;
      const pen = go ? (oro.length - go) / oro.length : 0;
      const cub = mt.length ? mt.reduce((a, n) => a + (n.hit ? 1 : 0), 0) / mt.length : 0;
      return clamp(ac * 90 + gf * 14 - pen * 9 + cub * 6 - (g.vacias || 0) * 0.5, 0, 100);
    };
    jgGame(el, {
      icon: o.icon, title: o.title, sub: o.sub, how: o.how || ["Toca el carril cuando la nota llegue a la línea. Las largas, mantenlas.", ...(oro.length ? ["Al final salen notas <b>doradas</b>: son el truco. Puedes dejarlas pasar, pero si empiezas, acábalo."] : []), ...(mt.length ? [`Las <b>grises</b> son de ${esc(o.mate.name)}, que se ha perdido: tápalas y sumáis las dos.`] : [])],
      keys: "Toca los carriles · teclado: D, F, J y K",
      auto: o.auto,
      init(g) { g.flash = [0, 0, 0, 0]; g.notas = notas; g.nota = () => nota(g); g.fin = fin; g.puls = {}; },
      step(g, dt) {
        const s = secc.find((x) => g.t >= x.a - 0.3 && g.t < x.b);
        jgMusica(g, bpm, s ? (s.gold ? 3 : s.dens > 0.7 ? 2 : 1) : 0);
        g.flash = g.flash.map((f) => Math.max(0, f - dt));
        if (s && s !== g.secc) { g.secc = s; g.say(s.n, s.gold ? JGC.gold : JGC.pink, g.W / 2, g.H * 0.36, 40); }
        notas.forEach((n) => {
          if (n.hit === null && g.t - n.t > OKW) { n.hit = 0; if (n.tipo === "n") { g.ko(); } else if (n.tipo === "oro" && g.truco) { g.ko(true); } }
          if (n.hold && !n.done) {
            if (g.t >= n.t + n.larga) { n.done = true; g.ok(); }
            else if (!g.carril(n.l)) { n.done = true; n.hit *= 0.6; g.ko(); }
          }
        });
        if (o.rival) g.rv = o.meta * clamp((g.t - beat * 4) / (fin - beat * 4), 0, 1);
        if (g.t > fin) g.end();
      },
      down(g, x, y, id) { const z = G(g), l = clamp(Math.floor(((x - z.x) / z.w) * 4), 0, 3); g.puls[id === undefined ? "m" : id] = l; this.toca(g, l); },
      up(g, x, y, id) { delete g.puls[id === undefined ? "m" : id]; },
      key(g, code, on) { const l = KEYS[code]; if (l === undefined) return; if (on) { g.puls[code] = l; this.toca(g, l); } else delete g.puls[code]; },
      espacio: false,
      toca(g, l) {
        g.carril = g.carril || ((k) => Object.values(g.puls).includes(k));
        g.flash[l] = 0.16;
        let b = null; notas.forEach((n) => { if (n.l === l && n.hit === null && Math.abs(n.t - g.t) < OKW && (!b || n.t < b.t)) b = n; });
        const z = G(g), x = z.x + (l + 0.5) * (z.w / 4);
        if (!b) { if (g.t > beat * 4) { g.vacias = (g.vacias || 0) + 1; g.combo = 0; } return; }
        const pf = Math.abs(b.t - g.t) < PERF;
        b.hit = pf ? 1 : 0.68;
        if (b.larga) b.hold = true;
        if (b.tipo === "oro") g.truco = true;
        if (b.tipo === "mate") g.tapadas = (g.tapadas || 0) + 1;
        g.ok(pf); g.burst(x, z.y, b.tipo === "oro" ? JGC.gold : COL[l], pf ? 14 : 7);
        jgTono(jgHz([69, 72, 76, 81][l]), 0, 0.12, "triangle", 0.05);
        g.say(pf ? "¡Clavada!" : "Bien", pf ? JGC.pink : JGC.ink, x, z.y - 60, pf ? 24 : 18);
      },
      draw(g, c) {
        const z = G(g), lw = z.w / 4, top = 0, V = (z.y - top) / FALL;
        g.carril = g.carril || ((k) => Object.values(g.puls).includes(k));
        const comp = Math.sin((g.t / beat) * Math.PI) * 0.03;
        if (g.vert) { jgReina(c, g.me, g.W * (riv || mimg ? 0.3 : 0.5), g.H * 0.62, g.H * 0.5, g.bounce, comp, 0.55); if (riv || mimg) jgReina(c, riv || mimg, g.W * 0.72, g.H * 0.62, g.H * 0.46, 0.4 * Math.abs(comp * 20), -comp, 0.4); }
        else { jgReina(c, g.me, z.x / 2, g.H - 14, g.H * 0.82, g.bounce, comp); if (riv || mimg) jgReina(c, riv || mimg, g.W - z.x / 2, g.H - 14, g.H * 0.76, Math.abs(comp * 12), -comp); }
        for (let l = 0; l < 4; l++) {
          c.fillStyle = g.flash[l] > 0 ? "rgba(255,255,255,.34)" : l % 2 ? "rgba(30,4,45,.42)" : "rgba(30,4,45,.52)"; c.fillRect(z.x + l * lw, top, lw, g.H);
          c.strokeStyle = COL[l]; c.lineWidth = 5; c.beginPath(); c.arc(z.x + (l + 0.5) * lw, z.y, 32 + g.flash[l] * 40, 0, 7); c.stroke();
        }
        notas.forEach((n) => {
          const y = z.y - (n.t - g.t) * V, x = z.x + (n.l + 0.5) * lw;
          if (n.larga && !n.done && n.hit !== 0) { const y2 = y - n.larga * V, y1 = n.hold ? z.y : y; if (y2 < z.y && y1 > -60) { c.fillStyle = COL[n.l]; c.globalAlpha = 0.5; c.fillRect(x - 13, y2, 26, y1 - y2); c.globalAlpha = 1; } }
          if (n.hit || y < -40 || y > g.H + 40) return;
          c.globalAlpha = n.hit === 0 ? 0.25 : 1;
          const col = n.tipo === "oro" ? JGC.gold : n.tipo === "mate" ? JGC.gris : COL[n.l];
          c.fillStyle = col; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill();
          c.strokeStyle = "#fff"; c.lineWidth = 4; c.stroke();
          if (n.tipo === "oro") jgText(c, "★", x, y + 1, 30, "#fff"); else if (n.tipo === "mate") jgText(c, "?", x, y + 1, 26, "#fff");
          c.globalAlpha = 1;
        });
        if (g.combo > 4) jgText(c, `x${g.combo}`, g.W / 2, g.vert ? 118 : 92, 38, JGC.pink, "center", true);
        if (g.secc && g.secc.letra) jgGlobo(c, g.secc.letra, g.W / 2, 46, g.vert ? g.W * 0.9 : 560, "rgba(255,255,255,.94)");
        if (o.rival) {
          const mia = clamp(base.reduce((a, n) => a + (n.hit || 0), 0) / Math.max(1, base.length) * 90 + oro.filter((n) => n.hit).length / Math.max(1, oro.length) * 14, 0, 100);
          g.mia = mia;
          [["Tú", mia, JGC.pink, 0], [o.rival.name, g.rv || 0, JGC.lila, 1]].forEach(([n, v, col, i]) => { const w = g.vert ? g.W * 0.44 : 210, x = i ? g.W - w - 14 : 14; jgCaja(c, x, 14, w, 26, 13, "rgba(255,255,255,.3)"); jgCaja(c, x, 14, Math.max(26, w * v / 100), 26, 13, col); jgText(c, n, x + 12, 28, 14, "#fff", "left", false, w - 20); });
        }
      },
      finish(g) {
        const ac = Math.round(base.reduce((a, n) => a + (n.hit ? 1 : 0), 0) / Math.max(1, base.length) * 100), go = oro.filter((n) => n.hit).length;
        return { score: o.final ? o.final(nota(g)) : nota(g), lines: [`Notas acertadas: <b>${ac} %</b> · mejor racha: <b>${g.best}</b>`, ...(oro.length ? [go >= oro.length * 0.8 ? "✨ ¡El truco final, clavado!" : go ? "El truco se ha quedado a medias." : "Has dejado pasar el truco: a lo seguro."] : []), ...(g.tapadas ? [`Has tapado ${g.tapadas} notas de ${esc(o.mate.name)}.`] : [])] };
      },
    }, done);
  }

  // ============================== 2. Remates (Roast y monólogo) ==============================
  // chistes: [[planteamiento, [salvaje, picante, suave]]]. Mantener carga la tensión; al soltar, sale el remate de esa zona.
  function jgRemates(el, o, done) {
    const m = jgMargen(o.attrs), dif = o.dif || 0, N = o.chistes.length;
    const Z = (i) => { const u = i === N - 1 ? 0.8 : 1; return [{ k: 2, a: 0.34, b: 0.5, pts: 60, n: "Suave", col: JGC.cyan }, { k: 1, a: 0.62, b: 0.62 + (0.085 + m * 0.007 - dif * 0.02) * u, pts: Math.min(o.techo, 84), n: "Picante", col: JGC.pink }, { k: 0, a: 0.86, b: 0.86 + (0.045 + m * 0.005 - dif * 0.012) * u, pts: o.techo, n: "Salvaje", col: JGC.gold }]; };
    jgGame(el, {
      icon: o.icon, title: o.title, how: ["<b>Mantén pulsado</b>: sube la tensión. <b>Suelta</b> en una zona de color y sale ese remate.", "La dorada es la bestia: está casi al final y es estrecha. Si te pasas, silencio.", "Después, deja que se rían: ni les pises la risa ni esperes a que se enfríen."],
      keys: "Mantén pulsado y suelta · teclado: Espacio",
      marca: (g) => `${Math.min(N, g.i + 1)}/${N}`,
      init(g) { Object.assign(g, { i: 0, v: 0, risa: 0, esp: 0, car: false, pts: [], extra: 0, z: Z(0), out: null, ola: 0 }); g.pub = 45; },
      step(g, dt) {
        g.risa = Math.max(0, g.risa - dt * (0.34 + g.risa * 0.12)); g.ola += dt * (3 + g.risa * 14);
        if (g.car) {
          g.v += dt / (g.i === N - 1 ? 1.75 : 2.3);
          if (Math.floor(g.v * 20) !== g.tk) { g.tk = Math.floor(g.v * 20); jgTono(200 + g.v * 500, 0, 0.05, "sine", 0.025); }
          if (g.v >= 1) this.suelta(g);
        } else {
          g.esp += dt;
          if (g.i >= N) { if (g.esp > 2) g.end(); return; }
          if (g.risa < 0.04 && g.esp > (g.i ? 5.5 : 9) && !g.frio) { g.frio = true; g.extra -= 5; g.ko(); g.say("Se enfría la sala...", JGC.cyan); }
          // Quien se queda en blanco del todo pierde el chiste (y el reto no se queda parado)
          if (g.frio && g.esp > (g.i ? 11 : 15)) { g.pts.push(0); g.i++; g.esp = 0; g.frio = false; g.ko(true); g.say("Te has quedado en blanco", JGC.red); if (g.i < N) g.z = Z(g.i); }
        }
      },
      down(g) {
        if (g.i >= N || g.car) return;
        if (g.risa > 0.42) { g.extra -= 4; g.ko(true); g.risa *= 0.5; g.say("¡Les pisas la risa!", JGC.red); Sound.impact(); return; }
        if (g.i && g.risa > 0.02) { g.extra += 2; g.say("¡Qué ritmo!", JGC.green, g.W / 2, g.H * 0.2, 22); }
        g.car = true; g.v = 0; g.out = null;
      },
      up(g) { if (g.car) this.suelta(g); },
      suelta(g) {
        g.car = false; g.esp = 0; g.frio = false;
        const z = g.z.find((x) => g.v >= x.a && g.v <= x.b), ch = o.chistes[g.i];
        let p;
        if (z) { p = z.pts; g.out = { txt: ch[1][z.k], col: z.col }; g.risa = z.k === 0 ? 1.15 : z.k === 1 ? 0.8 : 0.4; g.ok(z.k < 2); g.say(z.k === 0 ? "¡CARCAJADA!" : z.k === 1 ? "¡Buena risa!" : "Risas educadas", z.col, g.W / 2, g.H * 0.3, z.k === 0 ? 46 : 32); g.burst(g.W / 2, g.H * 0.4, z.col, z.k === 0 ? 40 : 16); [0, 0.1, 0.2, 0.32].forEach((d, i) => i <= 3 - z.k && jgTono(300 + i * 60, d, 0.1, "sawtooth", 0.02)); if (z.k === 0) g.bestias = (g.bestias || 0) + 1; }
        else if (g.v >= 1 || g.v > g.z[2].b) { p = 8; g.out = { txt: "...", col: JGC.gris }; g.ko(true); g.say("🥶 Te has pasado: silencio", JGC.cyan, g.W / 2, g.H * 0.3, 30); }
        else { p = 28; g.out = { txt: "Eh... bueno... ya me entendéis", col: JGC.gris }; g.ko(); g.say("A destiempo", JGC.ink, g.W / 2, g.H * 0.3, 28); }
        g.pts.push(p); g.i++; g.v = 0; if (g.i < N) g.z = Z(g.i);
      },
      draw(g, c) {
        const { W, H } = g, bx = g.vert ? 40 : W * 0.3, bw = g.vert ? W - 80 : W * 0.64, by = g.vert ? H * 0.4 : H * 0.52;
        jgReina(c, g.me, g.vert ? W * 0.5 : W * 0.15, g.vert ? H * 0.86 : H - 60, g.vert ? H * 0.38 : H * 0.78, g.bounce, g.car ? Math.sin(g.t * 30) * 0.01 * g.v * 3 : 0);
        for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (W / 16), y = H - 12 - Math.abs(Math.sin(g.ola + i * 1.7)) * 26 * Math.min(1, g.risa); c.fillStyle = "#1d0529"; c.beginPath(); c.arc(x, y - 16, 21, 0, 7); c.fill(); c.fillRect(x - 27, y, 54, 60); }
        const ch = o.chistes[g.i];
        if (ch) jgGlobo(c, ch[0], g.vert ? W / 2 : bx + bw / 2, g.vert ? H * 0.12 : H * 0.17, g.vert ? W * 0.92 : bw, "#fff", JGC.ink, 21);
        if (g.out) jgGlobo(c, `🎤 ${g.out.txt}`, g.vert ? W / 2 : bx + bw / 2, g.vert ? H * 0.27 : H * 0.37, g.vert ? W * 0.86 : bw * 0.92, g.out.col, "#fff", 18);
        if (g.i >= N) return;
        jgCaja(c, bx - 8, by - 8, bw + 16, 62, 31, "rgba(255,255,255,.95)");
        g.z.forEach((z) => { c.fillStyle = z.col; c.fillRect(bx + bw * z.a, by, bw * (z.b - z.a), 46); jgText(c, z.n, bx + bw * (z.a + z.b) / 2, by + 74, 16, "#fff"); });
        c.fillStyle = JGC.ink; c.globalAlpha = 0.28; c.fillRect(bx, by + 17, bw * Math.min(1, g.v), 12); c.globalAlpha = 1;
        c.fillStyle = JGC.ink; c.beginPath(); c.arc(bx + bw * Math.min(1, g.v), by + 23, 19, 0, 7); c.fill(); jgEmoji(c, "🎙️", bx + bw * Math.min(1, g.v), by + 24, 20);
        if (!g.car) jgText(c, g.risa > 0.42 ? "Déjales reír..." : g.i ? "¡Ahora! Mantén pulsado" : "Mantén pulsado", bx + bw / 2, by + 112, 22, g.risa > 0.42 ? "#ffd9ec" : "#fff");
      },
      finish(g) { const s = g.pts.reduce((a, b) => a + b, 0) / N + clamp(g.extra, -25, 8); return { score: s, lines: [`Carcajadas: <b>${g.bestias || 0}</b> de ${N}`, g.extra < 0 ? "Ojo con los tiempos: has pisado risas o has dejado que se enfríen." : "Muy bien medidos los tiempos."], }; },
    }, done);
  }

  // ============================== 3. El plató (Snatch Game) ==============================
  function jgPlato(el, o, done) {
    const m = jgMargen(["improvisacion", "comedia"]), DUR = 58;
    const seg = []; let t = 1.5, n = 0;
    while (t < DUR - 3) {
      const r = o.rivales[Math.floor(Math.random() * o.rivales.length)], d = 1.3 + Math.random() * 1.5;
      seg.push({ k: "habla", a: t, b: t + d, r }); t += d;
      const x = Math.random(), k = n % 4 === 3 ? "turno" : x < 0.3 ? "blanco" : "hueco", w = (k === "turno" ? 2.3 : k === "blanco" ? 1.7 : 1.15) + m * 0.05;
      seg.push({ k, a: t, b: t + w, r, txt: k === "turno" ? o.preguntas[Math.floor(n / 4) % o.preguntas.length] : "", h: 0 }); t += w + (k === "turno" ? 0.4 : 0.1); n++;
    }
    const vent = seg.filter((s) => s.k !== "habla");
    jgGame(el, {
      icon: "🎭", title: "Snatch Game", sub: `Eres ${o.char.name}`, dur: DUR,
      how: ["<b>Mantén pulsado para hablar.</b> Hazlo en los huecos, cuando no habla nadie, o cuando Supremme te pregunta.", "Si una se queda en blanco sale una luz <b>dorada</b>: róbale el momento y vale más.", "Hablar sube el Foco y callar lo baja: mantenlo en la zona verde."],
      keys: "Mantén pulsado para hablar · teclado: Espacio",
      init(g) { g.foco = 50; g.pisa = 0; g.f = 0; g.seg = seg; },
      step(g, dt) {
        const s = seg.find((x) => g.t >= x.a && g.t < x.b); g.s = s;
        g.foco = clamp(g.foco + (g.held ? 23 - m * 0.6 : -8.5) * dt, 0, 100);
        const bien = g.foco > 28 && g.foco < 82;
        if (g.held) {
          if (!g.hablando) { g.hablando = true; g.f = (g.f + 1) % o.char.frases.length; }
          if (s && s.k !== "habla") { s.h += dt * (bien ? 1 : 0.45); if (Math.random() < dt * 9) { g.burst(g.W / 2, g.H * 0.62, s.k === "blanco" ? JGC.gold : JGC.pink, 3); jgTono(260 + Math.random() * 240, 0, 0.06, "triangle", 0.03); } if (!s.ok && s.h > (s.b - s.a) * 0.45) { s.ok = true; g.ok(s.k !== "hueco"); g.say(s.k === "blanco" ? "¡Le robas el momento!" : s.k === "turno" ? "¡Respuestón!" : "¡Te cuelas!", s.k === "blanco" ? JGC.gold : JGC.pink); } }
          else if (s) { g.pisa += dt; if (g.pisa - (g.avisa || 0) > 0.45) { g.avisa = g.pisa; g.ko(true); g.say("¡La estás pisando!", JGC.red); } }
        } else g.hablando = false;
        if (s && s.k !== "habla" && g.t > s.b - dt * 1.5 && !s.ok && !s.v) { s.v = true; if (s.k === "turno") { g.ko(true); g.say("Te has quedado callada", JGC.cyan); } }
      },
      down() {}, up() {},
      draw(g, c) {
        const { W, H } = g, R = o.rivales, s = g.s, cw = g.vert ? W / Math.min(3, R.length) : W / R.length;
        R.forEach((r, i) => {
          const col = g.vert ? i % 3 : i, fila = g.vert ? Math.floor(i / 3) : 0, x = (col + 0.5) * cw, y = 40 + fila * (H * 0.24), h = g.vert ? H * 0.17 : H * 0.34;
          const hab = s && s.r === r && s.k === "habla", bl = s && s.r === r && s.k === "blanco";
          jgCaja(c, x - cw * 0.42, y, cw * 0.84, h + 34, 18, bl ? JGC.gold : hab ? "rgba(255,255,255,.92)" : "rgba(255,255,255,.18)");
          c.save(); c.beginPath(); c.rect(x - cw * 0.42, y, cw * 0.84, h); c.clip(); jgReina(c, jgImg(photo(r.q)), x, y + h, h * 0.98, hab ? Math.abs(Math.sin(g.t * 11)) : 0); c.restore();
          jgText(c, r.name, x, y + h + 17, 14, hab || bl ? JGC.ink : "#fff", "center", false, cw * 0.78);
          if (hab) jgGlobo(c, "Bla, bla, bla...", x, y + 22, cw * 0.74, JGC.lila, "#fff", 14); if (bl) jgGlobo(c, "Eh...", x, y + 22, cw * 0.4, "#fff", JGC.ink, 16);
        });
        const libre = s && s.k !== "habla", cy = g.vert ? H * 0.79 : H * 0.8;
        jgReina(c, g.me, g.vert ? W * 0.2 : W * 0.12, H - 4, g.vert ? H * 0.32 : H * 0.44, g.held ? Math.abs(Math.sin(g.t * 13)) : 0);
        if (s && s.k === "turno") jgGlobo(c, `🎤 Supremme: «${s.txt}»`, W / 2, g.vert ? H * 0.56 : H * 0.56, g.vert ? W * 0.94 : W * 0.7, "#fff", JGC.ink, 18);
        const bx = g.vert ? W * 0.62 : W * 0.5, r0 = g.vert ? 82 : 62;
        c.fillStyle = libre ? (s.k === "blanco" ? JGC.gold : JGC.green) : s ? JGC.red : JGC.gris; c.beginPath(); c.arc(bx, cy, r0 + (libre ? Math.sin(g.t * 9) * 5 : 0), 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.stroke();
        jgText(c, g.held ? "HABLANDO" : libre ? "¡HABLA!" : "ESPERA", bx, cy, g.vert ? 23 : 18, "#fff");
        if (g.held) jgGlobo(c, `«${o.char.frases[g.f]}»`, g.vert ? W / 2 : W * 0.77, g.vert ? H * 0.655 : cy, g.vert ? W * 0.8 : W * 0.38, JGC.pink, "#fff", 16);
        const fw = g.vert ? W * 0.86 : W * 0.34, fx = g.vert ? W * 0.07 : W * 0.63, fy = H - 30;
        jgCaja(c, fx, fy, fw, 18, 9, "rgba(255,255,255,.35)"); c.fillStyle = JGC.green; c.fillRect(fx + fw * 0.28, fy, fw * 0.54, 18); c.fillStyle = JGC.ink; c.beginPath(); c.arc(fx + fw * g.foco / 100, fy + 9, 13, 0, 7); c.fill(); jgText(c, "🔦 Foco", fx + 4, fy - 14, 14, "#fff", "left");
      },
      finish(g) {
        const P = (s) => (s.k === "blanco" ? 1.5 : s.k === "turno" ? 1.6 : 1), tot = vent.reduce((a, s) => a + P(s), 0), v = vent.reduce((a, s) => a + P(s) * clamp(s.h / ((s.b - s.a) * 0.84), 0, 1), 0) / tot;
        g.robos = vent.filter((s) => s.k === "blanco" && s.ok).length;
        // (no hay Foco para llenar todos los huecos: con la gran mayoría ya es redondo)
        return { score: clamp(v / 0.92, 0, 1) * 100 - g.pisa * 7, lines: [`Momentos aprovechados: <b>${vent.filter((s) => s.ok).length}</b> de ${vent.length}`, g.pisa > 1.5 ? "Has pisado a tus compañeras más de la cuenta." : "Has sabido escuchar.", ...(g.robos ? [`Le has robado el momento a ${g.robos === 1 ? "una" : g.robos}.`] : [])] };
      },
    }, done);
  }

  // ============================== 4. Lluvia (Impro, recoger material y malabares) ==============================
  function jgLluvia(el, o, done) {
    const m = jgMargen(o.attrs), DUR = o.dur || 45, R0 = 46 + m * 3;
    jgGame(el, {
      icon: o.icon, title: o.title, sub: o.sub, dur: DUR, auto: o.auto, how: o.how, keys: "Arrastra para moverte · teclado: flechas", botones: [["ArrowLeft", "◀", "Izquierda"], ["ArrowRight", "▶", "Derecha"]],
      init(g) { Object.assign(g, { x: g.W / 2, tx: g.W / 2, it: [], sp: 0.6, buenas: 0, cog: 0, malas: 0, ev: 9, luz: 0, dec: null }); },
      step(g, dt) {
        const p = g.t / DUR, prisa = g.t > DUR - 8;
        if (o.musica) jgMusica(g, 122, prisa ? 2 : 1);
        if (prisa && !g.prisa) { g.prisa = true; g.say(o.final || "¡Quedan 8 segundos!", JGC.gold, g.W / 2, g.H * 0.3, 34); }
        const kl = g.keys.ArrowLeft || g.keys.KeyA, kr = g.keys.ArrowRight || g.keys.KeyD;
        if (kl || kr) g.tx = clamp(g.x + (kr ? 1 : -1) * 90, 40, g.W - 40);
        else if (g.kb) g.tx = g.x;
        g.kb = !!(kl || kr);
        g.x += clamp(g.tx - g.x, -(620 + m * 35) * dt, (620 + m * 35) * dt);
        g.sp -= dt;
        if (g.sp <= 0) {
          g.sp = (prisa ? 0.34 : 0.72 - p * 0.24) * (0.8 + Math.random() * 0.4);
          const mal = Math.random() < (prisa ? 0.3 : 0.32 + p * 0.1), oro = !mal && Math.random() < (prisa ? 0.4 : 0.1);
          g.it.push({ x: clamp((g.ux || g.W / 2) + (Math.random() - 0.5) * g.W * (mal ? 1.1 : 0.62), 46, g.W - 46), y: -30, v: 210 + p * 130 + Math.random() * 60, mal, oro, e: pick1(mal ? o.malas : o.buenas), gi: Math.random() * 6 });
          if (!mal) { g.buenas += oro ? 2 : 1; g.ux = g.it[g.it.length - 1].x; }
        }
        if (o.eventos) {
          g.ev -= dt; g.luz = Math.max(0, g.luz - dt);
          if (g.ev <= 0 && !prisa) { g.ev = 9; if (Math.random() < 0.5) { g.luz = 3.6; g.say("¡Se va la luz del plató!", JGC.gold, g.W / 2, g.H * 0.25, 32); } else { g.dec = { x: g.x, t: 1.25 }; g.say("¡Se cae el decorado!", JGC.red, g.W / 2, g.H * 0.25, 32); } }
          if (g.dec) { g.dec.t -= dt; if (g.dec.t <= 0 && !g.dec.hit) { g.dec.hit = true; g.shake = 0.3; Sound.impact(); if (Math.abs(g.x - g.dec.x) < 90) { g.malas += 2; g.ko(true); g.say("¡Te ha dado!", JGC.red, g.x, g.H * 0.6); } else { g.ok(true); g.cog += 1; g.say("¡Esquivado!", JGC.green, g.x, g.H * 0.6); } } if (g.dec.t < -0.7) g.dec = null; }
        }
        const py = g.H - (g.vert ? 170 : 130);
        g.it.forEach((i) => {
          i.y += i.v * dt; i.gi += dt * 2;
          if (i.f || Math.abs(i.x - g.x) > R0 + (i.mal ? -14 : 12) || i.y < py - 60 || i.y > py + 80) return;
          i.f = true;
          if (i.mal) { g.malas++; g.ko(true); g.say(pick1(o.ayMal || ["¡Ay!"]), JGC.red, i.x, i.y - 30, 26); Sound.impact(); }
          else { g.cog += i.oro ? 2 : 1; g.ok(i.oro); g.burst(i.x, i.y, i.oro ? JGC.gold : JGC.pink, i.oro ? 18 : 9); jgTono(i.oro ? 1000 : 660 + Math.min(12, g.combo) * 30, 0, 0.1, "triangle", 0.05); if (i.oro || g.combo % 6 === 0) g.say(pick1(o.bravo || ["¡Bien!"]), i.oro ? JGC.gold : JGC.pink, i.x, i.y - 40, 24); }
        });
        g.it = g.it.filter((i) => !i.f && i.y < g.H + 40);
      },
      down(g, x) { g.tx = clamp(x, 40, g.W - 40); }, move(g, x) { if (g.held || !g.touch) g.tx = clamp(x, 40, g.W - 40); }, espacio: false,
      draw(g, c) {
        const { W, H } = g;
        if (g.dec) { c.fillStyle = g.dec.t > 0 ? `rgba(229,56,79,${0.25 + 0.25 * Math.sin(g.t * 22)})` : "#5b2a18"; c.fillRect(g.dec.x - 90, g.dec.t > 0 ? 0 : 60, 180, H); if (g.dec.t > 0) jgText(c, "⚠️", g.dec.x, 50, 44, "#fff"); }
        jgReina(c, g.me, g.x, H - 8, g.vert ? H * 0.34 : H * 0.52, g.bounce, clamp((g.tx - g.x) / 900, -0.18, 0.18));
        g.it.forEach((i) => { if (i.oro || i.mal) { c.fillStyle = i.oro ? "rgba(255,216,77,.75)" : "rgba(60,0,20,.55)"; c.beginPath(); c.arc(i.x, i.y, 34, 0, 7); c.fill(); if (i.mal) { c.strokeStyle = JGC.red; c.lineWidth = 4; c.stroke(); } } else { c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.arc(i.x, i.y, 31, 0, 7); c.fill(); } jgEmoji(c, i.e, i.x, i.y + 1, 38, Math.sin(i.gi) * 0.25); });
        if (g.luz > 0) { c.save(); c.beginPath(); c.rect(0, 0, W, H); c.moveTo(g.x + 190, H * 0.62); c.arc(g.x, H * 0.62, 190, 0, Math.PI * 2); c.fillStyle = `rgba(12,0,22,${Math.min(0.93, g.luz * 2)})`; c.fill("evenodd"); c.restore(); }
        jgText(c, `${o.unidad || "🎬"} ${g.cog}`, 22, 34, 26, "#fff", "left"); if (g.malas) jgText(c, `💥 ${g.malas}`, W - 22, 34, 26, "#fff", "right");
      },
      finish(g) { return { score: clamp(g.cog / Math.max(1, g.buenas * 0.7), 0, 1) * 100 - g.malas * 4, lines: [`Has cogido <b>${Math.round((g.cog / Math.max(1, g.buenas)) * 100)} %</b> de lo bueno`, g.malas ? `y te has comido ${g.malas} ${g.malas === 1 ? "golpe" : "golpes"}.` : "¡y sin un solo golpe!"] }; },
    }, done);
  }

  // ============================== 5. Taller: recoger, cortar y coser (Materiales y el tercer look del Ball) ==============================
  const JG_LOTES = { flex: ["🛍️", "🎈", "🧣", "🪟"], rig: ["🔩", "🪴", "🧢", "⚙️"], abs: ["🍝", "🧸", "🧽", "🍭"], taller: ["🧵", "🎀", "🪡", "✨"] };
  function jgCortar(el, o, done) {
    const m = jgMargen(["costura"]), tol = 17 + m * 1.6 - o.dif * 0.18;
    // Medio vestido: la otra mitad es el espejo
    const P = [[0.02, 0], [0.13, 0.02], [0.17, 0.1], [0.11, 0.2], [0.13, 0.32], [0.09, 0.42], [0.16, 0.55], [0.23, 0.72], [0.36, 0.96], [0.16, 1], [0, 0.985]];
    jgGame(el, {
      icon: "✂️", title: o.title, sub: "Corta el patrón", dur: 24, auto: true, how: ["Sigue la línea con el dedo o el ratón, sin levantarte de ella."], keys: "Mantén pulsado y sigue la línea",
      init(g) {
        const h = g.H * (g.vert ? 0.72 : 0.86), y0 = g.H * (g.vert ? 0.14 : 0.07), q = [];
        const med = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 10; k++) { const f = k / 10; med.push([P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]); }
        med.forEach(([a, b]) => q.push({ x: g.W / 2 + a * h, y: y0 + b * h })); med.slice().reverse().forEach(([a, b]) => q.push({ x: g.W / 2 - a * h, y: y0 + b * h }));
        g.q = q; g.mal = 0; g.dist = 0; g.trazo = [];
      },
      step(g) { if (g.q.filter((p) => p.ok).length / g.q.length > 0.97) { g.say("¡Cortado!", JGC.green); g.end(); } },
      down(g, x, y) { g.lx = x; g.ly = y; this.move(g, x, y); },
      move(g, x, y) {
        if (!g.held) return;
        const n = Math.max(1, Math.ceil(Math.hypot(x - g.lx, y - g.ly) / 7));
        for (let i = 1; i <= n; i++) {
          const px = g.lx + ((x - g.lx) * i) / n, py = g.ly + ((y - g.ly) * i) / n; let cerca = false;
          g.q.forEach((p) => { const d = Math.hypot(p.x - px, p.y - py); if (d < tol) { if (!p.ok) { p.ok = true; if (Math.random() < 0.2) jgTono(1800, 0, 0.02, "square", 0.02); } } if (d < tol * 1.35) cerca = true; });
          g.dist++; if (!cerca) { g.mal++; if (g.mal % 12 === 0) { g.ko(); g.say("¡Te sales!", JGC.red, px, py - 30, 20); } }
          g.trazo.push([px, py, cerca]);
        }
        g.lx = x; g.ly = y;
      },
      up(g) { g.trazo.push(null); }, espacio: false,
      fondo(c, g) { c.fillStyle = "#ffe9f4"; c.fillRect(0, 0, g.W, g.H); c.strokeStyle = "rgba(163,91,255,.16)"; c.lineWidth = 1; for (let x = 0; x < g.W; x += 34) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, g.H); c.stroke(); } for (let y = 0; y < g.H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(g.W, y); c.stroke(); } },
      draw(g, c) {
        c.beginPath(); g.q.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fillStyle = "rgba(255,61,154,.2)"; c.fill();
        o.mat.forEach((e, i) => jgEmoji(c, e, g.W / 2 + [-34, 32, -52, 56][i % 4], g.H * [0.34, 0.5, 0.68, 0.76][i % 4], 38, i));
        g.q.forEach((p, i) => { const s = g.q[(i + 1) % g.q.length]; if (!p.ok && i % 2) return; c.strokeStyle = p.ok ? JGC.green : JGC.ink; c.lineWidth = p.ok ? 8 : 5; c.lineCap = "round"; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(s.x, s.y); c.stroke(); });
        c.lineWidth = 3; for (let i = 1; i < g.trazo.length; i++) { const a = g.trazo[i - 1], b = g.trazo[i]; if (!a || !b || b[2]) continue; c.strokeStyle = JGC.red; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        if (g.held || !g.touch) jgEmoji(c, "✂️", g.px, g.py, 42, -0.6);
        jgText(c, `${Math.round((g.q.filter((p) => p.ok).length / g.q.length) * 100)} %`, 24, 34, 28, JGC.pink, "left");
      },
      finish(g) { const k = g.q.filter((p) => p.ok).length / g.q.length; return { score: k * 100 - clamp((g.mal / Math.max(40, g.dist)) * 90, 0, 45) }; },
    }, done);
  }
  function jgPespunte(el, o, done) {
    const m = jgMargen(["costura"]), DUR = 20, tol = 15 + m * 1.7 - o.dif * 0.22, tem = 5 + o.dif * 0.32 - m * 0.4, V = 235;
    const f = [Math.random() * 6, Math.random() * 6];
    const Y = (g, x) => { const a = g.H * (0.13 + 0.09 * clamp(x / (V * DUR), 0, 1)); return g.H / 2 + Math.sin(x / 170 + f[0]) * a + Math.sin(x / 74 + f[1]) * a * 0.38; };
    jgGame(el, {
      icon: "🧵", title: o.title, sub: "Pasa la máquina", dur: DUR, auto: true, how: ["La tela avanza sola: mueve la aguja arriba y abajo para no salirte de la línea."], keys: "Arrastra arriba y abajo · teclado: flechas",
      linea: (g) => Y(g, g.t * V),
      init(g) { g.y = Y(g, 0); g.ty = g.y; g.bien = 0; g.tot = 0; g.pun = []; g.y0 = 0; },
      step(g, dt) {
        const x = g.t * V; if (g.keys.ArrowUp || g.keys.ArrowDown) g.ty = clamp(g.y + (g.keys.ArrowDown ? 60 : -60), 20, g.H - 20);
        g.y += (g.ty - g.y) * Math.min(1, dt * 13) + Math.sin(g.t * 23) * tem * dt * 9;
        const d = Math.abs(g.y - Y(g, x)), ok = d < tol; if (g.t > 0.8) { g.tot += dt; if (ok) g.bien += dt; }
        if (x - g.y0 > 17) { g.y0 = x; g.pun.push([x, g.y, ok]); jgTono(ok ? 340 : 160, 0, 0.03, "square", 0.018); }
        if (ok) g.pub = clamp(g.pub + dt * 7, 0, 100); else { g.pub = clamp(g.pub - dt * 16, 0, 100); g.av = (g.av || 0) + dt; if (g.av > 0.7) { g.av = 0; g.say("¡La costura!", JGC.red, g.W * 0.3, g.y - 50, 22); } }
      },
      down(g, x, y) { g.ty = y; }, move(g, x, y) { if (g.held || !g.touch) g.ty = y; }, espacio: false,
      fondo(c, g) { c.fillStyle = o.color || "#ffcfe6"; c.fillRect(0, 0, g.W, g.H); o.mat.forEach((e, i) => { c.globalAlpha = 0.4; for (let k = -1; k < 5; k++) jgEmoji(c, e, k * g.W / 3.4 + i * 78 - (g.t * V) % (g.W / 3.4), g.H * (0.12 + 0.25 * i), 40, i); c.globalAlpha = 1; }); },
      draw(g, c) {
        const cx = g.W * 0.3, X = g.t * V;
        const linea = (w, col, dash) => { c.setLineDash(dash); c.lineDashOffset = X; c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); for (let x = -20; x < g.W + 20; x += 12) { const y = Y(g, X + x - cx); x === -20 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.setLineDash([]); };
        linea(tol * 2, "rgba(255,255,255,.7)", []); linea(4, JGC.ink, [14, 12]);
        g.pun.forEach(([x, y, ok]) => { const px = cx + x - X; if (px < -20) return; c.fillStyle = ok ? JGC.green : JGC.red; c.fillRect(px - 6, y - 3, 12, 6); });
        c.fillStyle = "#6d6480"; c.fillRect(cx - 4, g.y - 90 - Math.abs(Math.sin(g.t * 30)) * 18, 8, 92); jgCaja(c, cx - 26, g.y - 150, 52, 62, 12, JGC.pink, "#fff");
      },
      finish(g) { g.frac = g.bien / Math.max(0.1, g.tot); return { score: clamp(g.frac / 0.93, 0, 1) * 100 }; },
    }, done);
  }
  /** El taller entero. then(nota, { descosido, pa }), como el reparto de puntos de siempre. */
  function jgCoser(el, title, dif, lote, then) {
    const mat = JG_LOTES[lote] || JG_LOTES.taller;
    jgLluvia(el, { icon: "🧺", title, sub: "Recoge el material", attrs: ["costura"], dur: 18, buenas: mat, malas: ["🗑️", "🪤", "🧨"], unidad: mat[0], final: "¡Cierra el almacén!", bravo: ["¡A la bolsa!", "¡Mío!"],
      how: ["El taller va en tres pasos: <b>recoger, cortar y coser</b>.", `Primero, coge tu lote: ${mat.join(" ")} y esquiva la basura.`, ...(dif ? ["Tu material es difícil: al cortar y coser tendrás menos margen."] : [])] }, (a) =>
      jgCortar(el, { title, dif, mat }, (b) => jgPespunte(el, { title, dif, mat }, (s, g) => {
        const desc = g.frac < 0.55; let n = a * 0.22 + b * 0.34 + s * 0.44; if (desc) n *= 0.8;
        el.innerHTML = `<div class="mg dc"><p class="mg-info">🧵 ${esc(title)}</p><div class="dc-scene"><h4>${desc ? "Uy... el traje está descosido" : s >= 85 ? "¡Costuras perfectas!" : "¡Look terminado!"}</h4><p>Material ${"★".repeat(Math.max(1, Math.round(a / 20)))} · Corte ${"★".repeat(Math.max(1, Math.round(b / 20)))} · Costura ${desc ? "✖" : "★".repeat(Math.max(1, Math.round(s / 20)))}</p></div><button class="btn btn-primary" id="jg-next">👠 A la pasarela</button></div>`;
        desc ? Sound.impact() : Sound.powerup();
        el.querySelector("#jg-next").addEventListener("click", () => then(clamp(n, 0, 100), { descosido: desc, pa: { mat: 3, pat: 4, fin: 3 } }), { once: true });
      })));
  }

  // ============================== 6. Maquillaje (Makeover) ==============================
  function jgCara(el, o, done) {
    const m = jgMargen(["maquillaje"]), DUR = 50, CEL = 7, mov = { baja: 13, media: 7, alta: 3 }[o.nervios] || 5;
    const PAL = shuffle(["#7b3fc4", "#1fa3a8", "#e5384f", "#ff8fc0", "#ffb800", "#3b6fe0"]).slice(0, 4), CEJ = "#3b1d12";
    // Zonas de la cara, en unidades de cara (centro 0,0; alto 1)
    const E = (x, y, a, b) => ({ x, y, a, b }), Z = [
      { n: "sombra", col: PAL[0], f: [E(-0.17, -0.105, 0.115, 0.062), E(0.17, -0.105, 0.115, 0.062)] }, { n: "cejas", col: CEJ, f: [E(-0.18, -0.215, 0.12, 0.03), E(0.18, -0.215, 0.12, 0.03)] },
      { n: "colorete", col: PAL[1], f: [E(-0.235, 0.075, 0.085, 0.07), E(0.235, 0.075, 0.085, 0.07)] }, { n: "labios", col: PAL[2], f: [E(0, 0.235, 0.125, 0.055)] }];
    const COL = [...shuffle([...Z.map((z) => z.col), PAL[3]]), null];
    const dentro = (e, x, y, k = 1) => ((x - e.x) / (e.a * k)) ** 2 + ((y - e.y) / (e.b * k)) ** 2 <= 1;
    const cara = (c, cx, cy, h, piel) => {
      c.fillStyle = "#2a0b36"; c.beginPath(); c.ellipse(cx, cy - h * 0.12, h * 0.46, h * 0.52, 0, 0, 7); c.fill();
      c.fillStyle = piel; c.fillRect(cx - h * 0.12, cy + h * 0.3, h * 0.24, h * 0.3); c.beginPath(); c.ellipse(cx, cy, h * 0.36, h * 0.46, 0, 0, 7); c.fill();
    };
    const rasgos = (c, cx, cy, h) => {
      [-1, 1].forEach((s) => { const x = cx + s * 0.17 * h, y = cy - 0.045 * h; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, h * 0.075, h * 0.035, 0, 0, 7); c.fill(); c.fillStyle = "#3b1d12"; c.beginPath(); c.arc(x, y, h * 0.03, 0, 7); c.fill(); c.strokeStyle = "#1d0529"; c.lineWidth = h * 0.008; c.beginPath(); c.ellipse(x, y, h * 0.075, h * 0.035, 0, Math.PI, 0); c.stroke(); });
      c.strokeStyle = "rgba(80,30,20,.45)"; c.lineWidth = h * 0.01; c.beginPath(); c.moveTo(cx - 0.02 * h, cy - 0.02 * h); c.quadraticCurveTo(cx - 0.05 * h, cy + 0.12 * h, cx + 0.02 * h, cy + 0.12 * h); c.stroke();
      c.beginPath(); c.moveTo(cx - 0.12 * h, cy + 0.235 * h); c.quadraticCurveTo(cx, cy + 0.25 * h, cx + 0.12 * h, cy + 0.235 * h); c.stroke();
    };
    const elip = (c, e, cx, cy, h) => { c.beginPath(); c.ellipse(cx + e.x * h, cy + e.y * h, e.a * h, e.b * h, 0, 0, 7); };
    jgGame(el, {
      icon: "💄", title: o.title, dur: DUR, how: [`A la izquierda estás tú. Copia tu maquillaje en la cara de <b>${esc(o.n)}</b>.`, "Elige un color de abajo y pinta con el dedo o el ratón. El 🧽 borra.", mov > 9 ? "Está nerviosa y se mueve: con paciencia." : "Se está bastante quieta: aprovecha."],
      keys: "Elige color y pinta · teclado: 1 a 6 cambian de color",
      init(g) {
        g.h = g.vert ? Math.min(g.H * 0.56, 500) : g.H * 0.88; g.cx = g.vert ? g.W * 0.6 : g.W * 0.62; g.cy0 = g.vert ? g.H * 0.54 : g.H * 0.43; g.r = g.vert ? 150 : g.H * 0.42; g.rx = g.vert ? 92 : g.W * 0.17; g.ry = g.vert ? 122 : g.H * 0.36;
        g.cel = new Map(); g.col = 0; g.pin = 13 + (10 - m) * 0.35; g.Z = Z; g.COL = COL; g.paleta = COL.map((_, i) => ({ x: g.W * (g.vert ? 0.09 + i * 0.137 : 0.4 + i * 0.075), y: g.H - 38 })); g.listo = { x: g.vert ? g.W * 0.92 : g.W * 0.92, y: g.H - 38 };
      },
      centro(g) { return [g.cx + Math.sin(g.t * 1.1) * mov + (Math.sin(g.t * 0.53) > 0.93 ? Math.sin(g.t * 20) * mov * 0.6 : 0), g.cy0 + Math.sin(g.t * 1.7) * mov * 0.4]; },
      step() {},
      down(g, x, y) {
        const i = g.paleta.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 32); if (i >= 0) { g.col = i; g.nop = true; jgTono(600 + i * 60, 0, 0.05, "sine", 0.04); return; }
        if (Math.hypot(g.listo.x - x, g.listo.y - y) < 40) { g.end(); return; }
        g.nop = false; g.lx = x; g.ly = y; this.move(g, x, y);
      },
      key(g, code, on) { const i = /^(Digit|Numpad)([1-6])$/.exec(code); if (on && i && +i[2] <= COL.length) g.col = +i[2] - 1; }, espacio: false,
      move(g, x, y) {
        if (!g.held || g.nop) return;
        const [cx, cy] = this.centro(g), n = Math.max(1, Math.ceil(Math.hypot(x - g.lx, y - g.ly) / 6));
        for (let i = 1; i <= n; i++) {
          const px = g.lx + ((x - g.lx) * i) / n - cx, py = g.ly + ((y - g.ly) * i) / n - cy;
          for (let a = -g.pin; a <= g.pin; a += CEL) for (let b = -g.pin; b <= g.pin; b += CEL) { if (a * a + b * b > g.pin * g.pin) continue; const ix = Math.round((px + a) / CEL), iy = Math.round((py + b) / CEL); if ((ix * CEL / (g.h * 0.36)) ** 2 + (iy * CEL / (g.h * 0.46)) ** 2 > 1) continue; const k = `${ix},${iy}`; if (COL[g.col]) g.cel.set(k, COL[g.col]); else g.cel.delete(k); }
        }
        g.lx = x; g.ly = y;
      },
      up() {},
      fondo(c, g) { c.fillStyle = "#ffe3f0"; c.fillRect(0, 0, g.W, g.H); c.fillStyle = "#fff6d8"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc((i + 0.5) * g.W / 9, 12, 9, 0, 7); c.fill(); } },
      draw(g, c) {
        jgCaja(c, g.rx - g.r * 0.52, g.ry - g.r * 0.72, g.r * 1.04, g.r * 1.44, 20, "#fff", JGC.pink);
        cara(c, g.rx, g.ry, g.r, "#f0c3a0"); Z.forEach((z) => z.f.forEach((e) => { c.fillStyle = z.col; elip(c, e, g.rx, g.ry, g.r); c.fill(); })); rasgos(c, g.rx, g.ry, g.r); jgText(c, "Tú", g.rx, g.ry + g.r * 0.62, 18, JGC.pink);
        const [cx, cy] = this.centro(g); cara(c, cx, cy, g.h, "#e2ab84");
        g.cel.forEach((col, k) => { const [a, b] = k.split(",").map(Number); c.fillStyle = col; c.fillRect(cx + a * CEL - CEL / 2, cy + b * CEL - CEL / 2, CEL + 0.5, CEL + 0.5); });
        c.setLineDash([6, 6]); c.strokeStyle = "rgba(59,13,74,.55)"; c.lineWidth = 2; Z.forEach((z) => z.f.forEach((e) => { elip(c, e, cx, cy, g.h); c.stroke(); })); c.setLineDash([]); rasgos(c, cx, cy, g.h);
        g.paleta.forEach((p, i) => { c.fillStyle = COL[i] || "#fff"; c.beginPath(); c.arc(p.x, p.y, g.col === i ? 29 : 23, 0, 7); c.fill(); c.strokeStyle = g.col === i ? JGC.ink : "#fff"; c.lineWidth = 5; c.stroke(); if (!COL[i]) jgEmoji(c, "🧽", p.x, p.y, 26); });
        jgCaja(c, g.listo.x - 40, g.listo.y - 24, 80, 48, 24, JGC.pink); jgText(c, "Listo", g.listo.x, g.listo.y + 1, 18, "#fff");
        if (!g.touch && !g.nop) { c.strokeStyle = COL[g.col] || JGC.ink; c.lineWidth = 3; c.beginPath(); c.arc(g.px, g.py, g.pin, 0, 7); c.stroke(); }
      },
      finish(g) {
        const res2 = Z.map((z) => { let tot = 0, bien = 0; z.f.forEach((e) => { for (let a = Math.floor((e.x - e.a) * g.h / CEL); a <= (e.x + e.a) * g.h / CEL; a++) for (let b = Math.floor((e.y - e.b) * g.h / CEL); b <= (e.y + e.b) * g.h / CEL; b++) if (dentro(e, a * CEL / g.h, b * CEL / g.h)) { tot++; if (g.cel.get(`${a},${b}`) === z.col) bien++; } }); return bien / Math.max(1, tot); });
        const hol = 1.3 + m * 0.045; let fuera = 0; g.cel.forEach((_, k) => { const [a, b] = k.split(",").map(Number); if (!Z.some((z) => z.f.some((e) => dentro(e, a * CEL / g.h, b * CEL / g.h, hol)))) fuera++; });
        const peor = res2.indexOf(Math.min(...res2));
        return { score: clamp(res2.reduce((a, b) => a + clamp(b / 0.88, 0, 1), 0) / Z.length, 0, 1) * 100 - clamp(fuera / 6, 0, 35), lines: [`Parecido: <b>${Math.round(res2.reduce((a, b) => a + b, 0) / Z.length * 100)} %</b>`, res2[peor] < 0.6 ? `Lo más flojo: ${/s$/.test(Z[peor].n) ? "los/las" : "el/la"} ${Z[peor].n}.`.replace("los/las labios", "los labios").replace("los/las cejas", "las cejas").replace("el/la sombra", "la sombra").replace("el/la colorete", "el colorete") : fuera > 60 ? "Te has salido un poco." : "Limpio y bien puesto."] };
      },
    }, done);
  }
  // Un golpe de pulso: la marca va y viene; verde es seguro, dorado es arriesgar
  function jgPulso(el, o, done) {
    const m = jgMargen(o.attrs), N = o.pasos.length;
    jgGame(el, {
      icon: o.icon, title: o.title, sub: o.sub, auto: o.auto, how: o.how, keys: "Toca en el momento · teclado: Espacio", marca: (g) => `${Math.min(N, g.i + 1)}/${N}`,
      init(g) { g.i = 0; g.pts = []; g.par = 0; this.zona(g); },
      step(g, dt) { if (g.par > 0) { g.par -= dt; if (g.par <= 0) { g.i++; if (g.i >= N) return g.end(); this.zona(g); } return; } g.f += dt * (1.5 + g.i * 0.28); g.v = 0.5 - Math.cos(g.f) / 2; if (g.f > 26) { g.pts.push(0); g.par = 0.6; g.ko(true); g.say("Se te pasa el momento", JGC.red); } },
      zona(g) { g.f = 0; g.v = 0; const w = 0.13 + m * 0.012, d = 0.035 + m * 0.004; g.a = 0.3 + Math.random() * 0.45; g.w = w; g.d = d; },
      down(g) {
        if (g.par > 0 || g.t < 0.2) return; const d = Math.abs(g.v - g.a), p = d < g.d ? 100 : d < g.w ? 72 : 25; g.pts.push(p); g.par = 1.1; g.r = p;
        if (p > 50) { g.ok(p === 100); g.burst(g.W / 2, g.H * 0.4, p === 100 ? JGC.gold : JGC.green, p === 100 ? 34 : 14); jgTono(p === 100 ? 1040 : 660, 0, 0.2, "triangle", 0.06); } else { g.ko(true); Sound.impact(); }
        g.say(p === 100 ? o.oro : p > 50 ? o.bien : o.mal, p === 100 ? JGC.gold : p > 50 ? JGC.green : JGC.red, g.W / 2, g.H * 0.32, 36);
      },
      draw(g, c) {
        const { W, H } = g, bx = W * 0.12, bw = W * 0.76, by = H * 0.74, p = o.pasos[Math.min(N - 1, g.i)];
        jgReina(c, g.me, W * (g.vert ? 0.5 : 0.24), by - 40, H * 0.58, g.bounce); jgEmoji(c, p.e, W * (g.vert ? 0.8 : 0.62), H * 0.4, 130 + g.bounce * 40, Math.sin(g.t * 2) * 0.08);
        jgGlobo(c, p.t, W / 2, 44, W * 0.86, "#fff", JGC.ink, 21);
        jgCaja(c, bx - 8, by - 8, bw + 16, 60, 30, "rgba(255,255,255,.95)"); c.fillStyle = JGC.green; c.fillRect(bx + bw * (g.a - g.w), by, bw * g.w * 2, 44); c.fillStyle = JGC.gold; c.fillRect(bx + bw * (g.a - g.d), by, bw * g.d * 2, 44);
        c.fillStyle = JGC.ink; c.fillRect(bx + bw * g.v - 4, by - 14, 8, 72);
      },
      finish(g) { return { score: g.pts.reduce((a, b) => a + b, 0) / N, lines: [`Clavadas: <b>${g.pts.filter((x) => x === 100).length}</b> de ${N}`] }; },
    }, done);
  }

  // ============================== 7. Cámara (Publicidad y Branding) ==============================
  function jgCamara(el, o, done) {
    const m = jgMargen(o.attrs), DUR = 46, N = 6, INT = ["📎", "🎤", "🐕", "🧍", "🪜", "🕊️"];
    jgGame(el, {
      icon: o.icon, title: o.title, dur: DUR, how: [`Tienes <b>${N} fotos</b> y cuentan las cinco mejores.`, "Arrastra el visor hasta la reina y <b>suelta para disparar</b>. Con ratón: apunta y haz clic.", "Dispara cuando el aro se cierre y brille: ahí está la pose. Que no se cuele nadie en el encuadre."],
      keys: "Arrastra y suelta · ratón: clic · teclado: Espacio dispara",
      init(g) { Object.assign(g, { vx: g.W / 2, vy: g.H * 0.4, fotos: [], per: 2.5 - (10 - m) * 0.02, int: [], ni: 2, flash: 0, fw: g.vert ? 270 : 300, fh: g.vert ? 330 : 300 }); [g.sx, g.sy] = this.donde(g); g.pp = 0; },
      donde(g) { const v = 0.62 + g.t / DUR * 0.5; return [g.W / 2 + Math.sin(g.t * v) * g.W * 0.3 + Math.sin(g.t * 2.3) * 22, g.H * (g.vert ? 0.4 : 0.42) + Math.sin(g.t * v * 1.6) * g.H * 0.07]; },
      pose(g) { return (g.t % g.per) / g.per; }, // 0 a 1; la pose es al 0,8
      step(g, dt) {
        g.flash = Math.max(0, g.flash - dt * 3); g.ni -= dt; [g.sx, g.sy] = this.donde(g); g.pp = this.pose(g);
        if (g.pp > 0.8 && !g.tic) { g.tic = true; g.bounce = 1; jgTono(1200, 0, 0.06, "sine", 0.04); } if (g.pp < 0.3) g.tic = false;
        if (g.ni <= 0) { g.ni = 2.6 + Math.random() * 1.6; const d = Math.random() < 0.5 ? 1 : -1; g.int.push({ e: pick1(INT), x: d > 0 ? -50 : g.W + 50, y: g.H * (0.25 + Math.random() * 0.3), v: d * (150 + Math.random() * 110) }); }
        g.int.forEach((i) => (i.x += i.v * dt)); g.int = g.int.filter((i) => i.x > -80 && i.x < g.W + 80);
      },
      down(g, x, y) { if (g.touch || g.held) { g.vx = x; g.vy = y - (g.touch ? 60 : 0); } }, move(g, x, y) { if (g.held || !g.touch) { g.vx = x; g.vy = y - (g.touch ? 60 : 0); } },
      up(g) { this.foto(g); },
      foto(g) {
        if (g.fotos.length >= N || g.t - (g.uf || -1) < 0.35) return; g.uf = g.t;
        const d = Math.hypot((g.sx - g.vx) / (g.fw * 0.5), (g.sy - g.vy) / (g.fh * 0.5)), enc = clamp(1 - Math.max(0, d - 0.12 - m * 0.012) / 0.95, 0, 1), dp = Math.min(Math.abs(g.pp - 0.86), 1 - Math.abs(g.pp - 0.86)), pose = clamp(1 - Math.max(0, dp - 0.07 - m * 0.005) / 0.3, 0, 1);
        const int = g.int.some((i) => Math.abs(i.x - g.vx) < g.fw * 0.5 && Math.abs(i.y - g.vy) < g.fh * 0.5), p = d > 1.1 ? 0 : clamp((enc * 0.5 + pose * 0.5 - (int ? 0.35 : 0)) * 100, 0, 100);
        const mini = document.createElement("canvas"); mini.width = 96; mini.height = 96 * g.fh / g.fw;
        try { mini.getContext("2d").drawImage(c0(), (g.vx - g.fw / 2) * 1.5, (g.vy - g.fh / 2) * 1.5, g.fw * 1.5, g.fh * 1.5, 0, 0, mini.width, mini.height); } catch (e) { /* sin miniatura */ }
        g.fotos.push({ p, mini }); g.flash = 1; jgTono(2400, 0, 0.04, "square", 0.05); jgTono(1200, 0.06, 0.05, "square", 0.04);
        p >= 80 ? g.ok(true) : p >= 55 ? g.ok() : g.ko(); g.say(int ? "¡Se ha colado algo!" : p >= 88 ? "¡Portada!" : d > 0.75 ? "Mal encuadre" : pose < 0.45 ? "Fuera de pose" : p >= 60 ? "Buena" : "Floja", p >= 60 ? JGC.pink : JGC.red, g.vx, g.vy - g.fh * 0.3, 28);
        if (g.fotos.length >= N) g.fin = g.t;
      },
      draw(g, c) {
        const { W, H } = g; jgCaja(c, W * 0.06, H * 0.08, W * 0.88, H * 0.7, 26, "rgba(255,255,255,.16)");
        const h = H * (g.vert ? 0.36 : 0.52), gr = g.pp > 0.72 ? Math.sin((g.pp - 0.72) * 11) * 0.22 : 0; jgReina(c, g.me, g.sx, g.sy + h * 0.55, h, g.bounce, gr); jgEmoji(c, o.prod, g.sx + h * 0.24, g.sy - h * 0.12 - (g.pp > 0.75 ? 26 : 0), 50, gr * 2);
        c.lineWidth = 6; c.strokeStyle = g.pp > 0.77 && g.pp < 0.95 ? JGC.gold : "rgba(255,255,255,.7)"; c.beginPath(); c.arc(g.sx, g.sy, h * 0.4 * (1 + Math.max(0, 0.86 - g.pp) * 0.7), 0, 7); c.stroke();
        g.int.forEach((i) => jgEmoji(c, i.e, i.x, i.y, 66, Math.sin(g.t * 5) * 0.15));
        this.cv = c.canvas; const x = g.vx - g.fw / 2, y = g.vy - g.fh / 2;
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(x, y, g.fw, g.fh); c.fillStyle = "rgba(20,3,31,.42)"; c.fill("evenodd"); c.restore();
        c.strokeStyle = "#fff"; c.lineWidth = 5; [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(([a, b, dx, dy]) => { const px = x + a * g.fw, py = y + b * g.fh; c.beginPath(); c.moveTo(px + dx * 36, py); c.lineTo(px, py); c.lineTo(px, py + dy * 36); c.stroke(); }); c.fillStyle = "#fff"; c.fillRect(g.vx - 11, g.vy - 1.5, 22, 3); c.fillRect(g.vx - 1.5, g.vy - 11, 3, 22);
        for (let i = 0; i < N; i++) { const f = g.fotos[i], px = W / 2 + (i - (N - 1) / 2) * (g.vert ? 102 : 92), hh = g.vert ? 118 : 84, ww = g.vert ? 92 : 78, py = H - hh - 8; jgCaja(c, px - ww / 2, py, ww, hh, 8, f ? "#fff" : "rgba(255,255,255,.22)"); if (f) { c.drawImage(f.mini, px - ww / 2 + 5, py + 5, ww - 10, hh - 28); jgText(c, "★".repeat(Math.max(1, Math.round(f.p / 20))), px, py + hh - 12, 13, JGC.gold); } }
        if (g.flash > 0) { c.fillStyle = `rgba(255,255,255,${g.flash * 0.8})`; c.fillRect(0, 0, W, H); }
        if (g.fin && g.t - g.fin > 1) g.end();
      },
      finish(g) { const p = g.fotos.map((f) => f.p).sort((a, b) => b - a).slice(0, 5); return { score: p.reduce((a, b) => a + b, 0) / 5, lines: [`Tu mejor foto: ${"★".repeat(Math.max(1, Math.round((p[0] || 0) / 20)))}`, p.length < 5 ? "Te han faltado fotos por hacer." : p[4] >= 60 ? "Una campaña muy pareja." : "Alguna foto se ha quedado floja."] }; },
    }, done);
    const c0 = () => el.querySelector("#jg-cv");
  }

  // ============================== 8. Teleprónter (Interpretación y monólogo dramático) ==============================
  function jgGuion(el, o, done) {
    const m = jgMargen(["interpretacion", ...(o.extra || [])]), PERF = 0.09 + m * 0.006, OKW = 0.2 + m * 0.009;
    const EMO = [["🎭", "Exagerada", JGC.pink], ["😢", "Dramática", JGC.cyan], ["🤪", "Absurda", JGC.gold]], KEYS = { Digit1: 0, Numpad1: 0, KeyJ: 0, ArrowUp: 0, Digit2: 1, Numpad2: 1, KeyK: 1, ArrowRight: 1, Digit3: 2, Numpad3: 2, KeyL: 2, ArrowDown: 2 };
    const pal = []; let t = 2.4;
    o.lineas.forEach((l, i) => {
      const v = 0.6 - i * 0.03; let e = o.emo; const ws = l.txt.replace(/[«»]/g, "").split(/\s+/);
      // De dos en dos palabras cuando son cortas, para que se lean
      const gr = []; ws.forEach((w) => { const u = gr[gr.length - 1]; if (u && u.length + w.length < 9) gr[gr.length - 1] = `${u} ${w}`; else gr.push(w); });
      gr.forEach((w, k) => { if (k && Math.random() < 0.3) e = Math.floor(Math.random() * 3); else if (Math.random() < 0.4) e = o.emo; pal.push({ t, w, e, mate: !!l.mate, li: i, hit: null, dur: v }); t += v + Math.min(0.32, w.length * 0.022); });
      t += 1.1;
    });
    const fin = t, VEL = 300;
    jgGame(el, {
      icon: "🎬", title: o.title, sub: o.sub, how: ["Las palabras van hacia la marca. Cuando lleguen, toca la <b>emoción</b> de su color.", `${EMO.map((e) => `${e[0]} ${e[1]}`).join(" · ")}`, ...(o.mate ? [`Las grises son de ${esc(o.mate.name)}, que se ha quedado en blanco: improvísalas tú con cualquier emoción.`] : [])],
      keys: "Toca la emoción · teclado: 1, 2 y 3",
      init(g) { g.fl = [0, 0, 0]; g.pal = pal; }, espacio: false,
      step(g, dt) { g.fl = g.fl.map((f) => Math.max(0, f - dt)); pal.forEach((p) => { if (p.hit === null && g.t - p.t > OKW) { p.hit = 0; g.ko(); } }); if (g.t > fin) g.end(); },
      zonas(g) { const y = g.H * (g.vert ? 0.77 : 0.72), h = g.H - y - 12, w = (g.W - 48) / 3; return EMO.map((_, i) => ({ x: 12 + i * (w + 12), y, w, h })); },
      down(g, x, y) { const i = this.zonas(g).findIndex((z) => x >= z.x && x <= z.x + z.w && y >= z.y - 30); if (i >= 0) this.toca(g, i); }, key(g, code, on) { if (on && KEYS[code] !== undefined) this.toca(g, KEYS[code]); },
      toca(g, i) {
        g.fl[i] = 0.18; const p = pal.find((x) => x.hit === null && Math.abs(x.t - g.t) < OKW); if (!p) { g.vac = (g.vac || 0) + 1; return; }
        const d = Math.abs(p.t - g.t), y = g.H * 0.4;
        if (!p.mate && p.e !== i) { p.hit = 0.25; g.ko(); g.say("Esa no era la emoción", JGC.red, g.W * 0.3, y, 22); jgTono(180, 0, 0.12, "sawtooth", 0.04); return; }
        p.hit = d < PERF ? 1 : 0.75; g.ok(d < PERF); g.burst(g.W * 0.26, g.H * 0.52, EMO[i][2], 9); jgTono(300 + i * 110 + Math.random() * 40, 0, 0.13, "triangle", 0.05); if (g.combo % 5 === 0) g.say(pick1(["¡Se te cree!", "¡Qué cara!", "¡Eso es cine!"]), JGC.pink, g.W * 0.4, y, 28);
      },
      draw(g, c) {
        const { W, H } = g, mx = W * 0.26, y = H * (g.vert ? 0.58 : 0.55); const li = (pal.find((p) => p.hit === null) || pal[pal.length - 1]).li, L = o.lineas[li];
        jgReina(c, g.me, W * (g.vert ? 0.34 : 0.2), y - 34, H * (g.vert ? 0.42 : 0.44), g.bounce); if (o.mate) jgReina(c, jgImg(sprite(o.mate)), W * (g.vert ? 0.74 : 0.84), y - 34, H * 0.38, L.mate ? Math.sin(g.t * 20) * 0.2 : 0);
        jgEmoji(c, "🎥", W * 0.52, y - 74, 50); jgText(c, L.mate ? `😶 ${o.mate.name} se ha quedado en blanco: ¡improvisa!` : L.esc || "", W / 2, 32, 20, "#fff", "center", false, W * 0.94);
        jgCaja(c, 0, y - 38, W, 76, 0, "rgba(20,3,31,.86)"); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(mx - 34, y - 38, 68, 76); c.fillStyle = "#fff"; c.fillRect(mx - 2, y - 46, 4, 92);
        pal.forEach((p) => { const x = mx + (p.t - g.t) * VEL; if (x < -120 || x > W + 140) return; c.globalAlpha = p.hit ? 0.28 : p.hit === 0 ? 0.2 : 1; c.font = "700 22px Poppins, sans-serif"; const w = Math.max(54, c.measureText(p.w).width + 26); jgCaja(c, x - w / 2, y - 24, w, 48, 24, p.mate ? JGC.gris : EMO[p.e][2]); jgText(c, p.w, x, y + 1, 22, "#fff"); c.globalAlpha = 1; });
        this.zonas(g).forEach((z, i) => { jgCaja(c, z.x, z.y - g.fl[i] * 20, z.w, z.h, 20, EMO[i][2], "#fff"); jgEmoji(c, EMO[i][0], z.x + z.w / 2, z.y + z.h * 0.38, g.vert ? 48 : 40); jgText(c, EMO[i][1], z.x + z.w / 2, z.y + z.h * 0.78, 18, "#fff"); });
      },
      finish(g) { const s = pal.reduce((a, p) => a + (p.hit || 0), 0) / pal.length, mt = pal.filter((p) => p.mate); g.salvada = mt.length ? mt.filter((p) => p.hit > 0.5).length / mt.length : 0; return { score: s * 101 - (g.vac || 0) * 0.6, lines: [`Texto dicho: <b>${Math.round(pal.filter((p) => p.hit > 0.5).length / pal.length * 100)} %</b>`, ...(mt.length ? [g.salvada > 0.6 ? `Has salvado la escena de ${esc(o.mate.name)}.` : "La escena improvisada se ha quedado coja."] : [])] }; },
    }, done);
  }

  // ============================== 9. El programa (Talk show) ==============================
  function jgPrograma(el, o, done) {
    const m = jgMargen(o.attrs), DUR = 50, KEYS = { Digit1: 0, Numpad1: 0, ArrowLeft: 0, Digit2: 1, Numpad2: 1, ArrowUp: 1, ArrowDown: 1, Digit3: 2, Numpad3: 2, ArrowRight: 2 };
    const T = [{ n: o.inv.name, v: 60, c: 14 + (o.rel <= -2 ? 2.5 : o.rel >= 2 ? -1.5 : 0), av: ["Mira el móvil", "Se ha picado", "Quiere irse"] }, { n: "El público", v: 60, c: 15, av: ["Bosteza", "Se oye una tos", "Cuchichea"] }, { n: "La regidora", v: 60, c: 13.5, av: ["¡Vas tarde!", "¡Pide paso a publicidad!", "¡Se acaba la cinta!"] }];
    jgGame(el, {
      icon: "🛋️", title: "Talk show", sub: `Hoy, en el sofá: ${o.inv.name}`, dur: DUR, how: ["Tres cosas a la vez: <b>tu invitada, el público y la regidora</b>. Toca a quién atiendes y se le llena la barra; las otras bajan.", "Que ninguna caiga al rojo. Al final, en la despedida, todo va más deprisa.", "Si sale un <b>¡Titular!</b> dorado, tócalo rápido."],
      keys: "Toca a quién atiendes · teclado: 1, 2 y 3",
      init(g) { Object.assign(g, { T, sel: 0, ev: 5, bien: 0, tot: 0, tit: null, nt: 9, tits: 0, nT: 0 }); }, espacio: false,
      step(g, dt) {
        const u = g.t > DUR - 10 ? 1.35 : 1 + g.t / DUR * 0.2; if (u > 1.4 && !g.fz) { g.fz = true; g.say("¡Despedida! Todo se acelera", JGC.gold, g.W / 2, g.H * 0.3, 32); } jgMusica(g, 108, g.fz ? 2 : 1);
        T.forEach((x, i) => { x.v = clamp(x.v + (g.sel === i ? 36 + m : -x.c * u) * dt, 0, 100); x.a = Math.max(0, (x.a || 0) - dt); const b = x.v > 42; g.tot += dt; if (b) g.bien += dt; else if (x.v <= 1 && !x.cae) { x.cae = true; g.ko(true); g.say(i === 0 ? "¡Se levanta del sofá!" : i === 1 ? "¡Abucheo!" : "¡Corte a negro!", JGC.red, this.cx(g, i), g.H * 0.4, 24); Sound.impact(); } if (x.v > 40) x.cae = false; });
        g.ev -= dt; if (g.ev <= 0) { g.ev = 5.4; const i = Math.floor(Math.random() * 3); if (i !== g.sel) { T[i].v = Math.max(8, T[i].v - 22); T[i].a = 1.7; T[i].tx = pick1(T[i].av); jgTono(420, 0, 0.1, "square", 0.03); } }
        g.nt -= dt; if (g.nt <= 0 && !g.tit) { g.nt = 10; g.nT++; g.tit = { x: g.W * (0.2 + Math.random() * 0.6), y: g.H * (0.18 + Math.random() * 0.12), t: 1.7 + m * 0.05 }; } if (g.tit) { g.tit.t -= dt; if (g.tit.t <= 0) g.tit = null; }
        const med = g.bien / Math.max(0.1, g.tot); g.pub += (med * 100 - g.pub) * dt * 0.8;
      },
      cx: (g, i) => (g.vert ? g.W * (0.17 + i * 0.33) : g.W * (0.3 + i * 0.26)),
      sel(g, i) { if (i === g.sel) return; g.sel = i; g.bounce = 1; jgTono(480 + i * 120, 0, 0.07, "triangle", 0.05); },
      down(g, x, y) { if (g.tit && Math.hypot((g.tit.x - x) / 1.6, g.tit.y - y) < 58) { g.tit = null; g.tits++; g.ok(true); g.burst(x, y, JGC.gold, 28); g.say("¡TITULAR!", JGC.gold, x, y, 40); jgTono(1040, 0, 0.2, "triangle", 0.06); return; } if (y < g.H * 0.3) return; const i = [0, 1, 2].reduce((b, k) => (Math.abs(this.cx(g, k) - x) < Math.abs(this.cx(g, b) - x) ? k : b), 0); this.sel(g, i); },
      key(g, code, on) { if (on && KEYS[code] !== undefined) this.sel(g, KEYS[code]); if (on && code === "Enter" && g.tit) this.down(g, g.tit.x, g.tit.y); },
      draw(g, c) {
        const { W, H } = g, w = g.vert ? W * 0.3 : W * 0.235, y = H * (g.vert ? 0.42 : 0.3), h = H - y - 16; jgReina(c, g.me, g.vert ? W / 2 : W * 0.095, g.vert ? H * 0.41 : H - 10, g.vert ? H * 0.36 : H * 0.68, g.bounce);
        T.forEach((t2, i) => {
          const x = this.cx(g, i), s = g.sel === i, mal = t2.v < 42; jgCaja(c, x - w / 2, y, w, h, 22, s ? "#fff" : "rgba(255,255,255,.62)", s ? JGC.gold : mal ? JGC.red : ""); const hh = h * 0.56;
          if (i === 0) { c.save(); c.beginPath(); c.rect(x - w / 2, y, w, hh + 12); c.clip(); jgReina(c, jgImg(photo(o.inv)), x, y + hh + 10, hh, s ? Math.abs(Math.sin(g.t * 7)) * 0.5 : 0); c.restore(); } else jgEmoji(c, i === 1 ? (mal ? "🥱" : t2.v > 65 ? "👏" : "🙂") : mal ? "😤" : "🎧", x + (mal ? Math.sin(g.t * 26) * 3 : 0), y + hh * 0.56, Math.min(w, hh) * 0.62);
          jgText(c, t2.n, x, y + h * 0.7, 18, JGC.ink, "center", false, w - 16); const bx = x - w * 0.42, bw = w * 0.84, by = y + h * 0.79; jgCaja(c, bx, by, bw, 24, 12, "#e6d9ec"); c.fillStyle = "rgba(229,56,79,.35)"; c.fillRect(bx, by, bw * 0.42, 24); jgCaja(c, bx, by + 5, Math.max(14, bw * t2.v / 100), 14, 7, mal ? JGC.red : JGC.green);
          if (t2.a > 0) jgGlobo(c, t2.tx, x, y + 16, w * 1.02, JGC.red, "#fff", 15); if (s) jgText(c, "🎥 En plano", x, y + h * 0.93, 15, JGC.pink);
        });
        if (g.tit) { const k = 1 + Math.sin(g.t * 14) * 0.06; jgCaja(c, g.tit.x - 84 * k, g.tit.y - 34 * k, 168 * k, 68 * k, 34, JGC.gold, "#fff"); jgText(c, "¡Titular!", g.tit.x, g.tit.y + 1, 27 * k, JGC.ink); }
      },
      finish(g) { const f = g.bien / Math.max(0.1, g.tot); return { score: clamp(f / 0.94, 0, 1) * 90 + (g.nT ? (g.tits / g.nT) * 10 : 5), lines: [`Programa bajo control: <b>${Math.round(f * 100)} %</b>`, `Titulares: <b>${g.tits}</b> de ${g.nT}`] }; },
    }, done);
  }

  // ============================== Cada maxirreto, con su decisión y su mecánica ==============================
  const jgPartes = (d, letra = [], oro = 2) => [{ n: "Primera estrofa", bars: 4, dens: d * 0.72, letra: letra[0] }, { n: "Estribillo", bars: 4, dens: d }, { n: "Segunda estrofa", bars: 4, dens: d * 0.85, letra: letra[1] }, { n: "¡Estribillo final!", bars: 4, dens: Math.min(1, d * 1.12) }, ...(oro ? [{ n: "★ El truco ★", bars: oro, dens: 1, gold: true }] : [])];

  function jgSnatch(el, done) {
    const chars = shuffle(SNATCH_PERSONAJES), mios = chars.slice(0, 3), otros = chars.slice(3);
    jgDecide(el, "Snatch Game", "🎭", () => ({ q: "🎭 ¿A quién imitas?", sub: "Sus frases son las que soltarás en el plató.", opts: mios.map((c) => ({ t: `${c.icon} ${esc(c.name)}`, d: `Tono ${esc(c.tono)}`, go: (s) => { s.char = c; return {}; } })) }), (st) => {
      // Los personajes de las demás: los que sobran del banco y, si faltan, otros inventados (nunca repetidos)
      const nom = [...otros.map((c) => c.name), ...shuffle(["La Vecina del Quinto", "El Tertuliano", "La Profe de Zumba", "La Reina del Bingo", "El Cuñado"])];
      const R = shuffle(S.rivals).slice(0, 5).map((q, i) => ({ q, name: nom[i] }));
      jgPlato(el, { char: st.char || mios[0], rivales: R, preguntas: shuffle(SNATCH_PREGUNTAS).slice(0, 5) }, (sc, g) => { if (g.robos >= 2 || g.pisa > 2.5) changeRel(pick1(R).q, -1); done(sc); });
    });
  }
  const JG_DIANAS = { jurado: { t: "⚖️ Al jurado", d: "Zonas más estrechas, pero se premia más", dif: 1.6, techo: 100 }, comp: { t: "👯 A las compañeras", d: "Equilibrado... y crea drama", dif: 0.8, techo: 97 }, auto: { t: "🪞 A ti misma", d: "Zonas anchas, con techo", dif: 0, techo: 86 } };
  function jgRoast(el, done) {
    jgDecide(el, "El Roast", "🔥", () => ({ q: "🎯 ¿Quién es la diana de tus chistes?", opts: Object.entries(JG_DIANAS).map(([k, v]) => ({ t: v.t, d: v.d, go: (s) => { s.k = k; return {}; } })) }), (st) => {
      const D = JG_DIANAS[st.k || "comp"];
      jgRemates(el, { icon: "🔥", title: "El Roast (rapapolvos)", attrs: ["comedia"], dif: D.dif, techo: D.techo, chistes: shuffle([...ROAST, ...COMEDIA]).slice(0, 6) }, (sc, g) => { if (st.k === "comp" && g.bestias) changeRel(pick1(S.rivals), -1); done(sc); });
    });
  }
  function jgRusical(el, done, tema) {
    const giver = S.miniWin && S.miniWin !== "me" ? qById(S.miniWin) : null, LET = shuffle([["«Me dejaste en la estación con la maleta y el corazón…»"], ["«¡Que suenen las castañuelas, que hoy me caso con la verbena!»"], ["«A mí nadie me pisa el escenario, cariño, ni aunque lleves tacones de diario»"], ["«Bajo la luna de Cádiz lloré por un marinero…»"], ["«Brilla, brilla, lentejuela, que la noche es pa' la abuela»"]]).map((x) => x[0]);
    const N = { main: "el principal", comic: "el cómico", sec: "un secundario" };
    const pide = (s, rol) => { s.rol = rol; if (giver && S.rivals.includes(giver) && relOf(giver) < 1 && Math.random() < 0.45) { s.rol = pick1(["main", "comic", "sec"].filter((r) => r !== rol)); return { msg: `${esc(giver.name)} reparte y no te da ese papel. Te toca ${N[s.rol]}.` }; } return { msg: giver ? `${esc(giver.name)} te lo da.` : "¡Tuyo!" }; };
    jgDecide(el, `El Rusical: ${tema}`, "🎭", () => ({ q: `🎬 Reparto de papeles: Rusical sobre ${esc(tema)}`, sub: "El papel cambia la partitura.", opts: [
      { t: "👑 Pedir el principal", d: "Muchas notas y se premia más", go: (s) => pide(s, "main") }, { t: "🤡 Pedir el cómico", d: "Notas a contratiempo. Tira de Comedia", go: (s) => pide(s, "comic") }, { t: "🙂 Pedir un secundario", d: "Pocas notas, pero con techo", go: (s) => pide(s, "sec") }] }), (st) => {
      const r = st.rol || "comic";
      jgRitmo(el, { icon: "🎭", title: `El Rusical: ${tema}`, sub: `Haces ${N[r]}`, attrs: r === "comic" ? ["comedia", "baile"] : ["canto", "baile"], bpm: r === "main" ? 122 : r === "comic" ? 116 : 108, partes: jgPartes(r === "main" ? 0.86 : r === "comic" ? 0.68 : 0.5, LET, 2), final: (x) => (r === "sec" ? Math.min(74, x) : r === "main" ? x * 1.06 : x) }, done);
    });
  }
  function jgGirl(el, done) {
    ensureTeam(); const mate = pick1(S.team) || pick1(S.rivals), named = S.gg && S.gg.ep === S.ep && S.gg.band;
    jgDecide(el, "Girl Groups", "🎤", [...(named ? [] : [() => ({ q: "🎀 ¿Cómo se llama vuestra banda?", sub: "Así os llamará el jurado.", opts: shuffle(GG_BANDAS.slice()).slice(0, 3).map((b) => ({ t: `«${esc(b)}»`, go: () => { S.gg = { ep: S.ep, band: b }; return {}; } })) })]),
      () => ({ q: "📍 ¿Dónde te colocas?", sub: "Cambia cuántas notas te tocan.", opts: [{ t: "⭐ En el centro", d: "Más notas y se premia más", go: (s) => { s.c = 1; return {}; } }, { t: "↔️ A un lado", d: "Menos notas, con algo de techo", go: (s) => { s.c = 0; return {}; } }] })], (st) => {
      const d = st.c ? 0.84 : 0.56;
      jgRitmo(el, { icon: "🎤", title: S.gg && S.gg.band ? S.gg.band : "Girl Groups", sub: "El himno de la temporada", attrs: ["canto", "baile"], bpm: 118, mate, partes: [{ n: "Tu estrofa", bars: 4, dens: d }, { n: "Todas juntas", bars: 4, dens: d * 0.8, mate: true }, { n: "La coreografía", bars: 4, dens: Math.min(1, d * 1.1) }, { n: `¡${mate.name} se pierde!`, bars: 4, dens: d * 0.9, mate: true }, { n: "★ Pose final ★", bars: 2, dens: 1, gold: true }], final: (x) => (st.c ? x * 1.04 : Math.min(82, x)) }, (sc, g) => {
        const tot = g.notas.filter((n) => n.tipo === "mate").length; if (tot) changeRel(mate, (g.tapadas || 0) > tot * 0.6 ? 1 : (g.tapadas || 0) < tot * 0.2 ? -1 : 0); done(sc);
      });
    });
  }
  const jgLinea = (txt, x = {}) => ({ txt, ...x });
  function jgActing(el, done, G) {
    jgGuion(el, { title: `Interpretación: ${G.nombre}`, sub: `Se rueda: ${G.nombre}`, emo: { sobre: 0, drama: 1, absurdo: 2 }[G.emo], mate: G.mate, lineas: [jgLinea(G.frases[0], { esc: "Escena 1" }), jgLinea(G.frases[1], { esc: "Escena 2" }), jgLinea("Y entonces... se fue la luz, llegó el butanero y nadie dijo nada", { mate: true }), jgLinea(G.frases[2], { esc: "Escena final" })] }, (sc, g) => { if (g.salvada > 0.6) changeRel(G.mate, 1); done(sc); });
  }
  function jgImpro(el, done, prod) {
    const X = { noticias: { t: "🗞️ Noticias", d: "Papeles volando y teleprónter roto", b: ["📰", "🎙️", "📺"], m: ["☕", "🔥", "📵"] }, entrevista: { t: "🎙️ Entrevista", d: "Todo depende de la invitada", b: ["💬", "😂", "🎁"], m: ["🍅", "🥱", "📵"] }, teletienda: { t: "🛒 Teletienda", d: `Vendes ${esc(prod)}`, b: ["🛒", "☎️", "💎"], m: ["💥", "🧯", "🍅"] } };
    jgDecide(el, S.curTitulo || "Improvisación", "📺", () => ({ q: "📺 ¿Qué sección del programa conduces?", opts: Object.entries(X).map(([k, v]) => ({ t: v.t, d: v.d, go: (s) => { s.k = k; return {}; } })) }), (st) => {
      const k = st.k || "noticias", x = X[k]; if (k === "teletienda") logEv(`Teletienda: ${S.queen.name} vende ${prod}`);
      jgLluvia(el, { icon: "🔴", title: "En directo", sub: x.t, attrs: ["improvisacion", "comedia"], dur: 48, eventos: true, musica: true, buenas: x.b, malas: x.m, unidad: "😂", final: "¡La regidora: 8 segundos!", bravo: ["¡Qué salida!", "¡Al vuelo!", "¡Lo clavas!"], ayMal: ["¡Se rompe la escena!", "¡Uy!"],
        how: [`Estás en directo y te cae de todo. Coge lo que da juego: ${x.b.join(" ")}`, `Esquiva lo que rompe la escena: ${x.m.join(" ")}`, "Ojo a los imprevistos: se va la luz y se cae el decorado."] }, (sc) => { if (sc >= 80) growAttr(sc > 90 ? "improvisacion" : "comedia"); done(sc); });
    });
  }
  function jgMakeover(el, M, fin) {
    jgDecide(el, `Makeover: ${M.n}`, "💄", () => M.ropa, (st, ropa) =>
      jgCara(el, { title: `Makeover: ${M.n}`, n: M.n, nervios: M.comfort }, (cara) =>
        jgPulso(el, { icon: "👁️", title: `Makeover: ${M.n}`, sub: "Las pestañas y la foto", auto: true, attrs: ["maquillaje"], how: ["Toca cuando la marca pase por el verde. En el dorado, perfecto."], oro: "¡Perfecta!", bien: "Pegada", mal: "¡Torcida!", pasos: [{ e: "👁️", t: "Pestaña izquierda" }, { e: "👁️", t: "Pestaña derecha" }, { e: "📸", t: "La foto de familia" }] }, (pu) => fin(clamp(ropa * 0.2 + cara * 0.55 + pu * 0.25 + (A("moda") - 5) * 0.8, 0, 100)))));
  }
  const jgMarca = (el, title, icon, pasos, prod, attrs, done, extra = 0) => jgDecide(el, title, icon, pasos, (st, dec) => jgCamara(el, { icon, title, prod: prod(st), attrs }, (sc) => done(clamp(dec * 0.2 + sc * 0.8 + (typeof extra === "function" ? extra(st) : extra), 0, 100), st)));
  function jgTalkshow(el, done) {
    const F = { noche: { t: "🌙 Late night con banda en directo", d: "Cuenta la Comedia", a: "comedia" }, tarde: { t: "☕ Magacín de tarde con sofá", d: "Cuenta el Carisma", a: "carisma" }, salseo: { t: "🔥 Programa de salseo", d: "Cuenta la Improvisación", a: "improvisacion" } };
    jgDecide(el, "Talk show: tu propio programa", "🛋️", [() => ({ q: "📺 ¿Qué programa presentas?", opts: Object.values(F).map((v) => ({ t: v.t, d: v.d, go: (s) => { s.a = v.a; return {}; } })) }), () => ({ q: "🛋️ ¿A quién sientas en el sofá?", sub: "A una amiga cuesta menos tenerla contenta.", opts: shuffle(S.rivals).slice(0, 3).map((q) => ({ t: esc(q.name), d: relOf(q) >= 2 ? "Os lleváis bien" : relOf(q) <= -2 ? "Hay tensión" : "Ni fu ni fa", go: (s) => { s.g = q; return {}; } })) })], (st) => {
      const q = st.g || pick1(S.rivals); jgPrograma(el, { inv: q, rel: relOf(q), attrs: [st.a || "carisma", "improvisacion"] }, (sc) => { if (sc >= 78) changeRel(q, 1); else if (sc < 40) changeRel(q, -1); if (sc >= 85) growAttr("improvisacion"); done(sc); });
    });
  }
  function jgTalento(el, fin) {
    const best = DFTC.talentoDe(attrsOf(S.queen)), T = [best, ...shuffle(DFTC.TALENTOS.filter((t) => t.k !== best.k)).slice(0, 2)];
    const COMO = { canto: "Se juega a ritmo", baile: "Se juega a ritmo", lipsync: "Se juega a ritmo", comedia: "Se juega con los tiempos", interpretacion: "Se juega con el guion", variedades: "Se juega con malabares" };
    jgDecide(el, "Talent show", "🌟", () => ({ q: "🌟 ¿Qué talento enseñas?", sub: "Con el tuyo tienes más margen. Si sorprendes y sale, se premia.", opts: T.map((t, i) => ({ t: t.t, d: `${COMO[t.k]} · ${i ? "sorpresa" : "tu punto fuerte"}`, go: (s) => { s.tal = t.k; return {}; } })) }), (st) => {
      const t = DFTC.talentoPorClave(st.tal || best.k), k = t.k, listo = (sc) => fin(clamp(sc + (k !== best.k && sc >= 65 ? 5 : 0), 0, 100), { tal: k });
      if (k === "comedia") return jgRemates(el, { icon: "🎙️", title: "Talent show: monólogo", attrs: t.attrs, dif: 0.6, techo: 100, chistes: shuffle(COMEDIA).slice(0, 5) }, listo);
      if (k === "interpretacion") return jgGuion(el, { title: "Talent show: monólogo dramático", emo: 1, extra: ["carisma"], lineas: [jgLinea("Yo antes de esto era nadie, y ya era demasiado", { esc: "Silencio en la sala..." }), jgLinea("Me puse unos tacones y por fin llegué a la altura de mi madre"), jgLinea("Y cuando se apague esta luz, seguiré brillando de memoria", { esc: "La lágrima, justo al final" })] }, listo);
      if (k === "variedades") return jgLluvia(el, { icon: "🎩", title: "Talent show: malabares", attrs: t.attrs, dur: 42, musica: true, buenas: ["🎩", "🔮", "🎾"], malas: ["🔪", "💣"], unidad: "🎩", final: "¡El truco final!", bravo: ["¡Ale hop!", "¡Magia!"], how: ["Que no se te caiga ni un bolo: coge 🎩 🔮 🎾", "Y esquiva cuchillos y bombas, que también van en el número."] }, listo);
      jgRitmo(el, { icon: "🌟", title: `Talent show: ${t.t.replace(/^\S+\s/, "")}`, attrs: t.attrs, bpm: k === "baile" ? 124 : 114, partes: [{ n: "Arranque", bars: 4, dens: 0.55 }, { n: "En lo mejor", bars: 4, dens: 0.78 }, { n: "¡A por todas!", bars: 4, dens: 0.9 }, { n: "★ El truco ★", bars: 2, dens: 1, gold: true, letra: `Ahora: ${t.dificil}` }] }, listo);
    });
  }
  /** Duelo de lip sync a ritmo (Lalaparuza en la versión clásica; en la nueva se baila en su escenario). done(ganas) */
  function jgDuelo(el, rival, song, bonus, done) {
    const a = attrsOf(rival), meta = clamp(40 + ((a.lipsync + a.baile + a.carisma) / 3) * 4.6 + (S.form[rival.id] || 0) * 0.7 - bonus * 0.4 + rnd(-6, 6), 42, 92);
    jgRitmo(el, { icon: "💋", title: "Lalaparuza", sub: `Tú contra ${rival.name}`, attrs: ["lipsync", "baile"], bpm: /Balada/.test(song || "") ? 98 : /Dance/.test(song || "") ? 128 : 116, rival, meta, partes: [{ n: "Estrofa", bars: 4, dens: 0.65 }, { n: "Estribillo", bars: 4, dens: 0.88 }, { n: "★ Clímax ★", bars: 2, dens: 1, gold: true }], how: [`Supera la barra de <b>${esc(rival.name)}</b>: toca cada carril cuando la nota llegue a la línea.`, "Las notas doradas del clímax son un truco: puntúan mucho, pero si empiezas, acábalo."] }, (sc, g) => done((typeof window.__forceScore === "number" ? window.__forceScore : g.nota()) >= meta));
  }
