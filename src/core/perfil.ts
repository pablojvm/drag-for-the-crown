// Perfiles: tu drag (una por cuenta). Reglas puras: habilidades iniciales, cómo mejora jugando, nombres,
// premios cuando una amiga te mete en su temporada y los modelos base (retrato dibujado; más adelante, con IA).
import { QATTRS, ATTR_NAMES, REINAS_ES, type QAttr, type Attrs } from "./reinas";

/** Puntos para repartir al crearla, mínimo y máximo por habilidad al empezar, y tope jugando. */
export const PUNTOS_INICIO = 30;
export const MIN_INICIO = 1;
export const MAX_INICIO = 5;
export const TOPE = 10;

export const ESTILOS = ["Camp", "Glamour", "Comedia", "Alta costura", "Rara", "Pageant", "Club kid", "Folclórica", "Futurista", "Gótica"];
export const MARCOS = [
  { id: "liso", n: "Liso" },
  { id: "brillo", n: "Purpurina" },
  { id: "oro", n: "Dorado" },
  { id: "neon", n: "Neón" },
  { id: "flores", n: "Flores" },
];
export const COLORES = ["#e0458f", "#7b3fc4", "#e98a1e", "#1fa3a8", "#d6262c", "#2d6be0", "#1f9d55", "#111111"];

/** Reparto de inicio válido: las diez, cada una entre 1 y 5, y como mucho 30 puntos en total. */
export function repartoValido(h: Partial<Record<QAttr, number>>): { ok: boolean; usados: number; why?: string } {
  let usados = 0;
  for (const k of QATTRS) {
    const v = h[k];
    if (typeof v !== "number" || !Number.isInteger(v)) return { ok: false, usados, why: `Falta ${ATTR_NAMES[k]}` };
    if (v < MIN_INICIO || v > MAX_INICIO) return { ok: false, usados, why: `${ATTR_NAMES[k]} tiene que ir de ${MIN_INICIO} a ${MAX_INICIO}` };
    usados += v;
  }
  if (usados > PUNTOS_INICIO) return { ok: false, usados, why: `Te pasas: ${usados} de ${PUNTOS_INICIO} puntos` };
  return { ok: true, usados };
}
/** El reparto con el que se empieza: todo a 2, y quedan 10 puntos para especializarse. */
export const repartoBase = (): Attrs => Object.fromEntries(QATTRS.map((k) => [k, 2])) as Attrs;

/** Lo que sube tu drag en una semana: +1 en las habilidades del reto si lo ganas o quedas en el top, +1 en lipsync si ganas un lip sync. */
export function crecer(h: Attrs, o: { etiqueta?: string; attrsReto?: string[]; lipsyncGanado?: boolean }): { h: Attrs; subidas: QAttr[] } {
  const out = { ...h };
  const subidas: QAttr[] = [];
  const sube = (k: QAttr) => { if (out[k] < TOPE) { out[k] = Math.min(TOPE, out[k] + 1); subidas.push(k); } };
  if (o.etiqueta && /^(WIN|BWIN|TOP2|BTOP|HIGH|WINNER)$/.test(o.etiqueta)) [...new Set(o.attrsReto || [])].filter((k): k is QAttr => (QATTRS as string[]).includes(k)).forEach(sube);
  if (o.lipsyncGanado) sube("lipsync");
  return { h: out, subidas };
}

/** Clave para comparar nombres (sin mayúsculas, tildes ni espacios de más). */
export const claveNombre = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9ñ ]/g, "").replace(/\s+/g, " ").trim();
/** Nombre de drag: 2 a 28 letras, y que no sea el de una reina real. (El de otras jugadoras lo comprueba la base de datos.) */
export function nombreDragValido(n: string): { ok: boolean; why?: string } {
  const t = n.trim().replace(/\s+/g, " ");
  if (t.length < 2 || t.length > 28) return { ok: false, why: "Entre 2 y 28 letras" };
  const k = claveNombre(t);
  const real = Object.values(REINAS_ES).find((r) => claveNombre(r.name) === k);
  if (real) return { ok: false, why: `${real.name} ya existe: tiene que ser un nombre original` };
  return { ok: true };
}
/** Usuario: 3 a 20, minúsculas, números, punto o guion bajo. */
export const usuarioValido = (u: string) => /^[a-z0-9_.]{3,20}$/.test(u);
/** El usuario sale del nombre de drag («Paca Garla» → paca_garla): es el mismo nombre, escrito para buscarlo. */
export const usuarioDe = (n: string) => n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, "_").replace(/[^a-z0-9_.]/g, "").slice(0, 20);
export const limpiaUsuario = (u: string) => u.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_.]/g, "").slice(0, 20);

/** Premio para tu amiga cuando juega de rival en tu temporada: por sus retos ganados y la corona. */
export const PREMIO_WIN = 300;
export const PREMIO_CORONA = 2000;
export function premioRival(labels: string[]): number {
  const wins = labels.filter((l) => /^(WIN|BWIN)$/.test(l)).length;
  const corona = labels.includes("WINNER");
  return Math.min(5000, wins * PREMIO_WIN + (corona ? PREMIO_CORONA : 0));
}

