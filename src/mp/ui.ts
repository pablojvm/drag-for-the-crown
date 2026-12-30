// Pantallas de la temporada en directo (dentro de la pantalla del modo historia, con su propio flujo)
import { lalaElimina } from "../core/lala";
import { INVITADAS, invitadaPorId, criticasInvitada, resumenInvitada } from "../core/invitadas";
import { casilla, esRetoFinal, ppeTxt } from "../core/track";
import { codigoHTML, idDeNombre } from "../core/codigos";
import { llamadaJurado } from "../core/llamada";
import { APERTURA_FINAL, decisionFinal } from "../core/critica-final";
import { corazonesTxt } from "../core/dinamicas";
import { puntos, BRACKET_NOMBRES } from "../core/alianzas";
import { FICHAS, REPLICAS, replicaTxt, memoriaTxt, yaDicho, type Replica, type JuezId } from "../core/jueces";
import { Room, wakeServer, liveGet } from "./room";
import { attrsDeTipo } from "./engine-core";
import { xpDeLabels } from "../core/nivel";
import { carousel } from "../ui/carousel";
import { ask } from "../ui/confirm";
import { numEp, columnasTrack, type ColTrack, ultimoDuelo, mcOf, rpPlayers, capOf, brPhase, brVisibles, pjPhase, draftPool, FINALES, finalVoters, type FinalFmt, type LzMatch, type DuelMove, DUEL_STEP_MS, DURACION, IA_EXTRA, FORMATOS, topeEpisodio, alivePlayers, aliveKeys, standings, ppeOf, planCats, isWatch, isP, idOf, pkey, type RoomState, type Engine, type Ritmo, type Formato, type DragInfo } from "./model";

const W = window as any;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T | null;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const api = () => W.Story.mp;
// Cada reina con el look de la temporada de la sala (en All Stars, sus fotos de All Stars)
let homeOf: Map<string, string> | null = null;
const homeSeason = (id: string) => { if (!homeOf) homeOf = new Map((api().allQueens() as { id: string; season: string }[]).map((x) => [x.id, x.season])); return homeOf.get(id); };
const Q = (id: string, season?: string) => { const se = season || room?.state?.season; return api().queen(id, se === "custom" ? homeSeason(id) : se) || { id, name: id, photo: "", sprite: "" }; };

const engine = (): Engine => ({
  retos: () => api().retos(),
  categorias: () => api().categorias(),
  rivalScore: (q, t) => api().rivalScore(q, t),
  simLS: (a, b) => api().simLS(a, b),
  critique: (t, l, n, look, extra) => api().critique(t, l, n, look, extra),
  queenName: (id) => Q(id).name,
  rnd: Math.random,
  repesca: () => api().repescaReto(),
  minis: () => api().minis(),
  miniScore: (q, id) => api().miniScore(q, id),
});
// ------------------------------ Drags de los perfiles ------------------------------
// Tu drag (la de tu perfil) y las de tus amigas que ya tiene cargadas el juego
const myDragId = (): string => { const p = W.DFTC_PERFIL?.local?.(); return p ? `perfil-${p.username}` : ""; };
const isDrag = (id: string) => /^perfil-/.test(id);
const dragInfo = (id: string): DragInfo | null => {
  const q = ((W.Perfil?.drags?.() || []) as any[]).find((x) => x.id === id);
  if (!q || !q.habilidades) return null;
  return { name: q.name, h: q.habilidades, color: q.drag?.color || "#e0458f", modelo: q.drag?.modelo || 0, ropa: q.drag?.ropa || {}, frase: q.quote || "", estilo: q.drag?.estilo || "", ciudad: q.drag?.ciudad || "", uid: q.drag?.uid || "" };
};
const dragsSeen = new Map<string, string>();
// Las drags que hay en la sala se cargan en el juego (para verlas y, si lleva la sala un navegador, para jugarlas)
function syncDrags(s: RoomState) {
  if (!W.Perfil || !s.drags) return;
  Object.entries(s.drags).forEach(([id, d]) => {
    const k = JSON.stringify(d);
    if (dragsSeen.get(id) === k) return;
    dragsSeen.set(id, k);
    if (id === myDragId()) return; // la tuya ya está (con tus datos)
    W.Perfil.registrarDrag({ user_id: d.uid || "", username: id.slice(7), drag_name: d.name, frase: d.frase, estilo: d.estilo, ciudad: d.ciudad, color: d.color, modelo: d.modelo, ropa: d.ropa, habilidades: d.h }, false);
  });
}
// Lo que se ha jugado cada semana (para que tu drag suba lo que ha trabajado)
function apuntaReto(s: RoomState) {
  if (!s.reto || !s.ep || s.phase === "lobby") return;
  const k = `dftc-mp-tipos:${s.code}`;
  const m = W.store?.get(k, {}) || {};
  if (m[s.ep] !== s.reto.tipo) { m[s.ep] = s.reto.tipo; W.store?.set(k, m); }
}
// Al acabar: tu drag sube (como en el modo historia) y, si llevas la sala, las drags de amigas que hacían de rival reciben su aviso
function perfilFin(s: RoomState) {
  if (!W.Perfil || s.season !== CUSTOM) return;
  const mine = pkey(room.me);
  const me = s.players.find((p) => p.id === room.me);
  if (me?.queen && me.queen === myDragId()) {
    const tipos = W.store?.get(`dftc-mp-tipos:${s.code}`, {}) || {};
    const subidas: string[] = [];
    const tr = (s.track[mine] || {}) as Record<string, string>;
    const pasos = Object.entries(tr).map(([ep, lab]) => W.Perfil.crecerDrag({ etiqueta: lab, attrsReto: tipos[ep] ? attrsDeTipo(tipos[ep]) : [] }));
    Object.values(tr).filter((l) => l === "BTM2" || l === "BTM3").forEach(() => pasos.push(W.Perfil.crecerDrag({ lipsyncGanado: true })));
    Promise.all(pasos).then((r) => { r.forEach((x: string[]) => subidas.push(...x)); if (subidas.length) W.Toast?.show(`💪 ${Q(me.queen!).name} ha mejorado`, [...new Set(subidas)].map((k) => W.DFTC?.ATTR_NAMES?.[k] || k).join(", ")); });
  }
  if (room.isHost && s.drags) {
    const st = standings(s);
    const out = Object.keys(s.drags).filter((id) => !s.players.some((p) => p.queen === id)).map((id) => {
      const labels = Object.values(s.track[pkey(id)] || s.track[id] || {}) as string[];
      const row = st.find((x) => x.key === id || idOf(x.key) === id);
      return { id, puesto: row?.place || "", wins: labels.filter((l) => l === "WIN" || l === "BWIN").length, corona: s.champion === id || s.champion2 === id || labels.includes("WINNER"), labels };
    });
    if (out.length) W.Perfil.avisarRivales("Partida personalizada del multijugador", out);
  }
}

// Reparto de la sala: el de la temporada o, en la personalizada, las jugadoras + las rivales elegidas (o al azar al empezar)
const CUSTOM = "custom";
const castOfRoom = (s: RoomState): string[] => {
  if (s.cast) return s.cast;
  if (s.season !== CUSTOM) return castOf(s.season);
  const mine = s.players.map((p) => p.queen).filter(Boolean) as string[];
  return [...mine, ...(s.custom?.rivals || []).filter((q) => !mine.includes(q))];
};
const seasons = () => (W.allSeasons() as any[]).filter((s) => !s.special && s.cast && s.cast.length >= 5 && /^es/.test(s.id));
const castOf = (id: string) => (W.seasonById(id)?.cast || []) as string[];

// Solo pruebas: ?mpfast acorta todos los tiempos
if (new URLSearchParams(location.search).has("mpfast")) Object.values(DURACION).forEach((d: Record<string, number>) => Object.keys(d).forEach((k) => (d[k] = d[k] > 0 ? Math.max(4, Math.round(d[k] / 4)) : 0)));
const room = new Room(engine, castOf);
let chatLog: { name: string; text: string; me?: boolean }[] = [];
let playing: { ep: number; phase: string } | null = null;
// Lip syncs ya bailados: hasta que llega el estado con tu entrega puede llegar otro más viejo (de otra jugadora, del reloj...),
// y sin esto se volvía a lanzar el mismo lip sync. Se recuerda por sala, episodio, fase y ronda.
const lsSent = new Set<string>();
const lsKey = (s: RoomState) => `${s.code}:${s.ep}:${s.phase}:${s.finalStage ?? ""}:${s.lala?.round ?? ""}:${(s.pairs || []).map((p) => p.a + "-" + p.b).join(",")}`;
const lsDone = (s: RoomState): boolean => !!(s.subs[room.me] || {}).ls || lsSent.has(lsKey(s));
const sendLs = (s: RoomState, won: boolean, score: number) => { lsSent.add(lsKey(s)); playing = null; room.submit({ ls: { won, score } }); };
let begun = false;
let timer = 0;
const myName = () => room.state?.players.find((p) => p.id === room.me)?.name || (W.store?.get("dftc-name", "") || "").trim() || "Reina";

