// ------------------------------ Cartas coleccionables ------------------------------
// Con las cartas se desbloquean las reinas (para jugar con ellas en la historia y en el multijugador) y se suben de
// nivel, como en Clash Royale: todas empiezan en el nivel 1 con sus estadísticas de siempre y, al mejorar (gastando
// copias y rudollars), suben todas sus estadísticas a la vez. La versión All Stars es otra carta con su propio nivel.
// Las reglas (rarezas, sobres, niveles) están en src/core/cartas.ts; aquí, lo que tienes y el centro de mejoras.
const Cartas = (() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const KEY = "dftc-cartas";
  const C = DFTC.cartas;
  // niveles/copias: carta normal; nivelesAS/copiasAS: versión All Stars. (v1 guardaba copias acumuladas en cartas/as)
  // nivelesV/copiasV: versiones de otra temporada normal ("es3:the-macarena")
  const blank = () => ({ v: 2, niveles: {}, copias: {}, nivelesAS: {}, copiasAS: {}, nivelesV: {}, copiasV: {}, sinEpica: 0, sobres: [], gratisEn: 0, bienvenida: false, migrado: false });
  const hoy = () => new Date().toLocaleDateString("sv"); // AAAA-MM-DD, en tu hora
  let D = null;
  const load = () => (D = aV2({ ...blank(), ...(store.get(KEY, null) || {}) }));
  // Del sistema de puntos (v1) al de niveles: se conserva el nivel que tenía cada carta y sus copias sueltas
  function aV2(d) {
    if (d.v >= 2 && d.niveles) {
      // Una pestaña abierta desde antes (con el código viejo) puede haber apuntado cartas a la manera de antes:
      // se suman aquí como copias para no perderlas
      const viejas = Object.entries(d.cartas || {}).filter(([, n]) => Number(n) > 0), viejasAS = Object.entries(d.as || {}).filter(([, n]) => n === true || Number(n) > 0);
      if (!viejas.length && !viejasAS.length && !d.puntos) return d;
      const suma = (N, P, id, n) => { if (!n) return; if (!N[id]) { N[id] = 1; n--; } P[id] = (P[id] || 0) + n; };
      viejas.forEach(([id, n]) => suma(d.niveles, d.copias, id, Number(n) || 0));
      viejasAS.forEach(([id, n]) => suma(d.nivelesAS, d.copiasAS, id, n === true ? 1 : Number(n) || 0));
      delete d.cartas; delete d.as; delete d.puntos;
      store.set(KEY, d);
      return d;
    }
    const n = { ...blank(), ...d, v: 2, niveles: {}, copias: {}, nivelesAS: {}, copiasAS: {} };
    Object.entries(d.cartas || {}).forEach(([id, t]) => { const x = C.deAntes(C.rarezaDe(id), Number(t) || 0); if (x.nivel) { n.niveles[id] = x.nivel; n.copias[id] = x.copias; } });
    Object.entries(d.as || {}).forEach(([id, t]) => { const x = C.deAntes(C.rarezaAS(id), t === true ? 1 : Number(t) || 0); if (x.nivel) { n.nivelesAS[id] = x.nivel; n.copiasAS[id] = x.copias; } });
    delete n.cartas; delete n.as; delete n.puntos;
    store.set(KEY, n);
    return n;
  }
  // Se guarda el objeto que se ha cambiado (data() vuelve a leer cada vez)
  const save = (d) => store.set(KEY, d || D);
  // Siempre lo último guardado (la nube puede haber traído cartas de otro dispositivo)
  const data = () => load();
  const reina = (id) => QUEENS.find((q) => q.id === id) || { id, name: id, portrait: "", sprite: "" };
  /** Su foto en esa temporada (p. ej. The Macarena, que estuvo en la T1 y en la T3, tiene la de cada una). */
  const foto = (id, t) => { const q = reina(id); const l = t && typeof lookOf === "function" ? lookOf(q, t) : null; return (l && l.portrait) || q.portrait || ""; };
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
    Object.values(crowns).forEach((c) => [c && c.queen, c && c.duo].filter(Boolean).forEach((id) => (d.niveles[id] = Math.max(d.niveles[id] || 0, 1))));
    // Las mejoras compradas con rudollars (antes de las cartas): cada una, un nivel
    const mej = store.get("dftc-mejoras", {}) || {};
    Object.entries(mej).forEach(([id, ups]) => {
      const m = DFTC.migraAttrs ? DFTC.migraAttrs(ups || {}) : ups || {};
      const k = Object.values(m).reduce((t, v) => t + (Number(v) || 0), 0);
      if (k) d.niveles[id] = Math.max(d.niveles[id] || 0, Math.min(6, 1 + k));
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
  // Con cualquiera de sus dos cartas (normal o All Stars), la reina está desbloqueada
  const tiene = (id) => { if (window.__todasLasCartas) return true; const d = data(); return (d.niveles[id] || 0) > 0 || (d.nivelesAS[id] || 0) > 0 || C.versionesDe(id).some((v) => (d.nivelesV[`${v}:${id}`] || 0) > 0); };
  /** Dónde se guarda cada carta: la normal (k falso), la All Stars (k true) o la versión de otra temporada (k = "es3"). */
  const mapas = (d, id, k) => (k === true ? [d.nivelesAS, d.copiasAS, id] : k ? [d.nivelesV, d.copiasV, `${k}:${id}`] : [d.niveles, d.copias, id]);
  const rarezaK = (id, k) => (k === true ? C.rarezaAS(id) : k ? C.rarezaVersion(id, k) : C.rarezaDe(id));
  const rareza = (id) => C.rarezaDe(id);
  /** Una carta: su nivel, las copias que tiene, lo que pide la siguiente mejora y si ya se puede. */
  function carta(id, as) {
    const d = data();
    const r = rarezaK(id, as);
    const [N, P, key] = mapas(d, id, as);
    const nivel = N[key] || 0;
    const copias = P[key] || 0;
    const sig = C.siguiente(r, nivel);
    const oro = typeof Rudollars !== "undefined" ? Rudollars.balance : 0;
    return { rareza: r, nivel, copias, sig, max: nivel >= C.NIVEL_MAX, lista: !!sig && copias >= sig.copias, puede: C.mejorable(r, nivel, copias, oro) };
  }
  const nivelDe = (id) => carta(id, false);
  const nivelAS = (id) => carta(id, true);
  // ¿Es una temporada All Stars? (allí juega con el nivel más alto de sus dos cartas)
  const esAS = (se) => { const t = typeof se === "string" ? (typeof seasonById === "function" ? seasonById(se) : null) : se; if (!t) return false; const f = t.franchise && (t.franchise.id || t.franchise); return f === "esas" || ["brackets", "parejas", "custom"].includes(t.special); };
  /** El nivel con el que juega esa reina en esa temporada. */
  // En la temporada de una versión (The Macarena en la T3), juega con esa carta si la tiene
  const nivelJuego = (id, se) => {
    const d = data(), n = d.niveles[id] || 0, a = d.nivelesAS[id] || 0;
    const sid = typeof se === "string" ? se : se && se.id;
    const v = sid && C.versionesDe(id).includes(sid) ? d.nivelesV[`${sid}:${id}`] || 0 : 0;
    if (v) return v;
    return Math.max(1, esAS(se) ? Math.max(n, a) : n || a || Math.max(0, ...C.versionesDe(id).map((x) => d.nivelesV[`${x}:${id}`] || 0)));
  };
  /** Sus estadísticas a su nivel (todas a la vez). */
  const aplicar = (id, attrs, se) => C.conNivel(attrs, nivelJuego(id, se));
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
      // Normal o versión All Stars: cada una con su rareza, su nivel y sus copias
      const k = c.as ? true : c.v || false;
      const r = rarezaK(c.id, k);
      const [N, P, key] = mapas(d, c.id, k);
      const nueva = !N[key];
      let rud = 0;
      if (nueva) N[key] = 1; // la primera la desbloquea (nivel 1)
      else if (N[key] >= C.NIVEL_MAX) rud = C.SOBRANTE[r]; // al máximo, las copias se cambian por rudollars
      else P[key] = (P[key] || 0) + 1;
      const sig = C.siguiente(r, N[key]);
      return { ...c, rareza: r, nueva, rud, copias: P[key] || 0, pide: sig ? sig.copias : 0, lista: !!sig && (P[key] || 0) >= sig.copias };
    });
    const rudT = out.reduce((t, c) => t + c.rud, 0);
    save(d);
    if (rudT && typeof Rudollars !== "undefined") Rudollars.add(rudT);
    return { tipo: s.tipo, gratis: !!s.gratis, temporada: res.temporada, cartas: out, rud: rudT };
  }

  /** Sube de nivel una carta: gasta sus copias y los rudollars. */
  function mejorar(id, as) {
    const c = carta(id, as);
    if (!c.puede || !Rudollars.spend(c.sig.oro)) return false;
    const d = data();
    const [N, P, key] = mapas(d, id, as);
    N[key] = c.nivel + 1;
    P[key] = Math.max(0, (P[key] || 0) - c.sig.copias);
    save(d);
    if (typeof Achievements !== "undefined") Achievements.unlock("armario");
    return true;
  }
  // ------------------------------ Centro de mejoras ------------------------------
  let filtroT = "all", filtroR = "all", abierta = null;
  const sid = (t) => t.id;
  const temporadas = () => DFTC.temporada.REGULARES();
  // En la rejilla también van los All Stars: cada reina que estuvo en uno tiene ahí su carta All Stars, aparte de la normal
  // (en su mejor All Stars, para no repetirla si estuvo en dos)
  const temporadasGrid = () => [...DFTC.temporada.REGULARES(), ...DFTC.temporada.ALLSTARS()];
  const esTempAS = (tid) => DFTC.temporada.ALLSTARS().some((t) => t.id === tid);
  const nombreT = (id) => (TEMPORADAS_ES.find((t) => t.id === id) || {}).name || id;
  const corto = (id) => nombreT(id).replace(/^Temporada /, "T").replace(/^All Stars /, "AS");
  const pend = () => data().sobres.length;
  const tieneAlguna = () => Object.values(data().niveles).some((n) => n > 0) || Object.values(data().nivelesAS).some((n) => n > 0);
  const num = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
  const oroTxt = (n) => n.toLocaleString("es-ES");
  // La barra de copias (como en Clash Royale): llena y en verde cuando ya se puede mejorar
  const barra = (c) => c.max ? `<small>Nivel máximo</small>` : `<span class="kc-bar ${c.lista ? "full" : ""}"><i style="width:${Math.min(100, Math.round((c.copias / c.sig.copias) * 100))}%"></i><em>${c.copias}/${c.sig.copias}</em></span>`;

  function pintaAviso() {
    const n = pend();
    document.querySelectorAll(".cartas-badge").forEach((b) => { b.textContent = n ? String(n) : ""; b.hidden = !n; });
  }

  function cartaHTML(id, i, t) {
    // Carta All Stars (en la temporada del All Stars) o normal; en la temporada de una versión (The Macarena en la T3), esa carta
    const kAS = esTempAS(t);
    const kv = kAS ? true : t && C.versionesDe(id).includes(t) ? t : false;
    const q = reina(id), r = rarezaK(id, kv), R = C.RAREZAS[r];
    const c = carta(id, kv), has = tiene(id);
    const listo = c.nivel && c.puede;
    // Con las copias ya juntas pero sin rudollars: también se avisa (en ámbar)
    const casi = !listo && c.nivel && c.lista;
    const pr = c.nivel ? barra(c) : !kAS && !kv && has ? `<small>Tienes otra de sus cartas</small>` : `<small>🔒 ${kAS ? "Consigue su carta All Stars en un sobre" : kv ? `Aún no tienes su carta de la ${esc(corto(kv))}` : "Consigue su carta en un sobre"}</small>`;
    return `<button class="kc-card r-${r} ${kAS ? "kc-card-as" : ""} ${c.nivel || (!kv && has) ? "" : "locked"} ${listo ? "listo" : ""}" data-id="${esc(id)}" data-t="${esc(t || "")}" style="--rc:${R.color};--i:${i % 24}" aria-label="${esc(q.name)}${kAS ? " (All Stars)" : ""}, ${R.n}${c.nivel ? `, nivel ${c.nivel}` : ", bloqueada"}${listo ? ", se puede mejorar" : ""}">
      <span class="kc-art" style="background-image:url('${esc(kAS ? fotoAS(id) : foto(id, t))}')"></span>
      <span class="kc-rar">${R.icon} ${R.n}</span>
      ${c.nivel ? `<span class="kc-lv">Nv ${c.nivel}</span>` : ""}
      ${kAS ? `<span class="kc-astag">⭐ All Stars</span>` : ""}
      ${listo ? `<span class="kc-up" title="Se puede mejorar">⬆</span>` : casi ? `<span class="kc-up casi" title="Tienes las copias: te faltan rudollars para mejorarla">⬆</span>` : ""}
      <b class="kc-name">${esc(q.name)}</b>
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
    // Cada reina en su temporada (con la foto de esa temporada si la tiene)
    const lista = temporadasGrid().filter((t) => filtroT === "all" || t.id === filtroT).flatMap((t) => t.cast.slice().reverse()
      .filter((id) => !esTempAS(t.id) || (C.puestoAS(id) || {}).temporada === t.id)
      .map((id) => ({ id, t: t.id })));
    const kOf = (id, t) => (esTempAS(t) ? true : C.versionesDe(id).includes(t) ? t : false);
    const shown = lista.filter(({ id, t }) => filtroR === "all" || rarezaK(id, kOf(id, t)) === filtroR);
    const total = temporadas().flatMap((t) => t.cast).length;
    const mias = temporadas().flatMap((t) => t.cast).filter(tiene).length;
    const falta = gratisFalta();
    el.innerHTML = `
      <div class="kc-top">
        <div class="kc-sum"><b>${mias}</b> de ${total} reinas desbloqueadas</div>
        <div class="kc-gratis ${falta ? "" : "ready"}" aria-live="polite">🎁 <span>${falta ? `Siguiente sobre gratis en <b class="kc-reloj">${reloj(falta)}</b>` : "¡Tienes un sobre gratis listo!"}</span></div>
      </div>
      ${d.sobres.length ? `<div class="kc-cola">${d.sobres.map((x, i) => sobreHTML(x, i)).join("")}</div>` : ""}
      <div class="kc-filters" role="toolbar" aria-label="Filtros">
        <div class="kc-chips">${[["all", "Todas"], ...temporadasGrid().map((t) => [sid(t), corto(t.id)])].map(([k, n]) => `<button class="chip ${k === filtroT ? "on" : ""} ${k !== "all" && !ab.has(k) ? "dim" : ""}" data-ft="${k}" title="${k !== "all" && !ab.has(k) ? "Aún no tienes esta temporada abierta: sus cartas no salen en los sobres" : ""}">${esc(n)}</button>`).join("")}</div>
        <div class="kc-chips">${[["all", "Todas las rarezas"], ...C.ORDEN_RAREZA.slice().reverse().map((r) => [r, `${C.RAREZAS[r].icon} ${C.RAREZAS[r].n}`])].map(([k, n]) => `<button class="chip ${k === filtroR ? "on" : ""}" data-fr="${k}">${esc(n)}</button>`).join("")}</div>
      </div>
      <div class="kc-grid">${shown.map((x, i) => cartaHTML(x.id, i, x.t)).join("") || `<p class="muted">No hay reinas con ese filtro.</p>`}</div>`;
    el.querySelectorAll("[data-ft]").forEach((b) => (b.onclick = () => { filtroT = b.dataset.ft; render(); }));
    el.querySelectorAll("[data-fr]").forEach((b) => (b.onclick = () => { filtroR = b.dataset.fr; render(); }));
    el.querySelectorAll(".kc-card").forEach((b) => (b.onclick = () => ficha(b.dataset.id, b.dataset.t)));
    el.querySelectorAll(".kc-sobre").forEach((b) => (b.onclick = () => abrirAnimado(null, +b.dataset.i)));
    pintaAviso();
    tic();
  }

  // Ficha de una reina: sus dos cartas (normal y All Stars), cada una con su nivel y su botón de mejorar, y sus
  // estadísticas a su nivel (con lo que suben en la siguiente mejora)
  function ficha(id, t) {
    abierta = id;
    const q = reina(id), r = rareza(id), R = C.RAREZAS[r], p = C.puestoDe(id);
    const c = nivelDe(id), a = nivelAS(id), has = tiene(id);
    const vers = C.versionesDe(id).map((v) => ({ v, c: carta(id, v), R: C.RAREZAS[C.rarezaVersion(id, v)], p: C.puestoVersion(id, v) }));
    const asIds = C.allStarsDe(id), RA = C.RAREZAS[a.rareza], pA = C.puestoAS(id);
    const base = typeof Story !== "undefined" && Story.baseAttrs ? Story.baseAttrs(q) : null;
    const lv = Math.max(1, c.nivel || a.nivel);
    const ahora = base ? C.conNivel(base, lv) : null;
    const luego = base && c.nivel && c.sig ? C.conNivel(base, c.nivel + 1) : null;
    const names = typeof ATTR_NAMES !== "undefined" ? ATTR_NAMES : DFTC.ATTR_NAMES;
    const filas = ahora ? Object.entries(ahora).map(([k, v]) => `
      <div class="stat-row story-stat">
        <span>${esc(names[k] || k)}</span>
        <span class="kc-sbar"><i style="width:${Math.min(100, (v / 15) * 100)}%"></i>${luego ? `<i class="next" style="width:${Math.min(100, (luego[k] / 15) * 100)}%"></i>` : ""}</span>
        <b class="stat-n">${num(v)}</b>
        <span class="kc-mas">${luego && luego[k] > v ? `+${num(luego[k] - v)}` : ""}</span>
      </div>`).join("") : "";
    const boton = (x, as) => {
      if (!x.nivel) return `<small>🔒 Aún no la tienes</small>`;
      if (x.max) return `<small>👑 Nivel máximo</small>`;
      const oro = typeof Rudollars !== "undefined" ? Rudollars.balance : 0;
      const why = x.copias < x.sig.copias ? `Faltan ${x.sig.copias - x.copias} ${x.sig.copias - x.copias === 1 ? "copia" : "copias"}` : !x.puede ? `Tienes las copias, te faltan ${oroTxt(x.sig.oro - oro)} rudollars` : "";
      return `<button class="btn ${x.puede ? "btn-primary" : "btn-ghost"} kc-mejorar" data-k="${as === true ? "as" : as || ""}" ${x.puede ? "" : "disabled"}>⬆ Mejorar a nivel ${x.nivel + 1}<small>💵 ${oroTxt(x.sig.oro)}${why ? ` · ${why}` : ""}</small></button>`;
    };
    const m = document.createElement("div");
    m.className = "kc-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", q.name);
    m.innerHTML = `
      <div class="story-card kc-ficha r-${r} ${asIds.length || vers.length ? "con-as" : ""} ${asIds.length && vers.length ? "tres" : ""}" style="--rc:${R.color}">
        <button class="kc-x" aria-label="Cerrar">✕</button>
        <div class="kc-ficha-l">
          <div class="kc-carta">
            <div class="kc-card big ${c.nivel ? "" : "locked"}" style="--rc:${R.color}"><span class="kc-art" style="background-image:url('${esc(foto(id, C.temporadaDe(id)))}')"></span><span class="kc-rar">${R.icon} ${R.n}</span>${c.nivel ? `<span class="kc-lv">Nv ${c.nivel}</span>` : ""}<b class="kc-name">${esc(q.name)}</b><span class="kc-prog">${c.nivel ? barra(c) : ""}</span></div>
            ${boton(c, false)}
          </div>
          ${vers.map((x) => `<div class="kc-carta">
            <div class="kc-card big r-${C.rarezaVersion(id, x.v)} ${x.c.nivel ? "" : "locked"}" style="--rc:${x.R.color}"><span class="kc-art" style="background-image:url('${esc(foto(id, x.v))}')"></span><span class="kc-rar">${x.R.icon} ${x.R.n}</span>${x.c.nivel ? `<span class="kc-lv">Nv ${x.c.nivel}</span>` : ""}<b class="kc-name">${esc(q.name)} · ${esc(corto(x.v))}</b><span class="kc-prog">${x.c.nivel ? barra(x.c) : ""}</span></div>
            ${boton(x.c, x.v)}
          </div>`).join("")}
          ${asIds.length ? `<div class="kc-carta">
            <div class="kc-card big as r-${a.rareza} ${a.nivel ? "" : "locked"}" style="--rc:${RA.color}"><span class="kc-art" style="background-image:url('${esc(fotoAS(id))}')"></span><span class="kc-rar">${RA.icon} ${RA.n}</span>${a.nivel ? `<span class="kc-lv">Nv ${a.nivel}</span>` : ""}<b class="kc-name">⭐ ${esc(q.name)} · All Stars</b><span class="kc-prog">${a.nivel ? barra(a) : ""}</span></div>
            ${boton(a, true)}
          </div>` : ""}
        </div>
        <div class="kc-ficha-r">
          <p class="eyebrow">${R.icon} ${R.n}${p ? ` · ${p.emision && p.puesto <= 4 ? "Top 4" : `${p.puesto}º de ${p.de}`} en la ${esc(nombreT(C.temporadaDe(id)))}` : ""}${asIds.length && pA ? ` · ⭐ ${RA.icon} ${pA.emision && pA.puesto <= 4 ? "top 4" : `${pA.puesto}º`} en ${esc(nombreT(pA.temporada))}` : ""}</p>
          <h3>${esc(q.name)} ${has ? `<span class="kc-nivel">Nivel ${lv}</span>` : ""}</h3>
          <p class="muted">${has
            ? `Todas sus estadísticas suben un ${Math.round(C.BONO_NIVEL * 100)} % por cada nivel. ${luego ? "En verde, lo que suben con la siguiente mejora." : ""}${asIds.length ? " En los All Stars juega con el nivel más alto de sus dos cartas." : ""}`
            : `🔒 Aún no tienes su carta. ${p ? `Sale en los sobres cuando tengas abierta la ${esc(nombreT(C.temporadaDe(id)))}.` : ""} Empieza en el nivel 1 con estas estadísticas.`}</p>
          <div class="kc-stats">${filas}</div>
          <p class="wallet-line">💵 Tienes <b class="rudollars">${oroTxt(typeof Rudollars !== "undefined" ? Rudollars.balance : 0)}</b> rudollars</p>
        </div>
      </div>`;
    const close = () => { m.remove(); abierta = null; render(); };
    m.addEventListener("click", (e) => { if (e.target === m) close(); });
    m.querySelector(".kc-x").onclick = close;
    m.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    m.querySelectorAll(".kc-mejorar").forEach((b) => (b.onclick = () => {
      if (!mejorar(id, b.dataset.k === "as" ? true : b.dataset.k || false)) return;
      if (typeof Music !== "undefined") Music.sfx("coin");
      if (typeof Confetti !== "undefined") Confetti.burst(900);
      if (typeof Toast !== "undefined") Toast.show(`⬆ ¡${q.name} sube de nivel!`, "Todas sus estadísticas han mejorado");
      m.remove();
      ficha(id, t);
    }));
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
          const tag = c.nueva ? `<span class="kc-tag ${c.as ? "as" : "new"}">¡NUEVA!</span>` : c.rud ? `<span class="kc-tag rud">+${c.rud} 💵</span>` : c.lista ? `<span class="kc-tag up">⬆ ¡Mejorable! ${c.copias}/${c.pide}</span>` : `<span class="kc-tag">+1 · ${c.copias}/${c.pide}</span>`;
          return `<button class="kc-flip r-${c.rareza} ${c.as ? "as" : ""}" style="--rc:${R.color};--i:${i}" aria-label="Carta ${i + 1}">
            <span class="kc-back">🃏</span>
            <span class="kc-front"><span class="kc-art" style="background-image:url('${esc(c.as ? fotoAS(c.id) : foto(c.id, c.v || res.temporada))}')"></span><span class="kc-rar">${R.icon} ${R.n}</span><b class="kc-name">${c.as ? "⭐ " : ""}${esc(q.name)}${c.as ? " · All Stars" : c.v ? ` · ${esc(corto(c.v))}` : ""}</b>${tag}</span>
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
  return { gratisFalta, reloj, abrirSobres, tiene, rareza, nivelDe, nivelAS, nivelJuego, aplicar, dar, abrir, mejorar, open, render, migrar, pendientes: () => { pendientesDelDia(); return pend(); }, tieneAlguna, recargar: () => { D = null; } };
})();
