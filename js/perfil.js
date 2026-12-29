// Perfiles: tu drag (una por cuenta de Google), amigas, mensajes, avisos y premios por jugar en temporadas ajenas.
// La lógica pura está en src/core/perfil.ts (DFTC.perfil) y lo de la nube en src/net/perfil.ts (window.DFTC_PERFIL).
const Perfil = (() => {
  const PF = DFTC.perfil;
  const ATTRS = DFTC.QATTRS;
  const ATTR_N = DFTC.ATTR_NAMES;
  const NET = () => window.DFTC_PERFIL;
  const $p = (s) => document.querySelector(s);
  const escP = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let tab = "drag";
  let chatTimer = 0;
  const bodyP = () => $p("#perfil-body");
  // Retrato: primero el dibujo y, en cuanto está montada con las fotos, su muñeca (hidrata() cambia la imagen)
  const fotoDe = (p, cuerpo) => `src="${PF.retratoModelo(p.modelo || 0, p.color || "#e0458f")}" data-muneca="${escP(JSON.stringify({ modelo: p.modelo || 0, ropa: p.ropa || {}, color: p.color }))}"${cuerpo ? " data-cuerpo" : ""}`;
  function hidrata(el) {
    const m = window.DFTC_MUNECA;
    if (m) el.querySelectorAll("img[data-muneca]").forEach((im) => { const x = JSON.parse(im.dataset.muneca); im.removeAttribute("data-muneca"); m.imagen(x, im.hasAttribute("data-cuerpo")).then((u) => (im.src = u)).catch(() => {}); });
  }
  const SLOTS = ["look", "peluca", "zapatos", "acc"];
  const SLOT_N = { look: "Look", peluca: "Peluca", zapatos: "Tacones", acc: "Toque final" };
  const prenda = (id) => { for (const k of SLOTS) { const x = (DFTC.ARMARIO[k] || []).find((i) => i.id === id); if (x) return x; } return null; };
  const temporadaN = (id) => { try { return (seasonById(id) || {}).name || id; } catch (e) { return id; } };
  const reinaDe = (id) => QUEENS.find((x) => x.id === id) || null;
  const lookDe = (id, sid) => { const q = reinaDe(id); return q ? lookOf(q, sid) : null; };
  const codigoT = (sid) => { const m = /^es(as)?(\d+)$/.exec(sid); return m ? `${m[1] ? "AS" : "T"}${m[2]}` : { esaw: "AW", escustom: "AS+", esbr: "ASB", espj: "ASP" }[sid] || "AS"; };
  const reinaN = (id) => { if (PF.esDrag(id)) return "su drag"; const q = typeof QUEENS !== "undefined" && QUEENS.find((x) => x.id === id); return q ? q.name : id; };
  const fecha = (s) => { try { return new Date(s).toLocaleDateString("es-ES", { day: "numeric", month: "short" }); } catch (e) { return ""; } };

  // ------------------------------ Lo que enseña tu perfil ------------------------------
  /** La tabla de una partida guardada, resumida (las antiguas solo tenían la tabla ya pintada: se lee de ahí). */
  function trackDe(e) {
    try {
      if (e.trackData && e.trackData.rows) return PF.resumeTrack(e.trackData);
      if (!e.track) return null;
      const T = document.createElement("template");
      T.innerHTML = e.track;
      const txt = (x) => (x ? x.textContent.trim() : ""), n = T.content.querySelectorAll("thead th small").length;
      const rows = [...T.content.querySelectorAll("tbody tr")].map((tr) => {
        const td = [...tr.children], me = tr.classList.contains("me"), sp = td[1].querySelector("span"), name = txt(sp && sp.firstChild);
        return { key: me ? "me" : (QUEENS.find((q) => q.name === name) || {}).id || "", name, place: txt(td[0]), ppe: txt(tr.querySelector(".ppe")), out: tr.classList.contains("out"), cells: td.slice(2, 2 + n).map((c) => ({ t: txt(c), c: c.className })) };
      });
      return rows.length ? PF.resumeTrack({ epNames: [...T.content.querySelectorAll("thead th small")].map(txt), rows }) : null;
    } catch (x) { return null; }
  }
  function publico() {
    const stats = store.get("dftc-story-stats", { games: 0, crowns: 0, challengeWins: 0 }) || {};
    const crowns = store.get("dftc-story-crowns", {}) || {};
    const board = StoryBoard.board.slice(0, 5);
    const mejores = board.map((e) => { const m = DFTC.storyMetrics(e), t = trackDe(e); return { s: e.season, q: e.queen, ppe: Math.round(m.ppe * 100) / 100, w: m.wins, won: !!e.won, p: /^\d+$/.test(String(e.place)) ? `${e.place}º` : String(e.place || ""), f: e.date, ...(t ? { t } : {}) }; });
    // El perfil tiene un tamaño máximo en la nube: si no cabe, menos partidas con su tabla
    while (JSON.stringify(mejores).length > 13000 && mejores.length > 1) mejores.pop();
    return {
      coronas: Object.keys(crowns).length || stats.crowns || 0,
      temporadas: stats.games || 0,
      victorias: stats.challengeWins || 0,
      ganadoras: Object.entries(crowns).slice(0, 20).map(([sid, c]) => ({ s: sid, q: c.queen, ...(c.duo ? { d: c.duo } : {}), ...(c.date ? { f: c.date } : {}) })),
      mejores,
      dragTemporadas: store.get("dftc-drag-temporadas", 0) || 0,
    };
  }

  // ------------------------------ Pantalla ------------------------------
  function open(t) {
    if (t) tab = t;
    $p("#perfil-title").textContent = tab === "drag" ? "Perfil" : "Social";
    UI.show("perfil");
    render();
  }
  function tabs(yo, pend) {
    // Perfil (tu drag) y Social (amigas, buscar y avisos) son dos pantallas
    if (tab === "drag") return "";
    const T = [["amigas", "👯 Amigas"], ["buscar", "🔎 Buscar"], ["avisos", `🔔 Avisos${pend ? ` <b class="pf-badge">${pend}</b>` : ""}`]];
    return `<nav class="pf-tabs" role="tablist">${T.map(([k, t]) => `<button role="tab" class="pf-tab ${tab === k ? "on" : ""}" data-tab="${k}" ${yo ? "" : "disabled"}>${t}</button>`).join("")}</nav>`;
  }
  async function render() {
    clearInterval(chatTimer);
    const b = bodyP();
    if (!b) return;
    const net = NET();
    b.innerHTML = `<div class="pf-card"><p class="muted">Cargando...</p></div>`;
    if (net) await window.DFTC_NET?.readyPromise;
    if (!net || !net.disponible) {
      const google = !!(window.DFTC_NET && window.DFTC_NET.googleOn);
      b.innerHTML = `<div class="pf-card pf-center"><p class="eyebrow">💄 Perfiles</p><h3>Crea tu propia drag</h3><p>Ponle nombre, repártele habilidades, vístela con tu armario y juega con ella en las temporadas personalizadas. Además puedes hacer amigas, escribiros y meterlas de rivales.</p><p class="muted">Para tener perfil hace falta entrar con tu cuenta de Google.</p>${google ? `<button class="btn btn-primary" id="pf-google">Entrar con Google</button>` : `<p class="muted">El inicio de sesión no está disponible ahora mismo.</p>`}</div>`;
      $p("#pf-google")?.addEventListener("click", () => window.DFTC_NET.google());
      return;
    }
    const yo = await net.miPerfil();
    const pend = yo ? await net.pendientes().catch(() => 0) : 0;
    b.innerHTML = `${tabs(yo, pend)}<div id="pf-view"></div>`;
    b.querySelectorAll("[data-tab]").forEach((x) => (x.onclick = () => { tab = x.dataset.tab; render(); }));
    const v = $p("#pf-view");
    // Para tener amigas hace falta tu drag (es lo que ven ellas)
    if (!yo && tab !== "drag") {
      v.innerHTML = `<div class="pf-card pf-center"><p class="eyebrow">👯 Social</p><h3>Primero, crea tu drag</h3><p>Es lo que verán tus amigas cuando te busquen.</p><button class="btn btn-primary" id="pf-crear">Crear mi drag</button></div>`;
      $p("#pf-crear").onclick = () => open("drag");
      return;
    }
    if (tab === "drag") return miDrag(v, yo);
    if (tab === "amigas") return amigasView(v, yo);
    if (tab === "buscar") return buscarView(v, yo);
    if (tab === "avisos") return avisosView(v, yo);
  }

  // ------------------------------ Tu drag: la muñeca y sus estadísticas ------------------------------
  // Dos páginas: el camerino (nombre, cara, peluca, look...) y las estadísticas (habilidades y ficha)
  const CATS = [["cara", "🎭", "Cara"], ["peluca", "💇‍♀️", "Pelucas"], ["look", "👗", "Looks"], ["zapatos", "👠", "Tacones"], ["acc", "💍", "Toque final"], ["fondo", "🎨", "Color"]];
  let pagina = "muneca", cat = "look", borrador = null;
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const CAMPOS = ["drag_name", "frase", "estilo", "ciudad", "color", "marco", "modelo", "habilidades", "ropa"];
  const soloCampos = (p) => Object.fromEntries(CAMPOS.map((k) => [k, p[k]]));
  function miDrag(v, p) {
    const nueva = !p;
    const base = p ? { ...soloCampos(p), habilidades: { ...p.habilidades }, ropa: { ...(p.ropa || {}) } } : { drag_name: "", frase: "", estilo: PF.ESTILOS[0], ciudad: "", color: PF.COLORES[0], marco: "liso", modelo: 0, habilidades: PF.repartoBase(), ropa: {} };
    // Lo que estabas cambiando no se pierde al ir a otra pestaña
    const d = borrador && borrador.de === (p ? p.user_id : "nueva") ? borrador.d : JSON.parse(JSON.stringify(base));
    borrador = { de: p ? p.user_id : "nueva", d };
    const owned = (store.get("dftc-closet", { owned: {} }) || {}).owned || {};
    const tuyas = (k) => (DFTC.ARMARIO[k] || []).filter((i) => owned[i.id] || PF.DE_SERIE.includes(i.id));
    const pasos = [];
    const cambia = (f) => { pasos.push(JSON.stringify([d.modelo, d.ropa, d.color, d.marco])); f(); };
    const usados = () => ATTRS.reduce((t, k) => t + d.habilidades[k], 0);
    const quedan = () => PF.PUNTOS_INICIO - usados();

    const draw = () => {
      v.innerHTML = `<nav class="pf-pags" role="tablist" aria-label="Tu drag">
          <button role="tab" aria-selected="${pagina === "muneca"}" class="pf-tab ${pagina === "muneca" ? "on" : ""}" data-pag="muneca">💄 Muñeca</button>
          <button role="tab" aria-selected="${pagina === "stats"}" class="pf-tab ${pagina === "stats" ? "on" : ""}" data-pag="stats">📊 Estadísticas</button>
        </nav><div id="pf-pag"></div>
        <div class="pf-pie"><p class="pf-error" id="pf-error" role="alert"></p><span id="pf-botones"></span></div>`;
      v.querySelectorAll("[data-pag]").forEach((b) => (b.onclick = () => { pagina = b.dataset.pag; draw(); }));
      if (pagina === "muneca") camerino(); else estadisticas();
      botones();
    };
    function botones() {
      const b = $p("#pf-botones");
      if (!b) return;
      const cambios = !igual(soloCampos(d), base);
      b.innerHTML = nueva
        ? pagina === "muneca" ? `<button class="btn btn-primary" id="pf-sig">Siguiente: estadísticas ▸</button>` : `<button class="btn btn-ghost" id="pf-ant">◂ Muñeca</button><button class="btn btn-primary" id="pf-save">Crear mi drag</button>`
        : cambios ? `<button class="btn btn-ghost" id="pf-cancel">Descartar</button><button class="btn btn-primary" id="pf-save">Guardar cambios</button>` : "";
      const go = (s, f) => { const e = $p(s); if (e) e.onclick = f; };
      go("#pf-sig", () => { const n = nombreOk(); if (n) return err(n); pagina = "stats"; draw(); $p("#screen-perfil").scrollTop = 0; });
      go("#pf-ant", () => { pagina = "muneca"; draw(); });
      go("#pf-cancel", () => { borrador = null; miDrag(v, p); });
      go("#pf-save", guardar);
    }
    const err = (t) => { const e = $p("#pf-error"); if (e) e.textContent = t || ""; };
    const nombreOk = () => { const r = PF.nombreDragValido(d.drag_name); return !r.ok ? r.why : PF.usuarioValido(PF.usuarioDe(d.drag_name)) ? "" : "El nombre necesita al menos 3 letras o números"; };

    // ---------- Página 1: el camerino ----------
    function camerino() {
      $p("#pf-pag").innerHTML = `<div class="cam marco-${escP(d.marco || "liso")}">
        <div class="cam-dcha-izq"><div class="cam-muneca"><canvas id="cam-cv" width="720" height="1040" role="img" aria-label="Tu drag con lo que lleva puesto"></canvas>
          <div class="cam-herr"><button id="cam-undo" aria-label="Deshacer" title="Deshacer">↩</button><button id="cam-azar" aria-label="Look al azar" title="Look al azar">🎲</button></div>
          <label class="cam-nombre"><span class="sr">Nombre de drag</span><input id="pf-nombre" maxlength="28" value="${escP(d.drag_name)}" placeholder="Su nombre de drag" autocomplete="off" spellcheck="false"><small id="pf-nombre-ok" role="status">Es también tu usuario: así te encuentran tus amigas</small></label>
        </div></div>
        <nav class="cam-cats" aria-label="Partes">${CATS.map(([k, ic, n]) => `<button data-cat="${k}" aria-label="${n}" aria-pressed="${cat === k}" class="${cat === k ? "on" : ""}"><i aria-hidden="true">${ic}</i><small>${n}</small></button>`).join("")}</nav>
        <div class="cam-lista" id="cam-lista"></div>
      </div>`;
      const cv = $p("#cam-cv");
      const pinta = () => { const m = window.DFTC_MUNECA; if (m) m.pinta(cv, d).catch(() => {}); $p("#cam-undo").disabled = !pasos.length; botones(); };
      const lista = (arriba) => {
        const L = $p("#cam-lista"), y = L.scrollTop, R = PF.ropaDe(d);
        const ficha = (o) => `<button class="cam-ficha ${o.on ? "on" : ""}" data-v="${escP(o.v)}" aria-pressed="${!!o.on}"><span class="cam-foto">${o.html || `<img src="${o.src}" alt="" loading="lazy">`}</span>${o.on ? `<em aria-hidden="true">✓</em>` : ""}<b>${escP(o.n)}</b></button>`;
        if (cat === "cara") {
          L.innerHTML = `<p class="cam-tit">Tono de piel</p><div class="pf-colores">${PF.PIELES.map((c, i) => `<button class="pf-color ${R.piel === i ? "on" : ""}" data-piel="${i}" style="--c:${c}" aria-label="Tono ${i + 1}" aria-pressed="${R.piel === i}"></button>`).join("")}</div><p class="cam-tit">Maquillaje</p><div class="cam-fichas">${PF.MODELOS.map((m) => ficha({ v: m.id, n: m.n, on: d.modelo === m.id, src: `./images/muneca/cara/${m.id}.webp` })).join("")}</div>`;
          L.querySelectorAll("[data-piel]").forEach((b) => (b.onclick = () => { cambia(() => (d.ropa.piel = b.dataset.piel)); lista(); pinta(); }));
          L.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { cambia(() => { const a = PF.ropaDe(d); d.modelo = +b.dataset.v; d.ropa.look = a.look; d.ropa.peluca = a.peluca; }); lista(); pinta(); }));
        } else if (cat === "fondo") {
          L.innerHTML = `<p class="cam-tit">Color de tu perfil</p><div class="pf-colores">${PF.COLORES.map((c) => `<button class="pf-color ${d.color === c ? "on" : ""}" data-color="${c}" style="--c:${c}" aria-label="Color ${c}" aria-pressed="${d.color === c}"></button>`).join("")}</div><p class="cam-tit">Marco</p><div class="cam-marcos">${PF.MARCOS.map((m) => `<button class="chip ${d.marco === m.id ? "on" : ""}" data-marco="${m.id}" aria-pressed="${d.marco === m.id}">${escP(m.n)}</button>`).join("")}</div>`;
          L.querySelectorAll("[data-color]").forEach((b) => (b.onclick = () => { cambia(() => (d.color = b.dataset.color)); fondo(); lista(); pinta(); }));
          L.querySelectorAll("[data-marco]").forEach((b) => (b.onclick = () => { cambia(() => (d.marco = b.dataset.marco)); fondo(); lista(); pinta(); }));
        } else {
          const T = tuyas(cat), opc = cat === "zapatos" || cat === "acc";
          L.innerHTML = `<div class="cam-fichas">${opc ? ficha({ v: "", n: "Nada", on: !R[cat], html: `<i aria-hidden="true">🚫</i>` }) : ""}${T.map((i) => ficha({ v: i.id, n: i.n, on: R[cat] === i.id, src: DFTC.prendaImg(i.id) })).join("")}</div><p class="cam-nota">${T.length > (opc ? 0 : 6) ? "Es tu armario del modo historia: lo que compres allí aparece aquí." : "Aún tienes poca cosa: compra en la tienda del modo historia y aparecerá aquí."}</p>`;
          L.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { cambia(() => { if (b.dataset.v) d.ropa[cat] = b.dataset.v; else delete d.ropa[cat]; }); lista(); pinta(); }));
        }
        if (arriba) { L.scrollTop = 0; const on = cat !== "cara" && L.querySelector(".cam-ficha.on"); if (on) L.scrollTop = Math.max(0, on.offsetTop - 60); } else L.scrollTop = y;
      };
      const fondo = () => { const c = v.querySelector(".cam"); c.className = `cam marco-${d.marco || "liso"}`; c.style.setProperty("--pc", d.color); };
      v.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => { cat = b.dataset.cat; v.querySelectorAll("[data-cat]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); lista(true); }));
      $p("#cam-undo").onclick = () => { const a = pasos.pop(); if (!a) return; [d.modelo, d.ropa, d.color, d.marco] = JSON.parse(a); fondo(); lista(); pinta(); };
      $p("#cam-azar").onclick = () => { cambia(() => ["look", "peluca", "zapatos", "acc"].forEach((k) => { const T = tuyas(k); if (T.length) d.ropa[k] = T[Math.floor(Math.random() * T.length)].id; })); lista(true); pinta(); };
      let t = 0;
      const chk = () => {
        const el = $p("#pf-nombre-ok"), n = d.drag_name, mal = nombreOk();
        clearTimeout(t); err("");
        if (mal) { el.textContent = n ? mal : "Es también tu usuario: así te encuentran tus amigas"; el.className = n ? "pf-mal" : ""; return; }
        el.textContent = "Comprobando..."; el.className = "";
        t = setTimeout(async () => {
          const u = PF.usuarioDe(n), net = NET();
          const [a, b] = await Promise.all([net.libre("drag_key", n.trim().replace(/\s+/g, " ").toLowerCase()), net.libre("username", u)]);
          if (!el.isConnected || d.drag_name !== n) return;
          el.textContent = a && b ? "✓ Nombre libre" : "Ese nombre ya lo tiene otra jugadora"; el.className = a && b ? "pf-bien" : "pf-mal";
        }, 400);
      };
      $p("#pf-nombre").addEventListener("input", (e) => { d.drag_name = e.target.value; chk(); botones(); });
      fondo(); lista(true); pinta();
    }

    // ---------- Página 2: habilidades y ficha ----------
    function estadisticas() {
      const suelo = nueva ? {} : base.habilidades;
      const reparte = nueva || ATTRS.reduce((t, k) => t + base.habilidades[k], 0) < PF.PUNTOS_INICIO;
      const minDe = (k) => Math.max(PF.MIN_INICIO, suelo[k] || 0);
      const pub = nueva ? {} : publico(); // lo de ahora mismo, no lo último que se subió
      const habs = () => {
        const q = quedan();
        $p("#pf-habs").innerHTML = `<p class="pf-label">Habilidades ${reparte ? `<small>· de ${PF.MIN_INICIO} a ${PF.MAX_INICIO} cada una. Luego suben jugando.</small> <b class="pf-quedan ${q ? "" : "cero"}" role="status">${q ? `Te ${q === 1 ? "queda 1 punto" : `quedan ${q} puntos`}` : "✓ Todo repartido"}</b>` : `<small>· suben jugando: +1 en las del reto si ganas o quedas arriba, +1 en lipsync por cada lip sync ganado (tope ${PF.TOPE})</small>`}</p>
        <div class="pf-habs">${ATTRS.map((k) => { const h = d.habilidades[k], N = Math.max(PF.MAX_INICIO, h); return `<div class="pf-hab ${reparte ? "edit" : ""}"><span>${escP(ATTR_N[k])}</span>${reparte ? `<div class="pf-cont"><button class="pf-mas" data-k="${k}" data-d="-1" aria-label="Menos ${escP(ATTR_N[k])}" ${h <= minDe(k) ? "disabled" : ""}>−</button><b>${h}</b><button class="pf-mas" data-k="${k}" data-d="1" aria-label="Más ${escP(ATTR_N[k])}" ${!q || h >= PF.MAX_INICIO ? "disabled" : ""}>+</button></div><i class="pf-pasos" style="--n:${N}">${Array.from({ length: N }, (_, j) => `<u class="${j < h ? "on" : ""}"></u>`).join("")}</i>` : `<i style="--v:${h / PF.TOPE}"></i><b>${h}</b>`}</div>`; }).join("")}</div>`;
        v.querySelectorAll(".pf-mas").forEach((x) => (x.onclick = () => {
          const k = x.dataset.k, n = d.habilidades[k] + +x.dataset.d;
          if (n < minDe(k) || n > PF.MAX_INICIO || (+x.dataset.d > 0 && !quedan())) return;
          d.habilidades[k] = n;
          habs(); botones(); err("");
          // El foco sigue en el mismo botón (se ha repintado); si ya no se puede pulsar, pasa al otro
          const b = v.querySelector(`.pf-mas[data-k="${k}"][data-d="${x.dataset.d}"]`);
          (b.disabled ? v.querySelector(`.pf-mas[data-k="${k}"]:not(:disabled)`) : b)?.focus({ preventScroll: true });
        }));
      };
      $p("#pf-pag").innerHTML = `<div class="pf-card">
        ${nueva ? "" : `<div class="pf-top"><img class="pf-retrato" ${fotoDe(d)} alt=""><div><h3>${escP(d.drag_name)}</h3><div class="pf-stats"><span><b>${pub.coronas || 0}</b> coronas</span><span><b>${pub.victorias || 0}</b> retos ganados</span><span><b>${pub.temporadas || 0}</b> temporadas</span></div></div></div>`}
        <div id="pf-habs"></div>
        <p class="pf-label">Su ficha</p>
        <div class="pf-grid2">
          <label class="pf-wide">Frase de entrada al taller<input id="pf-frase" maxlength="90" value="${escP(d.frase)}" placeholder="Alguien ha pedido una travesti a domicilio"></label>
          <label>Estilo<select id="pf-estilo">${PF.ESTILOS.map((e) => `<option ${d.estilo === e ? "selected" : ""}>${escP(e)}</option>`).join("")}</select></label>
          <label>Ciudad<input id="pf-ciudad" maxlength="40" value="${escP(d.ciudad)}" placeholder="Granada"></label>
        </div>
        ${listasDe(pub, p || d)}
        <p class="muted pf-nota">Juega con ella en «All Stars a tu gusto» y en las salas personalizadas del multijugador. Tus amigas pueden meterla de rival en sus temporadas.</p>
      </div>`;
      habs(); hidrata(v); enlazaTracks(v, pub, p || d);
      [["#pf-frase", "frase"], ["#pf-estilo", "estilo"], ["#pf-ciudad", "ciudad"]].forEach(([s, k]) => $p(s).addEventListener("input", (e) => { d[k] = e.target.value; botones(); }));
    }

    async function guardar() {
      const mal = nombreOk();
      if (mal) { if (pagina !== "muneca") { pagina = "muneca"; draw(); } return err(mal); }
      if (nueva) {
        const r = PF.repartoValido(d.habilidades);
        if (!r.ok) return err(r.why);
        if (quedan()) return err(`Te ${quedan() === 1 ? "falta 1 punto" : `faltan ${quedan()} puntos`} de habilidades por repartir`);
      }
      const btn = $p("#pf-save");
      btn.disabled = true;
      const nombre = d.drag_name.trim().replace(/\s+/g, " ");
      // El usuario es el nombre; si no se ha tocado el nombre, se queda el que ya tenía
      const username = p && p.drag_name === nombre ? p.username : PF.usuarioDe(nombre);
      const res = await NET().guardar({ ...soloCampos(d), username, drag_name: nombre, frase: d.frase.trim(), ciudad: d.ciudad.trim(), publico: publico() });
      if (!res.ok) { btn.disabled = false; return err(res.error); }
      if (p && p.username !== username) renombra(p.username, username);
      borrador = null;
      registrarDrag(res.perfil, true);
      Toast.show(nueva ? `✨ ¡Bienvenida, ${res.perfil.drag_name}!` : "💾 Guardado", nueva ? "Ya puedes jugar con ella en las temporadas personalizadas" : "Tu perfil está al día");
      Achievements.revisa();
      if (nueva) { if (typeof Confetti !== "undefined") Confetti.burst(1800); pagina = "muneca"; }
      tab = "drag";
      render();
    }
    draw();
  }
  // Al cambiar de nombre cambia su id: se actualiza en lo guardado (partida a medias, reparto, coronas...) para no perderlo
  function renombra(antes, ahora) {
    const a = `"${PF.idDrag(antes)}"`, b = `"${PF.idDrag(ahora)}"`;
    Object.keys(localStorage).filter((k) => /^dftc-/.test(k) && k !== "dftc-perfil").forEach((k) => {
      const t = localStorage.getItem(k) || "";
      if (t.includes(a)) try { store.set(k, JSON.parse(t.split(a).join(b))); } catch (e) { /* no es JSON */ }
    });
    const i = QUEENS.findIndex((q) => q.id === PF.idDrag(antes));
    if (i >= 0) QUEENS.splice(i, 1);
  }
  /** Sus ganadoras (como en Reinas reinantes, en pequeño) y sus mejores partidas (como en el Hall of Fame; se abren). */
  function listasDe(pub, p) {
    // Los perfiles guardados antes traían solo los nombres
    const ORD = allSeasons().map((x) => x.id), peso = (g) => (g.s === "esaw" ? -200 : /^es(as|br|pj|custom)/.test(g.s) ? -100 : 0) + ORD.indexOf(g.s);
    const G = (pub.ganadoras || []).filter((g) => g && g.s && g.q).sort((a, b) => peso(a) - peso(b));
    const M = (pub.mejores || []).filter((g) => g && g.s && g.q);
    const nombre = (id) => (PF.esDrag(id) ? (reinaDe(id) || {}).name || p.drag_name : reinaN(id));
    const pic = (id, sid, duo) => {
      if (PF.esDrag(id)) return `<img class="reign-full ${duo}" ${fotoDe(p, true)} alt="">`;
      const l = lookDe(id, sid);
      return l && l.sprite ? `<img class="reign-full ${duo}" src="${escP(l.sprite)}" alt="" loading="lazy">` : `<span class="reign-empty" aria-hidden="true">👑</span>`;
    };
    const cara = (id, sid) => (PF.esDrag(id) ? `<img class="pf-mini" ${fotoDe(p)} alt="">` : `<img class="pf-mini" src="${escP((lookDe(id, sid) || {}).portrait || "")}" alt="" loading="lazy">`);
    return `${G.length ? `<p class="pf-label">👑 Sus ganadoras</p><div class="pf-reinas">${G.map((g) => { const T = seasonById(g.s); return `<div class="reign mine ${g.s === "esaw" ? "aw" : ""} ${g.d ? "duo" : ""}">
          <span class="tag-mini reign-code" style="background:${escP((T && T.franchise && T.franchise.color) || "#d10a6e")}">${escP(codigoT(g.s))}</span>
          <div class="reign-stage">${pic(g.q, g.s, g.d ? "duo" : "")}${g.d ? pic(g.d, g.s, "duo") : ""}</div>
          <strong>${escP(nombre(g.q))}${g.d ? ` &amp; ${escP(nombre(g.d))}` : ""}</strong><small class="reign-season">${escP(temporadaN(g.s))}</small></div>`; }).join("")}</div>` : ""}
      ${M.length ? `<p class="pf-label">📈 Mejores track records <small>· pulsa una para ver la partida</small></p><div class="pf-tr">${M.map((g, i) => `<button class="pf-tr-f" data-tr="${i}" ${g.t ? "" : "disabled"}>
          <span class="pf-tr-n">${["🥇", "🥈", "🥉"][i] || i + 1}</span>${cara(g.q, g.s)}<span class="pf-tr-q"><b>${escP(nombre(g.q))}</b><small>${escP(temporadaN(g.s))} · ${g.won ? "👑 Ganadora" : g.p ? `Puesto ${escP(g.p)}` : ""}</small></span>
          <span class="pf-tr-p"><b>${DFTC.ppeTxt(+g.ppe)}</b> PPE<small>${+g.w || 0} ${+g.w === 1 ? "win" : "wins"}${g.f ? ` · ${escP(fecha(g.f))}` : ""}</small></span><span class="pf-tr-i" aria-hidden="true">${g.t ? "📊" : ""}</span></button>`).join("")}</div>` : ""}`;
  }
  function enlazaTracks(el, pub, p) {
    const M = (pub.mejores || []).filter((g) => g && g.s && g.q);
    el.querySelectorAll("[data-tr]").forEach((b) => (b.onclick = () => abreTrack(M[+b.dataset.tr], p, b)));
  }
  /** El track record completo de una partida, con la tabla de siempre. (Puede venir de otra jugadora: todo va escapado.) */
  function abreTrack(g, p, vuelve) {
    const t = g.t, n = Math.max(t.e.length, ...t.r.map((r) => PF.celdasTrack(r).length)), mia = reinaN(g.q);
    const m = document.createElement("div");
    m.className = "track-modal";
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Track record");
    m.innerHTML = `<div class="story-card track-card"><p class="eyebrow">${escP(temporadaN(g.s))} · ${escP(p.drag_name)}${PF.esDrag(g.q) ? "" : ` con ${escP(mia)}`}</p><h3>Track record</h3>
      <div class="track-wrap"><table class="track"><thead><tr><th>#</th><th>Reina</th>${Array.from({ length: n }, (_, i) => `<th>Ep. ${i + 1}<small>${escP(t.e[i] || "")}</small></th>`).join("")}<th>PPE</th></tr></thead>
      <tbody>${t.r.map((r, i) => {
        const me = r.k === "me", id = me ? g.q : r.k, l = PF.esDrag(id) ? null : lookDe(id, g.s), c = PF.celdasTrack(r).map((x, k) => DFTC.casilla(x, t.e[k])), grp = /^#[0-9a-f]{3,8}$/i.test(r.g || "") ? r.g : "";
        const foto = me && PF.esDrag(id) ? fotoDe(p) : `src="${escP((l && l.portrait) || (reinaDe(id) || {}).portrait || "")}"`;
        return `<tr class="${me ? "me" : ""} ${r.o ? "out" : ""}" style="--i:${i}"><td class="rk">${escP(r.p)}</td><td class="qn${grp ? " grp" : ""}"${grp ? ` style="--grp:${grp}"` : ""}><img class="pf-mini" ${foto} alt="" onerror="this.style.visibility='hidden'"><span>${escP(r.n)}${me ? ` <b>(${p.user_id === NET()?.yo ? "tú" : "ella"})</b>` : ""}</span></td>${Array.from({ length: n }, (_, k) => `<td class="${c[k] ? c[k].c : "t-none"}">${escP(c[k] ? c[k].t : "")}</td>`).join("")}<td class="ppe">${escP(DFTC.ppeTxt(r.v))}</td></tr>`;
      }).join("")}</tbody></table></div><button class="btn btn-primary" id="tm-close">Cerrar</button></div>`;
    document.body.append(m);
    hidrata(m);
    const esc = (e) => { if (e.key === "Escape") cierra(); };
    const cierra = () => { m.remove(); removeEventListener("keydown", esc); vuelve && vuelve.focus({ preventScroll: true }); };
    addEventListener("keydown", esc);
    m.querySelector("#tm-close").onclick = cierra;
    m.onclick = (e) => { if (e.target === m) cierra(); };
    m.querySelector("#tm-close").focus({ preventScroll: true });
  }
  async function vistaPerfil(v, p) {
    const net = NET();
    const pub = p.publico || {};
    let rel = null, amistad = null, bloqueada = false;
    {
      const [am, bl] = await Promise.all([net.amistades(), net.bloqueos()]);
      amistad = am.find((a) => a.from_id === p.user_id || a.to_id === p.user_id) || null;
      bloqueada = bl.some((x) => x.blocked === p.user_id);
      rel = bloqueada ? "bloqueada" : !amistad ? "nada" : amistad.status === "aceptada" ? "amiga" : amistad.from_id === net.yo ? "enviada" : "recibida";
    }
    const mio = await net.miPerfil();
    const habs = ATTRS.map((k) => `<div class="pf-hab"><span>${escP(ATTR_N[k])}</span><i style="--v:${(p.habilidades[k] || 0) / PF.TOPE}"></i><b>${p.habilidades[k] || 0}</b>${mio && rel === "amiga" ? `<em class="${(mio.habilidades[k] || 0) >= (p.habilidades[k] || 0) ? "pf-bien" : "pf-mal"}" title="La tuya">${mio.habilidades[k] || 0}</em>` : ""}</div>`).join("");
    const ropa = SLOTS.filter((k) => p.ropa && p.ropa[k]).map((k) => { const it = prenda(p.ropa[k]); return it ? `<div class="pf-ficha"><img src="${DFTC.prendaImg(it.id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><small>${SLOT_N[k]}</small>${escP(it.n)}</span></div>` : ""; }).join("");
    const acciones = rel === "bloqueada" ? `<button class="btn btn-ghost" id="pf-unblock">Desbloquear</button>`
      : rel === "amiga" ? `<button class="btn btn-primary" id="pf-chat">💬 Escribir</button><button class="btn btn-ghost" id="pf-invite">🎟️ Invitar a mi sala</button><button class="btn btn-ghost" id="pf-quitar">Quitar amiga</button>`
      : rel === "enviada" ? `<button class="btn btn-ghost" disabled>⏳ Solicitud enviada</button><button class="btn btn-ghost" id="pf-quitar">Cancelar</button>`
      : rel === "recibida" ? `<button class="btn btn-primary" id="pf-aceptar">✅ Aceptar solicitud</button><button class="btn btn-ghost" id="pf-quitar">Rechazar</button>`
      : `<button class="btn btn-primary" id="pf-solicitar">➕ Mandar solicitud</button>`;
    v.innerHTML = `<div class="pf-card pf-perfil marco-${escP(p.marco || "liso")}" style="--pc:${escP(p.color || "#e0458f")}">
      <button class="btn btn-ghost small-btn" id="pf-back">← Volver</button>
      <div class="pf-top">
        <canvas class="pf-cuerpo" id="pf-cuerpo" width="480" height="720" role="img" aria-label="${escP(p.drag_name)}, vestida"></canvas>
        <div>
          ${p.ciudad ? `<p class="eyebrow">📍 ${escP(p.ciudad)}</p>` : ""}
          <h3>${escP(p.drag_name)}</h3>
          ${p.frase ? `<p class="pf-frase">«${escP(p.frase)}»</p>` : ""}
          <p><span class="pf-chip">✨ ${escP(p.estilo || "Drag")}</span></p>
          <div class="pf-stats"><span><b>${pub.coronas || 0}</b> coronas</span><span><b>${pub.victorias || 0}</b> retos ganados</span><span><b>${pub.temporadas || 0}</b> temporadas</span></div>
          <div class="pf-actions pf-acc">${acciones}</div>
        </div>
      </div>
      <p class="pf-label">Habilidades${mio && rel === "amiga" ? " <small>· a la derecha, las tuyas</small>" : ""}</p>
      <div class="pf-habs">${habs}</div>
      ${ropa ? `<p class="pf-label">Lo que lleva</p><div class="pf-fichas">${ropa}</div>` : ""}
      ${listasDe(pub, p)}
      ${mio && rel === "amiga" ? `<p class="pf-label">⚖️ Comparadas</p><div class="pf-compara"><span>Tú: <b>${(mio.publico || {}).coronas || 0}</b> coronas · <b>${(mio.publico || {}).victorias || 0}</b> retos</span><span>${escP(p.drag_name)}: <b>${pub.coronas || 0}</b> coronas · <b>${pub.victorias || 0}</b> retos</span></div>` : ""}
      ${rel !== "bloqueada" ? `<div class="pf-peligro"><button class="btn btn-ghost small-btn" id="pf-block">🚫 Bloquear</button><button class="btn btn-ghost small-btn" id="pf-report">🚩 Denunciar</button></div>` : ""}
    </div>`;
    window.DFTC_MUNECA?.pinta($p("#pf-cuerpo"), p, {}).catch(() => {});
    hidrata(v); enlazaTracks(v, pub, p);
    const go = (sel, fn) => { const el = $p(sel); if (el) el.onclick = fn; };
    go("#pf-back", () => render());
    go("#pf-solicitar", async () => { const r = await net.solicitar(p.user_id); Toast.show(r.ok ? "📨 Solicitud enviada" : "No se ha podido", r.ok ? `Cuando ${p.drag_name} acepte, seréis amigas` : r.error); vistaPerfil(v, p); });
    go("#pf-aceptar", async () => { await net.aceptar(amistad); Toast.show("👯 ¡Ahora sois amigas!", p.drag_name); vistaPerfil(v, p); });
    go("#pf-quitar", async () => { if (await askP(rel === "amiga" ? `¿Quitar a ${p.drag_name} de tus amigas?` : "¿Seguro?")) { await net.quitar(amistad); vistaPerfil(v, p); } });
    go("#pf-chat", () => chatView(v, p));
    go("#pf-invite", () => invitar(p));
    go("#pf-block", async () => { if (await askP(`¿Bloquear a ${p.drag_name}? Dejaréis de ser amigas y no podrá escribirte ni mandarte solicitudes.`)) { await net.bloquear(p.user_id); Toast.show("🚫 Bloqueada", p.drag_name); vistaPerfil(v, p); } });
    go("#pf-unblock", async () => { await net.desbloquear(p.user_id); vistaPerfil(v, p); });
    go("#pf-report", () => denunciar(p));
  }
  const askP = (t) => (typeof window.DFTC_ASK === "function" ? window.DFTC_ASK(t, { title: "¿Seguro?", ok: "Sí", cancel: "No", icon: "💬" }) : Promise.resolve(confirm(t)));
  async function denunciar(p, msgId) {
    const motivo = prompt(`¿Por qué denuncias a ${p.drag_name}? (lo leerá la administradora)`);
    if (!motivo || !motivo.trim()) return;
    const ok = await NET().denunciar(p.user_id, motivo.trim(), msgId);
    Toast.show(ok ? "🚩 Denuncia enviada" : "No se ha podido enviar", ok ? "Gracias: la revisaremos" : "Inténtalo más tarde");
  }
  async function invitar(p) {
    const code = window.DFTC_MP && window.DFTC_MP.code && window.DFTC_MP.code();
    if (!code) return Toast.show("🎟️ Primero crea una sala", "Entra en Multijugador y crea la sala: allí tienes el botón «Invitar amigas»");
    const ok = await NET().avisar(p.user_id, "invitacion", { code });
    Toast.show(ok ? "🎟️ Invitación enviada" : "No se ha podido", ok ? `${p.drag_name} verá la sala ${code} en sus avisos` : "");
  }

  const puedeInvitar = () => { const n = NET(); return !!(n && n.disponible && n.local()); };
  /** Desde la sala de espera del multijugador: elegir a qué amigas mandar la invitación. */
  async function invitarSala(code) {
    const net = NET();
    const m = document.createElement("div");
    m.className = "cc-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-label", "Invitar amigas");
    m.innerHTML = `<div class="cc-box"><h3>👯 Invitar amigas</h3><p class="muted">Cargando...</p></div>`;
    document.body.append(m);
    const am = await net.amigas().catch(() => []);
    m.innerHTML = `<div class="cc-box"><h3>👯 Invitar amigas</h3><div class="pf-rows">${am.length ? am.map((p) => filaPerfil(p, `<em class="pf-chip">Invitar</em>`)).join("") : `<p class="muted">Aún no tienes amigas. Búscalas en Social, desde el menú.</p>`}</div><div class="cc-bar"><button class="btn btn-ghost" id="inv-x">Cerrar</button></div></div>`;
    hidrata(m);
    m.querySelector("#inv-x").onclick = () => m.remove();
    m.querySelectorAll("[data-uid]").forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      const ok = await net.avisar(b.dataset.uid, "invitacion", { code });
      b.querySelector(".pf-chip").textContent = ok ? "Enviada ✓" : "No se ha podido";
      if (!ok) b.disabled = false;
    }));
  }

  // ------------------------------ Chat ------------------------------
  async function chatView(v, p) {
    const net = NET();
    v.innerHTML = `<div class="pf-card pf-chat"><button class="btn btn-ghost small-btn" id="pf-back">← ${escP(p.drag_name)}</button>
      <div class="pf-msgs" id="pf-msgs" aria-live="polite"></div>
      <form class="pf-send" id="pf-send"><input id="pf-msg" maxlength="500" autocomplete="off" placeholder="Escribe a ${escP(p.drag_name)}..."><button class="btn btn-primary">Enviar</button></form></div>`;
    const pinta = async () => {
      const ms = await net.chat(p.user_id);
      const box = $p("#pf-msgs");
      if (!box) return clearInterval(chatTimer);
      const abajo = box.scrollTop + box.clientHeight >= box.scrollHeight - 20;
      box.innerHTML = ms.length ? ms.map((m) => `<div class="pf-msg ${m.from_id === net.yo ? "mio" : ""}"><p>${escP(m.text)}</p><small>${fecha(m.created_at)}${m.from_id !== net.yo ? ` · <button class="pf-rep" data-id="${m.id}">denunciar</button>` : ""}</small></div>`).join("") : `<p class="muted">Aún no os habéis escrito. ¡Rompe el hielo!</p>`;
      box.querySelectorAll(".pf-rep").forEach((x) => (x.onclick = () => denunciar(p, +x.dataset.id)));
      if (abajo) box.scrollTop = box.scrollHeight;
    };
    $p("#pf-back").onclick = () => { clearInterval(chatTimer); vistaPerfil(v, p); };
    $p("#pf-send").onsubmit = async (e) => {
      e.preventDefault();
      const i = $p("#pf-msg"), t = i.value.trim();
      if (!t) return;
      i.value = "";
      const r = await net.escribir(p.user_id, t);
      if (!r.ok) Toast.show("No se ha enviado", r.error || "");
      pinta();
    };
    await pinta();
    const box = $p("#pf-msgs");
    if (box) box.scrollTop = box.scrollHeight;
    clearInterval(chatTimer);
    chatTimer = setInterval(pinta, 6000);
  }

  // ------------------------------ Amigas, búsqueda y avisos ------------------------------
  const filaPerfil = (p, extra = "") => `<button class="pf-row" data-uid="${p.user_id}"><img ${fotoDe(p)} alt=""><span><b>${escP(p.drag_name)}</b><small>${escP([p.estilo, p.ciudad].filter(Boolean).join(" · "))}</small></span>${extra}</button>`;
  async function amigasView(v) {
    const net = NET();
    const [amigas, am, sin] = await Promise.all([net.amigas(), net.amistades(), net.sinLeer()]);
    const recibidas = am.filter((a) => a.status === "pendiente" && a.to_id === net.yo);
    const perfilesRec = (await Promise.all(recibidas.map((a) => net.perfil(a.from_id)))).filter(Boolean);
    v.innerHTML = `<div class="pf-card">
      ${perfilesRec.length ? `<p class="pf-label">📨 Solicitudes</p><div class="pf-rows">${perfilesRec.map((p) => filaPerfil(p, `<em class="pf-chip">Quiere ser tu amiga</em>`)).join("")}</div>` : ""}
      <p class="pf-label">👯 Tus amigas</p>
      ${amigas.length ? `<div class="pf-rows">${amigas.map((p) => filaPerfil(p, sin[p.user_id] ? `<b class="pf-badge">${sin[p.user_id]} 💬</b>` : "")).join("")}</div>` : `<p class="muted">Aún no tienes amigas. Búscalas por su nombre en «Buscar».</p>`}
    </div>`;
    cuentaAmigas(amigas.length);
    hidrata(v);
    v.querySelectorAll("[data-uid]").forEach((x) => (x.onclick = async () => { const p = await net.perfil(x.dataset.uid); if (p) vistaPerfil(v, p); }));
  }
  function buscarView(v) {
    const net = NET();
    v.innerHTML = `<div class="pf-card"><p class="pf-label">🔎 Busca por su nombre de drag</p><input id="pf-q" maxlength="20" placeholder="Escribe un nombre, p. ej. Paca Garla" autocomplete="off"><div class="pf-rows" id="pf-res"></div></div>`;
    let t = 0;
    const q = $p("#pf-q");
    q.focus();
    q.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(async () => {
        const res = await net.buscar(q.value);
        const box = $p("#pf-res");
        if (!box) return;
        box.innerHTML = q.value.length < 2 ? "" : res.length ? res.map((p) => filaPerfil(p)).join("") : `<p class="muted">Nadie con ese nombre.</p>`;
        hidrata(box);
        box.querySelectorAll("[data-uid]").forEach((x) => (x.onclick = () => { const p = res.find((r) => r.user_id === x.dataset.uid); if (p) vistaPerfil(v, p); }));
      }, 300);
    });
  }
  async function avisosView(v) {
    const net = NET();
    const [av, am] = await Promise.all([net.avisos(), net.amistades()]);
    const quien = {};
    await Promise.all([...new Set(av.map((a) => a.from_id).filter(Boolean))].map(async (id) => (quien[id] = await net.perfil(id))));
    const nm = (a) => escP((quien[a.from_id] || {}).drag_name || "Alguien");
    const txt = (a) => {
      const d = a.data || {};
      if (a.kind === "solicitud") return `<b>${nm(a)}</b> quiere ser tu amiga.`;
      if (a.kind === "aceptada") return `<b>${nm(a)}</b> ha aceptado tu solicitud. ¡Ya sois amigas!`;
      if (a.kind === "invitacion") return `<b>${nm(a)}</b> te invita a su sala del multijugador: <b class="mp-code">${escP(d.code || "")}</b>.`;
      if (a.kind === "rival") return `<b>${nm(a)}</b> te ha metido en su temporada${d.temporada ? ` (${escP(d.temporada)})` : ""} y has quedado <b>${escP(d.puesto || "—")}</b>${d.wins ? ` con ${d.wins} ${d.wins === 1 ? "reto ganado" : "retos ganados"}` : ""}.${a.reward && !a.claimed ? ` Premio: <b>${a.reward} rudollars</b> (cobras uno al día).` : a.claimed ? (a.reward ? ` Cobrado: ${a.reward} rudollars.` : " Hoy ya habías cobrado un premio.") : ""}`;
      return "Aviso";
    };
    v.innerHTML = `<div class="pf-card"><p class="pf-label">🔔 Avisos</p>${av.length ? `<div class="pf-avisos">${av.map((a) => `<div class="pf-aviso ${a.read ? "" : "nuevo"}" data-id="${a.id}"><p>${txt(a)}</p><small>${fecha(a.created_at)}</small><div class="pf-actions">${a.kind === "solicitud" && am.some((x) => x.status === "pendiente" && x.from_id === a.from_id && x.to_id === net.yo) ? `<button class="btn btn-primary small-btn" data-acc="${a.from_id}">Aceptar</button>` : ""}${a.kind === "invitacion" && (a.data || {}).code ? `<button class="btn btn-primary small-btn" data-join="${escP(a.data.code)}">Entrar</button>` : ""}${a.kind === "rival" && a.reward && !a.claimed ? `<button class="btn btn-primary small-btn" data-cobrar="${a.id}">💵 Cobrar</button>` : ""}${a.from_id && quien[a.from_id] ? `<button class="btn btn-ghost small-btn" data-ver="${a.from_id}">Ver perfil</button>` : ""}<button class="btn btn-ghost small-btn" data-del="${a.id}" aria-label="Borrar aviso">🗑️</button></div></div>`).join("")}</div>` : `<p class="muted">No tienes avisos.</p>`}</div>`;
    net.leidos(av.filter((a) => !a.read && a.kind !== "rival").map((a) => a.id));
    v.querySelectorAll("[data-acc]").forEach((x) => (x.onclick = async () => { const a = am.find((y) => y.from_id === x.dataset.acc && y.to_id === net.yo); if (a) { await net.aceptar(a); Toast.show("👯 ¡Ahora sois amigas!", ""); } avisosView(v); }));
    v.querySelectorAll("[data-join]").forEach((x) => (x.onclick = () => { if (window.DFTC_MP && window.DFTC_MP.join) window.DFTC_MP.join(x.dataset.join); }));
    v.querySelectorAll("[data-ver]").forEach((x) => (x.onclick = () => vistaPerfil(v, quien[x.dataset.ver], false)));
    v.querySelectorAll("[data-del]").forEach((x) => (x.onclick = async () => { await net.borrarAviso(+x.dataset.del); avisosView(v); }));
    v.querySelectorAll("[data-cobrar]").forEach((x) => (x.onclick = async () => {
      x.disabled = true;
      const n = await net.cobrar(+x.dataset.cobrar);
      if (n > 0) { store.set("dftc-premios-rival", (store.get("dftc-premios-rival", 0) || 0) + 1); Achievements.revisa(); Rudollars.add(n); Toast.show(`💵 +${n} rudollars`, "Por tu papel en la temporada de una amiga"); }
      else Toast.show("Hoy ya has cobrado", "Por partidas ajenas se cobra un premio al día");
      avisosView(v);
    }));
  }

  // ------------------------------ Tu drag (y las de tus amigas) como reinas del juego ------------------------------
  /** Mete una drag en la lista de reinas (QUEENS) para poder jugarla o tenerla de rival. */
  function registrarDrag(p, mia) {
    if (!p || typeof QUEENS === "undefined") return null;
    const id = PF.idDrag(p.username);
    const img = PF.retratoModelo(p.modelo || 0, p.color || "#e0458f");
    const q = {
      id, name: p.drag_name, sprite: img, portrait: img, voice: null, quote: p.frase || "",
      stats: { speed: 3, rate: 3, power: 3, lives: 3 }, power: { id: "fan", name: "Abanico", desc: "Lanza abanicos." },
      habilidades: { ...p.habilidades }, drag: { uid: p.user_id, username: p.username, mia: !!mia, estilo: p.estilo, ciudad: p.ciudad, color: p.color, modelo: p.modelo, ropa: p.ropa || {} },
    };
    const i = QUEENS.findIndex((x) => x.id === id);
    if (i >= 0) { if (JSON.stringify(QUEENS[i].drag) === JSON.stringify(q.drag)) { q.portrait = QUEENS[i].portrait; q.sprite = QUEENS[i].sprite; } QUEENS[i] = q; } else QUEENS.push(q);
    // Su foto de reina es su muñeca (retrato y cuerpo entero); mientras se monta, el dibujo
    const M = window.DFTC_MUNECA;
    if (M && q.portrait === img) { M.imagen(p).then((u) => (q.portrait = u)).catch(() => {}); M.imagen(p, true).then((u) => (q.sprite = u)).catch(() => {}); }
    if (mia) store.set("dftc-mi-drag", id);
    return q;
  }
  /** Al cargar: tu drag y las de tus amigas (para elegirlas en «All Stars a tu gusto»). */
  async function cargar() {
    const net = NET();
    const loc = net && net.local();
    if (loc) registrarDrag(loc, true);
    if (!net) return;
    await window.DFTC_NET?.readyPromise;
    if (!net.disponible) return;
    const yo = await net.miPerfil(true);
    if (yo) {
      registrarDrag(yo, true);
      // Lo que enseñas a tus amigas, al día (si ha cambiado desde la última vez que se subió)
      const pub = publico(), claves = (x) => JSON.stringify([x && x.coronas, x && x.temporadas, x && x.victorias, ((x && x.ganadoras) || []).map((g) => [g.s, g.q]), ((x && x.mejores) || []).map((g) => [g.s, g.q, g.ppe, !!g.t])]);
      if (claves(pub) !== claves(yo.publico)) net.actualizar({ publico: pub }).catch(() => {});
    }
    const amigas = await net.amigas().catch(() => []);
    amigas.forEach((p) => registrarDrag(p, false));
    cuentaAmigas(amigas.length);
    pintaBadge();
  }
  // Para los logros: cuántas amigas has llegado a tener
  function cuentaAmigas(n) { if (n > (store.get("dftc-amigas-n", 0) || 0)) store.set("dftc-amigas-n", n); Achievements.revisa(); }
  async function pintaBadge() {
    const b = $p("#btn-social .cartas-badge");
    const net = NET();
    if (!b || !net || !net.disponible) return;
    const n = await net.pendientes().catch(() => 0);
    b.hidden = !n;
    b.textContent = n > 9 ? "9+" : String(n || "");
  }
  /** Tu drag ha jugado una semana: sube habilidades (solo jugando tú). Devuelve lo que ha subido. */
  async function crecerDrag(o) {
    const net = NET();
    const p = net && net.local();
    if (!p) return [];
    const r = PF.crecer(p.habilidades, o);
    if (!r.subidas.length) return [];
    p.habilidades = r.h;
    try { localStorage.setItem("dftc-perfil", JSON.stringify(p)); } catch (e) { /* sin espacio */ }
    registrarDrag(p, true);
    net.actualizar({ habilidades: r.h }).catch(() => {});
    return r.subidas;
  }
  /** Al acabar una temporada con drags de amigas de rival: a cada una, su aviso con su resultado y su premio. */
  function avisarRivales(season, out) {
    const net = NET();
    if (!net || !net.disponible) return;
    out.forEach((x) => {
      const q = QUEENS.find((y) => y.id === x.id);
      if (!q || !q.drag || q.drag.mia) return;
      net.avisar(q.drag.uid, "rival", { temporada: season, puesto: x.puesto, wins: x.wins, corona: x.corona }, PF.premioRival(x.labels || [])).catch(() => {});
    });
  }
  /** Actualiza lo que enseña tu perfil (al acabar una temporada). */
  function refrescarPublico() { const net = NET(); if (net && net.local()) net.actualizar({ publico: publico() }).catch(() => {}); }

  // ------------------------------ Enlaces ------------------------------
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("#btn-perfil")) open("drag");
    if (e.target.closest && e.target.closest("#btn-social")) open("amigas");
    if (e.target.closest && e.target.closest("#btn-perfil-back")) { clearInterval(chatTimer); UI.show("menu"); }
  });
  setTimeout(() => cargar().catch(() => {}), 0);
  setInterval(() => pintaBadge().catch(() => {}), 60000);
  const drags = () => QUEENS.filter((q) => q.drag);
  return { open, render, puedeInvitar, invitarSala, drags, registrarDrag, crecerDrag, avisarRivales, refrescarPublico, publico, cargar };
})();
