// Logros: los mismos en el juego de siempre y en el motor nuevo (se guardan en "dftc-achievements").
import { rarezaDe } from "./cartas";
import { ganar, nivelDe, estado, XP_LOGRO, type Guardado } from "./nivel";
import { DE_SERIE } from "./perfil";
import { statOf } from "./armario";

export type CatLogro = "historia" | "taller" | "especial" | "coleccion" | "multi" | "drag" | "arcade";
export const CATS_LOGRO: Record<CatLogro, string> = { historia: "👑 Modo historia", especial: "⭐ All Stars y especiales", taller: "💄 En el taller", coleccion: "👗 Colección y nivel", multi: "🎮 Multijugador", drag: "💋 Tu drag y tus amigas", arcade: "👠 Arcade" };
export interface Logro { id: string; cat: CatLogro; icon: string; name: string; desc: string; reward: number }

export const LOGROS: Logro[] = [
  { id: "debut", cat: "historia", icon: "🎬", name: "Debut", desc: "Juega tu primera partida", reward: 50 },
  { id: "corona-arcade", cat: "arcade", icon: "👠", name: "Reina del arcade", desc: "Gana una temporada en arcade", reward: 200 },
  { id: "corona-historia", cat: "historia", icon: "👑", name: "Felicidrages", desc: "Corónate en el modo historia", reward: 400 },
  { id: "racha", cat: "historia", icon: "🔥", name: "Imparable", desc: "Gana 3 retos seguidos en una temporada", reward: 250 },
  { id: "sin-bottom", cat: "historia", icon: "🛡️", name: "Intocable", desc: "Llega a la final sin pisar el bottom", reward: 300 },
  { id: "superviviente", cat: "historia", icon: "💃", name: "Asesina del lip sync", desc: "Gana 3 lip syncs en una misma temporada", reward: 300 },
  { id: "perfecta", cat: "historia", icon: "💎", name: "Perfección", desc: "Saca 95 o más en un reto", reward: 150 },
  { id: "combo", cat: "arcade", icon: "⚡", name: "Combo loco", desc: "Consigue un combo x20 en arcade", reward: 150 },
  { id: "aliadas", cat: "taller", icon: "💞", name: "Hermandad", desc: "Ten 3 aliadas a la vez", reward: 150 },
  { id: "enemiga", cat: "taller", icon: "🗡️", name: "Enemiga declarada", desc: "Acaba a malas del todo con una compañera", reward: 100 },
  { id: "armario", cat: "coleccion", icon: "🧵", name: "De compras", desc: "Mejora una estadística en el armario", reward: 50 },
  { id: "stat5", cat: "coleccion", icon: "🌟", name: "Al máximo", desc: "Sube una estadística a 5", reward: 150 },
  { id: "doble-shantay", cat: "historia", icon: "🍀", name: "Salvada por la campana", desc: "Vive un doble shantay", reward: 100 },
  { id: "miss-simpatia", cat: "taller", icon: "💐", name: "Miss Simpatía", desc: "Gana Miss Simpatía en el reencuentro", reward: 250 },
  { id: "villana-as", cat: "especial", icon: "😈", name: "Villana All Star", desc: "En un All Stars, manda a casa a una reina que lo hizo mejor solo para quitarte una rival", reward: 200 },
  { id: "juez-justa", cat: "especial", icon: "⚖️", name: "Juez de paz", desc: "En un All Stars, decide 3 veces con justicia y manda a casa a la peor", reward: 200 },
  { id: "rudencion", cat: "especial", icon: "🔁", name: "Ru-dención", desc: "Gana en un All Stars un tipo de reto en el que antes acabaste en el bottom", reward: 350 },
  { id: "remontada", cat: "historia", icon: "📈", name: "Del bottom a la cima", desc: "Gana un reto justo después de estar en el bottom", reward: 200 },
  { id: "snatch", cat: "historia", icon: "🎭", name: "Reina del Snatch", desc: "Gana un Snatch Game", reward: 200 },
  { id: "segunda", cat: "especial", icon: "🧟", name: "Segunda Oportunidrag", desc: "Vuelve a la competición después de ser eliminada", reward: 250 },
  { id: "mc", cat: "especial", icon: "🎤", name: "Maestra de ceremonias", desc: "Presenta la Segunda Oportunidrag con inmunidad", reward: 150 },
  { id: "all-winners", cat: "especial", icon: "🌟", name: "Reina de reinas", desc: "Corónate en All Winners", reward: 800 },
  { id: "espana", cat: "historia", icon: "🇪🇸", name: "Leyenda de España", desc: "Corónate en todas las temporadas de España en historia", reward: 1000 },
  // ---------- Una temporada en concreto ----------
  { id: "redonda", cat: "historia", icon: "💯", name: "Temporada redonda", desc: "Acaba una temporada con un PPE de 4,50 o más", reward: 500 },
  { id: "dominio", cat: "historia", icon: "🦁", name: "La que manda", desc: "Gana 5 retos en una misma temporada", reward: 400 },
  { id: "discreta", cat: "historia", icon: "🤫", name: "Sin hacer ruido", desc: "Llévate la corona sin ganar ni un reto", reward: 500 },
  { id: "fenix", cat: "historia", icon: "🐦‍🔥", name: "Ave fénix", desc: "Llévate la corona después de pisar el bottom 3 veces", reward: 500 },
  { id: "casi", cat: "historia", icon: "🥈", name: "Con la miel en los labios", desc: "Quédate segunda en una temporada", reward: 150 },
  { id: "primera-fuera", cat: "historia", icon: "🚪", name: "Hola y adiós", desc: "Sé la primera eliminada de una temporada", reward: 50 },
  { id: "safe", cat: "historia", icon: "🛋️", name: "Reina del SAFE", desc: "Quédate a salvo 4 semanas seguidas", reward: 100 },
  // ---------- Con el tiempo ----------
  { id: "temporadas-10", cat: "historia", icon: "📺", name: "Enganchada", desc: "Juega 10 temporadas", reward: 200 },
  { id: "temporadas-25", cat: "historia", icon: "📼", name: "Televidente del año", desc: "Juega 25 temporadas", reward: 500 },
  { id: "temporadas-50", cat: "historia", icon: "🏛️", name: "Patrimonio nacional", desc: "Juega 50 temporadas", reward: 1000 },
  { id: "coronas-5", cat: "historia", icon: "👸", name: "Coleccionista de coronas", desc: "Gana 5 coronas", reward: 400 },
  { id: "coronas-15", cat: "historia", icon: "🏰", name: "Dinastía", desc: "Gana 15 coronas", reward: 1000 },
  { id: "coronas-30", cat: "historia", icon: "🌌", name: "Monarquía absoluta", desc: "Gana 30 coronas", reward: 2000 },
  { id: "retos-10", cat: "historia", icon: "🏅", name: "Aplicada", desc: "Gana 10 retos", reward: 150 },
  { id: "retos-50", cat: "historia", icon: "🎖️", name: "Matrícula de honor", desc: "Gana 50 retos", reward: 500 },
  { id: "retos-100", cat: "historia", icon: "🏆", name: "Cien veces buena", desc: "Gana 100 retos", reward: 1000 },
  { id: "lipsyncs-10", cat: "historia", icon: "🎶", name: "Me la sé entera", desc: "Gana 10 lip syncs", reward: 200 },
  { id: "lipsyncs-50", cat: "historia", icon: "🎧", name: "Playback legendario", desc: "Gana 50 lip syncs", reward: 700 },
  { id: "reinas-5", cat: "historia", icon: "👯", name: "Representante", desc: "Corona a 5 reinas distintas", reward: 400 },
  { id: "reinas-10", cat: "historia", icon: "💼", name: "Agencia de estrellas", desc: "Corona a 10 reinas distintas", reward: 900 },
  { id: "reinado", cat: "historia", icon: "⏳", name: "Aquí no se mueve nadie", desc: "Gana una misma temporada 3 veces seguidas con la misma reina", reward: 500 },
  // ---------- Especiales ----------
  { id: "allstars-todas", cat: "especial", icon: "🌠", name: "All Star de verdad", desc: "Corónate en All Stars 1 y All Stars 2", reward: 700 },
  { id: "corona-gusto", cat: "especial", icon: "✨", name: "A mi gusto", desc: "Corónate en un All Stars a tu gusto", reward: 250 },
  { id: "corona-brackets", cat: "especial", icon: "🧮", name: "Cuentas claras", desc: "Corónate en All Stars por brackets", reward: 400 },
  { id: "corona-parejas", cat: "especial", icon: "👭", name: "Mejor acompañada", desc: "Corónate en All Stars en parejas", reward: 400 },
  // ---------- Colección ----------
  { id: "prendas-25", cat: "coleccion", icon: "🧳", name: "Maleta llena", desc: "Ten 25 prendas en tu armario", reward: 150 },
  { id: "prendas-100", cat: "coleccion", icon: "👗", name: "No me cierra el armario", desc: "Ten 100 prendas en tu armario", reward: 500 },
  { id: "prendas-250", cat: "coleccion", icon: "🏬", name: "Grandes almacenes", desc: "Ten 250 prendas en tu armario", reward: 1200 },
  { id: "joya", cat: "coleccion", icon: "💠", name: "Alta costura", desc: "Hazte con 5 prendas de máxima categoría", reward: 300 },
  { id: "rica", cat: "coleccion", icon: "💰", name: "Hucha de lentejuelas", desc: "Junta 25.000 rudollars", reward: 300 },
  { id: "cartas-15", cat: "coleccion", icon: "🃏", name: "Buena mano", desc: "Consigue cartas de 15 reinas", reward: 200 },
  { id: "cartas-40", cat: "coleccion", icon: "🎴", name: "Álbum casi lleno", desc: "Consigue cartas de 40 reinas", reward: 600 },
  { id: "legendaria", cat: "coleccion", icon: "🦄", name: "Toca legendaria", desc: "Consigue una carta legendaria", reward: 300 },
  { id: "carta-5", cat: "coleccion", icon: "⬆️", name: "Pulida", desc: "Sube una carta al nivel 5", reward: 250 },
  { id: "carta-10", cat: "coleccion", icon: "🔝", name: "Techo de cristal", desc: "Sube una carta al nivel 10", reward: 1000 },
  { id: "nivel-5", cat: "coleccion", icon: "⭐", name: "Cogiendo tablas", desc: "Llega al nivel 5", reward: 200 },
  { id: "nivel-15", cat: "coleccion", icon: "🌟", name: "Veterana", desc: "Llega al nivel 15", reward: 700 },
  { id: "nivel-30", cat: "coleccion", icon: "☄️", name: "Institución", desc: "Llega al nivel 30", reward: 1500 },
  // ---------- Multijugador ----------
  { id: "mp-1", cat: "multi", icon: "📡", name: "En directo", desc: "Termina una temporada en el multijugador", reward: 100 },
  { id: "mp-10", cat: "multi", icon: "🍻", name: "La de siempre", desc: "Termina 10 temporadas en el multijugador", reward: 500 },
  { id: "mp-retos", cat: "multi", icon: "🥊", name: "Ni a mis amigas", desc: "Gana 10 retos en el multijugador", reward: 400 },
  { id: "mp-corona", cat: "multi", icon: "👑", name: "Amistades rotas", desc: "Llévate la corona en el multijugador", reward: 400 },
  { id: "mp-corona-5", cat: "multi", icon: "🎇", name: "Que alguien la pare", desc: "Llévate 5 coronas en el multijugador", reward: 1000 },
  // ---------- Tu drag ----------
  { id: "drag", cat: "drag", icon: "💋", name: "Ha nacido una estrella", desc: "Crea tu propia drag", reward: 200 },
  { id: "drag-corona", cat: "drag", icon: "💝", name: "Hecha a mí misma", desc: "Llévate una corona con tu drag", reward: 500 },
  { id: "drag-45", cat: "drag", icon: "💪", name: "Clases particulares", desc: "Llega a 45 puntos de habilidades con tu drag", reward: 400 },
  { id: "drag-10", cat: "drag", icon: "🎯", name: "La mejor en lo suyo", desc: "Sube una habilidad de tu drag a 10", reward: 500 },
  { id: "amiga", cat: "drag", icon: "🤝", name: "Hermana drag", desc: "Haz tu primera amiga", reward: 150 },
  { id: "amigas-5", cat: "drag", icon: "🏘️", name: "La casa de…", desc: "Ten 5 amigas", reward: 400 },
  { id: "invitada", cat: "drag", icon: "🎟️", name: "Estrella invitada", desc: "Cobra un premio porque una amiga jugó con tu drag de rival", reward: 200 },
];

