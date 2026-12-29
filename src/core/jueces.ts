// Los jueces como personajes: cada uno con su ficha (cómo habla, en qué se fija), su opinión propia de cada semana,
// lo que recuerda de lo que te dijo y cómo le sientan tus réplicas. La IA escribe con esto; sin IA, salen los textos de aquí.
// Son personas reales: se quedan en su papel del programa (nada de vida privada, política ni ataques personales).

export type JuezId = "host" | "judge" | "ambrossi" | "calvo";
export type Opinion = "encanta" | "gusta" | "dudas" | "noconvence";
export type Replica = "agradecer" | "defender" | "chispa";

export interface Ficha {
  id: JuezId;
  nombre: string;
  papel: string;
  voz: string;
  mira: string;
  muletillas: string[];
  /** Cuánto pesan el reto y la pasarela en su opinión (suman 1). */
  peso: { reto: number; pasarela: number };
  /** Cuánto se deja llevar por la emoción del momento (variación de su opinión). */
  pasion: number;
  /** Qué le gusta que le contesten y qué no. */
  replica: Record<Replica, number>;
}

export const FICHAS: Record<JuezId, Ficha> = {
  host: {
    id: "host", nombre: "Supremme de Luxe", papel: "presentadora",
    voz: "Teatral, directa y cariñosa a la vez; frases cortas y rotundas, con humor y algo de copla. Exigente pero de madre del taller.",
    mira: "El reto, la actitud, el personaje y si la reina se ha dejado la piel.",
    muletillas: ["¡Reinas!", "cariño", "mi amor", "eso es drag"],
    peso: { reto: 0.7, pasarela: 0.3 }, pasion: 6,
    replica: { agradecer: 1, defender: 0, chispa: 1 },
  },
  judge: {
    id: "judge", nombre: "Ana Locking", papel: "jueza de moda",
    voz: "Seria, técnica y precisa; habla poco y cada palabra pesa. Cuando algo le encanta suelta su «Ooovaaah, cariñooo».",
    mira: "La pasarela: construcción, acabados, tejido, silueta, que el look cuente algo y que case con la temática.",
    muletillas: ["cariño", "acabados", "silueta", "Ooovaaah"],
    peso: { reto: 0.25, pasarela: 0.75 }, pasion: 3,
    replica: { agradecer: 1, defender: 1, chispa: -1 },
  },
  ambrossi: {
    id: "ambrossi", nombre: "Javier Ambrossi", papel: "juez",
    voz: "Emocional y entusiasta; habla de verdad, de vulnerabilidad y de lo que le ha hecho sentir. Se le escapa la lagrimilla.",
    mira: "La interpretación, la emoción, la verdad de la reina y si conecta con el público.",
    muletillas: ["me has emocionado", "verdad", "brutal"],
    peso: { reto: 0.6, pasarela: 0.4 }, pasion: 10,
    replica: { agradecer: 1, defender: 1, chispa: 0 },
  },
  calvo: {
    id: "calvo", nombre: "Javier Calvo", papel: "juez",
    voz: "Divertido y afilado, de director de escena; habla de ritmo, de tono y de si el número funciona.",
    mira: "La interpretación, el ritmo, el humor y la puesta en escena.",
    muletillas: ["a nivel de escena", "ritmo", "me encanta"],
    peso: { reto: 0.6, pasarela: 0.4 }, pasion: 10,
    replica: { agradecer: 0, defender: 1, chispa: 1 },
  },
};

export const LIMITES = "Son personas reales: se quedan en su papel en el programa. Nada de vida privada, política, religión ni ataques personales a nadie; solo hablan del trabajo de la reina en el reto y en la pasarela.";

/** Opinión de un juez: su mezcla de reto y pasarela, un poco de emoción del momento y el peso del resultado de la semana. */
export function opinionNota(j: JuezId, partes: { reto: number; pasarela?: number | null }, ancla: number, rnd: () => number = Math.random): number {
  const f = FICHAS[j];
  const pas = typeof partes.pasarela === "number" ? partes.pasarela : partes.reto;
  const propia = f.peso.reto * partes.reto + f.peso.pasarela * pas + (rnd() * 2 - 1) * f.pasion;
  return Math.round(Math.max(0, Math.min(100, 0.6 * propia + 0.4 * ancla)));
}
export const opinionDe = (n: number): Opinion => (n >= 75 ? "encanta" : n >= 60 ? "gusta" : n >= 45 ? "dudas" : "noconvence");
export const OPINION_TXT: Record<Opinion, string> = { encanta: "le ha encantado", gusta: "le ha gustado", dudas: "tiene dudas", noconvence: "no le ha convencido" };
export const ORDEN_OP: Opinion[] = ["noconvence", "dudas", "gusta", "encanta"];
/** Nota de referencia según cómo ha quedado la reina esta semana. */
export const anclaDe = (tier: "top" | "mid" | "low") => (tier === "top" ? 82 : tier === "low" ? 40 : 62);

