// ------------------------------ Cartas coleccionables ------------------------------
// Con las cartas se desbloquean las reinas (para jugar con ellas en la historia y en el multijugador) y se mejoran:
// cada nivel da un punto para la habilidad que quieras (y la carta «versión All Stars», uno más).
// Las reglas (rarezas, sobres, niveles) están en src/core/cartas.ts; aquí, lo que tienes y el centro de mejoras.
const Cartas = (() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const KEY = "dftc-cartas";
  const C = DFTC.cartas;
  const blank = () => ({ v: 1, cartas: {}, as: {}, puntos: {}, sinEpica: 0, sobres: [], gratisEn: 0, bienvenida: false, migrado: false, vistas: {} });
  const hoy = () => new Date().toLocaleDateString("sv"); // AAAA-MM-DD, en tu hora
  let D = null;
  const load = () => (D = { ...blank(), ...(store.get(KEY, null) || {}) });
  // Se guarda el objeto que se ha cambiado (data() vuelve a leer cada vez)
  const save = (d) => store.set(KEY, d || D);
  // Siempre lo último guardado (la nube puede haber traído cartas de otro dispositivo)
  const data = () => load();
  const reina = (id) => QUEENS.find((q) => q.id === id) || { id, name: id, portrait: "", sprite: "" };
  /** La foto de su All Stars (si hay look de esa temporada), para la carta versión All Stars. */
  const fotoAS = (id) => { const q = reina(id); const as = C.allStarsDe(id); for (const t of as.slice().reverse()) { const l = typeof lookOf === "function" ? lookOf(q, t) : null; if (l && l.portrait && l.portrait !== q.portrait) return l.portrait; } return q.portrait || ""; };

  // Temporadas abiertas en el modo historia (de ahí salen las cartas)
  const wins = () => store.get("dftc-story-wins", []) || [];
  const abiertasCon = (w) => [...DFTC.temporada.REGULARES(), ...DFTC.temporada.ALLSTARS()].filter((t) => DFTC.temporada.desbloqueo(t.id, w).ok).map((t) => t.id);
  const abiertas = () => abiertasCon(wins());

  // Lo de antes: las reinas con las que ya has ganado quedan desbloqueadas, y cada mejora comprada es un nivel
  function migrar() {
    const d = data();
    if (d.migrado) return;
    const crowns = store.get("dftc-story-crowns", {}) || {};
    Object.values(crowns).forEach((c) => [c && c.queen, c && c.duo].filter(Boolean).forEach((id) => (d.cartas[id] = Math.max(d.cartas[id] || 0, 1))));
    const mej = store.get("dftc-mejoras", {}) || {};
    Object.entries(mej).forEach(([id, ups]) => {
      const m = DFTC.migraAttrs ? DFTC.migraAttrs(ups || {}) : ups || {};
      const n = Object.values(m).reduce((t, v) => t + (Number(v) || 0), 0);
      if (!n) return;
      const r = C.rarezaDe(id);
      const lv = Math.min(C.NIVEL_MAX, 1 + n);
      d.cartas[id] = Math.max(d.cartas[id] || 0, C.cartasPara(r, lv));
      d.puntos[id] = { ...m };
    });
    d.migrado = true;
    save(d);
  }
  // Sobres que tocan sin jugar: el de bienvenida (una vez) y el gratis (cada 8 horas; cuenta desde que abres el anterior)
  const H = 3600e3;
  const gratisPend = (d) => d.sobres.some((x) => x.gratis);
  function pendientesDelDia() {
    const d = data();
    let n = 0;
    if (!d.bienvenida) { d.bienvenida = true; d.sobres.unshift({ tipo: "bienvenida" }); n++; }
    // Los de antes (del día, de minirreto, de reto, de temporada) pasan a los tipos nuevos
    d.sobres.forEach((x) => { if (!C.SOBRES[x.tipo]) { x.tipo = C.sobreDeAntes(x.tipo); n++; } });
    if (!gratisPend(d) && Date.now() >= (d.gratisEn || 0)) { d.sobres.push({ tipo: C.premio("gratis", Math.random), gratis: true }); n++; }
    if (n) save(d);
    return n;
  }
  /** Cuánto falta para el siguiente sobre gratis (0 si ya está listo). */
  function gratisFalta() {
    const d = data();
    if (gratisPend(d)) return 0;
    return Math.max(0, (d.gratisEn || 0) - Date.now());
  }
  const reloj = (ms) => { const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s2 = t % 60; return `${h}:${String(m).padStart(2, "0")}:${String(s2).padStart(2, "0")}`; };

  // (window.__todasLasCartas: solo pruebas automáticas)
  // La carta versión All Stars es otra carta (con su rareza por su puesto en el All Stars y su propio nivel);
  // con cualquiera de las dos, la reina está desbloqueada
  const copiasAS = (d, id) => { const v = d.as[id]; return v === true ? 1 : Number(v) || 0; };
  const tiene = (id) => !!window.__todasLasCartas || (data().cartas[id] || 0) > 0 || copiasAS(data(), id) > 0;
  const rareza = (id) => C.rarezaDe(id);
  const nivelDe = (id) => C.nivel(rareza(id), data().cartas[id] || 0);
  const nivelAS = (id) => C.nivel(C.rarezaAS(id), copiasAS(data(), id));
  const gastados = (id) => Object.values(data().puntos[id] || {}).reduce((t, v) => t + v, 0);
  const totales = (id) => C.puntos(nivelDe(id).nivel, nivelAS(id).nivel);
  const libres = (id) => Math.max(0, totales(id) - gastados(id));

  /** Un sobre ganado (se abre en el centro de mejoras). `temporada`: la que acabas de ganar (para asegurar una reina de la que se abre). */
  function dar(origen, o = {}) {
    const d = data();
    // Cada cosa da un tipo de sobre (con su azar, como los cofres)
    const tipo = C.premio(origen, Math.random);
    const s = { tipo };
    if (origen === "temporada" && o.ganada) {
      // Lo que se abre con esta victoria: una de sus reinas, asegurada, si aún no tienes ninguna
      const antes = new Set(abiertasCon(wins().filter((w) => w !== o.ganada)));
      const nuevas = abiertas().filter((id) => !antes.has(id));
      const asegura = nuevas.flatMap((id) => { const cast = C.repartoDe(id); return cast.some(tiene) ? [] : cast; });
      if (asegura.length) s.asegura = asegura;
    }
    d.sobres.push(s);
    save(d);
    const def = C.SOBRES[tipo];
    if (typeof Toast !== "undefined") Toast.show(`${def.icon} ¡${def.n}!`, "Ábrelo en el centro de mejoras 🃏");
    pintaAviso();
  }

  /** Abre el primer sobre pendiente: lo que sale y qué cambia en cada reina. */
  function abrir() {
    const d = data();
    const s = d.sobres.shift();
    if (!s) return null;
    if (!C.SOBRES[s.tipo]) s.tipo = C.sobreDeAntes(s.tipo);
    // El gratis: el siguiente, dentro de 8 horas
    if (s.gratis) d.gratisEn = Date.now() + C.GRATIS_H * H;
    const solo = s.tipo === "bienvenida" ? C.repartoDe("es1") : undefined;
    const res = C.abrirSobre(s.tipo, { abiertas: abiertas(), sinEpica: d.sinEpica, solo, asegura: s.asegura, rnd: Math.random });
    d.sinEpica = res.sinEpica;
    const out = res.cartas.map((c) => {
      // Normal o versión All Stars: cada una con su rareza y sus copias
      const r = C.rarezaCarta(c.id, c.as);
      const cuenta = () => (c.as ? copiasAS(d, c.id) : d.cartas[c.id] || 0);
      const antes = C.nivel(r, cuenta());
      const nueva = !antes.nivel;
      let rud = 0;
      // Al máximo, las copias se cambian por rudollars
      if (antes.max) rud = C.SOBRANTE[r];
      else if (c.as) d.as[c.id] = copiasAS(d, c.id) + 1;
      else d.cartas[c.id] = (d.cartas[c.id] || 0) + 1;
      const despues = C.nivel(r, cuenta());
      return { ...c, rareza: r, nueva, sube: despues.nivel > antes.nivel && !nueva ? despues.nivel : 0, rud };
    });
    const rudT = out.reduce((t, c) => t + c.rud, 0);
    save(d);
    if (rudT && typeof Rudollars !== "undefined") Rudollars.add(rudT);
    return { tipo: s.tipo, gratis: !!s.gratis, temporada: res.temporada, cartas: out, rud: rudT };
  }

  /** Gasta un punto en una habilidad (tope: +2 por habilidad). */
  function mejorar(id, k) {
    const d = data();
    if (!libres(id) || ((d.puntos[id] || {})[k] || 0) >= C.TOPE_HABILIDAD) return false;
    d.puntos[id] = { ...(d.puntos[id] || {}), [k]: ((d.puntos[id] || {})[k] || 0) + 1 };
    save(d);
    return true;
  }
  /** Devuelve los puntos de una reina para repartirlos de nuevo. */
  function reiniciar(id) {
    const d = data();
    delete d.puntos[id];
    save(d);
  }

  // ------------------------------ Centro de mejoras ------------------------------
  let filtroT = "all", filtroR = "all", abierta = null;
  const sid = (t) => t.id;
  const temporadas = () => DFTC.temporada.REGULARES();
  const nombreT = (id) => (TEMPORADAS_ES.find((t) => t.id === id) || {}).name || id;
  const corto = (id) => nombreT(id).replace(/^Temporada /, "T").replace(/^All Stars /, "AS");
  const pend = () => data().sobres.length;
  const tieneAlguna = () => Object.values(data().cartas).some((n) => n > 0);

  function pintaAviso() {
    const n = pend();
    document.querySelectorAll(".cartas-badge").forEach((b) => { b.textContent = n ? String(n) : ""; b.hidden = !n; });
  }

  function cartaHTML(id, i) {
    const q = reina(id), r = rareza(id), R = C.RAREZAS[r];
    const lv = nivelDe(id), has = tiene(id), asIds = C.allStarsDe(id), lvA = nivelAS(id), asOk = lvA.nivel > 0;
    const pr = !lv.nivel && has ? `<small>⭐ Tienes su versión All Stars</small>` : has && !lv.max ? `<span class="kc-bar"><i style="width:${Math.round((lv.llevo / lv.faltan) * 100)}%"></i></span><small>${lv.llevo}/${lv.faltan} para nivel ${lv.nivel + 1}</small>` : has ? `<small>Nivel máximo</small>` : `<small>🔒 Consigue su carta en un sobre</small>`;
    return `<button class="kc-card r-${r} ${has ? "" : "locked"}" data-id="${esc(id)}" style="--rc:${R.color};--i:${i % 24}" aria-label="${esc(q.name)}, ${R.n}${has ? `, nivel ${lv.nivel}` : ", bloqueada"}">
      <span class="kc-art" style="background-image:url('${esc(q.portrait || "")}')"></span>
      <span class="kc-rar">${R.icon} ${R.n}</span>
      ${lv.nivel ? `<span class="kc-lv">Nv ${lv.nivel}</span>` : ""}
      ${asIds.length ? `<span class="kc-as ${asOk ? "on" : ""}" style="--ac:${C.RAREZAS[C.rarezaAS(id)].color}" title="Versión All Stars · ${esc(C.RAREZAS[C.rarezaAS(id)].n)}${asOk ? ` · nivel ${lvA.nivel}` : " · aún no la tienes"}">⭐${asOk ? `<small>${lvA.nivel}</small>` : ""}</span>` : ""}
      ${has && libres(id) ? `<span class="kc-pts" title="Puntos sin usar">+${libres(id)}</span>` : ""}
      <b class="kc-name">${has ? esc(q.name) : esc(q.name)}</b>
      <span class="kc-prog">${pr}</span>
    </button>`;
  }

  // Un sobre en la cola (como los cofres): su color, su icono y cuántas cartas trae
  function sobreHTML(x, i) {
    const S = C.SOBRES[x.tipo] || C.SOBRES.plata;
    return `<button class="kc-sobre t-${x.tipo}" data-i="${i}" style="--c1:${S.color};--c2:${S.color2};--i:${i}" aria-label="Abrir ${esc(S.n)}" title="${esc(S.d)}">
      <span class="kc-sobre-ic">${S.icon}</span><b>${esc(S.n.replace(/^Sobre (de )?/, ""))}</b><small>${S.cartas} cartas${x.gratis ? " · gratis" : ""}</small>${i === 0 ? `<span class="kc-sobre-go">Abrir</span>` : ""}
    </button>`;
  }
  // La cuenta atrás del gratis (cada segundo, mientras se ve el centro)
  let tictac = 0;
  function tic() {
    clearInterval(tictac);
    tictac = setInterval(() => {
      const r = document.querySelector(".kc-reloj");
      if (!r || !document.querySelector("#screen-cartas.active")) return clearInterval(tictac);
      const f = gratisFalta();
      if (f <= 0) { clearInterval(tictac); pendientesDelDia(); return render(); }
      r.textContent = reloj(f);
    }, 1000);
  }
  function render() {
    const el = $("#cartas-body");
    if (!el) return;
    const d = data();
    const ab = new Set(abiertas());
    const lista = temporadas().filter((t) => filtroT === "all" || t.id === filtroT).flatMap((t) => t.cast.slice().reverse());
    const shown = lista.filter((id) => filtroR === "all" || rareza(id) === filtroR || (C.allStarsDe(id).length && C.rarezaAS(id) === filtroR));
    const total = temporadas().flatMap((t) => t.cast).length;
    const mias = temporadas().flatMap((t) => t.cast).filter(tiene).length;
    const falta = gratisFalta();
    el.innerHTML = `
      <div class="kc-top">
        <div class="kc-sum"><b>${mias}</b> de ${total} reinas desbloqueadas</div>
        <div class="kc-gratis ${falta ? "" : "ready"}" aria-live="polite">🎁 <span>${falta ? `Siguiente sobre gratis en <b class="kc-reloj">${reloj(falta)}</b>` : "¡Tienes un sobre gratis listo!"}</span></div>
      </div>
      <div class="kc-cola">
        ${d.sobres.length ? d.sobres.map((x, i) => sobreHTML(x, i)).join("") : `<span class="kc-none">Sin sobres por abrir. Gánalos con minirretos, retos y temporadas, o espera al gratis.</span>`}
      </div>
      <div class="kc-filters" role="toolbar" aria-label="Filtros">
        <div class="kc-chips">${[["all", "Todas"], ...temporadas().map((t) => [sid(t), corto(t.id)])].map(([k, n]) => `<button class="chip ${k === filtroT ? "on" : ""} ${k !== "all" && !ab.has(k) ? "dim" : ""}" data-ft="${k}" title="${k !== "all" && !ab.has(k) ? "Aún no tienes esta temporada abierta: sus cartas no salen en los sobres" : ""}">${esc(n)}</button>`).join("")}</div>
        <div class="kc-chips">${[["all", "Todas las rarezas"], ...C.ORDEN_RAREZA.slice().reverse().map((r) => [r, `${C.RAREZAS[r].icon} ${C.RAREZAS[r].n}`])].map(([k, n]) => `<button class="chip ${k === filtroR ? "on" : ""}" data-fr="${k}">${esc(n)}</button>`).join("")}</div>
      </div>
      <div class="kc-grid">${shown.map(cartaHTML).join("") || `<p class="muted">No hay reinas con ese filtro.</p>`}</div>`;
    el.querySelectorAll("[data-ft]").forEach((b) => (b.onclick = () => { filtroT = b.dataset.ft; render(); }));
    el.querySelectorAll("[data-fr]").forEach((b) => (b.onclick = () => { filtroR = b.dataset.fr; render(); }));
    el.querySelectorAll(".kc-card").forEach((b) => (b.onclick = () => ficha(b.dataset.id)));
    el.querySelectorAll(".kc-sobre").forEach((b) => (b.onclick = () => abrirAnimado(null, +b.dataset.i)));
    pintaAviso();
    tic();
  }

  // Ficha de una reina: su carta, sus copias y sus habilidades (aquí se reparten los puntos)
  function ficha(id) {
    abierta = id;
    const q = reina(id), r = rareza(id), R = C.RAREZAS[r], lv = nivelDe(id), p = C.puestoDe(id);
    const has = tiene(id);
    const asIds = C.allStarsDe(id), lvA = nivelAS(id), asOk = lvA.nivel > 0, rA = C.rarezaAS(id), RA = C.RAREZAS[rA], pA = C.puestoAS(id);
    const P = typeof Story !== "undefined" && Story.preview ? Story.preview(q) : null;
    const up = data().puntos[id] || {};
    const lib = libres(id);
    const filas = P ? Object.entries(P.attrs).map(([k, v]) => `
      <div class="stat-row story-stat">
        <span>${esc(P.names[k])}</span>
        <span class="pips ten">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v - (up[k] || 0) ? "on" : i < v ? "on up" : ""}"></i>`).join("")}</span>
        <b class="stat-n">${v}</b>
        ${has && lib && (up[k] || 0) < C.TOPE_HABILIDAD && v < 10 ? `<button class="up-btn" data-k="${k}" aria-label="Subir ${esc(P.names[k])}">+1</button>` : `<span class="up-max">${(up[k] || 0) >= C.TOPE_HABILIDAD ? "MAX" : ""}</span>`}
      </div>`).join("") : "";
    const m = document.createElement("div");
    m.className = "kc-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", q.name);
    m.innerHTML = `
      <div class="story-card kc-ficha r-${r} ${asIds.length ? "con-as" : ""}" style="--rc:${R.color}">
        <button class="kc-x" aria-label="Cerrar">✕</button>
        <div class="kc-ficha-l">
          <div class="kc-card big ${lv.nivel ? "" : "locked"}" style="--rc:${R.color}"><span class="kc-art" style="background-image:url('${esc(q.portrait || "")}')"></span><span class="kc-rar">${R.icon} ${R.n}</span>${lv.nivel ? `<span class="kc-lv">Nv ${lv.nivel}</span>` : ""}<b class="kc-name">${esc(q.name)}</b>
            <span class="kc-prog">${lv.nivel ? (lv.max ? "<small>Nivel máximo</small>" : `<span class="kc-bar"><i style="width:${Math.round((lv.llevo / lv.faltan) * 100)}%"></i></span><small>${lv.llevo}/${lv.faltan} para nivel ${lv.nivel + 1}</small>`) : "<small>🔒 Aún no la tienes</small>"}</span></div>
          ${asIds.length ? `<div class="kc-card big as r-${rA} ${asOk ? "" : "locked"}" style="--rc:${RA.color}"><span class="kc-art" style="background-image:url('${esc(fotoAS(id))}')"></span><span class="kc-rar">${RA.icon} ${RA.n}</span>${asOk ? `<span class="kc-lv">Nv ${lvA.nivel}</span>` : ""}<b class="kc-name">⭐ ${esc(q.name)} · All Stars</b>
            <span class="kc-prog">${asOk ? (lvA.max ? "<small>Nivel máximo</small>" : `<span class="kc-bar"><i style="width:${Math.round((lvA.llevo / lvA.faltan) * 100)}%"></i></span><small>${lvA.llevo}/${lvA.faltan} para nivel ${lvA.nivel + 1}</small>`) : "<small>🔒 Aún no la tienes</small>"}</span></div>` : ""}
        </div>
        <div class="kc-ficha-r">
          <p class="eyebrow">${R.icon} ${R.n}${p ? ` · ${p.emision && p.puesto <= 4 ? "Top 4" : `${p.puesto}º de ${p.de}`} en la ${esc(nombreT(C.temporadaDe(id)))}` : ""}</p>
          <h3>${esc(q.name)}</h3>
          ${has
            ? `<p>Carta normal: ${lv.nivel ? `nivel <b>${lv.nivel}</b>${lv.max ? " (máximo)" : ` · ${lv.llevo}/${lv.faltan} copias para el ${lv.nivel + 1}`}` : "aún no la tienes"}</p>
               ${asIds.length ? `<p>⭐ Versión All Stars (${RA.icon} ${esc(RA.n.toLowerCase())}${pA ? `, ${pA.emision && pA.puesto <= 4 ? "top 4" : `${pA.puesto}º de ${pA.de}`} en ${esc(nombreT(pA.temporada))}` : ""}): ${asOk ? `nivel <b>${lvA.nivel}</b>${lvA.max ? " (máximo)" : ` · ${lvA.llevo}/${lvA.faltan} copias para el ${lvA.nivel + 1}`}` : "aún no la tienes; sale en los sobres con ese All Stars abierto"}</p>` : ""}
               <p class="muted">Cada nivel de la carta normal (a partir del 2) y cada nivel de la versión All Stars dan un punto.</p>
               <p class="kc-lib">${lib ? `🎯 Tienes <b>${lib}</b> ${lib === 1 ? "punto" : "puntos"} para repartir` : "Sin puntos libres: consigue más copias para subir de nivel"} · cada habilidad sube hasta +${C.TOPE_HABILIDAD}</p>
               <div class="kc-stats">${filas}</div>
               ${gastados(id) ? `<button class="btn btn-ghost small-btn" id="kc-reset">Repartir de nuevo</button>` : ""}`
            : `<p>🔒 Aún no tienes su carta. ${p ? `Sale en los sobres cuando tengas abierta la ${esc(nombreT(C.temporadaDe(id)))}.` : ""}</p><div class="kc-stats">${filas.replace(/<button[^>]*>\+1<\/button>/g, "")}</div>`}
        </div>
      </div>`;
    const close = () => { m.remove(); abierta = null; render(); };
    m.addEventListener("click", (e) => { if (e.target === m) close(); });
    m.querySelector(".kc-x").onclick = close;
    m.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    m.querySelectorAll(".up-btn").forEach((b) => (b.onclick = () => { if (mejorar(id, b.dataset.k)) { if (typeof Music !== "undefined") Music.sfx("coin"); m.remove(); ficha(id); } }));
    const rs = m.querySelector("#kc-reset");
    if (rs) rs.onclick = () => { reiniciar(id); m.remove(); ficha(id); };
    document.body.appendChild(m);
    m.querySelector(".kc-x").focus();
  }

  // Abrir un sobre: las cartas salen boca abajo y se dan la vuelta una a una (lo mejor, al final)
  function abrirAnimado(onFin, idx = 0) {
    if (typeof onFin !== "function") onFin = null;
    pendientesDelDia();
    // Se puede abrir cualquiera de la cola (el elegido pasa delante)
    if (idx > 0) { const d = data(); const [x] = d.sobres.splice(idx, 1); if (x) { d.sobres.unshift(x); save(d); } }
    const res = abrir();
    if (!res) return onFin ? onFin() : render();
    const def = C.SOBRES[res.tipo];
    const m = document.createElement("div");
    m.className = "kc-modal kc-pack";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", def.n);
    m.innerHTML = `
      <div class="kc-pack-in">
        <div class="kc-pack-head" style="--c1:${def.color};--c2:${def.color2}"><span>${def.icon}</span><b>${esc(def.n)}</b>${res.temporada ? `<small>Todas de la ${esc(nombreT(res.temporada))}</small>` : ""}</div>
        <div class="kc-pack-row ${res.cartas.length > 8 ? "many" : ""}">${res.cartas.map((c, i) => {
          const q = reina(c.id), R = C.RAREZAS[c.rareza];
          const tag = c.nueva ? `<span class="kc-tag ${c.as ? "as" : "new"}">¡NUEVA!</span>` : c.sube ? `<span class="kc-tag up">¡Nivel ${c.sube}!</span>` : c.rud ? `<span class="kc-tag rud">+${c.rud} 💵</span>` : `<span class="kc-tag">+1 copia</span>`;
          return `<button class="kc-flip r-${c.rareza} ${c.as ? "as" : ""}" style="--rc:${R.color};--i:${i}" aria-label="Carta ${i + 1}">
            <span class="kc-back">🃏</span>
            <span class="kc-front"><span class="kc-art" style="background-image:url('${esc(c.as ? fotoAS(c.id) : q.portrait || "")}')"></span><span class="kc-rar">${R.icon} ${R.n}</span><b class="kc-name">${c.as ? "⭐ " : ""}${esc(q.name)}${c.as ? " · All Stars" : ""}</b>${tag}</span>
          </button>`;
        }).join("")}</div>
        <div class="row"><button class="btn btn-ghost" id="kc-all">Darles la vuelta</button><button class="btn btn-primary" id="kc-done" hidden>${onFin && pend() ? `Abrir el siguiente (${pend()})` : "Listo"}</button></div>
      </div>`;
    document.body.appendChild(m);
    const flips = [...m.querySelectorAll(".kc-flip")];
    const check = () => { if (flips.every((f) => f.classList.contains("on"))) { m.querySelector("#kc-all").hidden = true; m.querySelector("#kc-done").hidden = false; m.querySelector("#kc-done").focus(); } };
    const flip = (f) => {
      if (f.classList.contains("on")) return;
      f.classList.add("on");
      if (typeof Music !== "undefined") Music.sfx(f.classList.contains("r-legendaria") || f.classList.contains("r-epica") ? "coin" : "whoosh");
      if (f.classList.contains("r-legendaria") && typeof Confetti !== "undefined") Confetti.burst(1500);
      check();
    };
    flips.forEach((f) => (f.onclick = () => flip(f)));
    m.querySelector("#kc-all").onclick = () => flips.forEach((f, i) => setTimeout(() => flip(f), i * 260));
    // Desde el centro se vuelve a la cola (eliges el siguiente); desde la sala del multijugador se abren todos seguidos
    m.querySelector("#kc-done").onclick = () => { m.remove(); if (onFin && pend()) return abrirAnimado(onFin); if (onFin) onFin(); else render(); };
    m.querySelector("#kc-all").focus();
  }

  function open() {
    migrar();
    pendientesDelDia();
    UI.show("cartas");
    render();
  }

  // Al cargar: lo de antes y los sobres del día
  setTimeout(() => { migrar(); pendientesDelDia(); pintaAviso(); }, 0);

  /** Abre los sobres pendientes en una ventana (desde cualquier pantalla) y luego llama a `fin`. */
  const abrirSobres = (fin) => { migrar(); abrirAnimado(fin || null); };
  return { gratisFalta, reloj, abrirSobres, tiene, rareza, nivelDe, libres, totales, dar, abrir, mejorar, open, render, puntosDe: (id) => ({ ...(data().puntos[id] || {}) }), migrar, pendientes: () => { pendientesDelDia(); return pend(); }, tieneAlguna, recargar: () => { D = null; } };
})();