function shell(on: boolean) {
  $("#screen-story")!.classList.toggle("mp", on);
  if (on) $("#story-exit")!.innerHTML = "<i>←</i><span>Salir de la sala</span>";
  if (on) W.UI.show("story");
}
const body = () => $("#story-body")!;
const keyName = (s: RoomState, k: string) => {
  if (!isP(k)) return Q(idOf(k)).name;
  const p = s.players.find((x) => x.id === idOf(k));
  return p ? `${Q(p.queen || "").name}` : "?";
};
const keyPlayer = (s: RoomState, k: string) => (isP(k) ? s.players.find((x) => x.id === idOf(k))?.name : null);
const keyQueen = (s: RoomState, k: string) => (isP(k) ? s.players.find((x) => x.id === idOf(k))?.queen || "" : idOf(k));
const face = (s: RoomState, k: string, cls = "") => `<span class="mp-face ${cls} ${k === pkey(room.me) ? "me" : ""}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><b>${esc(keyName(s, k))}</b>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k))}</small>` : ""}</span>`;

function header(s: RoomState | null) {
  const ex = $("#story-exit");
  if (ex && $("#screen-story")?.classList.contains("mp")) ex.innerHTML = s && !s.paused ? "<i>←</i><span>Salir de la sala</span>" : "<i>←</i><span>Volver</span>";
  const se = s ? W.seasonById(s.season) : null;
  $("#story-season")!.textContent = s ? `👯 Temporada en directo · ${s.season === CUSTOM ? `Personalizada · ${FORMATOS[(s.fmt || "normal") as Formato].n}` : se ? se.name : ""} · Sala ${s.code}` : "👯 Temporada en directo";
  const title: Record<string, string> = { lobby: "Sala de espera", maletas: "Maletas", cajas: "El Roscón de Reinas", lalaparuza: "Lalaparuza", anuncio: `Episodio ${s ? numEp(s) : ""}`, mini: "Minirreto", equipos: s?.groups && s.groups.ep === s.ep ? (s.groups.size === 2 ? "Las parejas" : "Los grupos") : "Las parejas", reto: s?.reto?.titulo || "El reto", pasarela: "Pasarela", resultados: "Las críticas", untucked: "Untucked", veredicto: "El veredicto", lipsync: s && s.fmt === "winners" ? "Lip sync por la estrella" : s && s.fmt === "allstars" ? "Lip sync por el poder" : s?.triple ? "Lip sync a tres bandas" : s && brPhase(s) ? "Lip sync por la victoria" : s && pjPhase(s) && (s.bottom || []).length >= 3 ? "Lip sync por parejas" : "Lip sync for your life", decision: "Los pintalabios", quien: "¿Quién hace el lip sync?", pintalabios: "El pintalabios", comodin: s?.twist ? ({ suerte: "La reina de la suerte", corazon: "El corazón", moneda: "La moneda", bloqueo: "El bloqueo", corte: "El corte del top 4" } as Record<string, string>)[s.twist.kind] : "Momento clave", sorpresa: "¡Sorpresa!", track: "Track record", reencuentro: "El reencuentro", finalistas: s?.fmt === "brackets" && s.br?.final ? "La Lalaparuza" : "Las finalistas", votacion: "Votan las eliminadas", final: "Gran final", corona: "¡Tenemos ganadora!", mvq: "Los puntos MVQ" };
  $("#story-ep")!.innerHTML = `${esc(s ? (s.paused ? "Pausada" : title[s.phase]) : "Multijugador")} <span class="mp-timer" id="mp-timer"></span>`;
  // Pausa (con acuerdo de todas): solo con la temporada en marcha
  let pb = $("#mp-pause");
  const canPause = !!s && !["lobby", "corona"].includes(s.phase) && !s.paused;
  if (!pb && canPause) { pb = document.createElement("button"); pb.id = "mp-pause"; pb.className = "hud-btn"; pb.innerHTML = "<i>⏸️</i><span>Pausar</span>"; $("#story-exit")?.before(pb); }
  if (pb) { pb.hidden = !canPause; pb.toggleAttribute("disabled", !!s?.pause); pb.title = s?.pause ? "Votando la pausa..." : "Proponer pausar y guardar"; }
  if (s?.pause) $("#story-ep")!.innerHTML += ` <span class="mp-timer">⏸️ Votando pausa (${Object.keys(s.pause.votes).length}/${s.players.length})</span>`;
}
function tickTimer() {
  const s = room.state, el = $("#mp-timer");
  if (!el) return;
  if (s && !s.deadline && s.ritmo === "libre" && !["lobby", "corona"].includes(s.phase)) { el.textContent = "∞ sin límite"; el.classList.remove("hurry"); return; }
  if (!s || !s.deadline || s.phase === "lobby" || s.phase === "corona") { el.textContent = ""; return; }
  const left = Math.max(0, Math.ceil((s.deadline - room.now()) / 1000));
  el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  el.classList.toggle("hurry", left <= 15);
}

// Que la tarjeta quepa en la pantalla: si no cabe, se hace scroll dentro de ella
function fitCard(card: HTMLElement) {
  const fit = () => {
    if (!card.isConnected) return removeEventListener("resize", fit);
    card.style.removeProperty("max-height");
    card.style.removeProperty("overflow-y");
    const r = card.getBoundingClientRect(), k = r.height / (card.offsetHeight || r.height) || 1;
    const room = (innerHeight - Math.max(0, r.top) - 12) / k;
    if (card.offsetHeight > room) {
      card.style.setProperty("max-height", `${Math.max(320, room)}px`, "important");
      card.style.setProperty("overflow-y", "auto", "important");
    }
  };
  addEventListener("resize", fit);
  requestAnimationFrame(fit);
}

// ---------------------------------- Sin sala: crear o unirse ----------------------------------
function entry() {
  shell(true);
  header(null);
  const online = !!(W.DFTC_NET && W.DFTC_NET.enabled);
  const iaOk = !!api().iaReady();
  body().innerHTML = `
    <div class="story-card mp-entry">
      <h3>Una temporada con tus amigas, a la vez</h3>
      ${recordHTML()}
      <p class="muted">Cada una es una reina; el resto del reparto lo juega el juego.${online ? "" : " <b>Sin servidor:</b> de momento solo funciona entre pestañas de este navegador."}</p>
      <div class="mp-toprow">
        <label class="mp-field">Tu nombre <input id="mp-name" maxlength="12" value="${esc(myName())}"></label>
        <div class="mp-join">
          <span class="mp-lbl">¿Tienes un código?</span>
          <div class="mp-join-row"><input id="mp-code" maxlength="5" placeholder="ABCDE" autocapitalize="characters" aria-label="Código de la sala"><button class="btn btn-primary" id="mp-join">Unirse</button></div><p class="mp-code-av" id="mp-code-av" role="alert"></p>
        </div>
      </div>
      ${liveHTML()}${savedHTML()}
      <div class="mp-create">
        <h4>O crea una sala: elige temporada</h4>
        <div class="car mp-car" id="mp-seasons" aria-roledescription="carrusel" aria-label="Temporadas">
          <button type="button" class="mode-arrow car-prev prev" aria-label="Temporada anterior">‹</button>
          <div class="car-track mp-track">${seasons().map((se) => { const cover = (W.PORTADAS || {})[se.id]; return `<button type="button" class="mp-season" data-id="${se.id}" aria-label="${esc(se.name)}" style="${cover ? `background-image:url('${cover}')` : ""}"><span class="mps-top"><b>${esc(se.name)}</b></span><span class="mps-faces">${(se.cast as string[]).slice(0, 7).map((id) => `<i style="background-image:url('${Q(id, se.id).photo}')"></i>`).join("")}</span><span class="mps-cast">${se.cast.length} reinas</span></button>`; }).join("")}<button type="button" class="mp-season mp-custom" data-id="${CUSTOM}" aria-label="Partida personalizada"><span class="mps-top"><b>Personalizada</b><small>Tú eliges</small></span><span class="mps-faces">${api().allQueens().slice(0, 7).map((x: any) => `<i style="background-image:url('${Q(x.id, x.season).photo}')"></i>`).join("")}</span><span class="mps-cast">Reinas de todas las temporadas · cualquier dinámica</span></button></div>
          <button type="button" class="mode-arrow car-next next" aria-label="Temporada siguiente">›</button>
          <div class="car-dots modes-dots" role="tablist"></div>
        </div>
        <div class="mp-createrow">
  <div class="mp-ritmo" role="radiogroup" aria-label="Ritmo">
          <button type="button" role="radio" data-r="normal"><b>Normal</b><small>${Math.round(topeEpisodio("normal") / 60)} min por episodio</small></button>
          <button type="button" role="radio" data-r="rapido"><b>Rápido</b><small>${Math.round(topeEpisodio("rapido") / 60)} min por episodio</small></button>
          <button type="button" role="radio" data-r="libre"><b>Sin límite</b><small>Se espera a todas</small></button>
        </div>
          ${iaOk ? `<label class="mp-ia"><input type="checkbox" id="mp-ia" ${W.store?.get("dftc-mp-ia", true) ? "checked" : ""}><span><b>✍️ Retos con IA</b><small>Cada una puede escribir sus frases (el reto dura más)</small></span></label>` : ""}
          <button class="btn btn-primary" id="mp-create">Crear sala</button>
        </div>
      </div>
    </div>`;
  const nm = () => { const v = ($("#mp-name") as HTMLInputElement).value.trim().slice(0, 12) || "Reina"; W.store?.set("dftc-name", v); return v; };
  fitCard($(".mp-entry") as HTMLElement);
  const car = carousel($("#mp-seasons")!, { storageKey: "dftc-mp-season", keys: () => !!$("#mp-seasons") });
  let ritmo: Ritmo = (W.store?.get("dftc-mp-ritmo", "normal") as Ritmo) || "normal";
  const pickRitmo = (r: Ritmo) => { ritmo = r; W.store?.set("dftc-mp-ritmo", r); document.querySelectorAll<HTMLElement>(".mp-ritmo [data-r]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.r === r))); };
  pickRitmo(["normal", "rapido", "libre"].includes(ritmo) ? ritmo : "normal");
  document.querySelectorAll<HTMLElement>(".mp-ritmo [data-r]").forEach((b) => (b.onclick = () => pickRitmo(b.dataset.r as Ritmo)));
  const seasonEls = document.querySelectorAll<HTMLElement>(".mp-season");
  $("#mp-create")!.onclick = () => {
    const id = seasonEls[Math.max(0, car.active)].dataset.id!;
    const ia = iaOk && !!($("#mp-ia") as HTMLInputElement | null)?.checked;
    W.store?.set("dftc-mp-ia", ia);
    // El nombre se lee antes de cambiar la pantalla (después ya no está el campo)
    const name = nm();
    if (id === CUSTOM) return customSetup(name, ritmo, ia);
    body().innerHTML = `<div class="story-card"><h3>Abriendo la sala...</h3></div>`;
    room.create(name, id, ritmo, { fmt: api().formato(id), ia });
  };
  $("#mp-join")!.onclick = () => {
    const inp = $("#mp-code") as HTMLInputElement, c = inp.value.trim().toUpperCase(), av = $("#mp-code-av")!;
    // Código a medias: se dice, en vez de no hacer nada (#61)
    if (!/^[A-Z]{5}$/.test(c)) { av.textContent = c ? "El código tiene 5 letras." : "Escribe el código de la sala: son 5 letras."; inp.setAttribute("aria-invalid", "true"); inp.focus(); return; }
    room.join(c, nm());
    body().innerHTML = `<div class="story-card"><h3>Entrando en la sala ${esc(c)}...</h3><button class="btn btn-ghost" id="mp-join-no">Cancelar</button></div>`;
    $("#mp-join-no")!.onclick = () => { room.cancelar(); entry(); };
  };
  ($("#mp-code") as HTMLInputElement).oninput = (ev) => { $("#mp-code-av")!.textContent = ""; (ev.target as HTMLElement).removeAttribute("aria-invalid"); };
  const back = $("#mp-back"); if (back) back.onclick = exit;
  // Partidas pausadas: un solo botón. Primero intenta entrar en la sala por si otra ya la ha reabierto; si no existe, la reabre ella.
  document.querySelectorAll<HTMLElement>("[data-resume]").forEach((b) => (b.onclick = () => {
    const sv = savedAll()[b.dataset.resume!];
    if (!sv) return;
    pendingLocal = sv.local;
    body().innerHTML = `<div class="story-card"><h3>Volviendo a la sala ${esc(sv.state.code)}...</h3></div>`;
    room.continuar(sv.state, sv.me, sv.name, sv.sig);
  }));
  const lv = $("#mp-live");
  if (lv) lv.onclick = () => {
    const L = liveGet();
    if (!L) return entry();
    pendingLocal = loadLocal(L.code);
    body().innerHTML = `<div class="story-card"><h3>Volviendo a la sala ${esc(L.code)}...</h3></div>`;
    room.rejoin(L.code, L.name, L.me);
  };
  document.querySelectorAll<HTMLElement>("[data-forget]").forEach((b) => (b.onclick = () => ask("La partida guardada se borrará de este dispositivo.", { title: "¿Borrar la partida guardada?", ok: "Borrar", icon: "🗑️", danger: true }).then((y) => { if (y) { savedPut(b.dataset.forget!, null); entry(); } })));
}
// Partida personalizada: dinámica, cuántas reinas y cómo se eligen las rivales
// Cómo es cada dinámica: su color y tres claves para entenderla de un vistazo
const FMT_LOOK: Record<Formato, { c: string; c2: string; reglas: string[] }> = {
  normal: { c: "#ff3d9a", c2: "#ff9a3d", reglas: ["Reto y pasarela cada semana", "Las dos peores, al lip sync", "La que pierde se va a casa"] },
  allstars: { c: "#e0245e", c2: "#7a1fa2", reglas: ["Las dos mejores bailan por el poder", "Cada una guarda en secreto su pintalabios", "La ganadora manda a casa a una del bottom"] },
  winners: { c: "#f5b700", c2: "#ff6b3d", reglas: ["Aquí no se va nadie", "El top 2 baila por la estrella y bloquea", "Las 4 con más estrellas, a la final"] },
  repesca: { c: "#2bb8d6", c2: "#6a5cff", reglas: ["Cuando quedan siete, vuelven las eliminadas", "Monólogo por parejas", "Lip sync a tres bandas: se salva una"] },
  suerte: { c: "#2fbf71", c2: "#00a6a6", reglas: ["Un trozo del Roscón de Reinas esconde la reina de la suerte", "Salva a quien quiera, una sola vez", "Y quien saque el haba, gafada (es broma)"] },
  corazon: { c: "#ff4d6d", c2: "#c2127f", reglas: ["Todas empezáis con medio corazón", "Cada eliminada deja el suyo a una compañera", "Con uno entero, salvas a una del bottom"] },
  moneda: { c: "#c9a227", c2: "#8a5a00", reglas: ["Bottom de tres cada semana", "Cara: las salvadas votan a quién salvar", "Cruz: votan a quién condenar"] },
  parejas: { c: "#ff3d9a", c2: "#ffb000", reglas: ["Parejas fijas con nombre propio", "La misma nota para las dos", "Las dos peores parejas: lip sync, y se va la pareja entera"] },
  brackets: { c: "#e0458f", c2: "#7b3fc4", reglas: ["Tres brackets con alianzas por parejas", "Pasa la mitad de cada bracket", "Final: vuelve una y Lalaparuza por eliminatorias"] },
};
/** Color de cada pareja (All Stars en parejas) en el track record */
const PJ_COLOR = ["#e0458f", "#d99a1f", "#1fa9a3", "#8a5bd6", "#f0705a", "#2f9e62", "#3b82c4", "#c0143c", "#7f8c99"];
/** Color y nombre del grupo de una reina en el track record: su bracket o su pareja. */
function grpOfKey(s: RoomState, k: string): [string, string] {
  const bi = s.br ? s.br.groups.findIndex((g) => g.includes(k)) : -1;
  if (bi >= 0) return [BR_COLOR[bi % 3], ""];
  const pi = s.pj ? s.pj.pairs.findIndex((p) => p.includes(k)) : -1;
  if (pi >= 0) return [PJ_COLOR[pi % PJ_COLOR.length], s.pj!.names[pi] || ""];
  return ["", ""];
}
/** Color de cada bracket en el track record (como en los All Stars 10 y 11), el mismo que en el modo historia. */
const BR_COLOR = ["#e0458f", "#e98a1e", "#7b3fc4"];
function customSetup(name: string, ritmo: Ritmo, ia: boolean) {
  let fmt: Formato = (W.store?.get("dftc-mp-cfmt", "allstars") as Formato) || "allstars";
  let pick: "elegidas" | "azar" = W.store?.get("dftc-mp-cpick", "azar") === "elegidas" ? "elegidas" : "azar";
  // De 6 a 14 reinas; el All Stars por brackets, siempre 18 (tres brackets de seis, como en el programa)
  const MAXQ = 14, BRACKETS_Q = 18;
  let chosen = Math.max(6, Math.min(MAXQ, +(W.store?.get("dftc-mp-csize", 10) || 10)));
  // All Stars en parejas: siempre un número par (si no, una reina se quedaría sin pareja)
  const sizeFor = (f: Formato) => (f === "brackets" ? BRACKETS_Q : f === "parejas" ? Math.min(MAXQ, chosen + (chosen % 2)) : chosen);
  let size = sizeFor(fmt);
  // Unas caras de muestra para el reparto (cambian al abrir la pantalla)
  const muestra = (api().allQueens() as { id: string; season?: string }[]).map((x) => [Math.random(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]).slice(0, 18);
  const facesHTML = (nuevas = -1) => Array.from({ length: size }, (_, i) => {
    const cls = i >= nuevas && nuevas >= 0 ? " nueva" : "";
    return i === 0
      ? `<i class="me" title="Tú"><span>Tú</span></i>`
      : pick === "azar" ? `<i class="q${cls}" style="--d:${nuevas >= 0 ? 0 : i}"><span>?</span></i>` : `<i class="${cls}" style="--d:${nuevas >= 0 ? 0 : i};background-image:url('${Q(muestra[(i - 1) % muestra.length].id, muestra[(i - 1) % muestra.length].season).photo}')"></i>`;
  }).join("");
  // Una reina de una temporada con esa dinámica, de fondo en el panel (recortada); si no hay, el emoji
  const conFmt = (W.allSeasons() as any[]).filter((se) => se.cast && se.cast.length);
  const fotoFmt = {} as Record<Formato, { src: string; name: string } | null>;
  (Object.keys(FORMATOS) as Formato[]).forEach((k) => {
    const ses = conFmt.filter((se) => api().formato(se.id) === k && (k !== "normal" || (!se.special && /^es\d/.test(se.id))));
    let ids = ses.flatMap((se) => (se.cast as string[]).map((id) => [id, se.id] as const));
    // All Winners: una de las ganadoras de las temporadas de España
    if (!ids.length && k === "winners") ids = conFmt.filter((se) => !se.special && /^es\d/.test(se.id)).map((se) => [se.cast[se.cast.length - 1] as string, se.id] as const);
    const r = ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
    const q = r ? Q(r[0], r[1]) : null;
    fotoFmt[k] = q && q.sprite ? { src: q.sprite, name: q.name } : null;
    if (fotoFmt[k]) new Image().src = fotoFmt[k]!.src; // precargada, para que no aparezca a trozos
  });
  const heroHTML = () => {
    const L = FMT_LOOK[fmt], F = FORMATOS[fmt], ft = fotoFmt[fmt];
    return `${ft ? `<img class="mp-cs-queen" src="${ft.src}" alt="" aria-hidden="true">` : `<span class="mp-cs-big" aria-hidden="true">${F.icon}</span>`}
            <p class="mp-cs-kicker">La dinámica</p>
            <h3>${esc(F.n)}</h3>
            <p class="mp-cs-desc">${esc(F.d)}</p>
            <ul class="mp-cs-rules">${L.reglas.map((r, i) => `<li style="--i:${i}">${esc(r)}</li>`).join("")}</ul>`;
  };
  const L0 = FMT_LOOK[fmt], F0 = FORMATOS[fmt];
  body().innerHTML = `
      <div class="story-card mp-entry mp-customset" style="--fc:${L0.c};--fc2:${L0.c2}">
        <p class="eyebrow">✨ Partida personalizada · reinas de todas las temporadas</p>
        <div class="mp-cs">
          <div class="mp-cs-list" role="radiogroup" aria-label="Dinámica">${(Object.keys(FORMATOS) as Formato[]).map((k) => `<button type="button" role="radio" class="mp-fmt ${k === fmt ? "on" : ""}" data-f="${k}" aria-checked="${k === fmt}" style="--fc:${FMT_LOOK[k].c};--fc2:${FMT_LOOK[k].c2}"><span class="mp-fmt-ic">${FORMATOS[k].icon}</span><b>${esc(FORMATOS[k].n)}</b></button>`).join("")}</div>
          <div class="mp-cs-hero pop" aria-live="polite"><div class="mp-cs-in">${heroHTML()}</div></div>
        </div>
        <div class="mp-cs-cast">
          <div class="mp-cs-castinfo">
            <b>El reparto</b>
            <div class="mp-cs-seg" role="radiogroup" aria-label="Rivales">
              <button type="button" role="radio" data-p="azar" aria-checked="${pick === "azar"}">🎲 Al azar</button>
              <button type="button" role="radio" data-p="elegidas" aria-checked="${pick === "elegidas"}">👑 Las elijo yo</button>
            </div>
            <small class="mp-cs-pickinfo"></small>
          </div>
          <div class="mp-cs-faces" aria-hidden="true">${facesHTML()}</div>
          <div class="mp-size"><span>Reinas</span><span><button type="button" class="round-btn" data-s="-1" aria-label="Menos reinas">−</button><b class="mp-cs-n">${size}</b><button type="button" class="round-btn" data-s="1" aria-label="Más reinas">+</button></span></div>
        </div>
        <div class="row"><button class="btn btn-ghost" id="mp-cback">Volver</button><button class="btn btn-primary mp-cs-go" id="mp-ccreate"><span class="mp-cs-goic">${F0.icon}</span> Crear sala</button></div>
      </div>`;
  const card = $(".mp-customset") as HTMLElement;
  // Que la tarjeta quepa en la pantalla: si no cabe, se hace scroll dentro (en portátiles con poca altura se salía)
  fitCard(card);
  const hero = $(".mp-cs-hero") as HTMLElement;
  const calma = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let swap = 0;
  const cast = () => {
    ($(".mp-cs-pickinfo") as HTMLElement).textContent = (pick === "azar" ? "Las rivales se sortean al empezar." : "Las eliges en la sala, antes de empezar.") + (fmt === "brackets" ? " Este modo es siempre con 18." : "");
    document.querySelectorAll<HTMLElement>("[data-p]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.p === pick)));
    ($(".mp-cs-n") as HTMLElement).textContent = String(size);
    const fijo = fmt === "brackets";
    (document.querySelector('[data-s="-1"]') as HTMLButtonElement).disabled = fijo || size <= 6;
    (document.querySelector('[data-s="1"]') as HTMLButtonElement).disabled = fijo || size >= MAXQ;
    ($(".mp-size") as HTMLElement).title = fijo ? "Este modo se juega siempre con 18 reinas" : "";
  };
  cast();
  // Cambiar de dinámica: los colores se funden de una a otra y el texto se cruza, sin repintar la pantalla
  const setFmt = (k: Formato) => {
    if (k === fmt) return;
    fmt = k;
    W.store?.set("dftc-mp-cfmt", fmt);
    const L = FMT_LOOK[fmt];
    card.style.setProperty("--fc", L.c);
    card.style.setProperty("--fc2", L.c2);
    document.querySelectorAll<HTMLElement>("[data-f]").forEach((b) => { const on = b.dataset.f === fmt; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
    ($(".mp-cs-goic") as HTMLElement).textContent = FORMATOS[fmt].icon;
    // El All Stars por brackets se juega con 18 (tres brackets de seis): se propone al elegirlo
    // El All Stars por brackets va siempre con 18; al salir de él, vuelve el número que tenías
    const n = sizeFor(fmt);
    if (n !== size) { size = n; ($(".mp-cs-faces") as HTMLElement).innerHTML = facesHTML(); }
    cast();
    const id = ++swap;
    const viejo = hero.querySelector(".mp-cs-in:not(.out)") as HTMLElement | null;
    const nuevo = document.createElement("div");
    nuevo.className = "mp-cs-in in entra";
    nuevo.innerHTML = heroHTML();
    hero.querySelectorAll(".mp-cs-in.out").forEach((n) => n.remove());
    if (viejo && !calma) {
      viejo.classList.add("out");
      setTimeout(() => viejo.remove(), 320);
    } else viejo?.remove();
    hero.appendChild(nuevo);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (id === swap) nuevo.classList.remove("in"); }));
    setTimeout(() => nuevo.classList.remove("entra"), 700);
  };
  document.querySelectorAll<HTMLElement>("[data-f]").forEach((b) => (b.onclick = () => setFmt(b.dataset.f as Formato)));
  document.querySelectorAll<HTMLElement>("[data-p]").forEach((b) => (b.onclick = () => {
    if (pick === b.dataset.p) return;
    pick = b.dataset.p as any; W.store?.set("dftc-mp-cpick", pick);
    ($(".mp-cs-faces") as HTMLElement).innerHTML = facesHTML();
    cast();
  }));
  document.querySelectorAll<HTMLElement>("[data-s]").forEach((b) => (b.onclick = () => {
    if (fmt === "brackets") return;
    const antes = size;
    size = chosen = Math.max(6, Math.min(MAXQ, size + +b.dataset.s! * (fmt === "parejas" ? 2 : 1)));
    if (size === antes) return;
    W.store?.set("dftc-mp-csize", size);
    const f = $(".mp-cs-faces") as HTMLElement;
    if (size > antes) f.insertAdjacentHTML("beforeend", facesHTML(antes).split("</i>").slice(antes, size).map((x) => x + "</i>").join(""));
    else f.lastElementChild?.remove();
    cast();
  }));
  $("#mp-cback")!.onclick = entry;
  $("#mp-ccreate")!.onclick = () => {
    if (fmt === "winners" && !(api().myWinners() as unknown[]).length) { W.Toast?.show?.("👑 All Winners", "Gana al menos una temporada en el modo historia para presentarte con tu ganadora."); return; }
    room.create(name, CUSTOM, ritmo, { fmt, ia, custom: { pick, size, rivals: [] } });
  };
}
// Partida en curso (se cerró la pestaña, se recargó o se cortó): volver a entrar con la misma reina
function liveHTML() {
  const L = liveGet();
  if (!L || savedAll()[`${L.code}:${L.me}`]) return "";
  return `<div class="mp-saved mp-live"><h4>▶️ Partida en curso</h4><div class="mp-saved-row"><span><b>Sala ${esc(L.code)}</b> · ${esc(L.name)}<small>Se cortó o cerraste la pestaña. Vuelve con tu misma reina.</small></span><span class="mp-saved-btns"><button class="btn btn-primary" id="mp-live">Volver a la sala</button></span></div></div>`;
}
function savedHTML() {
  const list = Object.values(savedAll()).sort((a, b) => b.date - a.date);
  if (!list.length) return "";
  return `<div class="mp-saved"><h4>⏸️ Partidas pausadas</h4>${list.map((sv) => { const se = W.seasonById(sv.state.season); const mine = sv.state.players.find((p) => p.id === sv.me); return `<div class="mp-saved-row"><span><b>${esc(se?.name || sv.state.season)}</b> · sala ${esc(sv.state.code)} · episodio ${sv.state.ep} · ${esc(sv.name)}<small>${esc(sv.state.players.map((p) => p.name).join(", "))}${mine?.queen ? ` · tú: ${esc(Q(mine.queen, sv.state.season).name)}` : ""}</small></span><span class="mp-saved-btns"><button class="btn btn-primary" data-resume="${esc(sv.state.code)}:${esc(sv.me)}">Continuar</button><button class="btn btn-ghost small-btn" data-forget="${esc(sv.state.code)}:${esc(sv.me)}" aria-label="Borrar">🗑️</button></span></div>`; }).join("")}</div>`;
}

// ---------------------------------- Con sala ----------------------------------
const AS = (s: RoomState) => s.fmt === "allstars";
// Quién se salva antes de las críticas y quién las recibe (en orden alfabético de clave: que el orden no delate posiciones)
const callOf = (s: RoomState) => {
  const crit = new Set((s.crit || []).map((c) => c.key));
  const keys = (s.rows || []).map((r) => r.key).sort();
  const judged = keys.filter((k) => crit.has(k)), safe = keys.filter((k) => !crit.has(k));
  return { safe, judged, allCrit: !safe.length && s.fmt !== "winners" && keys.length <= 6 };
};
/** All Stars en parejas: los nombres de las parejas de esas reinas (cada pareja una vez). */
const pjNames = (s: RoomState, ks: string[]) => {
  const pj = s.pj;
  if (!pj) return ks.map((k) => keyName(s, k));
  const out: string[] = [];
  ks.forEach((k) => { const i = pj.pairs.findIndex((p) => p.includes(k)); const n = i >= 0 ? pj.names[i] : keyName(s, k); if (!out.includes(n)) out.push(n); });
  return out;
};
const pjList = (s: RoomState, ks: string[]) => pjNames(s, ks).join(", ").replace(/, ([^,]*)$/, " y $1");
const names = (s: RoomState, ks: string[]) => ks.map((k) => keyName(s, k)).join(", ").replace(/, ([^,]*)$/, " y $1");
const SPEAKER: Record<string, string> = { Supremme: "host", "Supremme de Luxe": "host", "Ana Locking": "judge", "Javier Ambrossi": "ambrossi", "Javier Calvo": "calvo", ...Object.fromEntries(INVITADAS.map((i) => [i.n, `inv-${i.id}`])) };
/** La jueza invitada de esta semana (si la hay). */
const invDe = (s: RoomState) => (s.inv && s.inv.ep === s.ep ? invitadaPorId(s.inv.id) : null);
/** Veredicto: lo que la invitada ha movido la nota de cada jugadora. */
const invNota = (s: RoomState) => { const inv = s.inv?.ef ? invDe(s) : null; if (!inv) return ""; const t = resumenInvitada((s.rows || []).filter((r) => isP(r.key)).map((r) => ({ nombre: keyName(s, r.key), ef: s.inv!.ef![r.key] || 0 }))); return `<p class="muted">${inv.e} <b>${esc(inv.n)}</b> se ha fijado en ${esc(inv.mira)}: ${t ? esc(t) : "os deja a todas como estabais"}.</p>`; };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const hostName = (s: RoomState) => s.players.find((p) => p.id === s.host)?.name || "la anfitriona";
/** Rellena los huecos de los textos de siempre ({reto}, {temporada}...) para que todas lean lo mismo. */
const fillTxt = (s: RoomState, t: string) => t.replace(/\{reto\}/g, s.reto?.titulo || "").replace(/\{temporada\}/g, W.seasonById(s.season)?.name || "").replace(/\{yo\}/g, "reinas").replace(/\{r\d\}/g, "reina");

// ------------------------------ Guardar y reanudar ------------------------------
const SAVED_KEY = "dftc-mp-saved";
type Saved = { state: RoomState; me: string; name: string; local: any; date: number; sig?: string };
// Una clave por partida y jugadora (así dos pestañas o dos guardados a la vez no se pisan)
const savedAll = (): Record<string, Saved> => {
  const out: Record<string, Saved> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || "";
      if (!k.startsWith(SAVED_KEY + ":")) continue;
      const v = JSON.parse(localStorage.getItem(k) || "null");
      if (v && v.state) out[k.slice(SAVED_KEY.length + 1)] = v;
    }
  } catch { /* almacenamiento no disponible */ }
  return out;
};
const savedPut = (id: string, v: Saved | null) => { try { if (v) localStorage.setItem(`${SAVED_KEY}:${id}`, JSON.stringify(v)); else localStorage.removeItem(`${SAVED_KEY}:${id}`); } catch { /* sin espacio */ } };
// Las maletas de cada una viven en su navegador: se guardan al prepararlas por si se recarga la página
const localKey = (code: string) => `dftc-mp-local-${code}-${room.me}`;
const saveLocal = (code: string) => { try { localStorage.setItem(localKey(code), JSON.stringify(api().local())); } catch { /* sin espacio */ } };
const loadLocal = (code: string) => { try { return JSON.parse(localStorage.getItem(localKey(code)) || "null"); } catch { return null; } };

// Con IA, la anfitriona pide las críticas a los agentes de cada juez (una vez por episodio; si tardan o fallan, siguen las de siempre)
let juecesAsked = "";
function juecesAsk(s: RoomState) {
  const id = `${s.code}:${s.ep}`;
  if (!room.isHost || juecesAsked === id) return;
  juecesAsked = id;
  const ep = s.ep;
  let done = false;
  const send = (items: { key: string; lines: [string, string][]; mem: { j: string; t: string; consejo?: string }[] }[]) => { if (done) return; done = true; if (room.state && room.state.ep === ep && room.state.phase === "resultados") room.juecesIA(ep, items); };
  setTimeout(() => send([]), 30000);
  const items = (s.crit || []).filter((c) => c.ops && c.javi).map((c) => {
    const mem = s.jueces?.[c.key] || { mem: {}, sim: {} };
    const memTxt = (j: JuezId) => memoriaTxt(mem, j, ep), dicho = (j: JuezId) => yaDicho(mem, j, ep);
    return { key: c.key, nombre: keyName(s, c.key), nivel: c.nivel, partes: c.partes, javi: c.javi, ops: c.ops, pelea: c.pelea || null, mem: { host: memTxt("host"), judge: memTxt("judge"), [c.javi!]: memTxt(c.javi!) }, dicho: { host: dicho("host"), judge: dicho("judge"), [c.javi!]: dicho(c.javi!) }, sim: mem.sim };
  });
  Promise.resolve(api().juecesIA?.({ temporada: W.seasonById?.(s.season)?.name || "Temporada", ep, reto: s.reto?.titulo || "", cat: s.reto?.cat?.n, items }))
    .then((r: any) => send(Array.isArray(r) ? r : []))
    .catch(() => send([]));
}
// Con IA, la anfitriona pide también la reacción de cada juez a las réplicas
const repAsked = new Set<string>();
function repAsk(s: RoomState) {
  if (!s.ia || !room.isHost) return;
  Object.entries(s.replicas || {}).forEach(([k, x]) => {
    const id = `${s.code}:${x.ep}:${k}`;
    if (x.ep !== s.ep || x.ia || repAsked.has(id)) return;
    repAsked.add(id);
    const c = (s.crit || []).find((cc) => cc.key === k);
    Promise.resolve(api().replicaIA?.({ j: x.j, nombre: keyName(s, k), op: c?.ops?.[x.j] || c?.op, frase: replicaTxt(x.r, x.j), efecto: x.e }))
      .then((t: string | null) => { if (t) room.repIA(k, t); })
      .catch(() => {});
  });
}
// Réplicas al jurado: la tuya (si te toca contestar) y las de las demás esta semana
function replicasHTML(s: RoomState, pjW: boolean): string {
  const k = pkey(room.me);
  const mc = (s.crit || []).find((c) => c.key === k);
  const mine = s.replicas?.[k];
  const pide = !pjW && mc?.rep && !(mine && mine.ep === s.ep)
    ? `<div class="mp-rep"><p><b>¿Le contestas a ${esc(FICHAS[mc.rep].nombre)}?</b> <small class="muted">Se acordará las próximas semanas.</small></p><div class="choice-col">${(Object.keys(REPLICAS) as Replica[]).map((r) => `<button class="btn btn-ghost" data-rep="${r}">${esc(replicaTxt(r, mc.rep!))}</button>`).join("")}</div></div>`
    : "";
  const hechas = Object.entries(s.replicas || {}).filter(([, x]) => x.ep === s.ep);
  const lista = hechas.length ? `<div class="mp-crit">${hechas.map(([kk, x]) => `<div class="mp-crit-row">${face(s, kk)}<div><p><b>${esc(keyName(s, kk))}:</b> «${esc(replicaTxt(x.r, x.j))}»</p><p><b>${esc(FICHAS[x.j].nombre)}:</b> ${esc(x.t.replace(/\{yo\}/g, keyName(s, kk)))} ${x.e > 0 ? "💗" : x.e < 0 ? "🥶" : ""}</p></div></div>`).join("")}</div>` : "";
  return pide + lista;
}

// ------------------------------ Pantallas que lleva la anfitriona ------------------------------
// La anfitriona pasa cada línea y cada tarjeta; las demás ven exactamente lo mismo que ella.
let typedKey = "";
// Tarjetas que se intercalan entre las frases del guion (la línea lleva "@nombre" como hablante)
const SIREN = (ctl: string) => `<div class="story-card siren-card"><div class="siren-light">🚨</div><p class="siren-msg">📢 «¡Agárrate las bragas, marichocho!»</p><p class="muted">Suena la sirena del taller...</p>${ctl}</div>`;
function watch(s: RoomState, set: string, build: () => [string, string][], card: () => string, after?: () => void) {
  api().scene(set);
  const key = `${s.ep}:${s.phase}:${s.finalStage || 0}`;
  if (!s.script || s.script.key !== key) {
    if (room.isHost) { room.script(key, build().map(([w, t]) => [w, fillTxt(s, t)] as [string, string])); return; }
    return info(`<p class="muted">${esc(hostName(s))} está preparando la siguiente pantalla...</p>`);
  }
  const { lines, i } = s.script;
  const ctl = room.isHost
    ? `<button class="btn btn-primary mp-next" id="mp-next">${i < lines.length ? "Seguir ▸" : "Continuar ▸"}</button>`
    : `<p class="mp-follow">${room.away.has(s.host) ? `${esc(hostName(s))} se ha desconectado` : `👑 ${esc(hostName(s))} lleva el ritmo`}</p>`;
  if (i < lines.length) {
    const [who, txt] = lines[i];
    if (who.startsWith("@")) {
      if (who === "@lala" && s.lala) {
        body().innerHTML = `<div class="story-card mp-card lz-card"><p class="eyebrow">🏆 Lalaparuza · así ha quedado</p><h3>💔 ${esc(names(s, s.lala.bottom || []))}</h3>${lzBracket(s)}<div class="mp-hostbar">${ctl}</div></div>`;
        return;
      }
      if (who === "@call") {
        const { safe, judged } = callOf(s);
        const mine = pkey(room.me), alive = (s.rows || []).some((r) => r.key === mine);
        body().innerHTML = `<div class="story-card mp-card call"><p class="eyebrow">${esc(s.reto?.titulo || "")} · ${s.lala?.done ? "el torneo ha terminado" : "la pasarela ha terminado"}</p><h3>Supremme tiene algo que deciros...</h3>${judged.length ? `<p><b>${s.fmt === "winners" ? "Reciben las críticas del jurado" : safe.length ? "Las mejores y las peores de hoy" : "Todas recibís valoración"}</b></p><div class="call-faces">${judged.map((k) => face(s, k)).join("")}</div>` : ""}${safe.length ? `<p><b>Estáis a salvo</b></p><div class="call-faces safe">${safe.map((k) => face(s, k)).join("")}</div>` : ""}${alive ? `<p class="call-me">${safe.includes(mine) ? "✨ Estás a salvo esta semana." : "👀 Te toca escuchar al jurado."}</p>` : ""}<div class="mp-hostbar">${ctl}</div></div>`;
        return;
      }
      body().innerHTML = who === "@siren" ? SIREN(`<div class="mp-hostbar">${ctl}</div>`) : `<div class="story-card mp-card">${revealHTML(s)}<div class="mp-hostbar">${ctl}</div></div>`;
      if (who === "@siren" && typedKey !== `${key}:${i}`) { typedKey = `${key}:${i}`; const snd = (window as any).Sound; snd && snd.countdown && snd.countdown(true); }
      return;
    }
    const paso = who.startsWith("paso:") ? who.slice(5).split("+") : null;
    const w = api().speaker(paso ? "host" : who);
    const lineKey = `${key}:${i}`;
    body().innerHTML = `
      <div class="dlg mp-dlg">
        ${w.img ? `<img class="dlg-char ${w.side}${paso ? " cede" : ""}" src="${esc(w.img)}" alt="">` : ""}
        ${paso ? `<div class="dlg-paso n${paso.length}">${paso.map((k) => `<img src="${esc(api().speaker(`q:${keyQueen(s, k)}`).img)}" alt="">`).join("")}</div>` : ""}
        <div class="dlg-box">
          <p class="dlg-name">${esc(w.name)} <small>${esc(w.role)}</small></p>
          <p class="dlg-text"></p>
          <div class="mp-dlg-foot"><span class="mp-dlg-count">${i + 1}/${lines.length}</span>${ctl}</div>
        </div>
      </div>`;
    const el = body().querySelector<HTMLElement>(".dlg-text")!;
    if (typedKey === lineKey) el.textContent = txt;
    else { typedKey = lineKey; typeText(el, txt); }
    if (room.isHost) body().querySelector(".dlg")!.addEventListener("click", hostStep);
    return;
  }
  // La corona es el final: ahí ya no hay «Continuar», solo «Salir»
  info(`${card()}${s.phase === "corona" ? "" : `<div class="mp-hostbar">${ctl}</div>`}`, after);
}
let typing = 0;
function typeText(el: HTMLElement, full: string) {
  clearInterval(typing);
  let n = 0;
  typing = window.setInterval(() => { n += 2; el.textContent = full.slice(0, n); if (n >= full.length) clearInterval(typing); }, 20);
}
function hostStep(e?: Event) {
  if (e && (e.target as HTMLElement).closest?.("input, textarea, form, .mp-chat")) return;
  if (room.isHost && room.state && isWatch(room.state.phase)) room.next();
}
document.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest?.("#mp-next")) { e.stopPropagation(); hostStep(); } }, true);
document.addEventListener("keydown", (e) => {
  if (!room.state || !room.isHost || !$("#screen-story")?.classList.contains("mp") || document.querySelector(".app-ask")) return;
  if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
  if ((e.code === "Space" || e.code === "Enter") && isWatch(room.state.phase) && (document.querySelector(".mp-dlg") || document.querySelector("#mp-next"))) { e.preventDefault(); hostStep(); }
});

/** Lo que solo sabe cada una: la suerte, sus corazones, sus estrellas, si está bloqueada o su pareja de monólogo. */
function myStatus(s: RoomState) {
  const k = pkey(room.me);
  const out: string[] = [];
  if (s.fmt === "suerte" && s.luck === k) out.push("🍀 Tienes la reina de la suerte. Solo tú lo sabes: podrás usarla antes de un lip sync.");
  if (s.fmt === "corazon" && s.hearts?.[k]) out.push(`❤️ Tienes ${corazonesTxt(s.hearts[k])}.`);
  if (s.fmt === "winners") { out.push(`Llevas ${s.stars?.[k] || 0} ${(s.stars?.[k] || 0) === 1 ? "Legendary Legend Star" : "Legendary Legend Stars"}. Semana ${s.ep} de ${s.weeks}.`); if (s.block && s.block.ep === s.ep && s.block.id === k) out.push(`🚫 ${keyName(s, s.block.by)} te ha bloqueado: esta semana no puedes ganar estrella.`); }
  const rp = s.rp && s.rp.ep === s.ep ? s.rp.pairs.find((p) => p.c === k || p.o === k) : undefined;
  if (rp) { const mate = rp.c === k ? rp.o : rp.c; out.push(mate ? `🎙️ Tu pareja de monólogo: ${keyName(s, mate)}${rp.o === k ? ". Si ganáis, ¡vuelves!" : ""}` : "🎙️ Haces el monólogo sola."); }
  return out.length ? `<div class="mp-status">${out.map((t) => `<p>${/^Llevas \d+ Legendary/.test(t) ? LL + " " : ""}${esc(t)}</p>`).join("")}</div>` : "";
}
// All Stars por brackets: en pantalla, solo el bracket de las jugadoras (los otros compiten fuera de cámara)
function brView(s: RoomState): RoomState {
  const v = brVisibles(s);
  if (!v) return s;
  return { ...s, rows: s.rows?.filter((r) => v.has(r.key)), pairs: s.pairs?.filter((p) => v.has(p.a) || v.has(p.b)), mini: s.mini && s.mini.rank ? { ...s.mini, rank: s.mini.rank.filter((k) => v.has(k)) } : s.mini };
}
const vivas = (s: RoomState) => { const v = brVisibles(s); return aliveKeys(s).filter((k) => !v || v.has(k)); };
// La clave con la que se apunta lo que se está jugando (la Lalaparuza va por rondas)
const playingPhase = (s: RoomState): string => (s.phase === "lalaparuza" ? `lalaparuza${s.lala?.round ?? 0}` : s.phase);
function render(s0: RoomState) {
  syncDrags(s0);
  apuntaReto(s0);
  const s = brView(s0);
  repAsk(s);
  header(s);
  heartModal(s);
  const mine = s.players.find((p) => p.id === room.me);
  // Pausa: con el sí de todas se guarda y se sale
  if (s.paused && room.resumeOnJoin) { room.resumeOnJoin = false; room.reanudar(); return info(`<p class="eyebrow">▶️ Reanudando</p><h3>Volviendo a la temporada...</h3>`); }
  if (s.paused) return pausedOut(s0); // (el estado entero: la vista de los brackets es solo para pantalla)
  room.resumeOnJoin = false;
  if (s.pause) askPause(s);
  // Cambió la fase: si estaba jugando algo de otra fase, se corta
  if (playing && (playing.ep !== s.ep || playing.phase !== playingPhase(s))) { api().abort(); playing = null; }
  if (s.phase !== "lobby" && !begun) {
    const cast = castOfRoom(s);
    const q = mine?.queen || cast[0];
    api().begin(q, s.season, cast.filter((x) => x !== q), { ia: !!s.ia, local: pendingLocal || loadLocal(s.code) });
    pendingLocal = null;
    begun = true;
  }
  if (begun) api().setEp(s.ep, vivas(s).map((k) => keyQueen(s, k)).filter((x) => x && x !== mine?.queen));
  const me = mine && mine.alive && mine.queen ? mine : null;
  const sub = s.subs[room.me] || {};
  if (s.phase === "lobby") { api().scene("werkroom"); return lobby(s); }
  if (s.phase === "maletas") return maletas(s, me);
  if (s.phase === "cajas") { api().scene("werkroom"); return cajas(s, me); }
  // La ganadora del capítulo anterior (reparte papeles en el Rusical): "me" si eres tú
  function prevWinner(s: RoomState): string | null {
    const k = Object.keys(s.track).find((k) => ["WIN", "BWIN"].includes((s.track[k] || {})[s.ep - 1]) && aliveKeys(s).includes(k));
    return !k ? null : k === pkey(room.me) ? "me" : keyQueen(s, k);
  }
  if (s.phase === "anuncio") {
    const rv = revealOf(s);
    return watch(s, "werkroom", () => {
      // Como en la historia: suena la sirena, entra Supremme y, en All Stars, pregunta por el pintalabios que no se vio
      const base: [string, string][] = api().announceLines(s.ep, s.season);
      const lines: [string, string][] = [["@siren", ""], ...base.slice(0, 1), ...(rv ? [["host", `Antes de nada... ${keyName(s, rv.by)}, la semana pasada no llegamos a verlo. ¿A quién habías elegido tú?`], ["@reveal", ""]] as [string, string][] : []), ...base.slice(1)];
      // El rumor: lo suelta una reina del juego y otra da la pista de en qué se fija
      const inv = invDe(s), cot = aliveKeys(s).filter((k) => !isP(k));
      if (inv) { const a = cot.length ? pick(cot) : null, b = cot.filter((k) => k !== a); const rumor: [string, string][] = a ? [[`q:${idOf(a)}`, inv.rumor], [`q:${idOf(b.length ? pick(b) : a)}`, inv.pista]] : [["host", `Ya habréis oído el rumor: esta semana viene ${inv.n}. Se fija en ${inv.mira}.`]]; lines.unshift(...rumor); }
      // La pasarela no se dice aquí: la anuncia Supremme después del reto («La categoría es...»)
      // Giros de final de temporada
      if (s.immune && s.immune.ep === s.ep) lines.push(["host", `${keyName(s, s.immune.key)}, tú eres la primera finalista: esta semana no puedes caer al bottom. Eso sí, ganar... también puedes ganar.`]);
      if (s.finalistaEp === s.ep) lines.push(["host", "Y atención, reinas: la ganadora del reto de hoy será la primera finalista de la temporada. Y la semana que viene no podrá caer al bottom."]);
      if (s.paseEp === s.ep) lines.push(["host", "Y una cosa más: la ganadora del reto de hoy se lleva el pase directo a la gran final."], ["judge", "Mientras las demás se lo juegan todo, ella esperará en la final. Merece la pena ganar hoy."]);
      if (s.finalRun) lines.splice(1, 0, ["host", `¡Reinas, bienvenidas a la gran final! ${names(s, aliveKeys(s))}: una de vosotras se llevará la corona esta noche.`], ["judge", "Un último reto y una última pasarela. Las dos mejores se jugarán la corona en un lip sync."]);
      if (AS(s) && s.ep === 1) lines.push(["host", "Recordad: esto es un All Stars. Las dos mejores de cada semana harán un lip sync por el poder, y antes cada una elegirá en secreto su pintalabios."]);
      // Partida personalizada: se presenta la dinámica elegida
      // All Stars en parejas: solo la sorpresa (cómo se decide la final se anuncia al final de la temporada)
      if (s.fmt === "parejas" && s.ep === 1) lines.splice(1, 0, ["host", "¡Bienvenidas al All Stars!"], ["host", "Para esta edición os traemos una sorpresa..."], ["host", "¡Competiréis en parejas!"]);
      else if (s.season === CUSTOM && s.ep === 1) lines.splice(1, 0, ["host", `¡Bienvenidas a una temporada muy especial! Reinas de todas las ediciones... y la dinámica: ${FORMATOS[(s.fmt || "normal") as Formato].n}.`], ["judge", FORMATOS[(s.fmt || "normal") as Formato].d]);
      if (s.fmt === "suerte" && s.ep === 1) {
        lines.push(["host", "Ya habéis cogido vuestro trozo de roscón. Quien tenga la reina de la suerte podrá salvar a quien quiera del lip sync, una vez. Y es secreto: que nadie diga nada."]);
        const hb = s.boxes?.haba != null ? s.boxes.owners?.[s.boxes.haba] : undefined;
        if (hb) lines.push(["host", `Eso sí, el haba se canta: ¡${keyName(s, hb)} se la ha llevado! Gafada, reina. Es broma... o no.`]);
      }
      if (s.rp && s.rp.ep === s.ep) {
        const mc = mcOf(s);
        lines.splice(1, 0, ["host", "Reinas, hoy no estáis solas. ¡Que pasen las eliminadas!"], ["host", "Cada una de vosotras hará un monólogo con una de ellas. La eliminada de la pareja ganadora... vuelve a la competición. Y las tres peores parejas: lip sync a tres bandas, se salva una."], ...(mc ? [["host", `${keyName(s, mc)}, tú ganaste la semana pasada: esta semana no compites. Serás nuestra maestra de ceremonias.`] as [string, string]] : []));
      }
      // Supremme cierra siempre el anuncio del reto con su frase
      if (!s.finalRun) lines.push(["host", "¡Y no, la, caguéis!"]);
      return lines;
    }, () => `${heartChoice(s)}${myStatus(s)}<p class="eyebrow">Episodio ${numEp(s)}${s.fmt && s.fmt !== "normal" ? ` · ${FORMATOS[s.fmt as Formato].icon} ${FORMATOS[s.fmt as Formato].n}` : ""}</p><h3>${esc(s.reto!.titulo)}</h3><p>${esc(s.reto!.desc)}</p>${s.reto!.cat ? `<p class="muted">👠 Después del reto, pasarela: la categoría se anuncia entonces.</p>` : ""}${s.ia ? `<p class="muted">✍️ Con IA: puedes hacerlo en directo, escribiendo tus frases.</p>` : ""}<p class="muted">Quedan ${aliveKeys(s).length} reinas. ${s.reto!.tipo === "lalaparuza" ? "Hoy no hay taller ni pasarela: lip syncs eliminatorios, ronda a ronda." : s.ritmo === "libre" ? "Sin límite de tiempo: se espera a que entreguéis todas." : `Para jugar el reto tenéis ${Math.round(((DURACION[s.ritmo].reto * (s.ia ? IA_EXTRA : 1)) / 60))} minutos.`}</p>`);
  }
  if (s.phase === "mini" && s.mini) return miniPhase(s, me);
  if (s.phase === "equipos") return equiposPhase(s);
  if (s.phase === "reto") {
    api().scene("werkroom");
    miniToast(s);
    // Segunda Oportunidrag: cada una con su pareja; las eliminadas también juegan su monólogo
    const rp = s.rp && s.rp.ep === s.ep ? s.rp.pairs.find((p) => p.c === pkey(room.me) || p.o === pkey(room.me)) : undefined;
    const outPlays = !!rp && rp.o === pkey(room.me);
    // La maestra de ceremonias presenta: no hace monólogo
    if (me && mcOf(s) === pkey(room.me)) return info(`<p class="eyebrow">🎤 Maestra de ceremonias</p><h3>Esta semana presentas tú</h3><p>Ganaste el reto anterior: no compites y estás a salvo. Las demás hacen su monólogo por parejas con las eliminadas.</p><p class="muted">Esperando a que terminen...</p>${skipBtn(s)}`);
    const partnerKey = rp ? (outPlays ? rp.c : rp.o) : null;
    if ((me || outPlays) && sub.reto == null && sub.final == null) return play(s, "reto", (el) => api().play(s.reto!.tipo, s.reto!.titulo, el, (raw: number, jury: string) => {
      const data = s.reto!.noRunway ? { reto: raw, jury, final: api().finalScore(s.reto!.tipo, raw, null, !!jury) } : { reto: raw, jury };
      playing = null; room.submit(data);
    }, { partner: partnerKey ? keyQueen(s, partnerKey) : null, out: outPlays, giver: prevWinner(s), ...myGroup(s) }));
    return waiting(s, "reto");
  }
  if (s.phase === "pasarela") {
    api().scene("stage");
    if (me && sub.final == null) return play(s, "pasarela", (el) => api().runway(el, s.reto!.cat!.n, (walk: number) => {
      const mineSub = room.state!.subs[room.me] || {};
      const raw = mineSub.reto ?? 30;
      playing = null; saveLocal(s.code); room.submit({ walk: Math.round(walk), final: api().finalScore(s.reto!.tipo, raw, walk, !!mineSub.jury) });
    }));
    return waiting(s, "pasarela");
  }
  if (s.phase === "resultados") {
    // Con IA: antes de las críticas, cada juez (un agente por juez) escribe las suyas desde la anfitriona
    if (s.ia && s.critIA !== s.ep && (s.crit || []).some((c) => c.ops)) {
      juecesAsk(s);
      return info(`<p class="eyebrow">⚖️ El jurado delibera</p><h3>Cada juez está escribiendo sus críticas...</h3><div class="ia-dots"><i></i><i></i><i></i></div>`);
    }
    // Como en la historia: primero se dice quién está a salvo y quiénes son las mejores y las peores; luego, sus críticas
    const { safe, judged, allCrit } = callOf(s);
    // La jueza invitada comenta a cada reina en su turno, con el resto del jurado (la misma frase en todas las pantallas)
    const inv = s.inv?.ef ? invDe(s) : null, invK = inv ? `inv-${inv.id}` : "";
    const invC = inv ? criticasInvitada(inv, judged.map((k) => ({ key: k, nombre: keyName(s, k), ef: s.inv!.ef![k] || 0 })), s.ep * 7 + inv.n.length, s.fmt === "winners") : {};
    const invDice = (k: string) => (invC[k] ? [invC[k]] : []);
    const invP = (k: string) => invDice(k).map((t) => `<p><b>${esc(inv!.n)}:</b> ${esc(t)}</p>`).join("");
    return watch(s, "panel", () => {
      const sh = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
      const n = (s.rows || []).length;
      // «Ya no hay salvadas» se explica solo la primera semana que pasa
      const prevN = Object.keys(s.track).filter((k) => (s.track[k] || {})[s.ep - 1]).length;
      // (en los brackets se valora a todas desde el principio: no hay «a partir de ahora»)
      const firstAll = allCrit && !brPhase(s) && (s.ep === 1 || prevN > 6);
      const pjW = pjPhase(s) && !!s.gcrit?.length;
      // Supremme nombra a un grupo, reina a reina (o pareja a pareja): "paso:" lleva a las que dan el paso al frente
      const grupos = (ks: string[]) => sh(pjW ? pjNames(s, ks).map((nombre) => ({ nombre, keys: ks.filter((k) => pjNames(s, [k])[0] === nombre) })) : ks.map((k) => ({ nombre: keyName(s, k), keys: [k] })));
      const llama = llamadaJurado({ salvadas: grupos(safe), juzgadas: grupos(judged), llamaSalvadas: Math.random() < 0.5, quedan: firstAll ? n : 0, winners: s.fmt === "winners", parejas: pjW, torneo: !!s.lala?.done })
        .map((x): [string, string] => [x.keys ? `paso:${x.keys.join("+")}` : "host", x.t]);
      // Lalaparuza: primero, cómo ha quedado el cuadro
      const lz: [string, string][] = s.lala?.done ? [["host", `${names(s, s.lala.bottom || [])}: habéis perdido todos vuestros duelos.`], ["@lala", ""]] : [];
      const lines: [string, string][] = s.finalRun ? APERTURA_FINAL.slice() : [...lz, ...llama, ["@call", ""]];
      if (safe.length) lines.push(["host", "Jurado, es vuestro turno."]);
      if (inv) lines.push(["host", `Esta semana nos acompaña en el jurado... ¡${inv.n}!`], [invK, inv.entrada]);
      // Por grupos: primero cada grupo, por su nombre
      // En parejas, el jurado valora a cada pareja (no una a una)
      // (solo las parejas que reciben valoración: las salvadas ya se han ido al backstage)
      if (pjW) { s.gcrit!.filter((g) => g.keys.some((k) => judged.includes(k))).forEach((g) => { g.lines.forEach(([who, t]) => lines.push([SPEAKER[who] || "host", t])); g.keys.forEach((k) => invDice(k).forEach((t) => lines.push([invK, t]))); }); return lines; }
      if (s.gcrit?.length) { lines.push(["host", "Vamos a empezar por los grupos."]); s.gcrit.forEach((g) => g.lines.forEach(([who, t]) => lines.push([SPEAKER[who] || "host", t]))); lines.push(["host", "Y ahora, una a una."]); }
      (s.crit || []).forEach((c) => { c.lines.forEach(([who, t]) => lines.push([SPEAKER[who] || "host", t])); invDice(c.key).forEach((t) => lines.push([invK, t])); });
      return lines;
    }, () => `<p class="eyebrow">Las críticas del jurado</p>${replicasHTML(s, pjPhase(s) && !!s.gcrit?.length)}${(s.gcrit || []).filter((g) => !(pjPhase(s) && s.gcrit?.length) || g.keys.some((k) => judged.includes(k))).map((g) => `<div class="mp-crit-row mp-gcrit"><div class="call-faces">${g.keys.map((k) => face(s, k)).join("")}</div><div><p><b>${esc(g.name)}</b></p>${g.lines.map(([who, t]) => `<p><b>${esc(who)}:</b> ${esc(t)}</p>`).join("")}${pjPhase(s) ? g.keys.map(invP).join("") : ""}</div></div>`).join("")}<div class="mp-crit">${(pjPhase(s) && s.gcrit?.length ? [] : s.crit || []).map((c) => `<div class="mp-crit-row">${face(s, c.key)}<div>${c.lines.map(([who, t]) => `<p><b>${esc(who)}:</b> ${esc(t)}</p>`).join("")}${invP(c.key)}</div></div>`).join("")}</div>`, () =>
      document.querySelectorAll<HTMLElement>("[data-rep]").forEach((b) => (b.onclick = () => room.replica(b.dataset.rep!))));
  }
  if (s.phase === "untucked") return untucked(s);
  if (s.phase === "veredicto") {
    const rows = s.rows || [];
    const of = (l: string) => rows.filter((x) => x.label === l).map((x) => x.key);
    const AW = s.fmt === "winners";
    // All Winners: las del top 2 (sin bloquear) ya salen con su insignia
    const grp = (labs: string[], t: string, cls: string) => { const r = rows.filter((x) => labs.includes(x.label)); return r.length ? `<div class="v-row ${cls}"><b>${t}</b><div class="call-faces">${r.map((x) => (AW && x.label === "TOP2" ? faceLL(s, x.key) : face(s, x.key))).join("")}</div></div>` : ""; };
    const btm = [...of("BTM2"), ...of("BTM3")];
    const triple = btm.length === 3;
    const block = s.block && s.block.ep === s.ep ? s.block : null;
    if (s.finalRun) return watch(s, "panel", () => [...decisionFinal({ ganadora: keyName(s, rows[0].key), pasan: of("TOP2").map((k) => keyName(s, k)), pase: s.pase ? keyName(s, s.pase) : null, fuera: of("3ª").map((k) => keyName(s, k)) })],
      () => `<p class="eyebrow">👑 Gran final · las decisiones del jurado</p><div class="verdict"><div class="v-row win"><b>👑 Gana el último reto</b><div class="call-faces">${face(s, rows[0].key)}</div></div>${grp(["TOP2"], "💋 Lip sync por la corona", "high")}${grp(["3ª"], "💔 Hasta aquí", "btm")}</div>`);
    // All Stars en parejas: se gana y se pierde en pareja (nada de «doble victoria» ni de premios para una sola)
    if (pjPhase(s)) {
      // Cada pareja en su tarjeta (nombre arriba, las dos debajo), todas iguales; la etiqueta, en una columna fija
      const grpP = (labs: string[], t: string, cls: string) => {
        const ks = rows.filter((x) => labs.includes(x.label)).map((x) => x.key);
        if (!ks.length) return "";
        const pj = s.pj;
        const grupos: string[][] = [];
        ks.forEach((k) => { const p = pj?.pairs.find((x) => x.includes(k)); const g = grupos.find((x) => p && x.some((y) => p.includes(y))); if (g) g.push(k); else grupos.push([k]); });
        return `<div class="v-row pj-vrow ${cls}"><b>${t}</b><div class="pj-vcards">${grupos.map((g) => `<div class="pj-vcard"><span class="pj-vname">${esc(pjList(s, g))}</span><div class="pj-vfaces">${g.map((k) => face(s, k)).join("")}</div></div>`).join("")}</div></div>`;
      };
      const nb = pjNames(s, btm).length;
      return watch(s, "panel", () => [["host", "Reinas, he tomado algunas decisiones."], ["host", `${pjList(s, of("WIN"))}, ¡enhorabuena, habéis ganado el reto!`], ...(of("HIGH").length ? [["host", `${pjList(s, of("HIGH"))}: buen trabajo, estáis a salvo.`] as [string, string]] : []), ["host", nb >= 2 ? `${pjList(s, btm)}: sois las dos peores parejas de la semana. Cada pareja elegirá quién hace el lip sync, y la pareja que pierda puede irse a casa.` : `${pjList(s, btm)}: es la hora del lip sync for your life.`]],
        () => `<p class="eyebrow">Las decisiones del jurado</p><div class="verdict">${grpP(["WIN"], "👑 Pareja ganadora del reto", "win")}${grpP(["HIGH"], "✨ Buen trabajo, estáis a salvo", "high")}${grpP(["SAFE"], "🙂 A salvo", "high")}${grpP(["LOW"], "😬 A salvo... por los pelos", "low")}${grpP(["BTM2", "BTM3"], "💔 Bottom: las dos peores parejas", "btm")}</div>`);
    }
    // All Stars por brackets: el top 2 del bracket se juega la victoria; nadie se va a casa
    if (brPhase(s)) return watch(s, "panel", () => [["host", "Reinas, he tomado algunas decisiones."], ["host", `${names(s, of("TOP2"))}: sois las dos mejores del bracket esta semana. Os lleváis 2 puntos... ¡y os jugáis la victoria en un lip sync! La que gane, 1 punto más.`], ...(of("HIGH").length ? [["host", `${names(s, of("HIGH"))}: buen trabajo, estáis a salvo.`] as [string, string]] : []), ["host", "Las demás, estáis a salvo. Aquí no se va nadie: después del lip sync, cada una dará su punto MVQ."]],
      () => `<p class="eyebrow">Las decisiones del jurado</p><div class="verdict">${grp(["TOP2"], "🏆 Top 2: lip sync por la victoria", "win")}${grp(["HIGH"], "✨ Buen trabajo, estáis a salvo", "high")}${grp(["SAFE", "LOW"], "🙂 A salvo", "high")}</div>`);
    // Lalaparuza: cómo ha quedado el torneo y, sin críticas, el último duelo
    const ud = ultimoDuelo(s) && btm.length === 2;
    return watch(s, "panel", () => ud
      ? [["host", "Reinas, el torneo ha terminado."], ["@lala", ""], ["host", `${names(s, of("WIN"))}, ¡enhorabuena, el reto es tuyo!`], ...(s.paseEp === s.ep && of("WIN").length ? [["host", `${keyName(s, of("WIN")[0])}, ¡tienes el pase directo a la gran final!`] as [string, string]] : []), ...(s.finalistaEp === s.ep && of("WIN").length ? [["host", `${keyName(s, of("WIN")[0])}, ¡eres la primera finalista de la temporada!`] as [string, string]] : []), ["host", `${names(s, btm)}: habéis perdido todos vuestros duelos. Queda el último... y la que pierda se va a casa.`]]
      : AW
      ? [["host", "Reinas, he tomado algunas decisiones."], ["host", `${names(s, [...of("TOP2"), ...of("BTOP")])}: sois las dos mejores de la semana. ¡Os jugáis la Legendary Legend Star en un lip sync!`], ...(of("BTOP").length ? [["host", `${names(s, of("BTOP"))}, estás bloqueada: esta semana no hay estrella para ti.`] as [string, string]] : []), ["host", "El resto, estáis a salvo. Aquí no se va nadie."]]
      : AS(s)
      ? [["host", "Reinas, he tomado algunas decisiones."], ["host", `${names(s, of("TOP2"))}: sois las dos mejores de la semana. ¡Os vais a jugar el poder en un lip sync!`], ["host", `${names(s, of("BTM2"))}: lo siento, estáis en el bottom. Una de vosotras se irá a casa.`]]
      : [["host", "Reinas, he tomado algunas decisiones."], ["host", of("WIN").length > 1 ? `${names(s, of("WIN"))}... ¡las dos habéis ganado el reto! Doble victoria esta semana.` : `${names(s, of("WIN"))}, ¡enhorabuena, has ganado el reto!`], ...(s.paseEp === s.ep && of("WIN").length ? [["host", `${keyName(s, of("WIN")[0])}, ¡tienes el pase directo a la gran final!`] as [string, string]] : []), ...(s.finalistaEp === s.ep && of("WIN").length ? [["host", `${keyName(s, of("WIN")[0])}, ¡eres la primera finalista de la temporada!`] as [string, string]] : []), ["host", triple ? (s.fmt === "moneda" ? `${names(s, btm)}: sois el bottom de tres... y esta es la temporada de la moneda.` : `${names(s, btm)}: vais al lip sync a tres bandas. Se salva una y se van dos.`) : `${names(s, btm)}: es la hora de que hagáis el lip sync for your life.`]],
    () => `<p class="eyebrow">${ud ? "🏆 Lalaparuza · el torneo ha terminado" : "Las decisiones del jurado"}</p>${s.gcrit?.length ? `<p class="gold">🏆 Grupo ganador: <b>${esc(s.gcrit[0].name)}</b></p>` : ""}<div class="verdict">${AS(s) || AW ? grp(["TOP2", "BTOP"], AW ? `${LL} Top 2: lip sync por la estrella` : "💄 Top 2: lip sync por el poder", "win") : grp(["WIN"], "👑 Ganadora del reto", "win")}${grp(["HIGH"], "✨ Buen trabajo, estáis a salvo", "high")}${grp(["SAFE"], "🙂 A salvo", "high")}${grp(["LOW"], "😬 A salvo... por los pelos", "low")}${grp(["BTM2", "BTM3"], AS(s) ? "💔 Bottom: una se irá con el pintalabios" : triple ? (s.fmt === "moneda" ? "🪙 Bottom de tres: decide la moneda" : "💔 Lip sync a tres bandas") : ud ? "💔 Último duelo: la que pierda se va a casa" : "💔 Bottom: lip sync for your life", "btm")}</div>${invNota(s)}${block ? `<p class="muted">🚫 ${esc(keyName(s, block.id))} estaba bloqueada esta semana.</p>` : ""}${starsTable(s)}`);
  }
  if (s.phase === "reencuentro") return reencuentro(s);
  if (s.phase === "finalistas") return finalistas(s);
  if (s.phase === "votacion") { api().scene("stage"); return votacion(s); }
  if (s.phase === "mvq") { api().scene("werkroom"); return mvqVoto(s); }
  if (s.phase === "lalaparuza") { api().scene("stage"); return lalaparuza(s, me ? pkey(me.id) : null); }
  if (s.phase === "lipsync" || s.phase === "final") { api().scene("stage"); return lipsync(s, me ? pkey(me.id) : null); }
  if (s.phase === "decision") { api().scene("panel"); return decision(s); }
  if (s.phase === "quien") { api().scene("panel"); return quien(s); }
  if (s.phase === "comodin") { api().scene("panel"); return comodin(s); }
  if (s.phase === "sorpresa") return sorpresa(s);
  if (s.phase === "pintalabios") return lipstickReveal(s);
  // Después del lip sync, primero habla Supremme (el fallo) y luego el track record
  // All Stars por brackets: quién gana el lip sync, los puntos MVQ (quién se los da a quién) y la tabla del bracket
  // El corte de los brackets: los tres brackets con sus puntos, quién pasa y quién se va
  if (s.phase === "track" && s.fmt === "brackets" && s.br?.done && !s.br.final && s.br.pts && s.ep === s.br.start + s.br.per - 1) return watch(s, "werkroom", () => (s.note ? [["host", s.note]] : []), () => brCorteHTML(s));
  if (s.phase === "track" && brPhase(s)) return watch(s, "werkroom", () => (s.note ? [["host", s.note], ["host", "Y ahora, los puntos MVQ: cada una ha dado el suyo a la compañera que ha querido."]] : []), () => brTrackHTML(s));
  if (s.phase === "track") return watch(s, "werkroom", () => s.fallo || (s.note ? [["host", "Reinas, he tomado una decisión."], ["host", s.note]] : []), () => `${s.note ? `<p class="twist-note">${esc(s.note)}</p>` : ""}${heartNote(s)}${heartChoice(s)}<h3>Track record</h3>${track(s)}${s.fmt === "corazon" ? heartsTable(s) : ""}${s.fmt === "winners" && s.ep >= (s.weeks || 0) ? `<p class="twist-note">${LL} Se acabaron las semanas: las 4 con más estrellas van a la gran final.</p>` : ""}`);
  if (s.phase === "corona") {
    savedPut(`${s.code}:${room.me}`, null);
    payout(s);
    const champ = keyName(s, s.champion!) + (s.champion2 ? ` y ${keyName(s, s.champion2)}` : "");
    const qd = s.fmt === "winners" && s.awFinal?.qosd ? keyName(s, s.awFinal.qosd) : "";
    return watch(s, "stage", () => s.fmt === "winners"
      ? [["host", "Reinas, ha llegado el momento."], ...(qd ? [["host", `${qd}, tú ya eres la Queen of She Done Already Done Had Herses.`] as [string, string]] : []), ["host", `La corona de Reina de reinas es para... ¡${champ}!`], ["judge", "Larga vida a la reina de reinas."]]
      : coronaLines(s),
      () => `<p class="eyebrow">Gran final${s.fmt === "winners" ? " · All Winners" : ""}</p>${qd ? `<p class="twist-note">💅 QoSDADHH: <b>${esc(qd)}</b></p>` : ""}<h3>👑 ${esc(champ)}${!s.champion2 && keyPlayer(s, s.champion!) ? ` (${esc(keyPlayer(s, s.champion!))})` : ""}, ${s.champion2 ? "¡sois las ganadoras!" : "¡eres la ganadora!"}</h3>${track(s)}${W.store?.get(`dftc-mp-paid:${s.code}:${room.me}`, 0) ? `<p class="twist-note">💄 Te llevas <b>${W.store.get(`dftc-mp-paid:${s.code}:${room.me}`, 0)}</b> lipsticks para tu armario del multijugador.</p>` : ""}<button class="btn btn-primary" id="mp-exit2">Salir</button>`,
      () => { $("#mp-exit2")!.onclick = exit; if (!crownShown) { crownShown = true; W.Confetti?.burst?.(2500); } });
  }
}
// All Stars en parejas: en las dos peores parejas, la pareja elige quién defiende el lip sync
function quien(s: RoomState) {
  const q = s.quien;
  if (!q) return info(`<p class="muted">Un momento...</p>`);
  const me = pkey(room.me);
  const i = q.pairs.findIndex((p) => p.includes(me));
  const pairName = (j: number) => { const pj = s.pj; const k = pj ? pj.pairs.findIndex((p) => p.includes(q.pairs[j][0])) : -1; return k >= 0 ? pj!.names[k] : q.pairs[j].map((x) => keyName(s, x)).join(" y "); };
  const estado = q.pairs.map((p, j) => `<div class="mp-crit-row"><div class="call-faces">${p.map((k) => face(s, k, q.picks[j] === k ? "ok" : "")).join("")}</div><div><p><b>${esc(pairName(j))}</b></p><p>${q.picks[j] ? `💃 Baila <b>${esc(keyName(s, q.picks[j]))}</b>` : "Decidiendo..."}</p></div></div>`).join("");
  const nota = s.pjFinal ? `<p class="muted">👑 Lip sync por la corona: la pareja que gane se corona (las dos o solo una).</p>` : s.pj && s.pj.libre === s.ep ? "" : `<p class="muted">La pareja que pierda el lip sync se va entera a casa.</p>`;
  if (i >= 0 && q.pairs[i].length === 2) {
    const yo = q.picks[i];
    return info(`<p class="eyebrow">${s.pjFinal ? "👑 Gran final · pareja contra pareja" : "💔 Lip sync por parejas"}</p><h3>${yo ? `Baila ${esc(yo === me ? "tú" : keyName(s, yo))}` : "¿Quién hace el lip sync por vuestra pareja?"}</h3><p>${s.pjFinal ? "Os jugáis la corona." : "Sois una de las dos peores parejas de la semana."} Elegid quién sale a defenderos.${q.pairs[i].filter(isP).length > 1 ? " Lo podéis cambiar hasta que se acabe el tiempo." : ""}</p><div class="choice-col">${q.pairs[i].map((k) => `<button class="btn ${yo === k ? "btn-primary" : "btn-ghost"} role" data-quien="${esc(k)}"><b>${esc(k === me ? "Yo" : keyName(s, k))}</b><small>${esc(k === me ? "Salgo yo a darlo todo" : `${keyName(s, k)} defiende a la pareja`)}</small></button>`).join("")}</div>${nota}<div class="mp-crit">${estado}</div>`, () =>
      document.querySelectorAll<HTMLElement>("[data-quien]").forEach((b) => (b.onclick = () => room.submit({ pick: b.dataset.quien! }))));
  }
  return info(`<p class="eyebrow">${s.pjFinal ? "👑 Gran final · pareja contra pareja" : "💔 Lip sync por parejas"}</p><h3>Las parejas eligen quién hace el lip sync...</h3>${nota}<div class="mp-crit">${estado}</div>${skipBtn(s)}`);
}
// ------------------------------ Reencuentro y gran final ------------------------------
const finalists = (s: RoomState) => aliveKeys(s);
function reencuentro(s: RoomState) {
  const out = s.out.map((o) => o.key);
  const pickOut = (i: number) => out[(s.ep * 7 + i * 3) % Math.max(1, out.length)];
  const mine = pkey(room.me);
  const voted = (s.subs[room.me] || {}).pick;
  const everyone = (s.missRevote || [...aliveKeys(s), ...out]).filter((k) => k !== mine);
  // Empate en Miss Simpatía: se vuelve a votar, solo entre las empatadas
  if (s.missRevote) return watch(s, "stage", () => [["host", `¡Empate en Miss Simpatía! ${names(s, s.missRevote!)}, estáis igualadas.`], ["host", "Así que se vuelve a votar... pero solo entre ellas. Votad todas otra vez."]],
    () => `<p class="eyebrow">💋 Miss Simpatía · ¡empate!</p><h3>${voted ? `Has votado a ${esc(keyName(s, voted))}` : "Se vuelve a votar"}</h3><p class="muted">Solo entre las empatadas. Nadie se vota a sí misma.</p><div class="hub-grid">${everyone.map((k, i) => `<button class="hub-q ${voted === k ? "on" : ""}" style="--i:${i}" data-miss="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span></button>`).join("")}</div>`,
    () => document.querySelectorAll<HTMLElement>("[data-miss]").forEach((b) => (b.onclick = () => room.submit({ pick: b.dataset.miss! }))));
  return watch(s, "stage", () => {
    const L: [string, string][] = [["host", "¡Reinas, bienvenidas al reencuentro! Esta noche vuelven todas las de la temporada."], ["judge", "Ha habido de todo: risas, lágrimas, alguna peluca por los aires..."]];
    if (out.length) L.push(["host", `${keyName(s, pickOut(0))}, ¿qué te llevas de esta temporada?`], ["ambrossi", "Yo me quedo con los Untucked. Ahí es donde de verdad se os conoce."]);
    if (out.length > 1) L.push(["host", `${keyName(s, pickOut(1))}, ¿hay algo que no dijiste dentro y quieras decir ahora?`], ["calvo", "Uy, que se viene drama..."]);
    L.push(["host", "Y antes de la final, toca elegir a Miss Simpatía: la compañera más querida de la temporada. Votad todas; nadie se vota a sí misma."]);
    return L;
  }, () => `<p class="eyebrow">💋 El reencuentro · Miss Simpatía</p><h3>${voted ? `Has votado a ${esc(keyName(s, voted))}` : "¿Quién ha sido la compañera más querida?"}</h3><p class="muted">Votan todas, también las eliminadas. Las reinas del juego votan a su manera.</p><div class="hub-grid">${everyone.map((k, i) => `<button class="hub-q ${k === voted ? "ally" : ""}" style="--i:${i}" data-miss="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k))}</small>` : ""}${out.includes(k) ? "<small>eliminada</small>" : ""}</button>`).join("")}</div>`,
  () => document.querySelectorAll<HTMLElement>("[data-miss]").forEach((b) => (b.onclick = () => room.submit({ pick: b.dataset.miss! }))));
}
// Final del All Stars por brackets: Supremme cuenta quién vuelve, cómo es la Lalaparuza y, entre rondas, cómo va
function brFinalistas(s: RoomState) {
  const F = s.brFin!;
  const b = s.bracket!;
  const al = b.alive;
  const lista = (ks: string[]) => names(s, ks);
  if (F.ronda === 0) {
    const n = al.length;
    return watch(s, "stage", () => [
      ["host", `Reinas, se acabaron los brackets. Quedáis ${n - (F.back ? 1 : 0)}.`],
      ...(F.cands.length > 1 ? [["host", "Pero antes de la gran final... ¡que pasen las eliminadas! La mejor de cada bracket se juega volver a la competición en un lip sync."] as [string, string], ["host", `${lista(F.cands)}: ¡que gane la mejor!`] as [string, string]] : []),
      ...(F.back ? [["host", `Y la que vuelve es... ¡${keyName(s, F.back)}!`] as [string, string], ["judge", "Bienvenida de nuevo. Has luchado por esta segunda oportunidad: aprovéchala."] as [string, string]] : []),
      ["host", `Ahora sois ${n}. La gran final es la Lalaparuza: eliminatorias de lip sync, una contra una.`],
      ["host", "La que pierda su lip sync se va a casa. La última que quede en pie... se lleva la corona."],
      ["calvo", "Aquí ya no valen los puntos ni los votos: solo lo que hagas en el escenario."],
    ], () => `<p class="eyebrow">👑 Gran final · All Stars por brackets</p>${F.cands.length > 1 ? `<p class="muted">Se jugaron volver: ${esc(lista(F.cands))}</p>` : ""}${F.back ? `<p class="twist-note">🔁 Vuelve <b>${esc(keyName(s, F.back))}</b></p>` : ""}<h3>La Lalaparuza: ${n} reinas</h3><div class="call-faces">${al.map((k) => face(s, k, k === F.back ? "ok" : "")).join("")}</div><p class="muted">Eliminatorias de lip sync, una contra una. La que pierde, a casa. La última en pie, ¡corona!</p>`);
  }
  const fin = al.length === 2;
  return watch(s, "stage", () => [
    ["host", `${s.note || ""}`],
    ...((F.gone || []).length ? [["host", `${lista(F.gone!)}: ${F.gone!.length > 1 ? "habéis perdido vuestro lip sync. Os vais" : "has perdido tu lip sync. Te vas"} de la Lalaparuza... y de la temporada.`] as [string, string]] : []),
    ...(F.bye ? [["host", `${keyName(s, F.bye)} descansó esta ronda: sigue en pie.`] as [string, string]] : []),
    ["host", fin ? `Y aquí estamos: ${lista(al)}. Un último lip sync... por la corona.` : `Quedáis ${al.length}: ${lista(al)}. ¡Siguiente ronda de la Lalaparuza!`],
  ], () => `<p class="eyebrow">👑 Lalaparuza · ronda ${F.ronda} terminada</p>${s.note ? `<p class="twist-note">${esc(s.note)}</p>` : ""}${(F.gone || []).length ? `<div class="v-row btm"><b>👋 Se van a casa</b><div class="call-faces">${F.gone!.map((k) => face(s, k)).join("")}</div></div>` : ""}<div class="v-row win"><b>${fin ? "👑 La final: lip sync por la corona" : "💃 Siguen en pie"}</b><div class="call-faces">${al.map((k) => face(s, k)).join("")}</div></div>`);
}
function finalistas(s: RoomState) {
  if (s.fmt === "brackets" && s.br?.final && s.brFin) return brFinalistas(s);
  const F = FINALES[(s.finalFmt || "torneo") as FinalFmt];
  const fin = finalists(s);
  const miss = s.miss?.key;
  const se = (W.seasonById?.(s.season) || {}).name || "esta temporada";
  return watch(s, "stage", () => [
    ...(s.miss?.nota ? [["host", s.miss.nota] as [string, string]] : []),
    ...(miss ? [["host", s.miss!.keys ? `Las Miss Simpatía de esta temporada son... ¡${names(s, s.miss!.keys)}!` : `La Miss Simpatía de esta temporada es... ¡${keyName(s, miss)}!`] as [string, string], ["judge", `${s.miss!.votes[miss]} ${s.miss!.votes[miss] === 1 ? "voto" : "votos"}${s.miss!.keys ? " cada una" : ""}. Os queréis mucho, aunque a veces no lo pareciera.`] as [string, string]] : []),
    ["host", `Y ahora, lo que estabais esperando. ${names(s, fin)}... ¡sois las finalistas de ${se}!`],
    ["judge", "Habéis llegado hasta aquí semana a semana. Ahora solo queda una cosa: la corona."],
    ["host", `¿Y cómo será esta final? Este año es... ${F.icon} ¡${F.n}!`],
    ["host", F.d],
    ["ambrossi", s.finalFmt === "parejas" ? "La pareja que gane se lleva la corona... para las dos, o solo para una. Eso lo decide vuestra temporada." : "La que gane se lleva la corona, el cetro y su lugar en la historia de Drag Race España."],
    ["host", "Que gane la mejor drag queen... ¡y buena suerte!"],
  ], () => `<p class="eyebrow">👑 Las finalistas</p>${miss ? `<p class="twist-note">💐 Miss Simpatía: <b>${esc(keyName(s, miss))}</b></p>` : ""}<div class="call-faces">${fin.map((k) => face(s, k, "ok")).join("")}</div><h3>${F.icon} ${esc(F.n)}</h3><p>${esc(F.d)}</p><p class="muted">${s.finalFmt === "parejas" ? "La pareja que gane se corona: las dos o solo una." : "La que gane se lleva la corona."}</p>`);
}
function votacion(s: RoomState) {
  const v = s.vote!;
  const mine = pkey(room.me);
  const can = finalVoters(s).includes(mine);
  const voted = (s.subs[room.me] || {}).pick;
  const ps = finalVoters(s).filter(isP);
  const done = ps.filter((k) => s.subs[idOf(k)]?.pick != null);
  const pair = `<div class="mp-vs">${face(s, v.a)}<span>VS</span>${face(s, v.b)}</div>`;
  if (can && !voted) return info(`<p class="eyebrow">🗳️ Votan las eliminadas</p>${s.note ? `<p class="twist-note">${esc(s.note)}</p>` : ""}<h3>¿Quién se lleva la corona?</h3><p class="muted">Tu voto es secreto. Elige a una de las dos.</p><div class="hub-grid">${[v.a, v.b].map((k, i) => `<button class="hub-q" style="--i:${i}" data-vote="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k))}</small>` : ""}</button>`).join("")}</div>`,
    () => document.querySelectorAll<HTMLElement>("[data-vote]").forEach((b) => (b.onclick = () => room.submit({ pick: b.dataset.vote! }))));
  return info(`<p class="eyebrow">🗳️ Votan las eliminadas</p>${s.note ? `<p class="twist-note">${esc(s.note)}</p>` : ""}<h3>${can ? `Has votado a ${esc(keyName(s, voted!))}` : "Las eliminadas están votando..."}</h3>${pair}<p class="muted">${ps.length ? `${done.length}/${ps.length} jugadoras han votado. ` : ""}Las reinas del juego también votan.</p>${skipBtn(s)}`);
}
function coronaLines(s: RoomState): [string, string][] {
  // Final pareja contra pareja: se corona a las dos o solo a la que ha tirado de la otra
  if (s.finalFmt === "parejas" && s.quien) {
    const wi = s.quien.pairs.findIndex((p) => p.includes(s.champion!));
    const win = s.quien.pairs[wi] || [s.champion!];
    const pn = pjList(s, win);
    if (s.champion2) return [["host", "Reinas, ha llegado el momento."], ["host", `${pn}, habéis ganado el lip sync. Y las dos habéis ido de la mano toda la temporada...`], ["host", `Las nuevas reinas de Drag Race España son... ¡${keyName(s, s.champion!)} y ${keyName(s, s.champion2)}!`], ["ambrossi", "¡Que traigan dos coronas y dos cetros!"], ["judge", "Larga vida a las reinas."]];
    const mate = win.find((k) => k !== s.champion);
    return [["host", "Reinas, ha llegado el momento."], ["host", `${pn}, habéis ganado el lip sync. Pero esta corona no se reparte.`], ...(mate ? [["judge", `${keyName(s, mate)}, has sido una gran compañera. Pero semana a semana, quien ha tirado de esta pareja ha sido ${keyName(s, s.champion!)}.`] as [string, string]] : []), ["host", `La nueva reina de Drag Race España es... ¡${keyName(s, s.champion!)}!`], ["judge", "Larga vida a la reina."]];
  }
  const champ = keyName(s, s.champion!);
  const runnerK = Object.keys(s.track).find((k) => s.track[k][s.ep] === "RUNNER-UP");
  const L: [string, string][] = [["host", "Reinas, ha llegado el momento."]];
  if (s.vote?.tally) {
    const t = s.vote.tally;
    L.push(["host", `Las eliminadas han votado. ${keyName(s, s.vote.a)}: ${t[s.vote.a]} ${t[s.vote.a] === 1 ? "voto" : "votos"}. ${keyName(s, s.vote.b)}: ${t[s.vote.b]} ${t[s.vote.b] === 1 ? "voto" : "votos"}.`]);
    if (s.vote.revote && s.vote.prev) L.splice(L.length - 1, 0, ["host", `En la primera votación hubo empate, así que se volvió a votar.`]);
    if (s.vote.shared) L.push(["host", "¡Empate! Y esta vez, Supremme lo tiene claro: la corona se comparte."]);
  }
  const qr = s.quadResult;
  if (qr) {
    // Lip sync a cuatro: del mismo lip sync sale todo
    const o = qr.order, nm = (k: string) => keyName(s, k);
    L.push(["host", "Reinas, el jurado ha visto vuestro lip sync y ya ha tomado una decisión."]);
    if (qr.mode === "orden") {
      const ord = ["", "", "segundo", "tercer", "cuarto"];
      for (let i = o.length - 1; i >= 2; i--) L.push(["host", `En ${ord[i + 1]} lugar... ${nm(o[i])}.`]);
      L.push(["host", `Y quedan dos. ${nm(o[1])}, ${nm(o[0])}... una de vosotras es la ganadora. ${nm(o[1])}, eres la subcampeona de la temporada.`]);
    } else if (qr.mode === "unaFuera") {
      L.push(["host", `${nm(o[o.length - 1])}, lo siento, esta noche te quedas fuera.`], ["host", o.length > 3 ? `${names(s, o.slice(1, -1))}: sois las subcampeonas de esta temporada.` : `${nm(o[1])}, eres la subcampeona de esta temporada.`]);
    } else L.push(["host", "Esta noche no hay puestos: solo hay una corona."]);
  } else if (runnerK) L.push(["host", `${keyName(s, runnerK)}, has hecho una temporada increíble y deberías estar muy orgullosa.`]);
  if (s.champion2) L.push(["host", `Las nuevas reinas de Drag Race España son... ¡${keyName(s, s.champion!)} y ${keyName(s, s.champion2)}!`], ["ambrossi", "¡Que traigan dos coronas y dos cetros!"], ["judge", "Larga vida a las reinas."]);
  else L.push(["host", `Pero la ganadora de esta temporada... la nueva reina de Drag Race España es... ¡${champ}!`], ["ambrossi", "¡Que le pongan la corona y el cetro!"], ["judge", "Larga vida a la reina."]);
  if (s.miss) L.push(["calvo", s.miss.keys ? `Y no nos olvidamos de nuestras Miss Simpatía, ${names(s, s.miss.keys)}. ¡Un aplauso!` : `Y no nos olvidamos de nuestra Miss Simpatía, ${keyName(s, s.miss.key)}. ¡Un aplauso!`]);
  return L;
}
let crownShown = false;
let pendingLocal: any = null;

