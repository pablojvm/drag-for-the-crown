// Modo historia: el mismo de siempre (js/historia), dentro de la versión nueva. Se abre clasico.html?historia en un
// marco transparente a pantalla completa: la historia (textos, pantallas, orden y reglas) es la de siempre, y detrás se
// ve el plató del motor nuevo (Phaser). La pasarela y los lip syncs se juegan en las escenas del motor nuevo: la
// historia los pide, el marco se aparta y, al volver, se le devuelve el resultado.
// La partida, el armario, las coronas y el Hall of Fame se guardan en las mismas claves, así que todo se comparte.
import { get, set } from "../store";
import { send } from "../bridge";
import { setLookSeason } from "./queens";
import { startLipSync } from "./lipsync";
import { startRunway } from "./runway";
import { juradoListo } from "./jurado";
import type { LsAttrs } from "../../core/lipsync";
import type { Tag } from "../../core/runway";
import type { TrackSnap } from "./track";

export type HistoriaModo = "" | "nueva" | "seguir" | "mp" | "fama" | "cartas" | "perfil" | "social";
let modo: HistoriaModo = "";
let frame: Window | null = null;
export const historiaModo = () => modo;
export const setHistoriaFrame = (w: Window | null) => { frame = w; };

/** Hay una temporada del modo historia a medias. */
/** La temporada guardada del modo historia, si hay una de verdad (al acabar se guarda «null», que no cuenta). */
export function historiaGuardada(): { ep: number } | null {
  try {
    const d = JSON.parse(localStorage.getItem("dftc-story-save") || "null");
    return d && typeof d === "object" && d.queen && d.season ? { ep: Number(d.ep) || 0 } : null;
  } catch { return null; }
}
/** El botón «atrás» del navegador, dentro de la historia: lo resuelve el juego de siempre. */
export function historiaAtras() {
  if (get().hist.scene === "track") return closeTrack();
  if (get().hist.scene) return void historiaBack(); // a mitad de una pasarela o un lip sync no se sale: se termina
  try { frame?.postMessage({ type: "dftc-atras" }, location.origin); } catch { /* marco cerrado */ }
}
/** Sobres por abrir en el centro de mejoras y cuánto falta para el gratis (ms; 0 = listo). Cada 8 horas desde que abres el anterior. */
export function sobresInfo(): { pendientes: number; falta: number } {
  try {
    const d = JSON.parse(localStorage.getItem("dftc-cartas") || "null") || {};
    const cola = Array.isArray(d.sobres) ? d.sobres : [];
    const gratisEnCola = cola.some((x: { gratis?: boolean }) => x && x.gratis);
    const falta = gratisEnCola ? 0 : Math.max(0, (Number(d.gratisEn) || 0) - Date.now());
    return { pendientes: cola.length + (d.bienvenida ? 0 : 1) + (!gratisEnCola && !falta ? 1 : 0), falta };
  } catch { return { pendientes: 0, falta: 0 }; }
}
export const sobresPendientes = () => sobresInfo().pendientes;
export function hasHistoria(): boolean {
  return !!historiaGuardada();
}
export function openHistoria(m: HistoriaModo = "") {
  modo = m;
  set({ screen: "historia", back: null, hist: { bg: "werkroom", busy: true, scene: null } });
  send({ type: "scene", key: "Plato" });
}
export function closeHistoria() {
  if (get().screen !== "historia") return;
  set({ hist: { ...get().hist, scene: null } });
  send({ type: "menu" });
}
/** Está abierta la historia (aunque ahora se esté jugando una escena del motor nuevo). */
export const historiaOn = () => get().screen === "historia" || !!get().hist.scene;

interface Msg {
  snap?: TrackSnap; note?: string; label?: string; title?: string; catDesc?: string; catTag?: string;
  ev?: string; name?: string; queen?: string; season?: string; on?: boolean;
  rival?: string; extras?: string[]; strength?: number; attrs?: LsAttrs; cat?: string; tag?: string; pieces?: string[]; concept?: boolean;
}
/** Lo que cuenta el modo historia desde el marco. */
export function onHistoria(d: Msg) {
  if (!historiaOn()) return;
  if (d.ev === "set") {
    if (d.season) setLookSeason(d.season);
    set({ hist: { ...get().hist, bg: d.name === "stage" || d.name === "panel" ? "stage" : "werkroom" }, ...(d.queen ? { queenId: d.queen } : {}) });
  }
  if (d.ev === "busy") set({ hist: { ...get().hist, busy: !!d.on } });
  if (d.ev === "cancel" && get().hist.scene) {
    set({ screen: "historia", back: null, hist: { ...get().hist, scene: null } });
    send({ type: "scene", key: "Plato" });
  }
  if (d.queen && d.queen !== get().queenId && (d.ev === "lipsync" || d.ev === "runway")) set({ queenId: d.queen });
  if (d.ev === "lipsync" && d.rival) {
    set({ hist: { ...get().hist, scene: "lipsync" } });
    startLipSync(get().queenId, Math.random, { rivalId: d.rival, attrs: d.attrs, strength: d.strength, extras: d.extras });
    set({ back: "Volver a la historia" });
    send({ type: "scene", key: "LipSync" });
  }
  if (d.ev === "track" && d.snap && Array.isArray(d.snap.rows)) {
    set({ hist: { ...get().hist, scene: "track" }, htrack: { snap: d.snap, note: String(d.note || ""), label: String(d.label || "Seguir"), title: String(d.title || "") } });
  }
  if (d.ev === "runway" && d.cat) {
    set({ hist: { ...get().hist, scene: "runway" } });
    startRunway(get().queenId, Math.random, d.concept && juradoListo() ? "concepto" : "clasica", d.cat, { look: (d.tag || "Glamour") as Tag, pieces: d.pieces || [], attrs: d.attrs, catDesc: d.catDesc, catTag: d.catTag });
    set({ back: "Volver a la historia" });
    send({ type: "scene", key: "Runway" });
  }
}
const reply = (data: Record<string, unknown>) => { try { frame?.postMessage({ type: "dftc-historia-res", ...data }, location.origin); } catch { /* marco cerrado */ } };

/** Cierra el track record y la historia sigue. */
export function closeTrack() {
  if (get().hist.scene !== "track") return;
  set({ htrack: null, hist: { ...get().hist, scene: null } });
  reply({ kind: "track" });
}
/** El botón de volver de la pasarela o del lip sync (cuando los ha pedido la historia o el multijugador). */
export function backFromScene() { historiaBack(); }
/** El botón de volver de la pasarela o del lip sync, si los pidió la historia. true si era suyo. */
export function historiaBack(): boolean {
  const sc = get().hist.scene;
  if (!sc) return false;
  if (sc === "lipsync") {
    const ls = get().ls;
    if (!ls?.done) return true;
    reply({ kind: "lipsync", mine: ls.mine, rival: ls.rival });
  } else {
    const rw = get().rw;
    if (!rw?.done) return true;
    reply({ kind: "runway", score: rw.score ?? 50, concept: rw.mode === "concepto" ? rw.concept : null, reveal: !!rw.reveal || rw.picks.some((p) => /reveal/i.test(p)), critica: rw.lines ? `${rw.lines.supreme} ${rw.lines.ana}` : null, voiceGood: rw.mode === "clasica" && rw.good === true });
  }
  set({ screen: "historia", back: null, hist: { ...get().hist, scene: null } });
  send({ type: "scene", key: "Plato" });
  return true;
}