// ------------------------------ Lo que se comprueba solo ------------------------------
interface Partida { queen?: string; won?: boolean; place?: unknown; ppe?: number | null; winsT?: number; wins?: number; cast?: number; trackData?: { rows?: { me?: boolean; key?: string; cells?: { t: string }[] }[] } }
/** Logros de una temporada terminada (los que se ven en su track record). */
export function logrosDePartida(e: Partida): string[] {
  const out: string[] = [], fila = e.trackData?.rows?.find((r) => r.me || r.key === "me"), t = (fila?.cells || []).map((c) => c.t).filter(Boolean);
  const retos = e.winsT ?? t.filter((x) => x === "WIN").length, puesto = parseInt(String(e.place ?? ""), 10);
  if ((e.ppe || 0) >= 4.5 && t.length >= 5) out.push("redonda");
  if (retos >= 5) out.push("dominio");
  if (e.won && t.length && retos === 0 && !t.includes("WIN")) out.push("discreta");
  if (e.won && t.filter((x) => /^BTM/.test(x)).length >= 3) out.push("fenix");
  if (!e.won && puesto === 2) out.push("casi");
  if (!e.won && t.filter((x) => x !== "MISS CONGENIALITY").length === 1 && t[0] === "ELIM") out.push("primera-fuera");
  let s = 0;
  if (t.some((x) => (s = x === "SAFE" ? s + 1 : 0) >= 4)) out.push("safe");
  if (e.won && /^perfil-/.test(e.queen || "")) out.push("drag-corona");
  return out;
}
/** Lo que llevas de cada logro que se va juntando: [llevas, hacen falta]. */
export function progresoLogros(kv: Guardado): Record<string, [number, number]> {
  const n = (v: unknown) => Math.max(0, Number(v) || 0), obj = <T extends object>(k: string) => (kv.get<T | null>(k, null) || {}) as T;
  const st = obj<Record<string, number>>("dftc-story-stats"), mp = obj<Record<string, number>>("dftc-mp-record");
  const C = obj<Record<string, { queen?: string; duo?: string }>>("dftc-story-crowns"), wins = new Set([...(kv.get<string[] | null>("dftc-story-wins", null) || []), ...Object.keys(C)]);
  const coronadas = new Set(Object.values(C).map((c) => c?.queen).filter(Boolean)).size;
  const R = obj<Record<string, { mine?: boolean; reigns?: number }>>("dftc-reinantes"), reinado = Math.max(0, ...Object.values(R).filter((r) => r?.mine).map((r) => n(r.reigns)));
  const cl = obj<{ money?: number; owned?: Record<string, unknown> }>("dftc-closet"), mias = Object.keys(cl.owned || {}).filter((k) => cl.owned![k]);
  const k = obj<Record<string, Record<string, number>>>("dftc-cartas"), niveles = [k.niveles, k.nivelesAS, k.nivelesV].flatMap((x) => Object.entries(x || {})).filter(([, v]) => n(v) > 0);
  const reinas = new Set(niveles.map(([id]) => id.replace(/^[^:]*:/, ""))), tope = Math.max(0, ...niveles.map(([, v]) => n(v)));
  const leg = [...reinas].filter((id) => rarezaDe(id) === "legendaria").length;
  const nv = nivelDe(estado(kv).xp).nivel;
  const p = kv.get<{ username?: string; habilidades?: Record<string, number> } | null>("dftc-perfil", null), h = Object.values(p?.habilidades || {}).map(n), am = n(kv.get("dftc-amigas-n", 0));
  const de = (v: number, ...t: [string, number][]) => t.map(([id, m]) => [id, [Math.min(v, m), m]] as [string, [number, number]]);
  return Object.fromEntries([
    ...de(n(st.games), ["temporadas-10", 10], ["temporadas-25", 25], ["temporadas-50", 50]),
    ...de(n(st.crowns), ["coronas-5", 5], ["coronas-15", 15], ["coronas-30", 30]),
    ...de(n(st.challengeWins), ["retos-10", 10], ["retos-50", 50], ["retos-100", 100]),
    ...de(n(st.lipsyncs), ["lipsyncs-10", 10], ["lipsyncs-50", 50]),
    ...de(coronadas, ["reinas-5", 5], ["reinas-10", 10]),
    ...de(reinado, ["reinado", 3]),
    ...de(["esas1", "esas2"].filter((x) => wins.has(x)).length, ["allstars-todas", 2]),
    ...de(wins.has("escustom") ? 1 : 0, ["corona-gusto", 1]), ...de(wins.has("esbr") ? 1 : 0, ["corona-brackets", 1]), ...de(wins.has("espj") ? 1 : 0, ["corona-parejas", 1]),
    ...de(mias.length, ["prendas-25", 25], ["prendas-100", 100], ["prendas-250", 250]),
    ...de(mias.filter((id) => !DE_SERIE.includes(id) && statOf(id)[0] >= 5).length, ["joya", 5]),
    ...de(n(cl.money), ["rica", 25000]),
    ...de(reinas.size, ["cartas-15", 15], ["cartas-40", 40]), ...de(leg, ["legendaria", 1]), ...de(tope, ["carta-5", 5], ["carta-10", 10]),
    ...de(nv, ["nivel-5", 5], ["nivel-15", 15], ["nivel-30", 30]),
    ...de(n(mp.partidas), ["mp-1", 1], ["mp-10", 10]), ...de(n(mp.victorias), ["mp-retos", 10]), ...de(n(mp.coronas), ["mp-corona", 1], ["mp-corona-5", 5]),
    ...de(p?.username ? 1 : 0, ["drag", 1]), ...de(h.reduce((a, b) => a + b, 0), ["drag-45", 45]), ...de(Math.max(0, ...h), ["drag-10", 10]),
    ...de(am, ["amiga", 1], ["amigas-5", 5]), ...de(n(kv.get("dftc-premios-rival", 0)), ["invitada", 1]),
  ]);
}
/** Mira lo guardado, desbloquea lo que ya esté conseguido (con su dinero y su experiencia) y dice cuáles son nuevos. */
export function revisaLogros(kv: Guardado, partida?: Partida): Logro[] {
  const done = kv.get<Record<string, string> | null>("dftc-achievements", null) || {}, P = progresoLogros(kv);
  const ids = new Set(Object.keys(P).filter((id) => P[id][0] >= P[id][1]));
  [...(kv.get<Partida[] | null>("dftc-story-board", null) || []), ...(partida ? [partida] : [])].forEach((e) => logrosDePartida(e).forEach((id) => ids.add(id)));
  const nuevos = LOGROS.filter((l) => ids.has(l.id) && !done[l.id]);
  if (!nuevos.length) return [];
  const ya = new Date().toISOString();
  kv.set("dftc-achievements", { ...done, ...Object.fromEntries(nuevos.map((l) => [l.id, ya])) });
  const c = kv.get<{ money?: number; owned?: object } | null>("dftc-closet", null) || {};
  kv.set("dftc-closet", { ...c, owned: c.owned || {}, money: Math.round((c.money || 0) + nuevos.reduce((t, l) => t + l.reward, 0)) });
  ganar(kv, nuevos.length * XP_LOGRO);
  return nuevos;
}
/** El aviso: uno por logro o, si son muchos de golpe, uno solo. */
export const avisosLogros = (ls: Logro[]): [string, string][] =>
  ls.length > 2 ? [[`🏆 ¡${ls.length} logros nuevos!`, `💵 +${ls.reduce((t, l) => t + l.reward, 0).toLocaleString("es-ES")} · Míralos en el Hall of Fame`]] : ls.map((l) => [`${l.icon} Logro: ${l.name}`, `💵 +${l.reward.toLocaleString("es-ES")}`]);
