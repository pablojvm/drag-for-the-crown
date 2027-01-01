// Controlador de la sala. Dos maneras de jugar, con las mismas reglas (model.ts) y las mismas peticiones (ops.ts):
//  · Servidor (Colyseus en Fly.io): el servidor lleva el reloj y aplica las reglas; nadie puede hacer trampas.
//  · Sin servidor (Supabase Realtime o pestañas del mismo navegador): la anfitriona lleva el reloj y reparte el estado.
//    Si la anfitriona se cae, la siguiente que entró toma el relevo con el último estado.
import { newRoom, tick, resumeRoom, type RoomState, type Engine, type Ritmo, type Formato, type Sub, type Player, type DragInfo } from "./model";
import { applyOp, handOver, type Op } from "./ops";
import { LocalBus, OnlineBus, type Bus } from "./bus";

const rid = () => Math.random().toString(36).slice(2, 10);
const myId = () => {
  let id = sessionStorage.getItem("dftc-mp-id");
  if (!id) { id = rid(); sessionStorage.setItem("dftc-mp-id", id); }
  return id;
};
/** La sala en la que estás jugando (por si se cierra la pestaña o se recarga: se puede volver a entrar). */
export type Live = { code: string; me: string; name: string; at: number };
export const liveGet = (): Live | null => { try { const v = JSON.parse(localStorage.getItem("dftc-mp-live") || "null"); return v && Date.now() - v.at < 12 * 3600e3 ? v : null; } catch { return null; } };
const liveSet = (v: Live | null) => { try { if (v) localStorage.setItem("dftc-mp-live", JSON.stringify(v)); else localStorage.removeItem("dftc-mp-live"); } catch { /* sin almacenamiento */ } };
/** Contraseña de cada jugadora en el servidor (para que nadie entre con su id); se guarda en este dispositivo. */
const secretOf = (id: string) => {
  const k = `dftc-mp-secret-${id}`;
  let v = "";
  try { v = localStorage.getItem(k) || ""; if (!v) { v = rid() + rid(); localStorage.setItem(k, v); } } catch { v = v || rid() + rid(); }
  return v;
};
/** Tiempo máximo esperando respuesta de una sala sin servidor antes de darla por inexistente. */
export const JOIN_WAIT_MS = 8000;
/** Si el servidor ya ha dicho que esa sala no existe, basta con un momento por si la abrió alguien sin servidor (#60). */
export const JOIN_WAIT_NO_MS = 3500;
const newCode = () => Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");

/** Servidores de salas posibles: ?mpserver=... (pruebas), VITE_MP_URL o los de siempre (Render y Fly.io). Vacío = sin servidor. */
const MP_URLS: string[] = (() => {
  const q = typeof location !== "undefined" ? new URLSearchParams(location.search).get("mpserver") : null;
  if (q != null) return q ? [q] : [];
  const env = import.meta.env.VITE_MP_URL as string | undefined;
  if (env) return [env];
  return ["wss://drag-for-the-crown.onrender.com", "wss://dftc-salas.onrender.com", "wss://dftc-salas.fly.dev"];
})();
/** El que ha respondido (se usa ese). */
let MP_URL = MP_URLS[0] || "";
let alive: Promise<boolean> | null = null;
const ping = (u: string, ms = 6000) => fetch(u.replace(/^ws/, "http").replace(/\/$/, "") + "/salud", { signal: AbortSignal.timeout(ms) }).then((r) => r.ok, () => false);
/** Cuánto se espera a que despierte un servidor gratuito (Render se duerme si nadie lo usa y tarda casi un minuto). */
export const DESPERTAR_MS = 75000;
/** ¿Responde algún servidor? Si está despertando, se espera (avisando de cuánto llevamos) en vez de crear la sala sin él:
 * así todas acaban en el mismo sitio. Solo si no responde nadie en ese tiempo, se juega sin servidor. */