// ------------------------------ Modelos base ------------------------------
// Retratos dibujados (SVG) mientras llegan los modelos hechos con IA. El color del vestido es el de tu perfil.
export interface Modelo { id: number; n: string; piel: string; pelo: string; peinado: "colmena" | "melena" | "afro" | "bob" | "cresta" | "coleta"; /** Con lo que sale si no se ha elegido otra cosa */ peluca: string; look: string }
/** Las seis caras (su maquillaje). El dibujo (piel, pelo, peinado) solo se ve mientras cargan las fotos. */
export const MODELOS: Modelo[] = [
  { id: 0, n: "Nude", piel: "#f1c7a5", pelo: "#e9d5a0", peinado: "melena", peluca: "cardado-rubio", look: "sirena-azul" },
  { id: 1, n: "Femme fatale", piel: "#f6d8c2", pelo: "#1d1020", peinado: "melena", peluca: "coleta-infinita", look: "lentejuela-roja" },
  { id: 2, n: "Bronce", piel: "#c98e62", pelo: "#a8451f", peinado: "melena", peluca: "hollywood-cobre", look: "sirena-azul" },
  { id: 3, n: "Vampira", piel: "#e8b893", pelo: "#1d1020", peinado: "bob", peluca: "tw-bc309", look: "lentejuela-roja" },
  { id: 4, n: "Brillantina", piel: "#e8b893", pelo: "#bfa2dc", peinado: "colmena", peluca: "colmena-lila", look: "pageant-fucsia" },
  { id: 5, n: "Atardecer", piel: "#f6d8c2", pelo: "#a8451f", peinado: "afro", peluca: "disco-roja", look: "pageant-fucsia" },
];
/** Tonos de piel (el primero es el de siempre). */
export const PIELES = ["#f0cdb4", "#f8e2d4", "#dba67e", "#b97c52", "#8d5a3a", "#5f3a27"];
/** Prendas que puede llevar cualquiera sin haberlas comprado. */
export const DE_SERIE: string[] = [...new Set(MODELOS.flatMap((m) => [m.peluca, m.look]))];
export interface PerfilRopa { modelo?: number; ropa?: Record<string, string> | null }
/** Lo que lleva puesto, con los valores de siempre donde no ha elegido nada. */
export function ropaDe(p: PerfilRopa): { look: string; peluca: string; zapatos: string; acc: string; piel: number } {
  const m = MODELOS[(((Number(p.modelo) || 0) % MODELOS.length) + MODELOS.length) % MODELOS.length], r = p.ropa || {};
  return { look: r.look || m.look, peluca: r.peluca || m.peluca, zapatos: r.zapatos || "", acc: r.acc || "", piel: Math.max(0, Math.min(PIELES.length - 1, Math.round(Number(r.piel)) || 0)) };
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** El retrato de un modelo como imagen (data: URL de un SVG). */
export function retratoModelo(id: number, color = "#e0458f", nombre = ""): string {
  const m = MODELOS[((id % MODELOS.length) + MODELOS.length) % MODELOS.length];
  const P = m.pelo, S = m.piel;
  const pelo: Record<Modelo["peinado"], string> = {
    colmena: `<ellipse cx="200" cy="120" rx="95" ry="110" fill="${P}"/><ellipse cx="200" cy="215" rx="105" ry="70" fill="${P}"/>`,
    melena: `<path d="M95 210 Q90 90 200 80 Q310 90 305 210 L320 380 Q260 340 200 350 Q140 340 80 380 Z" fill="${P}"/>`,
    afro: `<circle cx="200" cy="190" r="140" fill="${P}"/>`,
    bob: `<path d="M100 220 Q95 100 200 95 Q305 100 300 220 L300 300 Q250 280 200 285 Q150 280 100 300 Z" fill="${P}"/>`,
    cresta: `<path d="M150 150 Q200 -10 250 150 Z" fill="${P}"/><rect x="120" y="150" width="160" height="40" rx="20" fill="${P}"/>`,
    coleta: `<ellipse cx="200" cy="150" rx="105" ry="85" fill="${P}"/><path d="M280 150 Q380 200 330 360 Q320 250 270 200 Z" fill="${P}"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" viewBox="0 0 400 480">
<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0838"/><stop offset="1" stop-color="#140320"/></linearGradient>
<linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#ffffff" stop-opacity=".35"/></linearGradient></defs>
<rect width="400" height="480" fill="url(#f)"/>
<g fill="#fff" opacity=".18"><circle cx="60" cy="70" r="3"/><circle cx="330" cy="50" r="2"/><circle cx="350" cy="160" r="3"/><circle cx="40" cy="240" r="2"/></g>
${pelo[m.peinado]}
<path d="M70 480 Q80 360 200 345 Q320 360 330 480 Z" fill="url(#v)"/>
<path d="M150 360 L200 420 L250 360" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>
<rect x="175" y="280" width="50" height="75" rx="18" fill="${S}"/>
<ellipse cx="200" cy="215" rx="78" ry="92" fill="${S}"/>
<path d="M150 190 Q165 172 182 188" fill="none" stroke="#1b0b20" stroke-width="6" stroke-linecap="round"/>
<path d="M218 188 Q235 172 250 190" fill="none" stroke="#1b0b20" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="167" cy="205" rx="14" ry="9" fill="#fff"/><ellipse cx="233" cy="205" rx="14" ry="9" fill="#fff"/>
<circle cx="167" cy="206" r="6" fill="#2a1030"/><circle cx="233" cy="206" r="6" fill="#2a1030"/>
<path d="M150 198 Q167 182 184 198" fill="none" stroke="${color}" stroke-width="4" opacity=".8"/><path d="M216 198 Q233 182 250 198" fill="none" stroke="${color}" stroke-width="4" opacity=".8"/>
<circle cx="150" cy="240" r="14" fill="${color}" opacity=".25"/><circle cx="250" cy="240" r="14" fill="${color}" opacity=".25"/>
<path d="M178 262 Q200 250 222 262 Q200 282 178 262 Z" fill="#c4124f"/>
${nombre ? `<text x="200" y="465" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="26" fill="#fff">${esc(nombre.slice(0, 22))}</text>` : ""}
</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/** Track record de una partida, resumido para que quepa en el perfil: cada fila, sus resultados separados por «|». */
export interface TrackMini { e: string[]; r: { k: string; n: string; p: string; v: string; o?: 1; g?: string; t: string }[] }
interface CeldaSnap { t: string; c: string }
interface Snap { epNames?: string[]; rows: { key: string; name: string; place: string; ppe: string; out?: boolean; grp?: string; cells: CeldaSnap[] }[] }
const CLASE: Record<string, string> = {
  WIN: "t-win", GANADORA: "t-win", TOP2: "t-top2", HIGH: "t-high", SAFE: "t-safe", LOW: "t-low", BTM2: "t-btm", BTM3: "t-btm", ELIM: "t-elim", ELIMINADA: "t-elim", "RUNNER-UP": "t-runner", RUN: "t-final",
  "MISS CONGENIALITY": "t-miss", "3ª/4ª": "t-third", "3ª": "t-third", "4ª": "t-third", FINALISTA: "t-third", RTRN: "t-rtrn", MC: "t-mc", QoSDADHH: "t-qosd", "PIERDE 1ª RONDA": "t-lost", "PIERDE 2ª RONDA": "t-lost",
};
/** Una partida guardada (sus filas) en su versión corta. Un «*» detrás es un resultado bloqueado (All Winners). */
export const resumeTrack = (s: Snap): TrackMini => ({
  e: (s.epNames || []).map((x) => String(x).slice(0, 24)),
  r: s.rows.slice(0, 20).map((x) => ({ k: x.key, n: x.name, p: x.place, v: String(x.ppe), ...(x.out ? { o: 1 as const } : {}), ...(x.grp ? { g: x.grp } : {}), t: x.cells.map((c) => c.t + (/t-blocked/.test(c.c) ? "*" : "")).join("|") })),
});
/** Las celdas de una fila con su color, como en el track record de siempre. */
export function celdasTrack(r: TrackMini["r"][number]): CeldaSnap[] {
  const t = String(r.t || "").split("|").slice(0, 30), ult = t.reduce((a, x, i) => (x ? i : a), -1);
  return t.map((x, i) => { const l = x.replace(/\*$/, ""); return { t: l, c: l ? `${CLASE[l] || "t-none"}${x !== l ? " t-blocked" : ""}` : r.o && i > ult ? "t-gone" : "t-none" }; });
}
/** Lo que enseña tu perfil a las demás: coronas, ganadoras, mejores track records y progreso. */
export interface Publico {
  coronas: number;
  temporadas: number;
  /** s: temporada · q: reina · d: la otra ganadora (corona doble) · f: fecha */
  ganadoras: { s: string; q: string; d?: string; f?: string }[];
  mejores: { s: string; q: string; ppe: number; w: number; won: boolean; p: string; f?: string; t?: TrackMini }[];
  victorias: number;
  dragTemporadas?: number;
}
/** Id con el que tu drag (o la de una amiga) entra en una temporada. */
export const idDrag = (username: string) => `perfil-${username}`;
export const esDrag = (id: string) => /^perfil-[a-z0-9_.]{3,20}$/.test(id);

/**
 * Lo que valen en el juego las habilidades de una drag (escala de las reinas, 2-10).
 * Al empezar (30 puntos) queda algo por debajo de las reinas de verdad y llega a su nivel subiendo jugando.
 */
export function atributosJuego(h: Partial<Record<QAttr, number>>): Attrs {
  return Object.fromEntries(QATTRS.map((k) => [k, Math.max(2, Math.min(10, Math.round(4 + (Number(h[k]) || 1) * 0.6)))])) as Attrs;
}
