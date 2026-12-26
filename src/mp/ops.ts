// Lo que puede pedir cada jugadora a la sala, como datos. Lo aplican igual la anfitriona (sala entre navegadores)
// y el servidor (Colyseus): así las reglas viven en un solo sitio (model.ts) y el servidor no se fía de nadie.
import { efectoReplica, reaccionDe, cambiarSim, recordar, REPLICAS, FICHAS, type Replica, type JuezId } from "../core/jueces";
import { NOMBRE_JURADO } from "../core/criticas";
import { startSeason, applySubmit, setScript, hostNext, proposePause, votePause, advance, resumeRoom, type RoomState, type Engine, type Phase, type Sub, type Player, type DragInfo } from "./model";
import { QATTRS } from "../core/reinas";

export type Op =
  | { t: "join"; name: string; joined?: number }
  | { t: "pick"; queen: string }
  // Personalizada: alguien trae una drag de su perfil (la suya o la de una amiga, para rival)
  | { t: "drag"; id: string; info: DragInfo; mia?: boolean }
  | { t: "leave" }
  | { t: "submit"; ep: number; phase: Phase; data: Sub }
  | { t: "pausa" }
  | { t: "voto"; yes: boolean }
  | { t: "reanudar" }
  // All Stars en parejas: una jugadora le cambia el nombre a su pareja; la anfitriona pone los de la IA
  | { t: "pjnombre"; name: string }
  | { t: "pjnombres"; names: string[] }
  // Críticas: una jugadora contesta al juez que le toca (una vez por semana)
  | { t: "replica"; r: string }
  // Con IA, la anfitriona trae lo que han escrito los jueces (críticas y lo que recuerda cada uno) y sus reacciones a las réplicas
  | { t: "juecesia"; ep: number; items: { key: string; lines: [string, string][]; mem: { j: string; t: string; consejo?: string }[] }[] }
  | { t: "repia"; key: string; text: string }
  // Solo la anfitriona (quien lleva la sala: pasa pantallas, empieza, cambia la partida personalizada)
  | { t: "script"; key: string; lines: [string, string][] }
  | { t: "next" }
  | { t: "skip" }
  | { t: "start"; cast: string[]; names?: Record<string, string> }
  | { t: "custom"; c: NonNullable<RoomState["custom"]> };

export const HOST_OPS: Op["t"][] = ["script", "next", "skip", "start", "custom", "pjnombres", "juecesia", "repia"];
const str = (v: unknown, n: number) => String(v ?? "").slice(0, n);

// La hora de cada movimiento del duelo la pone quien aplica (su reloj es el que cuenta para los topes)
const stamp = (d: Sub, now: number): Sub => (d && d.duelMove ? { ...d, duelMove: { ...d.duelMove, at: now, auto: false } } : d);