// ------------------------------ Minirreto, grupos y parejas ------------------------------
const premioMini = (s: RoomState) => (s.rp && s.rp.ep === s.ep ? "elegir a su pareja para la Segunda Oportunidrag" : (s.reto?.groups || 0) >= 2 && aliveKeys(s).length >= (s.reto!.groups || 0) * 2 ? "ser capitana y elegir su grupo para el reto" : "una ventaja en el reto de la semana");
function miniPhase(s: RoomState, me: { id: string } | null) {
  api().scene("werkroom");
  const m = s.mini!;
  const sub = s.subs[room.me] || {};
  const isMc = mcOf(s) === pkey(room.me);
  if (me && !isMc && sub.mini == null) return play(s, "mini", (el) => {
    el.innerHTML = `<div class="story-card"><p class="eyebrow">⚡ Minirreto · premio: ${esc(premioMini(s))}</p><h3>${esc(m.titulo)}</h3><p>${esc(m.desc)}</p><button class="btn btn-primary" id="mp-mini-go">¡Empezar!</button></div>`;
    el.querySelector<HTMLElement>("#mp-mini-go")!.onclick = () => {
      el.innerHTML = `<div id="mp-mini-play"></div>`;
      api().runMini(el.querySelector("#mp-mini-play"), m.id, (raw: number) => { playing = null; room.submit({ mini: raw }); });
    };
  });
  // Entregado (o desde otra pestaña): si quedaba el minijuego en marcha, se para antes de cambiar la pantalla
  if (playing && playing.phase === "mini") { api().abort(); playing = null; }
  const ps = alivePlayers(s).filter((p) => pkey(p.id) !== mcOf(s));
  const done = ps.filter((p) => s.subs[p.id]?.mini != null);
  info(`<p class="eyebrow">⚡ ${esc(m.titulo)}</p><h3>${me && sub.mini != null ? "¡Hecho! Esperando a las demás..." : "Las reinas juegan el minirreto"}</h3><p class="muted">La ganadora se lleva ${esc(premioMini(s))}.</p><p>${done.length}/${ps.length} han terminado.</p><div class="call-faces">${ps.map((p) => face(s, pkey(p.id), done.includes(p) ? "ok" : "wait")).join("")}</div>${skipBtn(s)}`);
}
/** El resultado del minirreto (las tres primeras). */
function miniRes(s: RoomState) {
  const m = s.mini && s.mini.ep === s.ep ? s.mini : null;
  if (!m || !m.rank?.length) return "";
  const w = m.rank[0];
  return `<div class="mp-mini-res"><p class="eyebrow">⚡ ${esc(m.titulo)}</p><p><b>${w === pkey(room.me) ? "¡Ganas el minirreto!" : `${esc(keyName(s, w))} gana el minirreto`}</b></p><div class="call-faces">${m.rank.slice(0, 3).map((k, i) => face(s, k, i === 0 ? "ok" : "")).join("")}</div></div>`;
}
let miniToastKey = "";
function miniToast(s: RoomState) {
  const m = s.mini && s.mini.ep === s.ep ? s.mini : null;
  const key = `${s.code}:${s.ep}`;
  if (!m || !m.rank?.length || miniToastKey === key || (s.groups && s.groups.ep === s.ep) || (s.rp && s.rp.ep === s.ep)) return;
  miniToastKey = key;
  const w = m.rank[0];
  W.Toast?.show?.("⚡ Minirreto", w === pkey(room.me) ? "¡Lo ganas! Llevas ventaja en el reto." : `${keyName(s, w)} lo gana y lleva ventaja en el reto.`);
}
/** Tu grupo en el reto (con quién vas y, en el Girl Groups, el nombre de la banda). */
function myGroup(s: RoomState): { team?: string[]; band?: string } {
  const G = s.groups && s.groups.ep === s.ep ? s.groups : null;
  const i = G ? G.members.findIndex((m) => m.includes(pkey(room.me))) : -1;
  if (!G || i < 0) return {};
  return { team: G.members[i].filter((k) => k !== pkey(room.me)).map((k) => keyQueen(s, k)), band: s.reto?.tipo === "equipos" ? G.names[i].replace(/[«»]/g, "") : undefined };
}
const qBtn = (s: RoomState, k: string) => `<button class="hub-q" data-pick="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k)!)}</small>` : ""}</button>`;
const bindPicks = () => document.querySelectorAll<HTMLElement>("[data-pick]").forEach((b) => (b.onclick = () => { document.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach((x) => (x.disabled = true)); room.submit({ pick: b.dataset.pick! }); }));
// All Stars en parejas: la anfitriona pide a la IA los nombres de las parejas (una vez)
let pjAiAsked = "";
function pjBautizo(s: RoomState) {
  const pj = s.pj;
  if (!pj || !pj.chosen || pj.ai || !room.isHost || pjAiAsked === s.code) return;
  pjAiAsked = s.code;
  const full = pj.pairs.map((p) => p.map((k) => Q(keyQueen(s, k)).name));
  Promise.resolve(api().pjNombres?.(full)).then((L: string[] | null) => { if (L && room.state?.pj && !room.state.pj.ai) room.pjNombres(L); }).catch(() => {});
}
/** Tu pareja: su nombre y, si no os gusta, uno vuestro (lo que vas escribiendo no se pierde si se repinta la pantalla). */
let pjDraft: string | null = null;
function pjRenameHTML(s: RoomState) {
  const pj = s.pj;
  const i = pj && pj.chosen && pjPhase(s) ? pj.pairs.findIndex((p) => p.includes(pkey(room.me))) : -1;
  if (!pj || i < 0) return "";
  return `<form class="pj-rename" id="mp-pj-rename"><label for="mp-pj-name">Nombre de vuestra pareja</label><input id="mp-pj-name" maxlength="22" autocomplete="off" value="${esc(pjDraft ?? pj.names[i])}"><button class="btn btn-ghost" type="submit">Cambiar nombre</button></form>`;
}
function bindPjRename(s: RoomState) {
  const f = $("#mp-pj-rename") as HTMLFormElement | null;
  if (!f) return;
  const inp = $("#mp-pj-name") as HTMLInputElement;
  inp.oninput = () => (pjDraft = inp.value);
  if (pjDraft != null) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  f.onsubmit = (ev) => {
    ev.preventDefault();
    const v = ($("#mp-pj-name") as HTMLInputElement).value.trim();
    const i = s.pj!.pairs.findIndex((p) => p.includes(pkey(room.me)));
    if (!v || v === s.pj!.names[i]) return;
    if (s.pj!.names.some((n, j) => j !== i && n.toLowerCase() === v.toLowerCase())) return void ask("Ya hay otra pareja con ese nombre.", { title: "Nombre repetido", ok: "Vale", icon: "👯" });
    pjDraft = null;
    room.pjNombre(v);
  };
}
function equiposPhase(s: RoomState) {
  api().scene("werkroom");
  const me = pkey(room.me);
  // All Stars en parejas: el primer día, cada una dice con quién quiere ir
  if (s.fmt === "parejas" && s.pj && !s.pj.chosen) {
    const picks = s.pj.picks || {};
    const alive = aliveKeys(s);
    const mine = picks[me];
    const quien = alivePlayers(s).map((p) => `${esc(p.name)} ${picks[pkey(p.id)] ? "✅" : "⏳"}`).join(" · ");
    if (alive.includes(me) && !mine) return info(`<p class="eyebrow">👯 All Stars en parejas · los carteles</p><h3>¿Con quién quieres ir?</h3><p class="muted">Escribe en tu cartel el nombre de la reina con la que quieres hacer pareja toda la temporada. Las reinas del juego aceptan; si otra jugadora te elige a ti y tú a ella, sois pareja seguro.</p><div class="hub-grid">${alive.filter((k) => k !== me).map((k) => qBtn(s, k)).join("")}</div><p class="muted">${quien}</p>`, bindPicks);
    return info(`<p class="eyebrow">👯 All Stars en parejas · los carteles</p><h3>${mine ? `Has elegido a ${esc(keyName(s, mine))}` : "Las reinas eligen pareja..."}</h3><p class="muted">Esperando a que las demás escriban su cartel: ${quien}</p>`);
  }
  // All Stars por brackets: a quién le propones alianza (las de tu bracket)
  if (brPhase(s) && s.al?.pick && s.al.ep === s.ep) {
    const picks = s.al.picks || {};
    const who = s.al.who || [];
    const quien = who.map((k) => `${esc(keyPlayer(s, k) || keyName(s, k))} ${picks[k] ? "✅" : "⏳"}`).join(" · ");
    const g = s.br!.groups.find((x) => x.includes(me)) || [];
    const al = new Set(aliveKeys(s));
    const sigue = (s.al.kept || []).find((p) => p.includes(me));
    if (who.includes(me) && !picks[me]) return info(`<p class="eyebrow">👯 All Stars por brackets · alianzas</p><h3>${s.ep === s.br!.start ? "Elige a tu aliada" : "¿A quién le propones alianza?"}</h3><p class="muted">Mejor alguien que te complemente: fuerte en lo que tú flojeas. El jurado os valora en pareja. Las reinas del juego pueden decirte que no (sobre todo si ya van con alguien); si dos jugadoras os elegís, vais juntas seguro.</p><div class="hub-grid">${g.filter((k) => k !== me && al.has(k)).map((k) => qBtn(s, k)).join("")}</div><p class="muted">${quien}</p>`, bindPicks);
    return info(`<p class="eyebrow">👯 All Stars por brackets · alianzas</p><h3>${picks[me] ? `Se lo has propuesto a ${esc(keyName(s, picks[me]))}` : sigue ? `Sigues con ${esc(keyName(s, sigue.find((k) => k !== me)!))}` : "Las reinas eligen aliada..."}</h3><p class="muted">Esperando a las demás: ${quien}</p>`);
  }
  const G = s.groups && s.groups.ep === s.ep ? s.groups : null;
  pjBautizo(s);
  if (G) {
    const cap = G.done ? null : capOf(s);
    const mine = cap === me;
    const cols = G.members.map((m, i) => `<div class="group-col ${m.includes(me) ? "mine" : ""} ${!G.done && i === G.turn % G.members.length ? "on" : ""}" style="--i:${i}"><b>${esc(G.names[i])}</b>${m.map((k, j) => `<span><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${esc(k === me ? "Tú" : keyName(s, k))}${j === 0 && s.fmt !== "parejas" && !brPhase(s) ? " 👑" : ""}</span>`).join("")}</div>`).join("");
    const noTe = brPhase(s) && s.al?.ep === s.ep && s.al.no?.[me] ? `<p class="twist-note">🙅 ${esc(keyName(s, s.al.no[me]))} no ha querido ser tu aliada esta semana.</p>` : "";
    return info(`${miniRes(s)}${noTe}<p class="eyebrow">${pjPhase(s) ? "👯 All Stars en parejas · el reto lo hacéis juntas: la misma nota para las dos" : brPhase(s) ? "👯 Alianzas de la semana · el jurado os valora en pareja (si una hunde a la otra, por separado)" : `${G.size === 2 ? "Reto por parejas" : "Reto por grupos"} · las ganadoras del minirreto son las capitanas`}</p><h3>${G.done ? (G.size === 2 ? "¡Así quedan las parejas!" : "¡Así quedan los grupos!") : mine ? "Te toca elegir" : `Elige ${esc(keyName(s, cap!))}...`}</h3><div class="groups-grid">${cols}</div>${mine ? `<div class="hub-grid">${draftPool(s).map((k) => qBtn(s, k)).join("")}</div>${s.ritmo === "libre" ? "" : `<p class="muted">Si no eliges a tiempo, elige el juego por ti.</p>`}` : G.done ? `${pjRenameHTML(s)}<p class="muted">Ahora, ¡al reto!</p>` : ""}`, () => { bindPicks(); bindPjRename(s); });
  }
  // Segunda Oportunidrag: la ganadora del minirreto elige a su eliminada; el resto, a sorteo
  const d = s.draft && s.draft.ep === s.ep ? s.draft : null;
  if (!d || !s.rp) return info(`<p class="eyebrow">El reto</p><h3>Preparando el reto...</h3>`);
  if (!d.done && d.by === me) return info(`${miniRes(s)}<p class="eyebrow">🔁 Segunda Oportunidrag · has ganado el minirreto</p><h3>Elige a tu pareja de comedia</h3><div class="hub-grid">${d.options.map((k) => qBtn(s, k)).join("")}</div>`, bindPicks);
  if (!d.done) return info(`${miniRes(s)}<p class="eyebrow">🔁 Segunda Oportunidrag</p><h3>${esc(keyName(s, d.by!))} elige a su pareja...</h3><p class="muted">Ha ganado el minirreto. Las demás parejas, a sorteo.</p>`);
  const rp = s.rp;
  const mc = mcOf(s);
  return play(s, "equipos", (el) => api().sorteo(el, rp.pairs.map((p) => ({ a: keyQueen(s, p.c), b: p.o ? keyQueen(s, p.o) : null, fixed: !!d.pick && p.o === d.pick })), {
    title: d.pick ? `${keyName(s, d.by!)} ha elegido a ${keyName(s, d.pick)}. El resto, a sorteo` : "¿Con quién os tocará?",
    extra: `${miniRes(s)}${mc ? `<p class="twist-note">🎤 ${esc(keyName(s, mc))} es la maestra de ceremonias: no compite esta semana.</p>` : ""}`,
    note: "La eliminada de la pareja ganadora vuelve a la competición. Las tres peores parejas: lip sync a tres bandas.",
    go: room.isHost ? "¡Al escenario!" : "¡Vamos!",
  }, () => { if (room.isHost) room.skip(); }));
}

// Reina de la suerte: antes del episodio 1 cada una coge su trozo del Roscón de Reinas (solo ve lo que hay en el suyo)
function cajas(s: RoomState, me: { id: string } | null) {
  const b = s.boxes!;
  const mine = s.subs[room.me]?.box;
  const ownerOf = (i: number) => s.players.find((p) => s.subs[p.id]?.box === i);
  const ps = alivePlayers(s);
  const done = ps.filter((p) => s.subs[p.id]?.box != null);
  const slices = Array.from({ length: b.n }, (_, i) => {
    const o = ownerOf(i);
    const st = `--a:${(360 / b.n) * i}deg;--i:${i}`;
    if (mine === i) return `<button class="slice open mine" disabled style="${st}"><span>${i === b.win ? "👑" : i === b.haba ? "🫘" : "🍞"}</span></button>`;
    if (o) return `<button class="slice closed" disabled style="${st}" title="${esc(o.name)}"><span>🍰</span><small>${esc(o.name)}</small></button>`;
    return `<button class="slice" data-box="${i}" ${me && mine == null ? "" : "disabled"} style="${st}" aria-label="Trozo ${i + 1}"><span>🍰</span></button>`;
  }).join("");
  const res = mine == null ? "" : mine === b.win
    ? `<p class="twist-note">👑 <b>¡Te ha tocado la reina!</b> Nadie lo sabe. Guárdala para el momento justo.</p>`
    : mine === b.haba
      ? `<p class="twist-note">🫘 <b>¡Te ha tocado el haba!</b> Estás gafada... (es broma: no pasa nada).</p>`
      : `<p class="muted">🍞 Solo bizcocho. La reina la tiene alguna compañera... pero nadie dice quién.</p>`;
  info(`<p class="eyebrow">👑 El Roscón de Reinas</p><h3>${me && mine == null ? "Coge tu trozo" : "Las reinas cogen su trozo"}</h3><p>En un trozo está la reina de la suerte: podrá usarla una vez para salvarse, o salvar a una compañera, del lip sync. En otro está el haba... y quien la saque, gafada.</p><div class="roscon" style="--n:${b.n}"><div class="roscon-ring"></div>${slices}</div>${res}<p class="muted">${done.length}/${ps.length} han cogido su trozo. Los que sobren se los quedan las demás reinas.</p>${room.isHost && done.length < ps.length ? `<button class="btn btn-ghost" id="mp-skip">Seguir sin esperar</button>` : ""}`, () =>
    document.querySelectorAll<HTMLElement>("[data-box]").forEach((x) => (x.onclick = () => { room.submit({ box: +x.dataset.box! }); })));
}
// Antes del episodio 1: cada una prepara sus maletas con el presupuesto de la sala
function maletas(s: RoomState, me: { id: string } | null) {
  api().scene("lounge");
  const sub = s.subs[room.me] || {};
  if (me && !sub.ready) {
    const cats = planCats(s);
    return play(s, "maletas", (el) => api().maletas(el, cats, api().budget(cats), () => { playing = null; saveLocal(s.code); room.submit({ ready: true }); }));
  }
  const ps = alivePlayers(s);
  const done = ps.filter((p) => s.subs[p.id]?.ready);
  info(`<p class="eyebrow">🧳 Maletas</p><h3>${me ? "¡Maletas hechas! Esperando a las demás..." : "Las reinas preparan sus looks"}</h3><p>${done.length}/${ps.length} han terminado. ${s.ritmo === "libre" ? "Sin límite: se espera a todas." : "Si alguna no termina a tiempo, entra con lo que tenga."}</p><div class="call-faces">${ps.map((p) => face(s, pkey(p.id), done.includes(p) ? "ok" : "wait")).join("")}</div>${room.isHost && done.length < ps.length ? `<button class="btn btn-ghost" id="mp-skip">Empezar sin esperar</button>` : ""}`);
}

// ------------------------------ Pausa ------------------------------
let pauseAsked = "";
function askPause(s: RoomState) {
  const p = s.pause!;
  const key = `${p.by}:${p.at}`;
  if (p.votes[room.me] || pauseAsked === key) return;
  pauseAsked = key;
  const by = s.players.find((x) => x.id === p.by)?.name || "Alguien";
  ask(`${by} propone parar aquí. Se guarda la partida en el dispositivo de cada una y la podéis seguir otro día con el mismo código. Hace falta que digáis que sí todas.`, { title: "¿Pausar y guardar la temporada?", ok: "Sí, pausar", cancel: "No, seguimos", icon: "⏸️" }).then((y) => room.vote(y));
}
function pausedOut(s: RoomState) {
  const mine = s.players.find((p) => p.id === room.me);
  savedPut(`${s.code}:${room.me}`, { state: s, me: room.me, name: mine?.name || myName(), local: api().local(), date: Date.now(), sig: room.sig });
  saveLocal(s.code);
  const code = s.code;
  info(`<p class="eyebrow">⏸️ Partida pausada</p><h3>Temporada guardada</h3><p>Para seguir, entrad en Multijugador y pulsad «Continuar» en la partida pausada (o entrad con el código <b class="mp-code">${esc(code)}</b>).</p><button class="btn btn-primary" id="mp-exit3">Volver al menú</button>`, () => { $("#mp-exit3")!.onclick = exit; });
}
document.addEventListener("click", (e) => {
  if (!(e.target as HTMLElement).closest?.("#mp-pause")) return;
  const s = room.state;
  if (!s || s.pause || s.paused) return;
  ask("Se pedirá su acuerdo a todas. Si todas dicen que sí, la partida se guarda y se sigue otro día.", { title: "¿Proponer una pausa?", ok: "Proponer", icon: "⏸️" }).then((y) => { if (y) room.pause(); });
});

// ------------------------------ Giros: comodines (decide cada una en su pantalla) ------------------------------
const nameIs = (s: RoomState, k: string) => (k === pkey(room.me) ? "tú" : keyName(s, k));
function comodin(s: RoomState) {
  const t = s.twist!;
  const mineKey = pkey(room.me);
  const iDecide = t.by.includes(mineKey) && !(s.subs[room.me] || {}).pick;
  const done = t.by.filter((k) => !isP(k) || (s.subs[idOf(k)] || {}).pick != null);
  const opts = (keep: string | null, verb: (k: string) => string) => `<div class="hub-grid ${t.options.length === 2 ? "two" : ""}">${t.options.map((k, i) => `<button class="hub-q" style="--i:${i}" data-pick="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(verb(k))}</span>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k))}</small>` : ""}${t.kind === "bloqueo" ? `<small>${LL} ${s.stars?.[k] || 0}</small>` : ""}</button>`).join("")}</div>${keep ? `<button class="btn btn-primary" data-pick="keep">${esc(keep)}</button>` : ""}`;
  const bind = () => document.querySelectorAll<HTMLElement>("[data-pick]").forEach((b) => (b.onclick = () => { playing = null; room.submit({ pick: b.dataset.pick! }); info(`<p class="eyebrow">✔ Decidido</p><h3>Esperando a las demás...</h3>`); }));
  const wait = (h: string) => info(`${h}<div class="call-faces">${t.by.filter(isP).map((k) => face(s, k, done.includes(k) ? "ok" : "wait")).join("")}</div>${trackPeek()}${skipBtn(s)}`);
  // All Winners: empate en el corte del top 4 (decide la que más estrellas tiene)
  if (t.kind === "corte") {
    const need = t.need || 1;
    const intro = `Empate a ${s.stars?.[t.options[0]] || 0} ${LL} entre ${esc(names(s, t.options))}.`;
    if (iDecide) {
      const chosen: string[] = [];
      return info(`<p class="eyebrow">👑 Gran final All Winners</p><h3>Empate en el corte: decides tú</h3><p>Tienes más estrellas que nadie. ${intro} Elige ${need === 1 ? "quién pasa" : `a las ${need} que pasan`} a la final por la corona.</p><div class="hub-grid">${t.options.map((k, i) => `<button class="hub-q" style="--i:${i}" data-cut="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span><small>PPE ${ppeTxt(ppeOf(s, k)).replace(".", ",")}</small></button>`).join("")}</div>${starsTable(s)}`, () =>
        document.querySelectorAll<HTMLButtonElement>("[data-cut]").forEach((b) => (b.onclick = () => {
          chosen.push(b.dataset.cut!); b.disabled = true;
          if (chosen.length === need) { playing = null; room.submit({ pick: chosen.join(",") }); info(`<p class="eyebrow">✔ Decidido</p><h3>Esperando...</h3>`); }
        })));
    }
    return wait(`<p class="eyebrow">👑 Gran final All Winners</p><h3>Empate en el corte del top 4</h3><p>${intro} Decide <b>${esc(keyName(s, t.by[0]))}</b>, la que más estrellas tiene.</p>${starsTable(s)}`);
  }
  const bottomTxt = t.options.map((k) => `<b>${esc(nameIs(s, k))}</b>`).join(" y ");
  if (t.kind === "suerte") {
    if (iDecide) return info(`<p class="eyebrow">🍀 Solo tú sabes que la tienes</p><h3>¿Sacas la reina de la suerte?</h3><p>En el bottom: ${bottomTxt}. Si salvas a alguien, entra la siguiente con peor nota. Solo se usa una vez.</p>${opts("Me la guardo (silencio...)", (k) => (k === mineKey ? "🍀 Salvarme" : `🍀 Salvar a ${keyName(s, k)}`))}${trackPeek()}`, bind);
    return info(`<p class="eyebrow">🍀 La reina de la suerte</p><h3>Supremme pregunta...</h3><p>«Reinas, antes del lip sync: si alguna tiene la reina de la suerte y quiere usarla, que la saque AHORA.»</p><p class="muted">Silencio en el escenario...</p>`);
  }
  if (t.kind === "corazon") {
    if (iDecide) return info(`<p class="eyebrow">❤️ ¡Tienes un corazón entero!</p><h3>¿Lo usas ahora?</h3><p>Solo puedes usarlo en este momento: si no lo usas, <b>se pierde</b>. En el bottom: ${bottomTxt}.</p>${opts("No usarlo (se pierde)", (k) => (k === mineKey ? "❤️ Salvarme" : `❤️ Salvar a ${keyName(s, k)}`))}${trackPeek()}`, bind);
    return wait(`<p class="eyebrow">❤️ El corazón</p><h3>${esc(names(s, t.by))} ${t.by.length > 1 ? "tienen" : "tiene"} un corazón entero</h3><p>En el bottom: ${bottomTxt}. ¿Lo usará?</p>`);
  }
  if (t.kind === "moneda") {
    const verb = t.cara ? "SALVAR" : "CONDENAR al lip sync";
    // La moneda gira una sola vez: si la pantalla se repinta (otra vota), sigue por donde iba
    const ck = `${s.code}:${s.ep}:${s.stage}`;
    if (!coinAt[ck]) coinAt[ck] = Date.now();
    const el = Date.now() - coinAt[ck];
    const coin = `<div class="coin-wrap"><div class="coin ${t.cara ? "cara" : "cruz"}" style="animation-delay:-${el}ms"><b>CARA</b><b>CRUZ</b></div></div><p class="coin-res" style="animation-delay:${1500 - el}ms">¡Ha salido <b>${t.cara ? "CARA" : "CRUZ"}</b>!</p><p>${t.cara ? "Las compañeras salvadas votan a la cara a qué reina del bottom quieren <b>SALVAR</b>." : "Las compañeras salvadas votan a la cara a qué reina del bottom quieren <b>CONDENAR</b> al lip sync."}</p>`;
    if (iDecide) return info(`<p class="eyebrow">🪙 La moneda · tu voto es público</p>${coin}<h3>¿A quién quieres ${verb}?</h3><p class="muted">Todas verán lo que votas.</p>${opts(null, (k) => keyName(s, k))}${trackPeek()}`, bind);
    if (t.options.includes(mineKey)) return wait(`<p class="eyebrow">🪙 La moneda</p>${coin}<h3>Las salvadas votan a quién ${t.cara ? "salvar" : "condenar"}...</h3><p>Estás en el bottom de tres: ${bottomTxt}.</p>`);
    return wait(`<p class="eyebrow">🪙 La moneda</p>${coin}<h3>Las salvadas votan a quién ${t.cara ? "salvar" : "condenar"}</h3><p>En el bottom de tres: ${bottomTxt}.</p>`);
  }
  // All Winners: el bloqueo
  if (iDecide) return info(`<p class="eyebrow">${LL} Has ganado el lip sync</p><h3>¿A quién bloqueas?</h3><p>La semana que viene no podrá ganar estrella, aunque llegue al top.</p>${opts(null, (k) => keyName(s, k))}${starsTable(s)}${trackPeek()}`, bind);
  return wait(`<p class="eyebrow">${LL} El bloqueo</p><h3>${esc(keyName(s, t.by[0]))} elige a quién bloquear</h3><p class="muted">La bloqueada no podrá ganar estrella la semana que viene.</p>${starsTable(s)}`);
}
// Ver el track record sin salir de la pantalla (como en la historia)
const coinAt: Record<string, number> = {};
const trackPeek = () => `<button class="btn btn-ghost small-btn mp-track-peek" type="button">📊 Ver track record</button>`;
document.addEventListener("click", (e) => {
  if (!(e.target as HTMLElement).closest?.(".mp-track-peek") || !room.state) return;
  e.stopPropagation();
  const m = document.createElement("div");
  m.className = "track-modal";
  m.innerHTML = `<div class="story-card track-card"><h3>Track record</h3>${track(room.state)}${room.state.fmt === "corazon" ? heartsTable(room.state) : ""}${starsTable(room.state)}<button class="btn btn-primary" id="tm-close">Cerrar</button></div>`;
  document.body.append(m);
  m.querySelector("#tm-close")!.addEventListener("click", () => m.remove());
  m.addEventListener("click", (ev) => { if (ev.target === m) m.remove(); });
}, true);
// All Winners: la insignia de la Legendary Legend Star (la que hicimos), no una estrella de emoji
const LL = `<img class="ll-ic" src="./images/legendary-star-sm.png?v=2" alt="Legendary Legend Star">`;
/** Cara con su insignia encima (las que se la llevan esa semana). */
const faceLL = (s: RoomState, k: string) => face(s, k).replace('<span class="mp-face', '<span class="mp-face ll-won').replace(/<\/span>$/, `<img class="ll-badge" src="./images/legendary-star-sm.png?v=2" alt="Legendary Legend Star"></span>`);
// All Winners: tabla de estrellas
const starsTable = (s: RoomState) => {
  if (s.fmt !== "winners") return "";
  const list = aliveKeys(s).sort((a, b) => (s.stars?.[b] || 0) - (s.stars?.[a] || 0));
  return `<div class="lala-table mp-stars"><b>${LL} Legendary Legend Stars</b>${list.map((k) => `<span class="${k === pkey(room.me) ? "me" : ""}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${esc(keyName(s, k))}<em>${s.stars?.[k] || 0} ${LL}</em></span>`).join("")}</div>`;
};
// ------------------------------ Giros: lo que pasó (lo lleva la anfitriona) ------------------------------
function sorpresa(s: RoomState) {
  const r = s.twistResult!;
  const nm = (k: string) => keyName(s, k);
  const swap = (sv: string, en: string, icon: string) => `<div class="mp-vs">${face(s, sv)}<span>${icon}</span>${face(s, en, "gone")}</div><p><b>${esc(nm(sv))}</b> se salva del lip sync y <b>${esc(nm(en))}</b> entra en su lugar.</p>`;
  if (r.kind === "repesca") {
    const back = r.back;
    // La pareja de la que vuelve (si la mejor hizo el monólogo sola, vuelve la eliminada de la mejor pareja con eliminada)
    const bp = (r.pairs || []).find((p) => p.o === back);
    const primera = (r.pairs || [])[0] === bp;
    return watch(s, "panel", () => [["host", "Reinas, el jurado ha valorado los monólogos por parejas."], ...(back ? [["host", primera ? `La pareja ganadora es la de ${nm(bp?.c || "")} y ${nm(back)}...` : `La mejor pareja con una eliminada es la de ${nm(bp?.c || "")} y ${nm(back)}...`], ["host", `${nm(back)}, te has ganado tu SEGUNDA OPORTUNIDRAG. ¡Vuelves a la competición!`]] as [string, string][] : [])],
      () => `<p class="eyebrow">🔁 Segunda Oportunidrag · ranking por parejas</p>${back ? `<h3>¡${esc(nm(back))} vuelve a la competición!</h3>` : "<h3>Nadie vuelve esta vez</h3>"}<ol class="rp-rank">${(r.pairs || []).map((p, k) => `<li class="${k === 0 ? "win" : ""}" style="--i:${k}"><b class="rp-pos">${k + 1}º</b><span class="rp-q"><i style="background-image:url('${Q(keyQueen(s, p.c)).photo}')"></i><em>${esc(nm(p.c))}</em></span><span class="rp-plus">+</span><span class="rp-q">${p.o ? `<i style="background-image:url('${Q(keyQueen(s, p.o)).photo}')"></i><em>${esc(nm(p.o))}</em>` : `<i class="none"></i><em>sola</em>`}</span><span class="rp-res">${p.o && p.o === back ? "🔁 vuelve" : ""}</span></li>`).join("")}</ol><p class="muted">Las tres peores parejas van al lip sync a tres bandas: se salva una y se van dos.</p>`);
  }
  if (r.kind === "corazones") {
    // Como en la historia: la grabación de cada eliminada destapa a quién dejó su medio corazón
    return watch(s, "panel", () => {
      const lines: [string, string][] = [["host", "Pero antes del lip sync... esta es la temporada del corazón."], ["host", "Mi querido espejo mágico: ¿el destino de qué reina será hoy menos trágico?"]];
      (r.gifts || []).forEach((g) => {
        const vid: [string, string][] = api().heartVideo(g.chosen || Math.random() < 0.5);
        vid.forEach(([w, t]) => lines.push([w === "r1" ? `q:${keyQueen(s, g.from)}` : w, t.replace(/\{dest\}/g, nm(g.to)).replace(/\{r1\}/g, nm(g.from))]));
        lines.push(["host", `💔 Medio corazón para ${nm(g.to)}.`]);
      });
      if (r.full?.length) lines.push(["host", `${names(s, r.full)}: ${r.full.length > 1 ? "tenéis" : "tienes"} un corazón entero. Solo vale ahora: si no se usa, se pierde.`]);
      return lines;
    },
      () => `<p class="eyebrow">❤️ Los medios corazones</p><div class="mp-gifts">${(r.gifts || []).map((g) => `<div class="mp-vs">${face(s, g.from, "gone")}<span>💔→</span>${face(s, g.to)}</div>`).join("")}</div>${heartsTable(s)}${r.full?.length ? `<p class="twist-note">❤️ ${esc(names(s, r.full))} ${r.full.length > 1 ? "tienen" : "tiene"} un corazón entero: puede salvar a alguien del bottom ahora.</p>` : ""}`);
  }
  if (r.kind === "suerte") {
    const used = r.saved && r.saved.length;
    return watch(s, "panel", () => used ? [["host", "¿Alguien tiene la reina de la suerte?"], ["host", `¡Sorpresa, sorpresa! ${nm(r.by!)} saca la reina de la suerte.`]] : [["host", "¿Alguien tiene la reina de la suerte?"], ["host", "Silencio... Nadie. Vale, seguimos."]],
      () => used ? `<p class="eyebrow">🍀 La reina de la suerte</p><h3>¡${esc(nm(r.by!))} la usa!</h3>${swap(r.saved![0], r.entered![0], "🍀")}` : `<p class="eyebrow">🍀 La reina de la suerte</p><h3>Nadie la ha sacado</h3><p class="muted">Sigue escondida... ¿quién la tendrá?</p>`);
  }
  if (r.kind === "corazon") {
    const used = r.saved && r.saved.length;
    return watch(s, "panel", () => used ? [["host", `${nm(r.by!)} usa su corazón entero.`]] : [["host", "El corazón no se ha usado... y se pierde. Así son las reglas."]],
      () => used ? `<p class="eyebrow">❤️ El corazón</p><h3>¡${esc(nm(r.by!))} usa su corazón!</h3>${r.saved!.map((sv, i) => swap(sv, r.entered![i], "❤️")).join("")}` : `<p class="eyebrow">❤️ El corazón</p><h3>Corazón perdido</h3>`);
  }
  if (r.kind === "moneda") {
    const ch = r.chosen!;
    return watch(s, "panel", () => [["host", r.cara ? "Ha salido CARA: votos para salvar." : "Ha salido CRUZ: votos para condenar."], ["host", r.cara ? `${nm(ch)} se salva.` : `${nm(ch)} va directa al lip sync.`]],
      () => `<p class="eyebrow">🪙 ${r.cara ? "Cara: votos para salvar" : "Cruz: votos para condenar"}</p><h3>${esc(r.cara ? `${nm(ch)} se salva` : `${nm(ch)} va directa al lip sync`)}</h3>${r.tie ? `<p class="twist-note">⚖️ Hubo empate: desempata con su voto la ganadora de la semana${s.rows?.[0] ? `, <b>${esc(nm(s.rows[0].key))}</b>` : ""}: ${r.cara ? "salva a" : "condena a"} <b>${esc(nm(ch))}</b>.</p>` : ""}<div class="votes">${Object.entries(r.votes || {}).map(([k, vs]) => `<div class="vote-col ${k === ch ? "top" : ""}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><b>${esc(nm(k))}</b><span>${vs.length} voto${vs.length === 1 ? "" : "s"}</span><div class="voters">${vs.map((v) => `<img src="${Q(keyQueen(s, v)).photo}" title="${esc(nm(v))}">`).join("")}</div></div>`).join("")}</div><p>Al lip sync: <b>${(s.bottom || []).map((k) => esc(nm(k))).join("</b> y <b>")}</b>.</p>`);
  }
  // All Winners: estrellas y bloqueo
  return watch(s, "panel", () => [["host", `${(r.stars || []).length ? `${names(s, r.stars || [])}: ${(r.stars || []).length > 1 ? "os lleváis" : "te llevas"} la Legendary Legend Star.` : "Esta semana no hay estrella para la bloqueada."}`], ...(r.target ? [["host", `${nm(r.by!)} bloquea a ${nm(r.target)}: la semana que viene no podrá ganar estrella.`] as [string, string]] : [])],
    () => `<p class="eyebrow">${LL} All Winners</p><div class="ll-award"><img class="ll-star" src="./images/legendary-star.png?v=2" alt="Legendary Legend Star"><div><p class="ll-title">Legendary Legend Star</p><div class="call-faces">${(r.stars || []).map((k) => face(s, k)).join("")}</div></div></div>${r.target ? `<div class="mp-vs">${face(s, r.by!)}<span>🚫</span>${face(s, r.target, "gone")}</div><p>${esc(nm(r.target))} no podrá ganar estrella la semana que viene.</p>` : ""}${starsTable(s)}`);
}
const heartsTable = (s: RoomState) => {
  const list = aliveKeys(s).filter((k) => s.hearts?.[k]);
  return list.length ? `<p class="muted">${list.map((k) => `${esc(keyName(s, k))}: ${s.hearts![k] >= 2 ? "❤️" : "💔"} ${corazonesTxt(s.hearts![k])}`).join(" · ")}</p>` : "";
};

// Temporada del corazón: la que se va deja medio corazón (se sabrá la semana que viene con su grabación)
const heartNote = (s: RoomState) => {
  if (s.fmt !== "corazon") return "";
  const gone = (s.pendingHearts || []).filter((g) => g.ep === s.ep && g.from !== pkey(room.me));
  return gone.map((g) => `<p class="twist-note">💔 ${esc(keyName(s, g.from))} deja su medio corazón a alguien... Lo sabréis la semana que viene.</p>`).join("");
};
// Si la eliminada eres tú, eliges a quién se lo dejas (hasta que se destape)
const heartChoice = (s: RoomState) => {
  if (s.fmt !== "corazon") return "";
  const g = (s.pendingHearts || []).find((x) => x.from === pkey(room.me));
  if (!g) return "";
  if (g.chosen) return `<p class="twist-note">📼 Has grabado tu mensaje: tu medio corazón es para <b>${esc(keyName(s, g.to))}</b>. Se destapará la semana que viene.</p>`;
  return `<div class="mp-heart-pick"><p class="eyebrow">📼 Tu grabación</p><h4>¿A quién dejas tu medio corazón?</h4><p class="muted">Nadie lo sabrá hasta que pongan tu vídeo la semana que viene. Si no eliges, se elige al azar.</p><div class="hub-grid">${aliveKeys(s).map((k, i) => `<button class="hub-q" style="--i:${i}" data-heart="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span>${keyPlayer(s, k) ? `<small>${esc(keyPlayer(s, k))}</small>` : ""}${s.hearts?.[k] ? `<small>${s.hearts[k] % 2 ? "💔" : "❤️"} ya tiene</small>` : ""}</button>`).join("")}</div></div>`;
};
document.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest?.("[data-heart]") as HTMLElement | null; if (b) room.submit({ heart: b.dataset.heart! }); });
// Al irte en la temporada del corazón, la elección sale en una ventana encima de todo, en cualquier pantalla,
// hasta que elijas (antes solo salía en el track record y, si se pasaba rápido, ya no la veías)
function heartModal(s: RoomState | null) {
  const old = document.querySelector("#mp-heart-modal");
  const g = s && s.fmt === "corazon" ? (s.pendingHearts || []).find((x) => x.from === pkey(room.me) && !x.chosen) : null;
  if (!s || !g) { old?.remove(); return; }
  const html = `<div class="mp-heart-modal-in" role="dialog" aria-modal="true" aria-label="Tu medio corazón">${heartChoice(s)}<p class="muted">La temporada sigue mientras eliges.</p></div>`;
  if (old && old.getAttribute("data-k") === `${s.ep}:${aliveKeys(s).join(",")}`) return;
  const el = old || document.createElement("div");
  el.id = "mp-heart-modal";
  el.setAttribute("data-k", `${s.ep}:${aliveKeys(s).join(",")}`);
  el.innerHTML = html;
  if (!old) ($("#screen-story") || document.body).appendChild(el);
}
// All Stars: pintalabios (tubo negro con el nombre de la elegida)
const lipstick = (name: string, cls = "") => `<div class="lipstick ${cls}" role="img" aria-label="Pintalabios: ${esc(name)}"><span class="ls-cap"></span><span class="ls-band"></span><span class="ls-body"><b class="${name.length > 15 ? "xlong" : name.length > 10 ? "long" : ""}">${esc(name)}</b></span></div>`;
// Antes del lip sync: las dos del top eligen en secreto (cada una ve su propia pantalla)
function decision(s: RoomState) {
  const d = s.decision!;
  const mineKey = pkey(room.me);
  const sc = (k: string) => (s.rows || []).find((r) => r.key === k)?.score ?? 0;
  const ppeDe = (k: string) => ppeTxt(ppeOf(s, k)).replace(".", ",");
  const worst = d.options.slice().sort((a, b) => sc(a) - sc(b))[0];
  const mePick = d.top.includes(mineKey) && !(s.subs[room.me] || {}).elim;
  if (mePick) {
    if (playing && playing.phase === "decision" && playing.ep === s.ep) return;
    playing = { ep: s.ep, phase: "decision" };
    return info(`<p class="eyebrow">💄 Elige tu pintalabios</p><h3>Si ganas el lip sync, ¿a quién mandas a casa?</h3><p>Tu rival también elige el suyo en secreto. Puedes mirar la semana, la temporada... o hacer la jugarreta.</p>${trackPeek()}
      <div class="ls-pick">${d.options.map((k, i) => `<button class="ls-choice" style="--i:${i}" data-k="${esc(k)}">${lipstick(keyName(s, k))}<span class="ls-face"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${keyPlayer(s, k) ? esc(keyPlayer(s, k)) : ""}</span><em class="as-tag ${k === worst ? "worst" : "ok"}">${k === worst ? "📉 La peor esta semana" : "Mejor esta semana"}</em><em class="as-tag ok">📈 PPE ${ppeDe(k)}</em></button>`).join("")}</div>
      <details class="mp-track-peek"><summary>📊 Ver track record</summary>${track(s)}</details>`, () => {
      document.querySelectorAll<HTMLElement>(".ls-choice[data-k]").forEach((b) => (b.onclick = () => { playing = null; room.submit({ elim: b.dataset.k! }); info(`<p class="eyebrow">💄 Pintalabios guardado</p><h3>Si ganas, se va ${esc(keyName(s, b.dataset.k!))}</h3><p class="muted">Esperando a que tu rival elija el suyo...</p>`); }));
    });
  }
  if (d.top.includes(mineKey)) return info(`<p class="eyebrow">💄 Pintalabios guardado</p><h3>Si ganas, se va ${esc(keyName(s, (s.subs[room.me] || {}).elim || ""))}</h3><p class="muted">Esperando a que tu rival elija el suyo...</p>`);
  const done = d.top.filter((k) => !isP(k) || (s.subs[idOf(k)] || {}).elim != null);
  info(`<p class="eyebrow">💄 Los pintalabios</p><h3>${esc(names(s, d.top))} eligen en secreto</h3><p>Cada una tiene dos pintalabios: uno con el nombre de ${esc(keyName(s, d.options[0]))} y otro con el de ${esc(keyName(s, d.options[1] || d.options[0]))}. La que gane el lip sync sacará el suyo.</p><div class="ls-pair">${d.options.map((k) => lipstick(keyName(s, k), "closed")).join("")}</div><div class="call-faces">${d.top.map((k) => face(s, k, done.includes(k) ? "ok" : "wait")).join("")}</div>${d.top.some(isP) ? skipBtn(s) : ""}`);
}
// Después del lip sync: la ganadora saca su pintalabios (lo lleva la anfitriona)
function lipstickReveal(s: RoomState) {
  const d = s.decision!;
  if (!d.by || !d.go) return info(`<p class="muted">...</p>`);
  const go: string = d.go, by: string = d.by;
  const stay = d.options.find((k) => k !== go) || go;
  const ppeDe = (k: string) => ppeTxt(ppeOf(s, k)).replace(".", ",");
  const why = d.kind === "semana" ? "Ha mandado a casa a la peor de la semana." : d.kind === "trayectoria" ? `Ha mirado toda la temporada: ${keyName(s, stay)} (PPE ${ppeDe(stay)}) iba mejor que ${keyName(s, go)} (PPE ${ppeDe(go)}).` : `😈 Jugarreta: ${keyName(s, go)} lo hizo mejor esta semana y lleva igual o mejor temporada.`;
  return watch(s, "panel", () => [["host", `${keyName(s, by)}, has ganado el lip sync y el reto.`], ["host", "Ha llegado el momento... Saca tu pintalabios."]],
    () => `<p class="eyebrow">💄 El pintalabios de ${esc(keyName(s, by))}</p><div class="ls-reveal">${lipstick(keyName(s, go), "reveal")}</div><p class="ls-name">${esc(keyName(s, go))}, sashay away</p><div class="mp-vs">${face(s, stay)}<span>💄</span>${face(s, go, "gone")}</div><p class="${d.kind === "jugarreta" ? "twist-note" : "muted"}">${esc(why)}</p>`);
}
// Al empezar el episodio siguiente: el pintalabios de la que perdió el lip sync
const revealOf = (s: RoomState) => (s.reveal && s.reveal.ep === s.ep - 1 ? s.reveal : null);
const revealHTML = (s: RoomState) => {
  const r = revealOf(s);
  if (!r) return "";
  const me = r.by === pkey(room.me);
  const same = r.go === r.went;
  return `<div class="mp-reveal"><p class="eyebrow">💄 Lo que no se vio</p><div class="ls-reveal">${lipstick(keyName(s, r.go), "reveal")}</div><p>${me ? "Tu pintalabios" : `El pintalabios de <b>${esc(keyName(s, r.by))}</b>`} decía <b>«${esc(keyName(s, r.go))}»</b>. ${same ? "Las dos habían elegido a la misma reina." : `Si ${me ? "hubieras" : "hubiera"} ganado, se habría ido ${esc(keyName(s, r.go))} en lugar de ${esc(keyName(s, r.went))}.`}</p></div>`;
};