/** Dos jueces discrepan si sus opiniones están a dos escalones o más. */
export function desacuerdo(op: Partial<Record<JuezId, Opinion>>): [JuezId, JuezId] | null {
  const ks = Object.keys(op) as JuezId[];
  let best: [JuezId, JuezId] | null = null, gap = 1;
  for (const a of ks) for (const b of ks) {
    const d = ORDEN_OP.indexOf(op[a] as Opinion) - ORDEN_OP.indexOf(op[b] as Opinion);
    if (d > gap) { gap = d; best = [a, b]; }
  }
  return best; // [a quien le gusta, a quien no]
}

// ---------------- Memoria ----------------
export interface Recuerdo { ep: number; op: Opinion; t: string; consejo?: string }
export interface MemJueces { mem: Partial<Record<JuezId, Recuerdo[]>>; sim: Partial<Record<JuezId, number>> }
export const memNueva = (): MemJueces => ({ mem: {}, sim: {} });
export const MEM_MAX = 4;

export function recordar(m: MemJueces, j: JuezId, r: Recuerdo): MemJueces {
  const L = (m.mem[j] || []).filter((x) => x.ep !== r.ep);
  L.push({ ...r, t: r.t.slice(0, 220), consejo: r.consejo ? r.consejo.slice(0, 140) : undefined });
  m.mem[j] = L.slice(-MEM_MAX);
  return m;
}
export const ultimo = (m: MemJueces, j: JuezId, antesDe: number): Recuerdo | null => (m.mem[j] || []).filter((x) => x.ep < antesDe).slice(-1)[0] || null;

/**
 * Lo que recuerda un juez, para el prompt. Sin citar sus críticas de otras semanas: si se le enseñan enteras, la IA las
 * copia, la copia se guarda como recuerdo y la reina oye lo mismo toda la temporada. Basta con qué le pareció y qué le pidió.
 */
export function memoriaTxt(m: MemJueces, j: JuezId, antesDe: number): string {
  const L = (m.mem[j] || []).filter((x) => x.ep < antesDe);
  if (!L.length) return "Aún no le has dicho nada a esta reina.";
  const u = L[L.length - 1], antes = L.slice(0, -1).map((x) => x.consejo).filter(Boolean);
  // Un consejo que ya ha salido otras semanas no se vuelve a sacar
  const pide = u.consejo && antesDe - u.ep <= 2 && !antes.some((c) => seRepite(c!, [u.consejo!])) ? ` La última vez le pediste: «${u.consejo}».` : "";
  return `${L.map((x) => `en el ep. ${x.ep} ${OPINION_TXT[x.op]}`).join(", ")}.${pide}`;
}
/** Lo que un juez ya le ha dicho otras semanas. */
export const yaDicho = (m: MemJueces, j: JuezId, antesDe: number): string[] => (m.mem[j] || []).filter((x) => x.ep < antesDe).map((x) => x.t);
const palabras = (t: string) => new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9ñ]+/).filter((w) => w.length > 4));
/** ¿Es otra vez la misma crítica? (comparten más de la mitad de las palabras con peso) */
export function seRepite(t: string, antes: string[]): boolean {
  const A = palabras(t);
  return antes.some((x) => {
    const B = palabras(x), n = Math.min(A.size, B.size);
    if (n < 2) return t.trim().toLowerCase() === x.trim().toLowerCase();
    return [...A].filter((w) => B.has(w)).length / n > 0.55;
  });
}

// Consejos que da cada juez cuando algo no le convence (sin IA)
const CONSEJOS: Record<JuezId, string[]> = {
  host: ["Quiero verte arriesgar más en el reto", "Créete el personaje de principio a fin", "Más actitud, que te comas el escenario"],
  judge: ["Cuida los acabados", "Que el look cuente una historia", "Trabaja la silueta"],
  ambrossi: ["Enséñanos más de ti, con verdad", "Déjate ver vulnerable", "Conecta con el público"],
  calvo: ["Trabaja el ritmo del número", "Remata los chistes", "Piensa la puesta en escena"],
};
export const consejoDe = (j: JuezId, rnd: () => number = Math.random) => CONSEJOS[j][Math.floor(rnd() * CONSEJOS[j].length)];

/** Si la semana pasada te pidió algo, ahora te dice si le has hecho caso (sin IA). */
export function retomar(m: MemJueces, j: JuezId, ep: number, op: Opinion): string | null {
  const u = ultimo(m, j, ep);
  if (!u || !u.consejo || ep - u.ep > 2) return null;
  const sube = ORDEN_OP.indexOf(op) - ORDEN_OP.indexOf(u.op);
  const c = u.consejo.replace(/[.!]+$/, "").toLowerCase();
  if (sube >= 1) return j === "judge" ? `Te pedí «${c}». Me has escuchado, {yo}.` : `La otra semana te dije «${c}»… ¡y lo has hecho, {yo}!`;
  if (sube <= -1 || op === "noconvence") return j === "judge" ? `Te pedí «${c}». Sigo esperando, {yo}.` : `Te lo dije, {yo}: «${c}». Y hoy tampoco.`;
  return null;
}