/** Aplica la petición de `from`. Devuelve el mismo objeto si no cambia nada (o si no está permitida). */
export function applyOp(s: RoomState, from: string, op: Op, now: number, e: Engine): RoomState {
  if (!op || typeof op !== "object") return s;
  if (HOST_OPS.includes(op.t) && s.host !== from) return s;
  const known = s.players.some((p) => p.id === from);
  if (op.t !== "join" && !known) return s;
  // Pausada: no se juega (sí se puede entrar, salir y reanudar). Votando la pausa: nadie pasa de pantalla
  if (s.paused && ["submit", "next", "skip", "script", "replica", "pjnombre", "pjnombres", "juecesia", "repia"].includes(op.t)) return s;
  if (s.pause && (op.t === "next" || op.t === "skip")) return s;
  switch (op.t) {
    case "join": {
      if (known) return s;
      if (s.players.length >= 16) return s;
      // Sin nombres repetidos: si ya existe, se añade « 2», « 3»... (máximo 12 letras)
      const base = str(op.name, 12) || "Reina";
      const lower = new Set(s.players.map((x) => x.name.toLowerCase()));
      let name = base;
      for (let n = 2; lower.has(name.toLowerCase()); n++) name = `${base.slice(0, 12 - ` ${n}`.length)} ${n}`;
      const p: Player = { id: from, name, queen: null, joined: Number(op.joined) || now, alive: false };
      return { ...s, players: [...s.players, p], v: s.v + 1 };
    }
    case "pick": {
      const q = str(op.queen, 40);
      if (s.phase !== "lobby" || !q || s.players.some((x) => x.queen === q)) return s;
      if (/^perfil-/.test(q) && (s.season !== "custom" || s.drags?.[q]?.owner !== from)) return s;
      return { ...s, players: s.players.map((x) => (x.id === from ? { ...x, queen: q } : x)), v: s.v + 1 };
    }
    case "drag": {
      const id = str(op.id, 30), info = cleanDrag(op.info);
      if (s.phase !== "lobby" || s.season !== "custom" || !/^perfil-[a-z0-9_.]{3,20}$/.test(id) || !info) return s;
      const prev = s.drags?.[id];
      if (!prev && Object.keys(s.drags || {}).length >= 16) return s;
      // La de otra jugadora no se pisa; la tuya es tuya (solo tú te presentas con ella)
      if (prev?.owner && prev.owner !== from) return s;
      const owner = op.mia ? from : prev?.owner;
      return { ...s, drags: { ...(s.drags || {}), [id]: { ...info, ...(owner ? { owner } : {}) } }, v: s.v + 1 };
    }
    case "leave":
      return s.phase === "lobby" ? { ...s, players: s.players.filter((x) => x.id !== from), v: s.v + 1 } : s;
    case "submit":
      return applySubmit(s, from, Number(op.ep), op.phase, stamp(op.data || {}, now), now);
    case "pausa":
      return proposePause(s, from, now);
    case "voto":
      return votePause(s, from, !!op.yes, now);
    // Alguien vuelve a una sala que sigue abierta pero pausada: se sigue (lleva la sala la misma de antes)
    case "reanudar":
      return s.paused ? resumeRoom(s, s.host, now) : s;
    case "pjnombre": {
      const pj = s.pj;
      const name = str(op.name, 22).replace(/[<>"«»]/g, "").trim();
      const i = pj && pj.chosen ? pj.pairs.findIndex((p) => p.includes(`p:${from}`)) : -1;
      if (!pj || i < 0 || !name || pj.names.some((n, j) => j !== i && n.toLowerCase() === name.toLowerCase())) return s;
      const names = pj.names.map((n, j) => (j === i ? name : n));
      return { ...s, pj: { ...pj, names, custom: [...new Set([...(pj.custom || []), i])] }, groups: s.groups && s.groups.size === 2 ? { ...s.groups, names } : s.groups, v: s.v + 1 };
    }
    case "pjnombres": {
      const pj = s.pj;
      if (!pj || !pj.chosen || pj.ai || !Array.isArray(op.names) || op.names.length !== pj.names.length) return s;
      const L = op.names.map((n) => str(n, 22).replace(/[<>"«»]/g, "").trim());
      if (!L.every(Boolean)) return s;
      // Las que ya se han puesto nombre ellas lo conservan
      const names = pj.names.map((n, j) => ((pj.custom || []).includes(j) || pj.names.includes(L[j]) && pj.names.indexOf(L[j]) !== j ? n : L[j]));
      if (new Set(names).size !== names.length) return { ...s, pj: { ...pj, ai: true }, v: s.v + 1 };
      return { ...s, pj: { ...pj, names, ai: true }, groups: s.groups && s.groups.size === 2 ? { ...s.groups, names } : s.groups, v: s.v + 1 };
    }
    case "replica": {
      const k = `p:${from}`;
      const c = (s.crit || []).find((x) => x.key === k);
      const r = op.r as Replica;
      if (s.phase !== "resultados" || !c || !c.rep || !c.op || !(r in REPLICAS) || s.replicas?.[k]?.ep === s.ep) return s;
      const ef = efectoReplica(c.rep, r, c.op);
      const mem = JSON.parse(JSON.stringify(s.jueces?.[k] || { mem: {}, sim: {} }));
      cambiarSim(mem, c.rep, ef);
      return { ...s, jueces: { ...(s.jueces || {}), [k]: mem }, replicas: { ...(s.replicas || {}), [k]: { ep: s.ep, j: c.rep, r, e: ef, t: reaccionDe(c.rep, ef, e.rnd) } }, v: s.v + 1 };
    }
    case "juecesia": {
      if (s.phase !== "resultados" || op.ep !== s.ep || s.critIA === s.ep || !Array.isArray(op.items)) return s;
      const quien = new Set(Object.values(NOMBRE_JURADO));
      const jueces = { ...(s.jueces || {}) };
      const crit = (s.crit || []).map((c) => {
        const it = op.items.find((x) => x && x.key === c.key);
        if (!it || !Array.isArray(it.lines)) return c;
        const L = it.lines.slice(0, 12).map(([w, t]) => [str(w, 40), str(t, 400).trim()] as [string, string]).filter(([w, t]) => quien.has(w) && t);
        if (L.length < 2) return c;
        const m = JSON.parse(JSON.stringify(jueces[c.key] || { mem: {}, sim: {} }));
        (Array.isArray(it.mem) ? it.mem : []).forEach((x) => { const j = str(x && x.j, 12) as JuezId; if (FICHAS[j] && str(x.t, 220)) recordar(m, j, { ep: s.ep, op: c.ops?.[j] || "gusta", t: str(x.t, 220), consejo: x.consejo ? str(x.consejo, 120) : undefined }); });
        jueces[c.key] = m;
        return { ...c, lines: [c.lines[0], ...L] as [string, string][] };
      });
      return { ...s, crit, jueces, critIA: s.ep, v: s.v + 1 };
    }
    case "repia": {
      const x = s.replicas?.[str(op.key, 40)];
      const t = str(op.text, 240).trim();
      if (!x || x.ep !== s.ep || x.ia || !t) return s;
      return { ...s, replicas: { ...s.replicas, [op.key]: { ...x, t, ia: true } }, v: s.v + 1 };
    }
    case "script":
      return Array.isArray(op.lines) ? setScript(s, str(op.key, 80), op.lines.slice(0, 60).map(([w, t]) => [str(w, 40), str(t, 600)] as [string, string])) : s;
    case "next":
      return hostNext(s, now, e);
    case "skip":
      return s.phase === "lobby" || s.phase === "corona" ? s : advance(s, now, e);
    case "start": {
      if (s.phase !== "lobby" || !Array.isArray(op.cast)) return s;
      const cast = [...new Set(op.cast.map((x) => str(x, 40)).filter(Boolean))].slice(0, 20);
      return cast.length >= 3 ? startSeason(s, cast, now, e) : s;
    }
    case "custom": {
      const c = cleanCustom(op.c);
      return s.phase === "lobby" && c ? { ...s, custom: c, v: s.v + 1 } : s;
    }
  }
  return s;
}

/** Partida personalizada: cómo se eligen las rivales, cuántas y cuáles (limpio, por si llega cualquier cosa). */
/** Lo que trae una drag de perfil, limpio (nombre, habilidades 1-10, color, modelo y poco más). */
export function cleanDrag(d: unknown): DragInfo | null {
  if (!d || typeof d !== "object") return null;
  const o = d as Record<string, any>;
  const name = str(o.name, 28).replace(/[<>"«»]/g, "").trim();
  if (name.length < 2 || !o.h || typeof o.h !== "object") return null;
  const h = Object.fromEntries(QATTRS.map((k) => [k, Math.max(1, Math.min(10, Math.round(Number(o.h[k]) || 1)))]));
  const color = /^#[0-9a-f]{6}$/i.test(String(o.color)) ? String(o.color) : "#e0458f";
  const modelo = Math.max(0, Math.min(31, Math.round(Number(o.modelo)) || 0));
  const opt = (k: string, n: number) => (o[k] ? { [k]: str(o[k], n).replace(/[<>]/g, "") } : {});
  const ropa = Object.fromEntries(["look", "peluca", "zapatos", "acc", "piel"].filter((k) => o.ropa && typeof o.ropa === "object" && /^[a-z0-9-]{1,40}$/.test(String(o.ropa[k] ?? ""))).map((k) => [k, String(o.ropa[k])]));
  return { name, h, color, modelo, ...(Object.keys(ropa).length ? { ropa } : {}), ...opt("frase", 90), ...opt("estilo", 20), ...opt("ciudad", 30), ...opt("uid", 40) };
}

export function cleanCustom(c: unknown): RoomState["custom"] | undefined {
  if (!c || typeof c !== "object") return undefined;
  const o = c as Record<string, unknown>;
  const size = Math.max(3, Math.min(18, Math.round(Number(o.size)) || 8));
  const rivals = Array.isArray(o.rivals) ? [...new Set(o.rivals.map((x) => str(x, 40)).filter(Boolean))].slice(0, 20) : [];
  return { pick: o.pick === "elegidas" ? "elegidas" : "azar", size, rivals };
}

/** El mismo texto aunque el estado haya ido y vuelto por la red (claves ordenadas, sin vacíos). */
export function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? "null" : canon(x))).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().filter((k) => (v as Record<string, unknown>)[k] != null).map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}

/** Relevo: si la anfitriona se ha ido, lleva la sala la siguiente que entró y sigue conectada. */
export function handOver(s: RoomState, present: Set<string>, now: number): RoomState {
  if (present.has(s.host)) return s;
  const next = s.players.filter((p) => present.has(p.id)).sort((a, b) => a.joined - b.joined)[0];
  if (!next) return s;
  const extra = s.phase === "lobby" || !s.deadline ? 0 : 10000;
  return { ...s, host: next.id, deadline: s.deadline ? Math.max(s.deadline, now) + extra : 0, v: s.v + 1 };
}