// Sin límite: solo la anfitriona puede seguir sin las que faltan (por si alguien se ha ido)
const skipBtn = (s: RoomState) => (room.isHost && (s.ritmo === "libre" || s.phase === "maletas") ? `<button class="btn btn-ghost" id="mp-skip">Seguir sin las que faltan</button>` : "");
document.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest?.("#mp-skip")) ask("Las que no hayan entregado sacan la nota mínima (o entran con lo que tengan).", { title: "¿Seguir sin esperar?", ok: "Seguir", icon: "⏭️" }).then((y) => { if (y) room.skip(); }); });
function info(html: string, after?: () => void, cls = "") {
  body().innerHTML = `<div class="story-card mp-card ${cls}">${html}</div>`;
  after && after();
}
function waiting(s: RoomState, phase: "reto" | "pasarela") {
  // Las que tienen que entregar: como en allIn (sin la maestra de ceremonias; en el reto, con las eliminadas de la repesca)
  const rpX = phase === "reto" ? rpPlayers(s) : [];
  const ps = [...alivePlayers(s).filter((p) => pkey(p.id) !== mcOf(s)), ...s.players.filter((p) => rpX.includes(p.id) && !p.alive)];
  const done = ps.filter((p) => (phase === "reto" ? s.subs[p.id]?.reto != null || s.subs[p.id]?.final != null : s.subs[p.id]?.final != null));
  const mine = s.players.find((p) => p.id === room.me);
  const txt = `<p class="eyebrow">${phase === "reto" ? esc(s.reto!.titulo) : `Pasarela: «${esc(s.reto!.cat?.n)}»`}</p><h3>${mine && mine.alive ? "Entregado. Esperando a las demás..." : "Estás viendo la temporada"}</h3><p>${done.length}/${ps.length} han terminado. ${s.ritmo === "libre" ? "Sin límite de tiempo: se espera a todas." : "Si alguna no llega a tiempo, se sigue sin ella."}</p><div class="call-faces">${ps.map((p) => face(s, pkey(p.id), done.includes(p) ? "ok" : "wait")).join("")}</div>${skipBtn(s)}`;
  // Mientras esperas, el taller en vista isométrica: todas las reinas de la sala trabajando y charlando (no se reinicia
  // cada vez que llega una entrega: solo cambia el texto de arriba)
  const key = `${s.code}:${s.ep}:${phase}`;
  const iso = $("#mp-iso") as HTMLElement | null;
  if (iso && iso.dataset.key === key && $("#mp-wait-txt")) { ($("#mp-wait-txt") as HTMLElement).innerHTML = txt; return; }
  info(`<div id="mp-wait-txt">${txt}</div>${W.WerkIso ? `<div class="wr-iso" id="mp-iso" data-key="${esc(key)}"></div>` : ""}`);
  const el = $("#mp-iso") as HTMLElement | null;
  if (el && W.WerkIso) W.WerkIso.mount(el, { tables: mesasSala(s) });
}
// Las mesas del taller en la sala: por grupos si los hay; si no, de tres en tres
function mesasSala(s: RoomState) {
  const me = pkey(room.me);
  const alive = vivas(s);
  const G = s.groups && s.groups.ep === s.ep && s.groups.done ? s.groups : null;
  const grupos: { name: string; ks: string[] }[] = G ? G.members.map((m, i) => ({ name: G.names[i], ks: m.filter((k) => alive.includes(k)) })).filter((g) => g.ks.length) : [];
  if (!grupos.length) for (let i = 0; i < alive.length; i += 3) grupos.push({ name: `Mesa ${grupos.length + 1}`, ks: alive.slice(i, i + 3) });
  return grupos.slice(0, 6).map((g) => ({
    name: g.name, mine: g.ks.includes(me),
    qs: g.ks.map((k) => ({ id: k, name: `${keyName(s, k)}${keyPlayer(s, k) && k !== me ? ` (${keyPlayer(s, k)})` : ""}`, photo: Q(keyQueen(s, k)).photo, me: k === me, cls: k !== me && isP(k) ? "player" : "" })),
  }));
}
function play(s: RoomState, phase: string, start: (el: HTMLElement) => void) {
  // Ya en marcha: no se toca (las maletas cambian de pantalla por dentro, así que basta con saber que se empezaron)
  if (playing && playing.ep === s.ep && playing.phase === phase && (phase === "maletas" || $("#mp-play"))) return;
  body().innerHTML = `<div id="mp-play"></div>`;
  playing = { ep: s.ep, phase };
  start($("#mp-play")!);
}
// Untucked: lo que comentan las reinas (lo lleva la anfitriona) y luego el chat de la sala
const UNT = {
  top: ["¡Qué semana! Todavía me tiemblan las piernas.", "No me lo esperaba... bueno, un poco sí.", "Hoy he venido a ganar y se ha notado."],
  low: ["No pienso irme a casa todavía.", "Ha sido una semana horrible, pero el lip sync es mío.", "Si me toca bailar, que se preparen."],
  mid: ["Yo a salvo y calladita. Por ahora.", "¿Alguien más tiene la peluca hecha un desastre?", "A ver quién se pone nerviosa ahora..."],
};
function untucked(s: RoomState) {
  const rows = s.rows || [];
  const npc = (labs: RegExp) => rows.filter((r) => !isP(r.key) && labs.test(r.label)).map((r) => r.key);
  return watch(s, "lounge", () => {
    const lines: [string, string][] = [["host", "Reinas, podéis ir al backstage con vuestras compañeras."]];
    const t = npc(/WIN|TOP2|HIGH/)[0], l = npc(/BTM|LOW/)[0], m = npc(/SAFE/)[0];
    if (t) lines.push([`q:${idOf(t)}`, pick(UNT.top)]);
    if (m) lines.push([`q:${idOf(m)}`, pick(UNT.mid)]);
    if (l) lines.push([`q:${idOf(l)}`, pick(UNT.low)]);
    if (Math.random() < 0.35) lines.push(["calvo", "(Entrando en el Untucked) Solo venimos a por hielo, seguid a lo vuestro."]);
    return lines;
  }, () => `<p class="eyebrow">Mientras el jurado delibera...</p><div class="mp-chat" id="mp-chat"></div><form id="mp-chat-f" class="mp-chat-f"><input id="mp-chat-i" maxlength="200" placeholder="Di algo en el Untucked..." autocomplete="off"><button class="btn btn-primary">Enviar</button></form>`,
  () => {
    drawChat();
    $("#mp-chat-f")!.onsubmit = (e) => { e.preventDefault(); const i = $("#mp-chat-i") as HTMLInputElement; const t = i.value.trim(); if (t) { room.chat(myName(), t); i.value = ""; } };
  });
}
function drawChat() {
  const box = $("#mp-chat");
  if (!box) return;
  box.innerHTML = chatLog.slice(-40).map((m) => `<p class="${m.me ? "me" : ""}"><b>${esc(m.name)}:</b> ${esc(m.text)}</p>`).join("") || `<p class="muted">Nadie ha dicho nada todavía.</p>`;
  box.scrollTop = box.scrollHeight;
}
// Lalaparuza (como en el programa): rondas de duelos, quién está a salvo en el camerino y quién sigue en peligro
function lzName(s: RoomState, r: number) { return `Ronda ${r + 1}`; }
function lzBracket(s: RoomState) {
  const L = s.lala!, mine = pkey(room.me);
  const f = (k: string | null, cls = "") => (k ? `<span class="lz-f ${k === mine ? "me" : ""} ${cls}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${esc(keyName(s, k))}</span>` : "");
  const rounds = L.rounds.map((ms, r) => `<div class="lz-round ${r === L.round && !L.done ? "now" : ""}"><b class="lz-rn">${lzName(s, r)}</b>${ms.map((m: LzMatch) => `<div class="lz-duel">${f(m.a, m.w ? (m.w === m.a ? "win" : "lose") : "")}<em>vs</em>${f(m.b, m.w ? (m.w === m.b ? "win" : "lose") : "")}</div>`).join("")}${r === L.round && L.bye && !L.done ? `<div class="lz-duel bye">${f(L.bye)}<em>descansa</em></div>` : ""}</div>`).join("");
  const savedK = Object.keys(L.saved).sort((a, b) => L.saved[a] - L.saved[b]);
  const danger = L.done ? L.bottom || [] : L.pool.filter((k) => !L.saved[k]);
  return `<div class="lz-rounds">${rounds}</div>${savedK.length ? `<div class="lz-pool safe"><b>💺 A salvo en el camerino</b>${savedK.map((k) => f(k)).join("")}</div>` : ""}<div class="lz-pool danger"><b>${L.done ? (ultimoDuelo(s) ? "💔 Al último duelo" : "💔 En el bottom") : "🔥 Siguen en peligro"}</b>${danger.map((k) => f(k)).join("")}</div>`;
}
function lalaparuza(s: RoomState, myKey: string | null) {
  const L = s.lala!;
  const pairs = s.pairs || [];
  const mine = myKey ? pairs.find((p) => p.a === myKey || p.b === myKey) : null;
  const rn = lzName(s, L.round);
  const intro0 = L.round === 0 ? `<p class="muted">Sin taller: duelos de lip sync con todo el reparto. <b>La que gana su duelo se salva</b> y se va al camerino; las que pierden siguen luchando entre ellas. ${lalaElimina(s.fmt) ? "Las dos que lo pierdan todo se la juegan en el último duelo: <b>la que pierda se va a casa</b>." : "Las dos que pierdan todos sus duelos quedan en el bottom."}</p>` : "";
  // Antes de cada ronda: cómo va y los cruces de esta ronda
  if (L.show) {
    return info(`<p class="eyebrow">🏆 Lalaparuza</p><h3>Ahora: ${esc(rn)}</h3>${intro0}<div class="lz-next">${pairs.map((p) => `<span class="${p.a === myKey || p.b === myKey ? "me" : ""}">${esc(keyName(s, p.a))} <b>vs</b> ${esc(keyName(s, p.b))}</span>`).join("")}</div>${mine ? `<p class="twist-note">Te toca: si ganas, te salvas.</p>` : myKey && L.saved[myKey] ? `<p class="twist-note">💺 Estás a salvo en el camerino.</p>` : ""}${lzBracket(s)}`);
  }
  if (mine && myKey && isP(mine.a) && isP(mine.b) && !lsDone(s)) return duel(s, mine, myKey, `🏆 Lalaparuza · ${rn}`);
  if (mine && !lsDone(s)) {
    const rival = mine.a === myKey ? mine.b : mine.a;
    return play(s, playingPhase(s), (el) => api().lipsyncShow(el, keyQueen(s, rival), { eyebrow: `🏆 Lalaparuza · ${rn}`, curtain: "LALAPARUZA", note: "La que gane se salva; la que pierda sigue en peligro." }, (won: boolean, score: number) => sendLs(s, won, score)));
  }
  info(`<p class="eyebrow">🏆 Lalaparuza</p><h3>${esc(rn)}${pairs.length === 1 ? `: ${esc(keyName(s, pairs[0].a))} vs ${esc(keyName(s, pairs[0].b))}` : ""}</h3>${intro0}${mine ? `<p class="twist-note">¡Hecho! Esperando a que terminen los demás duelos...</p>` : myKey && L.saved[myKey] ? `<p class="twist-note">💺 Estás a salvo en el camerino.</p>` : ""}${lzBracket(s)}`);
}
// Lip sync entre dos jugadoras: las dos eligen cada movimiento a la vez; no se ve el de la otra hasta que las dos han elegido
const DUEL_PH = ["Inicio", "Puente", "Clímax"];
const duelSeed = (s: RoomState, p: { a: string; b: string }, k: number) => { let h = 7; for (const c of `${s.code}:${s.ep}:${s.phase}:${s.finalStage || 0}:${p.a}:${p.b}:${k}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 3; };
function duel(s: RoomState, p: { a: string; b: string }, myKey: string, eyebrow: string) {
  const other = p.a === myKey ? p.b : p.a;
  const mv = (k: string) => s.subs[idOf(k)]?.duel || [];
  const mine = mv(myKey), theirs = mv(other);
  const shown = Math.min(mine.length, theirs.length);
  const tot = (list: DuelMove[]) => list.slice(0, shown).reduce((x, m) => x + m.imp, 0);
  const tm = tot(mine), tt = tot(theirs), mx = Math.max(tm, tt, 120);
  const energy = mine.at(-1)?.energy ?? 100, last = mine.at(-1)?.tag || "";
  const step = mine.length;
  const pi = Math.min(2, Math.floor(step / 2)), clim = pi === 2;
  const stage = `<div class="ls-stage"><div class="ls-q me"><img src="${Q(keyQueen(s, myKey)).sprite || Q(keyQueen(s, myKey)).photo}" alt=""><b>Tú</b></div><div class="ls-vs">VS</div><div class="ls-q rival"><img src="${Q(keyQueen(s, other)).sprite || Q(keyQueen(s, other)).photo}" alt=""><b>${esc(keyName(s, other))}</b></div></div>
    <div class="ls-crowd"><span>👏 Público</span><div class="ls-bar"><i class="me" style="width:${(tm / mx) * 100}%"></i></div><div class="ls-bar"><i class="rv" style="width:${(tt / mx) * 100}%"></i></div></div>`;
  const lastRow = shown ? `<div class="mp-duel-last"><p><b>Tú:</b> ${esc(mine[shown - 1].msg)}</p><p><b>${esc(keyName(s, other))}:</b> ${esc(theirs[shown - 1].msg)}</p></div>` : `<p class="muted">Las dos elegís cada movimiento a la vez. Alterna (repetir aburre al público) y guarda 45 de energía para un truco en el clímax.</p>`;
  const meter = `<p class="mp-duel-energy">⚡ Energía: <b>${energy}</b> · Paso ${Math.min(step + 1, 6)}/6</p>`;
  if (step >= 6) return info(`<p class="eyebrow">${eyebrow}</p><h3>¡Terminado! Esperando el veredicto...</h3>${stage}${lastRow}`);
  if (step > theirs.length) return info(`<p class="eyebrow">${eyebrow} · ${DUEL_PH.at(pi)} ${(step % 2) + 1}/2</p><h3>Esperando a que ${esc(keyName(s, other))} elija su movimiento...</h3>${stage}${lastRow}${meter}<p class="muted">Si no elige en ${Math.round(DUEL_STEP_MS / 1000)} segundos, se queda quieta.</p>`);
  const emote = duelSeed(s, p, step);
  const opts: { k: string; t: string; d: string }[] = api().lsOptions(emote, clim, last);
  info(`<p class="eyebrow">${eyebrow} · ${DUEL_PH.at(pi)} de la canción ${(step % 2) + 1}/2</p><h3>Tú vs ${esc(keyName(s, other))}</h3>${stage}${lastRow}${meter}<div class="choice-col mp-duel-opts">${opts.map((o) => `<button class="btn btn-ghost role" data-duel="${o.k}"><b>${esc(o.t)}</b><small>${esc(o.d)}</small></button>`).join("")}</div><p class="muted">⏱ Tienes ${Math.round(DUEL_STEP_MS / 1000)} segundos para elegir.</p>`, () =>
    document.querySelectorAll<HTMLElement>("[data-duel]").forEach((b) => (b.onclick = () => {
      document.querySelectorAll<HTMLButtonElement>("[data-duel]").forEach((x) => (x.disabled = true));
      const r = api().lsMove(b.dataset.duel!, emote, clim, energy, last);
      room.submit({ duelStep: step, duelMove: { tag: r.tag, imp: r.imp, msg: r.msg, energy: r.energy } });
    })));
}
// All Winners: nombre de la eliminatoria y de la ronda
const brLabel = (s: RoomState) => (s.bracket ? `${s.bracket.kind === "qosd" ? "💅 QoSDADHH" : s.fmt === "brackets" ? "👑 Lalaparuza" : "👑 Reina de reinas"} · ${s.bracket.alive.length === 2 ? "la final" : `ronda ${s.bracket.round}`}` : "");
function lipsync(s: RoomState, myKey: string | null) {
  // Lip sync a cuatro (o a tres) de la gran final: todas a la vez; el jurado salva a dos
  if (s.quad) {
    const T = s.quad;
    const lbl = `💃 Lip sync a ${T.length === 3 ? "tres" : "cuatro"}`;
    if (myKey && T.includes(myKey) && !lsDone(s)) {
      const others = T.filter((k) => k !== myKey);
      return play(s, s.phase, (el) => api().lipsyncShow(el, keyQueen(s, others[0]), { eyebrow: `${lbl} · gran final`, curtain: T.length === 3 ? "LIP SYNC A TRES" : "LIP SYNC A CUATRO", note: `Contra ${names(s, others)}. De este lip sync sale la ganadora.`, rivals: others.map((k) => keyQueen(s, k)) }, (won: boolean, score: number) => sendLs(s, won, score)));
    }
    if (myKey && T.includes(myKey)) return info(`<p class="eyebrow">${lbl}</p><h3>¡Hecho! Esperando al jurado...</h3>`);
    return info(`<p class="eyebrow">${lbl} · gran final</p><h3>${esc(names(s, T))}</h3><div class="vs three">${T.map((k) => `<img src="${Q(keyQueen(s, k)).photo}" alt="${esc(keyName(s, k))}">`).join("")}</div><p class="muted">Todas bailan la misma canción. De este lip sync sale la ganadora.</p>${T.some(isP) ? skipBtn(s) : ""}`);
  }
  // Lip sync a tres bandas: cada jugadora baila contra la más fuerte de las otras dos
  if (s.triple) {
    const T = s.triple;
    if (myKey && T.includes(myKey) && !lsDone(s)) {
      const rival = T.filter((k) => k !== myKey)[0];
      return play(s, s.phase, (el) => api().lipsyncShow(el, keyQueen(s, rival), { eyebrow: "💄 Lip sync a tres bandas", curtain: "LIP SYNC A TRES BANDAS", note: `Contra ${names(s, T.filter((k) => k !== myKey))}. Solo se queda una.`, rivals: T.filter((k) => k !== myKey).map((k) => keyQueen(s, k)) }, (won: boolean, score: number) => sendLs(s, won, score)));
    }
    if (myKey && T.includes(myKey)) return info(`<p class="eyebrow">💄 Lip sync a tres bandas</p><h3>¡Hecho! Esperando el veredicto...</h3>`);
    return info(`<p class="eyebrow">💄 Lip sync a tres bandas</p><h3>${esc(names(s, T))}</h3><div class="vs three">${T.map((k) => `<img src="${Q(keyQueen(s, k)).photo}" alt="${esc(keyName(s, k))}">`).join("")}</div><p class="muted">Las tres lo dan todo. Solo una se queda.</p>${T.some(isP) ? skipBtn(s) : ""}`);
  }
  const pairs = s.pairs || [];
  const mine = myKey ? pairs.find((p) => (p.a === myKey || p.b === myKey) && !p.winner) : null;
  // Contra otra jugadora: duelo a la vez, paso a paso
  if (mine && myKey && isP(mine.a) && isP(mine.b) && !lsDone(s)) return duel(s, mine, myKey, s.phase === "final" ? (brLabel(s) || ((s.finalStage === 2 || s.finalStage === 9) ? "👑 Lip sync por la corona" : s.finalStage === 4 ? "🔥 La reina de la pista" : "Gran final · semifinal")) : AS(s) ? "💄 Lip sync por el poder" : s.fmt === "winners" ? `${LL} Lip sync por la estrella` : "💔 Lip sync for your life");
  if (mine && !lsDone(s)) {
    const rivalKey = mine.a === myKey ? mine.b : mine.a;
    const br = s.phase === "final" ? brLabel(s) : null;
    const o = br ? { eyebrow: br, curtain: s.bracket!.alive.length === 2 ? (s.bracket!.kind === "qosd" ? "QoSDADHH" : "REINA DE REINAS") : "GRAN FINAL", note: `${s.note ? s.note + " " : ""}La que pierda se queda fuera.` }
      : s.phase === "final"
      ? { eyebrow: (s.finalStage === 2 || s.finalStage === 9) ? "👑 Lip sync por la corona" : s.finalStage === 4 ? "🔥 La reina de la pista" : "Gran final · semifinal", curtain: (s.finalStage === 2 || s.finalStage === 9) ? "LIP SYNC POR LA CORONA" : s.finalStage === 4 ? "LA REINA DE LA PISTA" : "LIP SYNC", note: s.finalStage === 4 ? "La que gane se queda en la pista; la que pierda, fuera." : "" }
      : AS(s) ? { eyebrow: "💄 Lip sync por el poder", curtain: "LIP SYNC POR EL PODER", note: "La que gane se lleva el reto y saca su pintalabios." }
      : s.fmt === "winners" ? { eyebrow: `${LL} Lip sync por la estrella`, curtain: "LIP SYNC POR LA ESTRELLA", note: "La que gane bloquea a una rival." }
      : { eyebrow: "💔 Lip sync for your life", curtain: "LIP SYNC FOR YOUR LIFE", note: "La que pierda se va a casa." };
    return play(s, s.phase, (el) => api().lipsyncShow(el, keyQueen(s, rivalKey), o, (won: boolean, score: number) => sendLs(s, won, score)));
  }
  if (myKey && pairs.some((p) => p.a === myKey || p.b === myKey) && lsDone(s)) return info(`<p class="eyebrow">💄 Lip sync</p><h3>¡Hecho! Esperando el veredicto...</h3>`);
  info(`${s.phase === "final" && s.finalStage === 1 ? revealHTML(s) : ""}<p class="eyebrow">${s.phase === "final" && brLabel(s) ? brLabel(s) : s.phase === "final" ? ((s.finalStage === 2 || s.finalStage === 9) ? "👑 Lip sync por la corona" : s.finalStage === 4 ? `🔥 La reina de la pista${s.chain?.length ? ` · esperan ${names(s, s.chain)}` : " · último duelo"}` : "Gran final · semifinales") : AS(s) ? "💄 Lip sync por el poder" : s.fmt === "winners" ? `${LL} Lip sync por la estrella` : pjPhase(s) && (s.bottom || []).length >= 3 ? "👯 Lip sync por parejas: baila una de cada pareja y la que pierde se va entera" : brPhase(s) ? "🏆 Lip sync por la victoria (3 puntos a la ganadora, 2 a la otra)" : "Lip sync for your life"}</p>${s.note ? `<p class="twist-note">${esc(s.note)}</p>` : ""}${pairs.map((p) => `<div class="mp-vs">${face(s, p.a)}${s.fmt === "winners" && s.phase === "lipsync" ? `<img class="ll-vs" src="./images/legendary-star.png?v=2" alt="Legendary Legend Star">` : "<span>VS</span>"}${face(s, p.b)}</div>`).join("")}<p class="muted">${pairs.some((p) => isP(p.a) || isP(p.b)) ? "Las jugadoras del lip sync están bailando..." : "Las reinas lo dan todo en el escenario..."}</p>${pairs.some((p) => isP(p.a) || isP(p.b)) ? skipBtn(s) : ""}`);
}
// All Stars por brackets: puntos de cada reina en su bracket hasta esta semana (jurado + MVQ)
const brPts = (s: RoomState, k: string) => { const B = s.br; if (!B) return 0; const eps = Array.from({ length: Math.max(0, s.ep - B.start + 1) }, (_, i) => B.start + i); return puntos(s.track[k], eps, B.mvq, k); };
const brFace = (s: RoomState, k: string) => `<span class="${k === pkey(room.me) ? "me" : ""}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${esc(k === pkey(room.me) ? "Tú" : keyName(s, k))}${keyPlayer(s, k) && k !== pkey(room.me) ? ` <small>(${esc(keyPlayer(s, k)!)})</small>` : ""}</span>`;
function brTrackHTML(s: RoomState) {
  const B = s.br!;
  const me = pkey(room.me);
  const vis = brVisibles(s) || new Set<string>();
  const votos = Object.entries((B.mvq || {})[s.ep] || {}).filter(([de]) => vis.has(de));
  const mios = votos.filter(([, a]) => a === me).length;
  const live = B.live && B.live.length ? B.live : [0];
  const semana = s.ep - B.start + 1;
  const tablas = live.map((gi) => {
    const R = B.groups[gi].filter((k) => aliveKeys(s).includes(k)).map((k) => ({ k, p: brPts(s, k) })).sort((a, b) => b.p - a.p);
    return `<div class="br-box" style="--grp:${BR_COLOR[gi]}"><b>Bracket ${esc(BRACKET_NOMBRES[gi])}</b>${R.map((x) => `<span class="${x.k === me ? "me" : ""}"><i style="background-image:url('${Q(keyQueen(s, x.k)).photo}')"></i>${esc(x.k === me ? "Tú" : keyName(s, x.k))}<em>${x.p} ${x.p === 1 ? "punto" : "puntos"}</em></span>`).join("")}</div>`;
  }).join("");
  return `${s.note ? `<p class="twist-note">🏆 ${esc(s.note)}</p>` : ""}<p class="eyebrow">⭐ Votos MVQ</p><h3>${vis.has(me) ? (mios ? `Recibes ${mios} punto${mios > 1 ? "s" : ""} MVQ` : "Esta semana no recibes ningún punto MVQ") : "Los puntos MVQ"}</h3><div class="al-grid">${votos.map(([de, a]) => `<div class="al-pair ${de === me || a === me ? "mine" : ""}">${brFace(s, de)}<span class="mvq-arrow">⭐ →</span>${brFace(s, a)}</div>`).join("")}</div><p class="eyebrow">🏆 Así va tu bracket · semana ${Math.min(semana, B.per)} de ${B.per}</p>${tablas}<p class="muted">Nadie se va a casa. Al acabar la semana ${B.per}, pasan las de más puntos de cada bracket.</p>`;
}
function brCorteHTML(s: RoomState) {
  const B = s.br!;
  const me = pkey(room.me);
  const outK = new Set(s.out.map((o) => o.key));
  const pts = B.pts || {};
  const tablas = B.groups.map((g, gi) => {
    const R = g.slice().sort((a, b) => Number(outK.has(a)) - Number(outK.has(b)) || (pts[b] ?? 0) - (pts[a] ?? 0));
    return `<div class="br-box" style="--grp:${BR_COLOR[gi]}"><b>Bracket ${esc(BRACKET_NOMBRES[gi])}${(B.live || []).includes(gi) ? " · el vuestro" : ""}</b>${R.map((k) => `<span class="${k === me ? "me" : ""} ${outK.has(k) ? "fuera" : "adv"}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i>${esc(k === me ? "Tú" : keyName(s, k))}${outK.has(k) ? " 👋" : " ✅"}<em>${pts[k] ?? 0} ${(pts[k] ?? 0) === 1 ? "punto" : "puntos"}</em></span>`).join("")}</div>`;
  }).join("");
  return `${s.note ? `<p class="twist-note">🏆 ${esc(s.note)}</p>` : ""}<p class="eyebrow">✂️ El corte de los brackets</p><h3>${outK.has(me) ? "Hasta aquí has llegado" : aliveKeys(s).includes(me) ? "¡Pasas a la siguiente fase!" : "Así quedan los brackets"}</h3><div class="br-grid">${tablas}</div><p class="muted">✅ Pasan · 👋 Se van a casa. Desde ahora, cada una por su cuenta.</p>`;
}
function mvqVoto(s: RoomState) {
  const me = pkey(room.me);
  const V = s.mvqVote;
  const voters = V?.voters || [];
  const quien = voters.map((k) => `${esc(keyPlayer(s, k) || keyName(s, k))} ${s.subs[idOf(k)]?.pick ? "✅" : "⏳"}`).join(" · ");
  const g = s.br?.groups.find((x) => x.includes(me)) || [];
  const al = new Set(aliveKeys(s));
  const mio = s.subs[room.me]?.pick;
  if (voters.includes(me) && !mio) return info(`<p class="eyebrow">⭐ Tu punto MVQ</p><h3>¿A quién le das tu punto?</h3><p class="muted">Las que no habéis hecho lip sync dais un punto a una compañera del bracket. Al acabar la tercera semana pasan las de más puntos: piensa a quién ayudas.</p><div class="hub-grid">${g.filter((k) => k !== me && al.has(k)).map((k) => `<button class="hub-q" data-pick="${esc(k)}"><i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}</span><small>${brPts(s, k)} pts${keyPlayer(s, k) ? ` · ${esc(keyPlayer(s, k)!)}` : ""}</small></button>`).join("")}</div><p class="muted">${quien}</p>`, bindPicks);
  return info(`<p class="eyebrow">⭐ Los puntos MVQ</p><h3>${mio ? `Le das tu punto a ${esc(keyName(s, mio))}` : "Las reinas reparten sus puntos MVQ..."}</h3><p class="muted">Esperando a las demás: ${quien}</p>${s.ritmo === "libre" && room.isHost ? skipBtn(s) : ""}`);
}
/** «El Rusical: homenaje a la revista» → «El Rusical» (el nombre entero, al pasar el ratón). */
const cortoEp = (n = "") => (esRetoFinal(n) ? n : n.split(":")[0]);
function track(s: RoomState) {
  // All Stars por brackets: en cuanto se juntan, los tres capítulos de cada bracket van seguidos (del 1 al 9), como en el programa
  const cols = columnasTrack(s);
  // All Stars por brackets: solo tu bracket, ordenado por puntos (y con la columna de puntos)
  const vis = brVisibles(s);
  const rows = vis ? standings(s).filter((r) => vis.has(r.key)).sort((a, b) => brPts(s, b.key) - brPts(s, a.key)).map((r, i) => ({ ...r, place: `${i + 1}º` })) : standings(s);
  const cls = (l: string) => ({ WIN: "t-win", BWIN: "t-win t-blocked", WINNER: "t-win", TOP2: "t-top2", BTOP: "t-top2 t-blocked", HIGH: "t-high", SAFE: "t-safe", LOW: "t-low", BTM2: "t-btm", BTM3: "t-btm", ELIM: "t-elim", ELIMF: "t-elim", RTRN: "t-rtrn", MC: "t-mc", "RUNNER-UP": "t-runner", "3ª": "t-third", P3: "t-third", P4: "t-third", QOSD: "t-qosd", LOST1: "t-lost", LOST2: "t-lost" } as Record<string, string>)[l] || "t-none";
  const lab = (l: string) => ({ WINNER: "GANADORA", "RUNNER-UP": "RUNNER-UP", "3ª": "3ª/4ª", BWIN: "WIN", BTOP: "TOP2", ELIMF: "ELIMINADA", QOSD: "QoSDADHH", P3: "3ª", P4: "4ª", LOST1: "PIERDE 1ª RONDA", LOST2: "PIERDE 2ª RONDA" } as Record<string, string>)[l] || l;
  const AW = s.fmt === "winners";
  const ve = (k: string, c: ColTrack) => (!c.solo || c.solo.includes(k) ? (s.track[k] || {})[c.ep] : undefined);
  const ultima = (k: string) => cols.reduce((m, c) => (ve(k, c) ? c.n : m), 0);
  return `<div class="track-wrap"><table class="track"><thead><tr><th>#</th><th>Reina</th>${cols.map((c) => `<th${c.gi === undefined ? "" : ` class="th-br" style="--grp:${BR_COLOR[c.gi % 3]}"`} title="${esc(s.epNames[c.ep] || "")}">Ep. ${c.n}<small>${esc(cortoEp(s.epNames[c.ep]))}</small>${c.gi === undefined ? "" : `<small class="th-brn">${esc(BRACKET_NOMBRES[c.gi])}</small>`}</th>`).join("")}${AW ? `<th>${LL}</th>` : ""}<th>${vis ? "Puntos" : "PPE"}</th></tr></thead><tbody>${rows
    .map((r, i) => { const k = r.key; return `<tr class="${k === pkey(room.me) ? "me" : ""} ${r.out ? "out" : ""}" style="--i:${i}"><td class="rk">${esc(r.place)}</td>${((c, t) => `<td class="qn${c ? " grp" : ""}"${c ? ` style="--grp:${c}"${t ? ` title="${esc(t)}"` : ""}` : ""}>`)(...grpOfKey(s, k))}<i style="background-image:url('${Q(keyQueen(s, k)).photo}')"></i><span>${esc(keyName(s, k))}${keyPlayer(s, k) ? ` <b>(${esc(keyPlayer(s, k))})</b>` : ""}</span></td>${cols.map((c) => { const l = ve(k, c); const x = casilla({ t: l ? lab(l) : "", c: l ? cls(l) : r.out && c.n > ultima(k) ? "t-gone" : "t-none" }, s.epNames[c.ep]); return `<td class="${x.c}">${x.t}</td>`; }).join("")}${AW ? `<td class="ppe">${s.stars?.[k] || 0}</td>` : ""}<td class="ppe">${vis ? brPts(s, k) : Object.keys(s.track[k] || {}).length ? ppeTxt(ppeOf(s, k)) : "–"}</td></tr>`; })
    .join("")}</tbody></table></div>`;
}
// Ficha de la reina como en el modo normal: retrato, frase, atributos de historia, carácter y fortaleza
let lobbyFocus = "";
function queenDetails(s: RoomState, id: string) {
  const q = Q(id);
  const P = api().preview(id);
  const taken = s.players.find((p) => p.queen === id);
  const stats = P ? Object.entries(P.attrs as Record<string, number>).map(([k, v]) => `
    <div class="stat-row story-stat"><span>${esc(P.names[k])}</span><span class="pips ten">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? "on" : ""}"></i>`).join("")}</span><b class="stat-n">${v}</b></div>`).join("") : "";
  return `<div class="details-inner">
      <span class="details-portrait" style="background-image:url('${q.photo}')"></span>
      <div class="details-main">
        <h3>${esc(q.name)}</h3>
        <p class="det-place">${taken ? `🎮 La juega <b>${esc(taken.name)}</b>${taken.id === room.me ? " (tú)" : ""}` : isDrag(id) && id !== myDragId() ? "💄 La drag de una amiga: va de rival" : "🤖 Si nadie la coge, la juega el juego"}</p>
        ${q.quote ? `<p class="det-quote">“${esc(q.quote)}”</p>` : ""}
        <div class="mp-stats">${stats}${P && P.fort ? `<p class="wallet-line">${P.fort.icon} Fortaleza: <b>${esc(P.fort.n)}</b> · ${esc(P.fort.d)}</p>` : ""}</div>
      </div>
      ${P && P.car ? `<div class="details-power"><span class="power-label">🎭 Su carácter</span><strong class="mp-power">${esc(P.car.n)}</strong><p>${esc(P.car.d)}</p></div>` : ""}
    </div>`;
}
let lobbyFilter = "all";
function lobby(s: RoomState) {
  const custom = s.season === CUSTOM;
  const se = W.seasonById(s.season);
  const myWinIds = new Set<string>(s.fmt === "winners" ? (api().myWinners() as { id: string }[]).map((x) => x.id) : []);
  // All Winners: como en el modo normal, solo salen ganadoras: las tuyas (para elegir), las de siempre y las que ya han cogido
  const canonAW = s.fmt === "winners" ? (api().canonWinnersOf() as { id: string; season: string }[]) : [];
  // Personalizada: primero las drags (la tuya, las de tus amigas y las que han traído a la sala)
  const dragsQ = custom && s.fmt !== "winners" ? [...new Set([myDragId(), ...((W.Perfil?.drags?.() || []) as any[]).map((q) => q.id), ...Object.keys(s.drags || {})])].filter((id) => id && (s.drags?.[id] || dragInfo(id))).map((id) => ({ id, season: "perfiles" })) : [];
  const allQ = custom ? [...dragsQ, ...(api().allQueens() as { id: string; season: string }[])] : castOf(s.season).map((id) => ({ id, season: s.season }));
  const all = s.fmt === "winners"
    ? [...new Map([...(api().myWinners() as { id: string }[]).map((x) => x.id), ...canonAW.map((x) => x.id), ...s.players.map((p) => p.queen).filter(Boolean) as string[], ...(s.custom?.rivals || [])].map((id) => [id, allQ.find((q) => q.id === id) || { id, season: "" }])).values()]
    : allQ;
  const cast = all.map((x) => x.id);
  const taken = new Map(s.players.filter((p) => p.queen).map((p) => [p.queen!, p]));
  const mine = s.players.find((p) => p.id === room.me);
  const cfg = s.custom;
  const rivals = (cfg?.rivals || []).filter((q) => !taken.has(q));
  const need = cfg ? Math.max(0, cfg.size - s.players.length) : 0;
  const ready = s.players.length >= 1 && s.players.every((p) => p.queen) && (!custom || cfg?.pick === "azar" || rivals.length === need);
  if (!lobbyFocus || !cast.includes(lobbyFocus)) lobbyFocus = mine?.queen || cast[0];
  // En la personalizada se filtran por temporada (son muchas)
  const seasonsIn = [...new Set(all.map((x) => x.season))];
  const shown0 = custom && lobbyFilter !== "all" && s.fmt !== "winners" ? all.filter((x) => x.season === lobbyFilter) : all;
  const shown = s.fmt === "winners" ? [...shown0].sort((a, b) => (myWinIds.has(b.id) ? 1 : 0) - (myWinIds.has(a.id) ? 1 : 0)) : shown0;
  const compact = shown.length > 8;
  const fmtTxt = `${FORMATOS[(s.fmt || "normal") as Formato].icon} ${FORMATOS[(s.fmt || "normal") as Formato].n}`;
  // All Winners: cada una solo se presenta con una de sus ganadoras (las de su modo historia)
  const AWr = s.fmt === "winners";
  const codN = (n: string) => { const x = idDeNombre(n); return x ? codigoHTML(x) : esc(n); };
  const myW = new Map<string, string>(AWr ? (api().myWinners() as { id: string; season: string }[]).map((x) => [x.id, x.season]) : []);
  // Cartas: solo puedes presentarte con reinas de las que tienes carta (las rivales salen igual)
  const sinCarta = (id: string) => !isDrag(id) && !!W.Cartas && !W.Cartas.tiene(id);
  // Drags: solo te presentas con la tuya (las de tus amigas, de rivales)
  const canPick = (id: string) => (isDrag(id) ? id === myDragId() : (!AWr || myW.has(id)) && !sinCarta(id));
  const card = (id: string, mode: "pick" | "rival") => {
    const t = taken.get(id);
    const other = t && t.id !== room.me;
    const isRival = rivals.includes(id);
    const cls = mode === "pick" ? `${t && t.id === room.me ? "selected" : ""} ${other ? "taken" : ""} ${isRival ? "rival" : ""}` : `${isRival ? "selected" : ""} ${t ? "taken" : ""}`;
    const canonS = canonAW.find((x) => x.id === id)?.season;
    const aw = AWr && mode === "pick" ? (!myW.has(id) && canonS ? `<span class="aw-origin canon" title="Ganadora ${esc(canonS)}">👑 ${codN(canonS)}</span>` : myW.has(id) ? `<span class="aw-origin" title="Ganadora ${esc(myW.get(id)!)}">👑 ${codN(myW.get(id)!)}</span>` : "") : "";
    return `<button class="queen-card ${cls} ${mode === "pick" && !canPick(id) ? "aw-lock" : ""}" title="${mode === "pick" && sinCarta(id) ? "🔒 Aún no tienes su carta" : ""} ${id === lobbyFocus ? "active" : ""}" data-${mode === "pick" ? "q" : "r"}="${id}">${aw}<span class="portrait" style="background-image:url('${Q(id).photo}')"></span><span class="name">${esc(Q(id).name)}</span><span class="check" aria-hidden="true">✓</span>${t && (other || mode === "rival") ? `<span class="mp-taken">🎮 ${esc(t.name)}</span>` : isRival && mode === "pick" ? `<span class="mp-taken">⚔️ Rival</span>` : ""}</button>`;
  };
  info(`
    <p class="eyebrow">Sala ${esc(s.code)} · ${custom ? "Personalizada" : esc(se?.name || "")} · ${fmtTxt} · ritmo ${s.ritmo === "rapido" ? "rápido" : s.ritmo === "libre" ? "sin límite" : "normal"}${s.ia ? " · ✍️ con IA" : ""}</p>
    <h3>Código de la sala: <span class="mp-code">${esc(s.code)}</span></h3>
    <p class="muted">Pásaselo a tus amigas. ${custom ? `${AWr ? "Cada una se presenta con una de sus ganadoras." : "Cada una elige una reina de cualquier temporada."} ${cfg?.pick === "elegidas" ? `La anfitriona elige ${need} rivales.` : `Las ${need} rivales se sortean al empezar.`} ${esc(FORMATOS[(s.fmt || "normal") as Formato].d)}` : "Cada una elige una reina; las que no cojáis las juega el juego."} ${s.ritmo === "libre" ? "Sin límite de tiempo." : `Tope de juego por episodio: ${Math.round(topeEpisodio(s.ritmo) / 60)} minutos.`}</p>
    <div class="mp-players">${s.players.map((p) => `<span class="mp-face ${p.id === room.me ? "me" : ""}"><i style="background-image:url('${p.queen ? Q(p.queen).photo : ""}')"></i><b>${esc(p.name)}${p.id === s.host ? " 👑" : ""}</b><small>${p.queen ? esc(Q(p.queen).name) : "eligiendo..."}</small></span>`).join("")}</div>
    <h4>${mine?.queen ? "Tu reina: " + esc(Q(mine.queen).name) : "Elige tu reina"}</h4>
    ${!mine?.queen && W.Cartas ? `<p class="muted">🃏 Puedes presentarte con las reinas de las que tienes carta (con sus mejoras). Las demás las juega el juego.${W.Cartas.pendientes() ? ` <button class="btn btn-primary small-btn" id="mp-sobres">🎁 Abrir mis sobres (${W.Cartas.pendientes()})</button>` : ""}</p>` : ""}
    ${AWr ? `<p class="${myW.size ? "gold" : "twist-note"}">${myW.size ? `👑 All Winners: solo puedes presentarte con una de tus ganadoras (${esc([...myW.keys()].map((id) => Q(id).name).join(", "))}).` : "👑 All Winners: aún no has ganado ninguna temporada. Gana una en el modo historia para presentarte con tu ganadora."}</p>` : ""}
    ${custom && !AWr ? `<div class="mp-filter" role="tablist">${["all", ...seasonsIn].map((k) => `<button type="button" class="chip ${k === lobbyFilter ? "on" : ""}" data-fil="${k}">${k === "all" ? "Todas" : k === "perfiles" ? "💄 Drags" : esc(W.seasonById(k)?.name || k)}</button>`).join("")}</div>` : ""}
    <div class="mp-select">
      <div class="mp-qgrid ${compact ? "compact" : ""}">${shown.map((x) => card(x.id, "pick")).join("")}</div>
      <div class="mp-qdet" aria-live="polite">${queenDetails(s, lobbyFocus)}</div>
    </div>
    ${custom && cfg?.pick === "elegidas" ? `<div class="mp-rivals"><h4>⚔️ Rivales: ${rivals.length}/${need}${room.isHost ? " · pulsa para añadir o quitar" : " · las elige la anfitriona"}</h4>
      <div class="mp-qgrid compact">${rivals.map((id) => card(id, "rival")).join("") || `<p class="muted">${room.isHost ? "Pulsa «Añadir como rival» en la ficha de una reina, o sortea las que falten." : "Todavía no hay rivales."}</p>`}</div>
      ${room.isHost ? `<div class="row"><button class="btn btn-ghost" id="mp-addrival" ${rivals.length >= need || taken.has(lobbyFocus) || rivals.includes(lobbyFocus) ? "disabled" : ""}>⚔️ Añadir a ${esc(Q(lobbyFocus).name)} como rival</button><button class="btn btn-ghost" id="mp-fillrival" ${rivals.length >= need ? "disabled" : ""}>🎲 Sortear las que faltan</button></div>` : ""}</div>` : ""}
    <div class="row">
      <button class="btn btn-ghost" id="mp-exit">Salir</button>
      ${W.Perfil?.puedeInvitar?.() ? `<button class="btn btn-ghost" id="mp-invitar">👯 Invitar amigas</button>` : ""}
      ${room.isHost ? `<button class="btn btn-primary" id="mp-start" ${ready ? "" : "disabled"}>${ready ? "¡Empezar la temporada!" : custom && cfg?.pick === "elegidas" && rivals.length !== need ? "Faltan rivales por elegir" : "Esperando a que todas elijan"}</button>` : `<p class="muted">La anfitriona empezará cuando estéis todas.</p>`}
    </div>`, () => {
    // Sin cartas todavía: los sobres se abren aquí mismo y se vuelve a la sala
    const sb = $("#mp-sobres");
    if (sb) sb.onclick = () => W.Cartas.abrirSobres(() => { const st = room.state; if (st) lobby(st); });
    // Una drag de rival: su ficha va con ella a la sala
    const traeDrag = (id: string) => { if (!isDrag(id)) return; const d = dragInfo(id) || s.drags?.[id]; if (d) room.drag(id, d, id === myDragId()); };
    // Clic: ver su ficha y, si está libre, elegirla (como en el modo normal)
    document.querySelectorAll<HTMLButtonElement>(".mp-qgrid .queen-card[data-q]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.q!;
      lobbyFocus = id;
      const t = taken.get(id);
      if ((!t || t.id === room.me) && !rivals.includes(id) && canPick(id)) { traeDrag(id); room.pick(id); }
      const st = room.state;
      if (st) lobby(st);
    }));
    // Rival elegida: se quita con un clic (solo la anfitriona)
    document.querySelectorAll<HTMLButtonElement>(".mp-qgrid .queen-card[data-r]").forEach((b) => (b.onclick = () => {
      lobbyFocus = b.dataset.r!;
      if (room.isHost && cfg) room.setCustom({ ...cfg, rivals: rivals.filter((x) => x !== b.dataset.r) });
      const st = room.state; if (st) lobby(st);
    }));
    document.querySelectorAll<HTMLButtonElement>("[data-fil]").forEach((b) => (b.onclick = () => { lobbyFilter = b.dataset.fil!; const st = room.state; if (st) lobby(st); }));
    const add = $("#mp-addrival");
    if (add && cfg) add.onclick = () => { traeDrag(lobbyFocus); room.setCustom({ ...cfg, rivals: [...rivals, lobbyFocus] }); };
    const fill = $("#mp-fillrival");
    if (fill && cfg) fill.onclick = () => {
      const pool = cast.filter((q) => !isDrag(q) && !taken.has(q) && !rivals.includes(q)).sort(() => Math.random() - 0.5);
      room.setCustom({ ...cfg, rivals: [...rivals, ...pool.slice(0, need - rivals.length)] });
    };
    $("#mp-exit")!.onclick = exit;
    const inv = $("#mp-invitar");
    if (inv) inv.onclick = () => W.Perfil.invitarSala(s.code);
    const st = $("#mp-start");
    if (st) st.onclick = () => {
      if (!custom) return room.start();
      // Reparto: las jugadoras + las rivales elegidas (o sorteadas ahora)
      const mineQ = s.players.map((p) => p.queen!).filter(Boolean);
      // All Winners: las rivales, ganadoras de verdad (y si no llegan, el resto)
      const ganadoras = new Set<string>(s.fmt === "winners" ? api().canonWinners() : []);
      const base = s.fmt === "winners" ? [...new Set([...cast, ...allQ.map((q) => q.id)])] : cast;
      const pool = base.filter((q) => !isDrag(q) && !mineQ.includes(q) && !rivals.includes(q)).sort(() => Math.random() - 0.5).sort((a, b) => (ganadoras.has(b) ? 1 : 0) - (ganadoras.has(a) ? 1 : 0));
      const rv = cfg?.pick === "elegidas" ? rivals : [...rivals, ...pool].slice(0, need);
      room.start([...mineQ, ...rv]);
    };
  }, "mp-lobby");
}

const mpRecord = (): { partidas: number; coronas: number; victorias: number } => ({ partidas: 0, coronas: 0, victorias: 0, ...(W.store?.get("dftc-mp-record", {}) || {}) });
function recordHTML() {
  const r = mpRecord();
  const c = W.store?.get("dftc-mp-closet", {}) || {};
  const prendas = Object.keys(c.owned || {}).length;
  const lent = +(W.store?.get("dftc-sequins", 0) || 0);
  return `<div class="mp-record"><span>💄 <b>${lent.toLocaleString("es-ES")}</b> lipsticks</span><span>👗 <b>${prendas}</b> ${prendas === 1 ? "prenda" : "prendas"} en tu armario</span><span>🎬 <b>${r.partidas}</b> ${r.partidas === 1 ? "temporada" : "temporadas"}</span><span>🏆 <b>${r.victorias}</b> retos ganados</span><span>👑 <b>${r.coronas}</b> ${r.coronas === 1 ? "corona" : "coronas"}</span></div>`;
}
// Lo que se gana en el multijugador va a tus lipsticks (con ellos compras en tu armario del multijugador)
// (más o menos el triple que antes: una temporada entera da para un par de looks buenos)
const PAY: Record<string, number> = { LOST1: 60, LOST2: 65, WIN: 90, BWIN: 90, TOP2: 70, BTOP: 70, HIGH: 60, SAFE: 45, RTRN: 45, LOW: 40, BTM2: 35, BTM3: 35, ELIM: 30, ELIMF: 30, "3ª": 100, QOSD: 120, "RUNNER-UP": 150, WINNER: 300 };
function payout(s: RoomState | null) {
  if (!s || s.phase === "lobby" || s.phase === "maletas") return;
  const mine = pkey(room.me);
  if (!s.track[mine]) return;
  const key = `dftc-mp-paid:${s.code}:${room.me}`;
  if (W.store?.get(key, false)) return;
  const labs = Object.values(s.track[mine] || {}) as string[];
  const n = 60 + labs.reduce((a, l) => a + (PAY[l] || 0), 0);
  W.store?.set(key, n);
  W.Nivel?.ganar(xpDeLabels(labs), "Multijugador");
  try { perfilFin(s); } catch (e) { console.warn("perfil", e); }
  const won = s.champion === mine || s.champion2 === mine;
  // Tu historial en el multijugador (se guarda de una partida a otra)
  const r = mpRecord();
  W.store?.set("dftc-mp-record", { partidas: r.partidas + 1, coronas: r.coronas + (won ? 1 : 0), victorias: r.victorias + labs.filter((l) => l === "WIN" || l === "BWIN").length });
  // Cartas: un sobre por cada reto ganado y uno de temporada si te coronas
  if (W.Cartas) { labs.filter((l) => l === "WIN" || l === "BWIN").forEach(() => W.Cartas.dar("reto")); if (won) W.Cartas.dar("temporada"); }
  W.Achievements?.revisa();
  api().reward(n, won ? "¡Corona en directo!" : "Por tu temporada en directo");
}
function exit() {
  // Si sales eliminada (o al final), te llevas lo ganado
  const st = room.state, meP = st?.players.find((p) => p.id === room.me);
  if (st && (st.phase === "corona" || (meP && !meP.alive))) payout(st);
  if (playing) api().abort();
  playing = null;
  room.leave();
  if (begun) api().end();
  begun = false;
  chatLog = [];
  crownShown = false;
  typedKey = "";
  pauseAsked = "";
  api().scene(null);
  clearInterval(timer);
  shell(false);
  $("#mp-pause")?.remove();
  heartModal(null);
  $("#screen-story")!.classList.remove("mp");
  W.UI.show("menu");
}

room.onChange = (s) => render(s);
// El modo historia, mientras dura la sala, deja que la cabecera la pinte la sala
W.__mpHeader = () => header(room.state);
(window as any).__mpRoom = room; // para depurar desde la consola
// Sin sala (no existe, está llena o se ha cortado el servidor): se dice y se vuelve a la entrada
room.onFail = (msg) => {
  if (playing) api().abort();
  playing = null;
  room.leave(true);
  if (begun) api().end();
  begun = false;
  body().innerHTML = `<div class="story-card"><p class="eyebrow">📡 Sala</p><h3>${esc(msg)}</h3><button class="btn btn-primary" id="mp-fail-back">Volver</button></div>`;
  $("#mp-fail-back")!.onclick = () => entry();
};
// Se ha cortado la conexión: aviso mientras se vuelve a entrar sola
room.onRetry = (n) => {
  let t = document.querySelector<HTMLElement>("#mp-retry");
  if (!n) return void t?.remove();
  if (!t) { t = document.createElement("div"); t.id = "mp-retry"; t.className = "mp-retry"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = `📡 Se ha cortado la conexión. Volviendo a la sala... (intento ${n})`;
};
// Al volver a la pestaña (el móvil se bloqueó): si se cortó, se vuelve a entrar
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && room.state && !room.online && room.state.code && !room.bus) room.reconnect(); });
room.onChat = (m) => { chatLog.push({ name: m.name, text: m.text, me: m.from === room.me }); drawChat(); };

// Servidor gratuito despertando: se avisa en la pantalla de «Abriendo/Entrando en la sala...»
room.onWait = (secs) => {
  if (room.state) return;
  const card = document.querySelector("#story-body .story-card");
  if (!card) return;
  let w = card.querySelector<HTMLElement>(".mp-wake");
  if (!w) { w = document.createElement("p"); w.className = "muted mp-wake"; card.appendChild(w); }
  w.textContent = `💄 Preparando el werkroom... ${secs} s`;
};
export function openMultiplayer() {
  // Que el servidor vaya despertando mientras se elige temporada
  wakeServer();
  clearInterval(timer);
  timer = window.setInterval(tickTimer, 250);
  if (room.state) return render(room.state);
  entry();
}
// El botón «Guardar y salir» del modo historia, en la temporada en directo, sale de la sala
document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest?.("#story-exit");
  if (b && $("#screen-story")?.classList.contains("mp")) { e.stopImmediatePropagation(); e.preventDefault(); if (!room.state || room.state.paused) return exit(); ask("Si sales, la sala sigue sin ti.", { title: "¿Salir de la temporada en directo?", ok: "Salir", cancel: "Quedarme", icon: "🚪", danger: true }).then((y) => { if (y) exit(); }); }
}, true);
document.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest?.("#btn-mp")) openMultiplayer();
});
// Desde el motor nuevo se llega con ?mp: se abre directamente la sala
if (new URLSearchParams(location.search).has("mp")) window.addEventListener("load", () => setTimeout(() => openMultiplayer(), 600));
// Perfiles: invitar a una amiga a tu sala (el código de la sala abierta) y entrar en la sala a la que te invitan
W.DFTC_MP = {
  code: () => (room.state && room.state.phase === "lobby" ? room.state.code : null),
  join: (code: string) => {
    // Como al pulsar «Multijugador» en el menú (el primer clic centra la tarjeta del carrusel, el segundo entra)
    const mp = $("#btn-mp");
    mp?.click();
    setTimeout(() => { if (!$("#mp-code")) mp?.click(); }, 400);
    const go = (n: number) => setTimeout(() => {
      const inp = $("#mp-code") as HTMLInputElement | null, btn = $("#mp-join");
      if (inp && btn) { inp.value = String(code || "").toUpperCase(); btn.click(); } else if (n < 10) go(n + 1);
    }, 300);
    go(0);
  },
};