export const serverUp = (onWait?: (secs: number) => void) =>
  (alive ||= !MP_URLS.length
    ? Promise.resolve(false)
    : (async () => {
      const t0 = Date.now();
      for (;;) {
        const oks = await Promise.all(MP_URLS.map((u) => ping(u)));
        const i = oks.indexOf(true);
        // Respondió: se recuerda unos minutos (luego se vuelve a mirar, por si se ha dormido)
        if (i >= 0) { MP_URL = MP_URLS[i]; setTimeout(() => (alive = null), 5 * 60000); return true; }
        if (Date.now() - t0 > DESPERTAR_MS) break;
        onWait?.(Math.round((Date.now() - t0) / 1000));
        await new Promise((r) => setTimeout(r, 3000));
      }
      // Nadie ha respondido: se vuelve a probar la próxima vez
      setTimeout(() => (alive = null), 0);
      return false;
    })());
/** Despierta el servidor en cuanto se abre el multijugador (mientras se elige temporada ya va arrancando). */
export const wakeServer = () => { MP_URLS.forEach((u) => ping(u, 60000).catch(() => {})); };

interface SRoom { send(t: string, d?: unknown): void; onMessage(t: string, cb: (d: any) => void): unknown; leave(consented?: boolean): Promise<unknown>; roomId: string; onLeave(cb: (code: number) => void): unknown }

export class Room {
  me = myId();
  state: RoomState | null = null;
  bus: Bus | null = null;
  /** Sala en el servidor (si se juega con servidor). */
  srv: SRoom | null = null;
  private loop = 0;
  private beats = 0;
  private offset = 0; // reloj de quien manda menos el mío
  private lastHost = Date.now();
  private joinedAt = Date.now();
  onChange: (s: RoomState) => void = () => {};
  onChat: (m: { from: string; name: string; text: string }) => void = () => {};
  /** No se ha podido entrar o se ha perdido la sala del servidor. */
  onFail: (msg: string) => void = () => {};
  /** Mientras el servidor despierta: los segundos que llevamos esperando. */
  onWait: (secs: number) => void = () => {};

  constructor(private engine: () => Engine, private castOf: (season: string) => string[]) {}

  get isHost() { return !!this.state && this.state.host === this.me; }
  get online() { return !!this.srv; }
  now() { return Date.now() + this.offset; }