/** Dos jueces que no se ponen de acuerdo (sin IA). */
export function discusion(a: JuezId, b: JuezId): [JuezId, string][] {
  const n = (j: JuezId) => FICHAS[j].nombre.split(" ")[0];
  return [
    [a, `Pues yo no estoy de acuerdo con ${n(b)}: a mí me ha llegado.`],
    [b, b === "judge" ? "Puede llegar, cariño, pero no está bien hecho. Y eso también cuenta." : `Te entiendo, ${n(a)}, pero a mí no me lo ha contado.`],
  ];
}

// ---------------- Réplica ----------------
export const REPLICAS: Record<Replica, string> = {
  agradecer: "Gracias, {j}. Me lo llevo apuntado.",
  defender: "{j}, te entiendo, pero quería contar otra cosa y la defiendo.",
  chispa: "{j}, si te has quedado con ganas de más, es que lo he hecho bien.",
};
/** Tu frase de réplica, dicha al juez por su nombre. */
export const replicaTxt = (r: Replica, j: JuezId) => REPLICAS[r].replace("{j}", FICHAS[j].nombre.split(" ")[0]);
/** Cómo le sienta a un juez tu réplica: -1, 0 o +1. Defenderte con todo a favor o con chispa cuando le ha encantado no resta. */
export function efectoReplica(j: JuezId, r: Replica, op: Opinion): number {
  let e = FICHAS[j].replica[r];
  if (r === "chispa" && op === "noconvence") e -= 1; // contestar con gracia a quien no le ha gustado, raro que salga bien
  if (r === "defender" && op === "encanta") e = Math.max(0, e - 1); // no hace falta defenderse
  return Math.max(-1, Math.min(1, e));
}
const REACCION: Record<JuezId, Record<"1" | "0" | "-1", string[]>> = {
  host: { "1": ["Así me gusta, cariño. ¡Eso es drag!", "Me quedo con eso, {yo}."], "0": ["Bueno, bueno… ya veremos, {yo}.", "Tomo nota, mi amor."], "-1": ["A mí no me contestes así, {yo}.", "Cariño, menos palabras y más reto."] },
  judge: { "1": ["Bien. Así se aprende.", "Eso es lo que quería oír."], "0": ["Ya.", "Lo veremos en la pasarela."], "-1": ["No estoy aquí para reírme, cariño.", "Las excusas no cosen, {yo}."] },
  ambrossi: { "1": ["Eso que acabas de decir es verdad. Me lo creo.", "Me encanta que lo defiendas así."], "0": ["Te entiendo, {yo}.", "Vale, vale."], "-1": ["Me ha sonado a excusa, {yo}.", "Eso no es lo que he visto."] },
  calvo: { "1": ["Jajaja, ¡eso es ritmo, {yo}!", "Me lo compro, a nivel de escena funciona."], "0": ["Bueno… ahí lo dejo.", "Vale, apuntado."], "-1": ["Ese chiste no remata, {yo}.", "Mmm, no me lo compro."] },
};
export function reaccionDe(j: JuezId, e: number, rnd: () => number = Math.random): string {
  const L = REACCION[j][String(Math.max(-1, Math.min(1, Math.round(e)))) as "1" | "0" | "-1"];
  return L[Math.floor(rnd() * L.length)];
}
export const SIM_MAX = 3;
export function cambiarSim(m: MemJueces, j: JuezId, d: number): MemJueces {
  m.sim[j] = Math.max(-SIM_MAX, Math.min(SIM_MAX, (m.sim[j] || 0) + d));
  return m;
}
/** Lo que pesa en tu nota que el jurado te tenga simpatía (o no): entre -3 y +3 puntos. */
export const bonoSim = (m: MemJueces | null | undefined) => {
  if (!m) return 0;
  const s = Object.values(m.sim).reduce((a: number, b) => a + (b || 0), 0);
  return Math.max(-3, Math.min(3, Math.round(s / 2)));
};
/** Quién te contesta: el juez más crítico contigo (o el que más te ha alabado si a todos les ha gustado). */
export function aQuienContestar(op: Partial<Record<JuezId, Opinion>>): JuezId {
  const ks = Object.keys(op) as JuezId[];
  const peor = ks.slice().sort((a, b) => ORDEN_OP.indexOf(op[a] as Opinion) - ORDEN_OP.indexOf(op[b] as Opinion))[0];
  return peor || "host";
}

/** Ficha en texto, para el prompt. */
export const fichaTxt = (j: JuezId) => { const f = FICHAS[j]; return `${f.nombre} (${f.papel}). Habla así: ${f.voz} Se fija en: ${f.mira} Muletillas (sin abusar): ${f.muletillas.join(", ")}.`; };
