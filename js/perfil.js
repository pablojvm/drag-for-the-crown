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
  const retrato = (p) => PF.retratoModelo(p.modelo || 0, p.color || "#e0458f");
  const SLOTS = ["look", "peluca", "zapatos", "acc"];
  const SLOT_N = { look: "Look", peluca: "Peluca", zapatos: "Tacones", acc: "Toque final" };
  const prenda = (id) => { for (const k of SLOTS) { const x = (DFTC.ARMARIO[k] || []).find((i) => i.id === id); if (x) return x; } return null; };
  const temporadaN = (id) => { try { return (seasonById(id) || {}).name || id; } catch (e) { return id; } };
  const reinaN = (id) => { if (PF.esDrag(id)) return "su drag"; const q = typeof QUEENS !== "undefined" && QUEENS.find((x) => x.id === id); return q ? q.name : id; };
  const fecha = (s) => { try { return new Date(s).toLocaleDateString("es-ES", { day: "numeric", month: "short" }); } catch (e) { return ""; } };

  // ------------------------------ Lo que enseña tu perfil ------------------------------
  function publico() {
    const stats = store.get("dftc-story-stats", { games: 0, crowns: 0, challengeWins: 0 }) || {};
    const crowns = store.get("dftc-story-crowns", {}) || {};
    const board = (store.get("dftc-story-board", []) || []).slice().sort((a, b) => (b.ppe || 0) - (a.ppe || 0)).slice(0, 3);
    return {
      coronas: Object.keys(crowns).length || stats.crowns || 0,
      temporadas: stats.games || 0,
      victorias: stats.challengeWins || 0,
      ganadoras: Object.entries(crowns).slice(0, 20).map(([sid, c]) => ({ temporada: temporadaN(sid), reina: reinaN(c.queen) })),
      mejores: board.map((e) => ({ temporada: temporadaN(e.season), reina: reinaN(e.queen), ppe: Math.round((e.ppe || 0) * 100) / 100, puesto: e.won ? "👑 Ganadora" : e.place || "" })),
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
    if (tab === "drag") return yo ? vistaPerfil(v, yo, true) : editor(v, null);
    if (tab === "amigas") return amigasView(v, yo);
    if (tab === "buscar") return buscarView(v, yo);
    if (tab === "avisos") return avisosView(v, yo);
  }

  // ------------------------------ Crear / editar tu drag ------------------------------
  function editor(v, p) {
    const nueva = !p;
    const d = p ? { ...p, habilidades: { ...p.habilidades }, ropa: { ...(p.ropa || {}) } } : { username: "", drag_name: "", frase: "", estilo: PF.ESTILOS[0], ciudad: "", color: PF.COLORES[0], marco: "liso", modelo: 0, habilidades: PF.repartoBase(), ropa: {} };
    const owned = (typeof Closet !== "undefined" ? Closet.get().owned : (store.get("dftc-closet", { owned: {} }) || {}).owned) || {};
    // Al crearla se reparten los puntos; después solo se puede poner lo que quedara sin repartir (nunca quitar)
    const suelo = nueva ? {} : { ...p.habilidades };
    const usados = () => ATTRS.reduce((t, k) => t + d.habilidades[k], 0);
    const reparte = nueva || usados() < PF.PUNTOS_INICIO;
    const minDe = (k) => Math.max(PF.MIN_INICIO, suelo[k] || 0);
    const draw = () => {
      const quedan = PF.PUNTOS_INICIO - usados();
      v.innerHTML = `<div class="pf-card pf-editor">
        <p class="eyebrow">${nueva ? "✨ Crea tu drag" : "✏️ Edita tu drag"}</p>
        <h3>${nueva ? "¿Quién vas a ser?" : escP(d.drag_name)}</h3>
        <p class="pf-label">Modelo base <small>(pronto, hechos con IA)</small></p>
        <div class="pf-modelos">${PF.MODELOS.map((m) => `<button class="pf-modelo ${d.modelo === m.id ? "on" : ""}" data-modelo="${m.id}" aria-label="${escP(m.n)}"><img src="${PF.retratoModelo(m.id, d.color)}" alt=""><span>${escP(m.n)}</span></button>`).join("")}</div>
        <div class="pf-grid2">
          <label>Nombre de drag<input id="pf-nombre" maxlength="28" value="${escP(d.drag_name)}" placeholder="Paca Garla"><small id="pf-nombre-ok" class="muted"></small></label>
          <label>Usuario (para que te encuentren)<input id="pf-user" maxlength="20" value="${escP(d.username)}" placeholder="pablojvm"><small id="pf-user-ok" class="muted"></small></label>
          <label class="pf-wide">Frase de entrada al taller<input id="pf-frase" maxlength="90" value="${escP(d.frase)}" placeholder="Alguien ha pedido una travesti a domicilio"></label>
          <label>Estilo<select id="pf-estilo">${PF.ESTILOS.map((e) => `<option ${d.estilo === e ? "selected" : ""}>${escP(e)}</option>`).join("")}</select></label>
          <label>Ciudad<input id="pf-ciudad" maxlength="40" value="${escP(d.ciudad)}" placeholder="Granada"></label>
          <label>Marco<select id="pf-marco">${PF.MARCOS.map((m) => `<option value="${m.id}" ${d.marco === m.id ? "selected" : ""}>${escP(m.n)}</option>`).join("")}</select></label>
          <div><span class="pf-label">Color</span><div class="pf-colores">${PF.COLORES.map((c) => `<button class="pf-color ${d.color === c ? "on" : ""}" data-color="${c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join("")}</div></div>
        </div>
        <p class="pf-label">Habilidades ${reparte ? `<small>· de ${PF.MIN_INICIO} a ${PF.MAX_INICIO} cada una. Luego suben jugando.</small> <b class="pf-quedan ${quedan ? "" : "cero"}" role="status">${quedan ? `Te ${quedan === 1 ? "queda 1 punto" : `quedan ${quedan} puntos`}` : "✓ Todo repartido"}</b>` : `<small>· suben jugando: +1 en las del reto si ganas o quedas arriba, +1 en lipsync por cada lip sync ganado (tope ${PF.TOPE})</small>`}</p>
        <div class="pf-habs">${ATTRS.map((k) => `<div class="pf-hab ${reparte ? "edit" : ""}"><span>${escP(ATTR_N[k])}</span>${reparte ? `<div class="pf-cont"><button class="pf-mas" data-k="${k}" data-d="-1" aria-label="Menos ${escP(ATTR_N[k])}" ${d.habilidades[k] <= minDe(k) ? "disabled" : ""}>−</button><b>${d.habilidades[k]}</b><button class="pf-mas" data-k="${k}" data-d="1" aria-label="Más ${escP(ATTR_N[k])}" ${!quedan || d.habilidades[k] >= PF.MAX_INICIO ? "disabled" : ""}>+</button></div><i class="pf-pasos" style="--n:${Math.max(PF.MAX_INICIO, d.habilidades[k])}">${Array.from({ length: Math.max(PF.MAX_INICIO, d.habilidades[k]) }, (_, j) => `<u class="${j < d.habilidades[k] ? "on" : ""}"></u>`).join("")}</i>` : `<i style="--v:${d.habilidades[k] / PF.TOPE}"></i><b>${d.habilidades[k]}</b>`}</div>`).join("")}</div>
        <p class="pf-label">Lo que lleva <small>· de tu armario de la historia</small></p>
        <div class="pf-ropa-sel">${SLOTS.map((k) => { const ops = (DFTC.ARMARIO[k] || []).filter((i) => owned[i.id]); return `<label>${SLOT_N[k]}<select data-slot="${k}"><option value="">${ops.length ? "— nada —" : "— no tienes ninguna —"}</option>${ops.map((i) => `<option value="${i.id}" ${d.ropa[k] === i.id ? "selected" : ""}>${escP(i.n)}</option>`).join("")}</select></label>`; }).join("")}</div>
        <p class="pf-error" id="pf-error" role="alert"></p>
        <div class="pf-actions">${nueva ? "" : `<button class="btn btn-ghost" id="pf-cancel">Cancelar</button>`}<button class="btn btn-primary" id="pf-save">${nueva ? "Crear mi drag" : "Guardar"}</button></div>
      </div>`;
      const keep = () => {
        d.drag_name = $p("#pf-nombre").value;
        d.username = PF.limpiaUsuario($p("#pf-user").value);
        d.frase = $p("#pf-frase").value;
        d.estilo = $p("#pf-estilo").value;
        d.ciudad = $p("#pf-ciudad").value;
        d.marco = $p("#pf-marco").value;
        v.querySelectorAll("[data-slot]").forEach((s) => { if (s.value) d.ropa[s.dataset.slot] = s.value; else delete d.ropa[s.dataset.slot]; });
      };
      v.querySelectorAll("[data-modelo]").forEach((x) => (x.onclick = () => { keep(); d.modelo = +x.dataset.modelo; draw(); }));
      v.querySelectorAll("[data-color]").forEach((x) => (x.onclick = () => { keep(); d.color = x.dataset.color; draw(); }));
      v.querySelectorAll(".pf-mas").forEach((x) => (x.onclick = () => {
        keep();
        const k = x.dataset.k, n = d.habilidades[k] + +x.dataset.d;
        if (n < minDe(k) || n > PF.MAX_INICIO) return;
        if (+x.dataset.d > 0 && usados() >= PF.PUNTOS_INICIO) return;
        d.habilidades[k] = n;
        draw();
        // El foco sigue en el mismo botón (se ha repintado); si ya no se puede pulsar, pasa al otro
        const b = v.querySelector(`.pf-mas[data-k="${k}"][data-d="${x.dataset.d}"]`);
        (b.disabled ? v.querySelector(`.pf-mas[data-k="${k}"]:not(:disabled)`) : b)?.focus({ preventScroll: true });
      }));
      // Nombre y usuario: se comprueba al escribir
      let tN = 0, tU = 0;
      const chkNombre = () => {
        const el = $p("#pf-nombre-ok"), n = $p("#pf-nombre").value;
        const r2 = PF.nombreDragValido(n);
        if (!r2.ok) { el.textContent = n ? r2.why : ""; el.className = "pf-mal"; return; }
        clearTimeout(tN);
        tN = setTimeout(async () => { const ok = await NET().libre("drag_key", n.trim().replace(/\s+/g, " ").toLowerCase()); el.textContent = ok ? "✓ Libre" : "Ya lo tiene otra jugadora"; el.className = ok ? "pf-bien" : "pf-mal"; }, 400);
      };
      const chkUser = () => {
        const el = $p("#pf-user-ok"), u = PF.limpiaUsuario($p("#pf-user").value);
        if (!PF.usuarioValido(u)) { el.textContent = u ? "3 a 20: letras, números, punto o guion bajo" : ""; el.className = "pf-mal"; return; }
        clearTimeout(tU);
        tU = setTimeout(async () => { const ok = await NET().libre("username", u); el.textContent = ok ? `✓ @${u} está libre` : "Ese usuario ya existe"; el.className = ok ? "pf-bien" : "pf-mal"; }, 400);
      };
      $p("#pf-nombre").addEventListener("input", chkNombre);
      $p("#pf-user").addEventListener("input", chkUser);
      $p("#pf-cancel")?.addEventListener("click", () => render());
      $p("#pf-save").onclick = async () => {
        keep();
        const err = (t) => ($p("#pf-error").textContent = t);
        const n = PF.nombreDragValido(d.drag_name);
        if (!n.ok) return err(n.why);
        if (!PF.usuarioValido(d.username)) return err("Elige un usuario de 3 a 20 letras (minúsculas, números, punto o guion bajo)");
        if (nueva) { const r2 = PF.repartoValido(d.habilidades); if (!r2.ok) return err(r2.why); if (r2.usados < PF.PUNTOS_INICIO) return err(`Te faltan ${PF.PUNTOS_INICIO - r2.usados} puntos de habilidades por repartir`); }
        $p("#pf-save").disabled = true;
        const res = await NET().guardar({ username: d.username, drag_name: d.drag_name.trim().replace(/\s+/g, " "), frase: d.frase.trim(), estilo: d.estilo, ciudad: d.ciudad.trim(), color: d.color, marco: d.marco, modelo: d.modelo, habilidades: d.habilidades, ropa: d.ropa, publico: publico() });
        if (!res.ok) { $p("#pf-save").disabled = false; return err(res.error); }
        registrarDrag(res.perfil, true);
        Toast.show(nueva ? `✨ ¡Bienvenida, ${res.perfil.drag_name}!` : "💾 Guardado", nueva ? "Ya puedes jugar con ella en las temporadas personalizadas" : "Tu perfil está al día");
        if (nueva && typeof Confetti !== "undefined") Confetti.burst(1800);
        tab = "drag";
        render();
      };
    };
    draw();
  }

  // ------------------------------ Ver un perfil (el tuyo o el de otra) ------------------------------
  async function vistaPerfil(v, p, mia) {
    const net = NET();
    const pub = p.publico || {};
    let rel = null, amistad = null, bloqueada = false;
    if (!mia) {
      const [am, bl] = await Promise.all([net.amistades(), net.bloqueos()]);
      amistad = am.find((a) => a.from_id === p.user_id || a.to_id === p.user_id) || null;
      bloqueada = bl.some((x) => x.blocked === p.user_id);
      rel = bloqueada ? "bloqueada" : !amistad ? "nada" : amistad.status === "aceptada" ? "amiga" : amistad.from_id === net.yo ? "enviada" : "recibida";
    }
    const mio = mia ? null : await net.miPerfil();
    const habs = ATTRS.map((k) => `<div class="pf-hab"><span>${escP(ATTR_N[k])}</span><i style="--v:${(p.habilidades[k] || 0) / PF.TOPE}"></i><b>${p.habilidades[k] || 0}</b>${mio && rel === "amiga" ? `<em class="${(mio.habilidades[k] || 0) >= (p.habilidades[k] || 0) ? "pf-bien" : "pf-mal"}" title="La tuya">${mio.habilidades[k] || 0}</em>` : ""}</div>`).join("");
    const ropa = SLOTS.filter((k) => p.ropa && p.ropa[k]).map((k) => { const it = prenda(p.ropa[k]); return it ? `<div class="pf-ficha"><img src="${DFTC.prendaImg(it.id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><small>${SLOT_N[k]}</small>${escP(it.n)}</span></div>` : ""; }).join("");
    const acciones = mia
      ? `<button class="btn btn-primary" id="pf-edit">✏️ Editar</button>`
      : rel === "bloqueada" ? `<button class="btn btn-ghost" id="pf-unblock">Desbloquear</button>`
      : rel === "amiga" ? `<button class="btn btn-primary" id="pf-chat">💬 Escribir</button><button class="btn btn-ghost" id="pf-invite">🎟️ Invitar a mi sala</button><button class="btn btn-ghost" id="pf-quitar">Quitar amiga</button>`
      : rel === "enviada" ? `<button class="btn btn-ghost" disabled>⏳ Solicitud enviada</button><button class="btn btn-ghost" id="pf-quitar">Cancelar</button>`
      : rel === "recibida" ? `<button class="btn btn-primary" id="pf-aceptar">✅ Aceptar solicitud</button><button class="btn btn-ghost" id="pf-quitar">Rechazar</button>`
      : `<button class="btn btn-primary" id="pf-solicitar">➕ Mandar solicitud</button>`;
    v.innerHTML = `<div class="pf-card pf-perfil marco-${escP(p.marco || "liso")}" style="--pc:${escP(p.color || "#e0458f")}">
      ${mia ? "" : `<button class="btn btn-ghost small-btn" id="pf-back">← Volver</button>`}
      <div class="pf-top">
        <img class="pf-retrato" src="${retrato(p)}" alt="Retrato de ${escP(p.drag_name)}">
        <div>
          <p class="eyebrow">@${escP(p.username)}${p.ciudad ? ` · 📍 ${escP(p.ciudad)}` : ""}</p>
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
      ${(pub.ganadoras || []).length ? `<p class="pf-label">👑 Sus ganadoras</p><div class="pf-list">${pub.ganadoras.map((g) => `<span>👑 ${escP(g.reina)} <small>${escP(g.temporada)}</small></span>`).join("")}</div>` : ""}
      ${(pub.mejores || []).length ? `<p class="pf-label">📈 Mejores track records</p><div class="pf-list">${pub.mejores.map((g) => `<span>${escP(g.reina)} · PPE <b>${(g.ppe || 0).toFixed(2)}</b> <small>${escP(g.temporada)}${g.puesto ? ` · ${escP(g.puesto)}` : ""}</small></span>`).join("")}</div>` : ""}
      ${mio && rel === "amiga" ? `<p class="pf-label">⚖️ Comparadas</p><div class="pf-compara"><span>Tú: <b>${(mio.publico || {}).coronas || 0}</b> coronas · <b>${(mio.publico || {}).victorias || 0}</b> retos</span><span>${escP(p.drag_name)}: <b>${pub.coronas || 0}</b> coronas · <b>${pub.victorias || 0}</b> retos</span></div>` : ""}
      ${mia ? `<p class="muted pf-nota">Juega con ella en «All Stars a tu gusto» y en las salas personalizadas del multijugador. Tus amigas pueden meterla de rival en sus temporadas.</p>` : rel !== "bloqueada" ? `<div class="pf-peligro"><button class="btn btn-ghost small-btn" id="pf-block">🚫 Bloquear</button><button class="btn btn-ghost small-btn" id="pf-report">🚩 Denunciar</button></div>` : ""}
    </div>`;
    const go = (sel, fn) => { const el = $p(sel); if (el) el.onclick = fn; };
    go("#pf-back", () => render());
    go("#pf-edit", () => editor(v, p));
    go("#pf-solicitar", async () => { const r = await net.solicitar(p.user_id); Toast.show(r.ok ? "📨 Solicitud enviada" : "No se ha podido", r.ok ? `Cuando ${p.drag_name} acepte, seréis amigas` : r.error); vistaPerfil(v, p, false); });
    go("#pf-aceptar", async () => { await net.aceptar(amistad); Toast.show("👯 ¡Ahora sois amigas!", p.drag_name); vistaPerfil(v, p, false); });
    go("#pf-quitar", async () => { if (await askP(rel === "amiga" ? `¿Quitar a ${p.drag_name} de tus amigas?` : "¿Seguro?")) { await net.quitar(amistad); vistaPerfil(v, p, false); } });
    go("#pf-chat", () => chatView(v, p));
    go("#pf-invite", () => invitar(p));
    go("#pf-block", async () => { if (await askP(`¿Bloquear a ${p.drag_name}? Dejaréis de ser amigas y no podrá escribirte ni mandarte solicitudes.`)) { await net.bloquear(p.user_id); Toast.show("🚫 Bloqueada", p.drag_name); vistaPerfil(v, p, false); } });
    go("#pf-unblock", async () => { await net.desbloquear(p.user_id); vistaPerfil(v, p, false); });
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
    $p("#pf-back").onclick = () => { clearInterval(chatTimer); vistaPerfil(v, p, false); };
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
  const filaPerfil = (p, extra = "") => `<button class="pf-row" data-uid="${p.user_id}"><img src="${retrato(p)}" alt=""><span><b>${escP(p.drag_name)}</b><small>@${escP(p.username)}${p.ciudad ? ` · ${escP(p.ciudad)}` : ""}</small></span>${extra}</button>`;
  async function amigasView(v) {
    const net = NET();
    const [amigas, am, sin] = await Promise.all([net.amigas(), net.amistades(), net.sinLeer()]);
    const recibidas = am.filter((a) => a.status === "pendiente" && a.to_id === net.yo);
    const perfilesRec = (await Promise.all(recibidas.map((a) => net.perfil(a.from_id)))).filter(Boolean);
    v.innerHTML = `<div class="pf-card">
      ${perfilesRec.length ? `<p class="pf-label">📨 Solicitudes</p><div class="pf-rows">${perfilesRec.map((p) => filaPerfil(p, `<em class="pf-chip">Quiere ser tu amiga</em>`)).join("")}</div>` : ""}
      <p class="pf-label">👯 Tus amigas</p>
      ${amigas.length ? `<div class="pf-rows">${amigas.map((p) => filaPerfil(p, sin[p.user_id] ? `<b class="pf-badge">${sin[p.user_id]} 💬</b>` : "")).join("")}</div>` : `<p class="muted">Aún no tienes amigas. Búscalas por su usuario en «Buscar».</p>`}
    </div>`;
    v.querySelectorAll("[data-uid]").forEach((x) => (x.onclick = async () => { const p = await net.perfil(x.dataset.uid); if (p) vistaPerfil(v, p, false); }));
  }
  function buscarView(v) {
    const net = NET();
    v.innerHTML = `<div class="pf-card"><p class="pf-label">🔎 Busca por usuario</p><input id="pf-q" maxlength="20" placeholder="Escribe un usuario, p. ej. pablojvm" autocomplete="off"><div class="pf-rows" id="pf-res"></div></div>`;
    let t = 0;
    const q = $p("#pf-q");
    q.focus();
    q.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(async () => {
        const res = await net.buscar(q.value);
        const box = $p("#pf-res");
        if (!box) return;
        box.innerHTML = q.value.length < 2 ? "" : res.length ? res.map((p) => filaPerfil(p)).join("") : `<p class="muted">Nadie con ese usuario.</p>`;
        box.querySelectorAll("[data-uid]").forEach((x) => (x.onclick = () => { const p = res.find((r) => r.user_id === x.dataset.uid); if (p) vistaPerfil(v, p, false); }));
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
      if (n > 0) { Rudollars.add(n); Toast.show(`💵 +${n} rudollars`, "Por tu papel en la temporada de una amiga"); }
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
      habilidades: { ...p.habilidades }, drag: { uid: p.user_id, username: p.username, mia: !!mia, estilo: p.estilo, ciudad: p.ciudad, color: p.color, modelo: p.modelo },
    };
    const i = QUEENS.findIndex((x) => x.id === id);
    if (i >= 0) QUEENS[i] = q; else QUEENS.push(q);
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
    if (yo) registrarDrag(yo, true);
    const amigas = await net.amigas().catch(() => []);
    amigas.forEach((p) => registrarDrag(p, false));
    pintaBadge();
  }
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