  // ------------------------------ Con servidor ------------------------------
  private async serverJoin(opts: Record<string, unknown>, code?: string) {
    const { Client } = await import("@colyseus/sdk");
    const o = { id: this.me, secret: secretOf(this.me), joined: this.joinedAt, ...opts };
    // Si el servidor que respondió falla al crear la sala (se está reiniciando, versión vieja...), se prueba con los otros
    // (para unirse a una sala con código hay que ir al mismo servidor donde se creó: ahí no se cambia)
    const urls = code ? [MP_URL] : [MP_URL, ...MP_URLS.filter((u) => u !== MP_URL)];
    let r: SRoom | null = null, last: unknown = null;
    for (const u of urls) {
      if (u !== MP_URL && !(await ping(u))) continue;
      try {
        r = (code ? await new Client(u).joinById(code, o) : await new Client(u).create("dftc", o)) as unknown as SRoom;
        MP_URL = u;
        break;
      } catch (e) { last = e; console.warn("[salas]", u, (e as Error)?.message || e); }
    }
    if (!r) throw last;
    this.srv = r;
    r.onMessage("state", (d: { s: RoomState; now: number; sig?: string }) => {
      if (!d || !d.s || (this.state && this.state.code === d.s.code && d.s.v <= this.state.v)) return;
      this.offset = d.now - Date.now();
      // Firma del servidor de la partida pausada (hace falta para reanudarla)
      this.sig = d.sig || "";
      if (d.s.phase === "corona" || d.s.paused) liveSet(null);
      this.state = d.s;
      this.onChange(d.s);
    });
    r.onMessage("chat", (m) => m && m.from !== this.me && this.onChat(m));
    // Una jugadora se ha cortado (o ha vuelto): la pantalla lo dice sin esperar al relevo
    r.onMessage("away", (m: { id: string; on: boolean }) => {
      if (!m || typeof m.id !== "string") return;
      if (m.on) this.away.add(m.id); else this.away.delete(m.id);
      if (this.state) this.onChange(this.state);
    });
    r.onLeave((code: number) => { if (this.srv === r && code !== 1000 && code !== 4000) { this.srv = null; this.reconnect(); } });
    r.send("hello");
    this.liveName = String(opts.name || this.liveName || "Reina");
    liveSet({ code: r.roomId, me: this.me, name: this.liveName, at: Date.now() });
    return r.roomId;
  }
  /** Jugadoras cortadas ahora mismo (solo con servidor). */
  away = new Set<string>();
  /** Nombre con el que se entró (para volver a entrar igual). */
  liveName = "";
  private retrying = false;
  /** Se ha cortado (móvil bloqueado, wifi...): se vuelve a entrar sola con la misma jugadora unas cuantas veces. */
  async reconnect() {
    const code = this.state?.code;
    if (!code || this.retrying) return;
    this.retrying = true;
    for (const [i, wait] of [1000, 2000, 3000, 5000, 8000, 12000, 20000].entries()) {
      this.onRetry(i + 1);
      await new Promise((r) => setTimeout(r, wait));
      if (this.srv || !this.state || this.state.code !== code) { this.retrying = false; return; }
      try { await this.serverJoin({ name: this.liveName || "Reina" }, code); this.retrying = false; this.onRetry(0); return; } catch (e) {
        if (/not found|no rooms|not exist/i.test(String((e as Error)?.message))) break;
      }
    }
    this.retrying = false;
    this.onRetry(0);
    this.onFail("Se ha perdido la conexión con la sala. Puedes volver a entrar desde Multijugador con el código " + code + ".");
  }
  /** Mientras se intenta volver a entrar (0 = ya no). */
  onRetry: (n: number) => void = () => {};
  private fail(e: unknown) {
    const m = String((e as Error)?.message || e || "");
    if (/not found|no rooms|not exist/i.test(m)) liveSet(null);
    this.onFail(/ya está/.test(m) ? "Esa jugadora ya está en la sala." : /not found|no rooms|locked|full/i.test(m) ? "No existe esa sala o está llena." : /failed to fetch|network|load failed/i.test(m) ? "No se ha podido conectar con el servidor de salas (puede estar arrancando o actualizándose). Espera un minuto y vuelve a intentarlo." : `No se ha podido conectar con la sala.${m ? ` (${m.slice(0, 80)})` : ""}`);
  }

  // ------------------------------ Sin servidor ------------------------------
  private connect(code: string) {
    const net = (window as any).DFTC_NET;
    this.bus = net && net.enabled && net.sb ? new OnlineBus(code, this.me, net.sb) : new LocalBus(code, this.me);
    this.bus.on("state", (d: { s: RoomState; now: number }, from) => {
      if (!d || !d.s) return;
      // Solo manda la anfitriona: un estado vale si lo envía quien dice ser la anfitriona. Si ya hay sala, cambiar de
      // anfitriona solo se acepta cuando la anterior ya no está (el relevo) o cuando lo envía la misma de siempre.
      if (d.s.host !== from) return;
      if (this.state && this.state.code !== d.s.code) return;
      if (this.state && this.state.host !== from && this.bus && this.bus.peers().includes(this.state.host)) return;
      if (this.state && d.s.v <= this.state.v) return;
      this.offset = d.now - Date.now();
      this.lastHost = Date.now(); // cualquier estado nuevo cuenta como señal de vida de la sala
      this.state = d.s;
      this.onChange(d.s);
    });
    // Peticiones de las demás: las aplica la anfitriona con las mismas reglas que el servidor
    this.bus.on("op", (op: Op, from) => this.hostDo((s) => applyOp(s, from, op, Date.now(), this.engine())));
    this.bus.on("chat", (m, from) => m && m.from === from && this.onChat({ from, name: String(m.name || "").slice(0, 12), text: String(m.text || "").slice(0, 200) }));
    this.bus.on("hello", () => this.isHost && this.broadcast());
    this.loop = window.setInterval(() => this.heartbeat(), 500);
  }
  /** Sin servidor, la anfitriona cambia el estado y lo reparte (también lo usan las pruebas). */
  hostDo(f: (s: RoomState) => RoomState) {
    if (!this.isHost || !this.state || this.srv) return;
    const n = f(this.state);
    if (n !== this.state) { this.state = n; this.broadcast(); this.onChange(n); }
  }
  private broadcast() { if (this.state && this.bus) this.bus.send("state", { s: this.state, now: Date.now() }); }
  private heartbeat() {
    if (!this.state) return;
    if (this.isHost) {
      const n = tick(this.state, Date.now(), this.engine());
      if (n !== this.state) { this.state = n; this.onChange(n); this.broadcast(); }
      else if (++this.beats % 6 === 0) this.broadcast(); // cada 3 s, por si alguien llega tarde
      return;
    }
    // Relevo: si la anfitriona lleva un rato sin dar señales, la siguiente en llegar coge el mando
    if (Date.now() - this.lastHost > 9000 && this.bus) {
      const n = handOver(this.state, new Set(this.bus.peers()), Date.now());
      if (n.host === this.me && n !== this.state) { this.state = n; this.offset = 0; this.onChange(n); this.broadcast(); }
    }
  }

  // ------------------------------ Lo que hace cada jugadora ------------------------------
  /** Pide algo a la sala: al servidor, o a la anfitriona (si soy yo, lo aplico). */
  private do(op: Op) {
    if (!this.state) return;
    if (this.srv) return this.srv.send("op", op);
    if (this.isHost) this.hostDo((s) => applyOp(s, this.me, op, Date.now(), this.engine()));
    else this.bus?.send("op", op);
  }
  /** La anfitriona pone el guion de la pantalla que se mira. */
  script(key: string, lines: [string, string][]) { if (this.isHost && this.state?.script?.key !== key) this.do({ t: "script", key, lines }); }
  /** La anfitriona pasa la línea o la pantalla (todas ven lo mismo). */
  next() { if (this.isHost) this.do({ t: "next" }); }
  /** Sin límite de tiempo: la anfitriona puede seguir sin esperar a las que faltan. */
  skip() { if (this.isHost) this.do({ t: "skip" }); }
  /** Propone pausar y guardar (hace falta el sí de todas). */
  pause() { this.do({ t: "pausa" }); }
  vote(yes: boolean) { this.do({ t: "voto", yes }); }
  /** Al volver con «Continuar» a una sala que sigue pausada, se pide seguir. */
  resumeOnJoin = false;
  reanudar() { this.do({ t: "reanudar" }); }
  /** All Stars en parejas: nombre de la pareja (el tuyo) y los de la IA (la anfitriona). */
  pjNombre(name: string) { this.do({ t: "pjnombre", name }); }
  replica(r: string) { this.do({ t: "replica", r }); }
  juecesIA(ep: number, items: { key: string; lines: [string, string][]; mem: { j: string; t: string; consejo?: string }[] }[]) { this.do({ t: "juecesia", ep, items }); }
  repIA(key: string, text: string) { this.do({ t: "repia", key, text }); }
  pjNombres(names: string[]) { this.do({ t: "pjnombres", names }); }
  pick(queen: string) { this.do({ t: "pick", queen }); }
  /** Personalizada: trae una drag de perfil a la sala (la tuya para jugar o la de una amiga de rival). */
  drag(id: string, info: DragInfo, mia = false) { this.do({ t: "drag", id, info, mia }); }
  /** Partida personalizada: la anfitriona cambia cómo se eligen las rivales o cuáles. */
  setCustom(c: NonNullable<RoomState["custom"]>) { this.do({ t: "custom", c }); }
  submit(data: Sub) { if (this.state) this.do({ t: "submit", ep: this.state.ep, phase: this.state.phase, data }); }
  /** Empieza la temporada (en la personalizada, con el reparto que se ha montado en la sala). */
  start(cast?: string[]) {
    if (!this.state) return;
    const c = cast || this.castOf(this.state.season);
    const e = this.engine();
    this.do({ t: "start", cast: c, names: Object.fromEntries(c.map((q) => [q, e.queenName(q)])) });
  }
  chat(name: string, text: string) {
    const m = { from: this.me, name, text: text.slice(0, 200) };
    if (this.srv) this.srv.send("chat", m);
    else this.bus?.send("chat", m);
    this.onChat(m);
  }

  // ------------------------------ Entrar y salir ------------------------------
  /** Lo que el servidor necesita para montar la temporada (los mismos retos y pasarelas que ve quien crea la sala). */
  private content() {
    const e = this.engine();
    return { retos: e.retos(), categorias: e.categorias(), repesca: e.repesca?.(), minis: e.minis?.() };
  }
  create(name: string, season: string, ritmo: Ritmo, opts: { fmt?: Formato; ia?: boolean; custom?: RoomState["custom"] } = {}): Promise<string> {
    return serverUp(this.onWait).then((up) => {
      if (up) return this.serverJoin({ name, create: { season, ritmo, fmt: opts.fmt, ia: opts.ia, custom: opts.custom, content: this.content() } }).catch((e) => (this.fail(e), ""));
      const code = newCode();
      this.connect(code);
      this.state = newRoom(code, { id: this.me, name, queen: null, joined: this.joinedAt, alive: false }, season, ritmo, opts);
      if (opts.custom) this.state = { ...this.state, custom: opts.custom };
      this.onChange(this.state);
      this.broadcast();
      return code;
    });
  }
  private intento = 0;
  /** Deja de intentar entrar en una sala (botón «Cancelar»). */
  cancelar() { this.intento++; this.leave(); }
  join(code: string, name: string): Promise<void> {
    const n = ++this.intento, anulado = () => n !== this.intento;
    code = code.toUpperCase();
    return serverUp(this.onWait).then(async (up) => {
      if (anulado()) return;
      if (up) {
        try { await this.serverJoin({ name }, code); if (anulado()) this.leave(); return; } catch (e) {
          if (anulado()) return;
          // Puede ser una sala sin servidor (la creó alguien cuando el servidor no respondía): se prueba también así
          if (!/not found|no rooms|not exist/i.test(String((e as Error)?.message))) return this.fail(e);
        }
      }
      this.connect(code);
      const p: Player = { id: this.me, name, queen: null, joined: this.joinedAt, alive: false };
      const hello = () => { this.bus?.send("op", { t: "join", name: p.name, joined: p.joined }); this.bus?.send("hello", {}); };
      hello();
      // Hasta recibir la sala, se insiste (en Supabase el canal tarda un momento en abrir)
      // Si nadie responde con la sala en un rato, no existe: se avisa en vez de quedarse esperando
      const t0 = Date.now();
      const t = window.setInterval(() => {
        if (this.state || !this.bus || anulado()) return clearInterval(t);
        if (Date.now() - t0 > (up ? JOIN_WAIT_NO_MS : JOIN_WAIT_MS)) { clearInterval(t); this.fail(new Error("not found")); return; }
        hello();
      }, 1500);
    });
  }
  /** Reabre una partida guardada con su código; quien la abre lleva la sala. */
  /** Firma de la partida pausada que da el servidor. */
  sig = "";
  resume(saved: RoomState, myOldId: string, sig = ""): Promise<void> {
    this.me = myOldId;
    sessionStorage.setItem("dftc-mp-id", myOldId);
    return serverUp(this.onWait).then((up) => {
      if (up) return void this.serverJoin({ name: saved.players.find((p) => p.id === myOldId)?.name || "Reina", resume: saved, sig, create: { season: saved.season, ritmo: saved.ritmo, content: this.content() } }).catch(async (e) => {
        // Otra jugadora acaba de reabrirla a la vez: se entra en su sala
        if (/sala ya reabierta/i.test(String((e as Error)?.message))) { try { await this.serverJoin({ name: saved.players.find((p) => p.id === myOldId)?.name || "Reina" }, saved.code); return; } catch (e2) { return this.fail(e2); } }
        this.fail(e);
      });
      this.connect(saved.code);
      this.state = resumeRoom(saved, this.me, Date.now());
      this.onChange(this.state);
      this.broadcast();
    });
  }
  /** Continuar una partida pausada: si otra ya ha reabierto la sala se entra en ella; si no, se reabre (y se lleva la sala). */
  continuar(saved: RoomState, myOldId: string, name: string, sig = ""): Promise<void> {
    this.me = myOldId;
    sessionStorage.setItem("dftc-mp-id", myOldId);
    const code = saved.code;
    this.resumeOnJoin = true;
    return serverUp(this.onWait).then(async (up) => {
      if (up) {
        try { await this.serverJoin({ name }, code); return; } catch (e) {
          // Si la sala no está (o el servidor donde estaba no responde: «Failed to fetch»), se reabre la guardada
          if (!/not found|no rooms|not exist|locked|fetch|network|load failed|timeout|ECONN/i.test(String((e as Error)?.message))) return this.fail(e);
        }
        // (si el fallo fue de red, puede que el servidor se esté reiniciando: se vuelve a comprobar antes de reabrir)
        alive = null;
        if (!(await serverUp(this.onWait))) return this.fail(new Error("El servidor de salas no responde: espera un minuto y vuelve a pulsar «Continuar»."));
        return this.resume(saved, myOldId, sig);
      }
      // Sin servidor: se escucha el canal un momento; si nadie responde con la sala, se reabre aquí
      this.connect(code);
      const hello = () => { this.bus?.send("op", { t: "join", name, joined: this.joinedAt }); this.bus?.send("hello", {}); };
      hello();
      const t0 = Date.now();
      await new Promise<void>((res) => { const t = window.setInterval(() => { if (this.state || Date.now() - t0 > 4500) { clearInterval(t); res(); } else hello(); }, 1500); });
      if (this.state) return;
      this.bus?.close();
      this.bus = null;
      this.connect(code);
      this.state = resumeRoom(saved, this.me, Date.now());
      this.onChange(this.state);
      this.broadcast();
    });
  }
  /** Volver a una sala guardada que ha reabierto otra: se entra con la misma jugadora de antes. */
  rejoin(code: string, name: string, myOldId: string) {
    this.me = myOldId;
    sessionStorage.setItem("dftc-mp-id", myOldId);
    return this.join(code, name);
  }
  leave(keepLive = false) {
    if (!keepLive) liveSet(null);
    if (this.srv) { const r = this.srv; this.srv = null; r.leave(true).catch(() => {}); }
    clearInterval(this.loop);
    // Sin servidor: el canal se cierra cuando la despedida ha salido (si se cierra antes, las demás te siguen viendo) (#29)
    const bus = this.bus;
    this.bus = null;
    if (bus) {
      const enviado = bus.send("op", { t: "leave" });
      if (enviado) Promise.race([enviado, new Promise((r) => setTimeout(r, 2000))]).catch(() => {}).then(() => bus.close());
      else bus.close();
    }
    this.state = null;
  }
}
