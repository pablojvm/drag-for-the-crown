// Perfiles en la nube (Supabase): tu drag, amigas, mensajes, bloqueos, denuncias y avisos.
// Solo con cuenta de Google. Si la base de datos aún no tiene las tablas, todo devuelve vacío y el juego sigue igual.
// Lo usa el código clásico como window.DFTC_PERFIL.
import { cloud } from "./cloud";
import type { Attrs } from "../core/reinas";
import { usuarioDe, type Publico } from "../core/perfil";

export interface Perfil {
  user_id: string;
  username: string;
  drag_name: string;
  frase: string;
  estilo: string;
  ciudad: string;
  color: string;
  marco: string;
  modelo: number;
  habilidades: Attrs;
  ropa: Record<string, string>;
  publico: Partial<Publico>;
  updated_at?: string;
}
export interface Amistad { id: number; from_id: string; to_id: string; status: "pendiente" | "aceptada"; created_at: string }
export interface Mensaje { id: number; from_id: string; to_id: string; text: string; read_at: string | null; created_at: string }
export interface Aviso { id: number; user_id: string; from_id: string | null; kind: "solicitud" | "aceptada" | "rival" | "invitacion" | "mensaje"; data: Record<string, unknown>; reward: number; claimed: boolean; read: boolean; created_at: string }

const COLS = "user_id, username, drag_name, frase, estilo, ciudad, color, marco, modelo, habilidades, ropa, publico, updated_at";
const CACHE = "dftc-perfil";

class Perfiles {
  private mine: Perfil | null | undefined = undefined;
  private cache = new Map<string, Perfil>();
  /** ¿Se puede tener perfil? (cuenta de Google con sesión) */
  get disponible() { return !!cloud.sb && cloud.ready() && !cloud.isGuest; }
  get yo() { return cloud.session?.user?.id || null; }
  private get sb() { return cloud.sb!; }
  private err(e: unknown) {
    const m = String((e as { message?: string })?.message || e || "");
    if (/drag_key|profiles_drag_key/.test(m)) return "Ese nombre de drag ya lo tiene otra jugadora";
    if (/username/.test(m) && /duplicate|unique/.test(m)) return "Ese nombre de drag ya lo tiene otra jugadora";
    if (/relation .* does not exist|schema cache/.test(m)) return "Los perfiles aún no están activados en el servidor";
    return m || "No se ha podido guardar";
  }

  /** Tu perfil (de la caché local al momento; de la nube si se pide). */
  local(): Perfil | null { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch { return null; } }
  async miPerfil(fresco = false): Promise<Perfil | null> {
    if (!fresco && this.mine !== undefined) return this.mine;
    await cloud.readyPromise;
    if (!this.disponible) { this.mine = null; return null; }
    const { data, error } = await this.sb.from("profiles").select(COLS).eq("user_id", this.yo!).maybeSingle();
    if (error) return this.local();
    this.mine = (data as Perfil) || null;
    try { localStorage.setItem(CACHE, JSON.stringify(this.mine)); } catch { /* sin espacio */ }
    return this.mine;
  }
  /** Crea o guarda tu perfil. Devuelve el error en palabras, si lo hay. */
  async guardar(p: Omit<Perfil, "user_id" | "updated_at">): Promise<{ ok: boolean; error?: string; perfil?: Perfil }> {
    await cloud.readyPromise;
    if (!this.disponible) return { ok: false, error: "Entra con tu cuenta de Google para tener perfil" };
    const fila = { ...p, user_id: this.yo! };
    const { data, error } = await this.sb.from("profiles").upsert(fila).select(COLS).single();
    if (error) return { ok: false, error: this.err(error) };
    this.mine = data as Perfil;
    try { localStorage.setItem(CACHE, JSON.stringify(this.mine)); } catch { /* sin espacio */ }
    return { ok: true, perfil: this.mine };
  }
  /** Cambia solo algunos campos (habilidades al mejorar jugando, ropa, resumen público). */
  async actualizar(campos: Partial<Perfil>) {
    const p = await this.miPerfil();
    if (!p) return null;
    const { data, error } = await this.sb.from("profiles").update(campos).eq("user_id", p.user_id).select(COLS).single();
    if (error) return null;
    this.mine = data as Perfil;
    try { localStorage.setItem(CACHE, JSON.stringify(this.mine)); } catch { /* sin espacio */ }
    return this.mine;
  }
  /** ¿Está libre ese usuario / ese nombre de drag? (para avisar antes de guardar) */
  async libre(campo: "username" | "drag_key", valor: string): Promise<boolean> {
    if (!this.disponible) return true;
    const { data } = await this.sb.from("profiles").select("user_id").eq(campo, valor).neq("user_id", this.yo!).limit(1);
    return !(data && data.length);
  }
  async perfil(id: string): Promise<Perfil | null> {
    if (this.cache.has(id)) return this.cache.get(id)!;
    if (!this.disponible) return null;
    const { data } = await this.sb.from("profiles").select(COLS).eq("user_id", id).maybeSingle();
    if (data) this.cache.set(id, data as Perfil);
    return (data as Perfil) || null;
  }
  async porUsuario(username: string): Promise<Perfil | null> {
    if (!this.disponible) return null;
    const { data } = await this.sb.from("profiles").select(COLS).eq("username", username).maybeSingle();
    if (data) this.cache.set((data as Perfil).user_id, data as Perfil);
    return (data as Perfil) || null;
  }
  async buscar(q: string): Promise<Perfil[]> {
    const t = usuarioDe(q);
    if (!this.disponible || t.length < 2) return [];
    const { data } = await this.sb.from("profiles").select(COLS).ilike("username", `${t}%`).neq("user_id", this.yo!).limit(20);
    const bloq = new Set((await this.bloqueos()).map((b) => b.blocked));
    return ((data || []) as Perfil[]).filter((p) => !bloq.has(p.user_id));
  }

  // ---------- Amigas ----------
  async amistades(): Promise<Amistad[]> {
    if (!this.disponible) return [];
    const { data } = await this.sb.from("friendships").select("id, from_id, to_id, status, created_at").order("created_at", { ascending: false });
    return (data || []) as Amistad[];
  }
  /** Tus amigas aceptadas, con su perfil. */
  async amigas(): Promise<Perfil[]> {
    const me = this.yo;
    const ids = (await this.amistades()).filter((a) => a.status === "aceptada").map((a) => (a.from_id === me ? a.to_id : a.from_id));
    if (!ids.length) return [];
    const { data } = await this.sb.from("profiles").select(COLS).in("user_id", ids);
    (data || []).forEach((p) => this.cache.set((p as Perfil).user_id, p as Perfil));
    return (data || []) as Perfil[];
  }
  async solicitar(to: string): Promise<{ ok: boolean; error?: string }> {
    const { error } = await this.sb.from("friendships").insert({ from_id: this.yo, to_id: to });
    if (error) return { ok: false, error: /duplicate|unique/.test(error.message) ? "Ya hay una solicitud entre vosotras" : "No se ha podido mandar" };
    await this.avisar(to, "solicitud", {});
    return { ok: true };
  }
  async aceptar(a: Amistad) {
    const { error } = await this.sb.from("friendships").update({ status: "aceptada" }).eq("id", a.id);
    if (!error) await this.avisar(a.from_id, "aceptada", {});
    return !error;
  }
  async quitar(a: Amistad) { const { error } = await this.sb.from("friendships").delete().eq("id", a.id); return !error; }

  // ---------- Bloqueos y denuncias ----------
  async bloqueos(): Promise<{ blocked: string }[]> {
    if (!this.disponible) return [];
    const { data } = await this.sb.from("blocks").select("blocked");
    return (data || []) as { blocked: string }[];
  }
  async bloquear(id: string) { const { error } = await this.sb.from("blocks").insert({ blocker: this.yo, blocked: id }); return !error; }
  async desbloquear(id: string) { const { error } = await this.sb.from("blocks").delete().eq("blocked", id); return !error; }
  async denunciar(id: string, reason: string, messageId?: number) {
    const { error } = await this.sb.from("reports").insert({ reporter: this.yo, reported: id, reason: reason.slice(0, 500), message_id: messageId ?? null });
    return !error;
  }

  // ---------- Mensajes ----------
  async chat(con: string): Promise<Mensaje[]> {
    if (!this.disponible) return [];
    const me = this.yo!;
    const { data } = await this.sb.from("messages").select("id, from_id, to_id, text, read_at, created_at")
      .or(`and(from_id.eq.${me},to_id.eq.${con}),and(from_id.eq.${con},to_id.eq.${me})`).order("created_at", { ascending: true }).limit(200);
    // Lo que te han mandado, leído
    const sinLeer = ((data || []) as Mensaje[]).filter((m) => m.to_id === me && !m.read_at).map((m) => m.id);
    if (sinLeer.length) await this.sb.from("messages").update({ read_at: new Date().toISOString() }).in("id", sinLeer);
    return (data || []) as Mensaje[];
  }
  async escribir(to: string, text: string): Promise<{ ok: boolean; error?: string }> {
    const t = text.trim().slice(0, 500);
    if (!t) return { ok: false };
    const { error } = await this.sb.from("messages").insert({ from_id: this.yo, to_id: to, text: t });
    return error ? { ok: false, error: /demasiados/.test(error.message) ? "Vas muy rápido: espera un momento" : "Solo puedes escribir a tus amigas" } : { ok: true };
  }
  /** Mensajes sin leer, por amiga. */
  async sinLeer(): Promise<Record<string, number>> {
    if (!this.disponible) return {};
    const { data } = await this.sb.from("messages").select("from_id").eq("to_id", this.yo!).is("read_at", null).limit(500);
    const r: Record<string, number> = {};
    (data || []).forEach((m: { from_id: string }) => (r[m.from_id] = (r[m.from_id] || 0) + 1));
    return r;
  }

  // ---------- Avisos ----------
  async avisar(to: string, kind: Aviso["kind"], data: Record<string, unknown>, reward = 0) {
    if (!this.disponible) return false;
    const { error } = await this.sb.from("notifications").insert({ user_id: to, from_id: this.yo, kind, data, reward: Math.max(0, Math.min(5000, Math.round(reward))) });
    return !error;
  }
  async avisos(): Promise<Aviso[]> {
    if (!this.disponible) return [];
    const { data } = await this.sb.from("notifications").select("id, user_id, from_id, kind, data, reward, claimed, read, created_at").order("created_at", { ascending: false }).limit(50);
    return (data || []) as Aviso[];
  }
  async leidos(ids: number[]) { if (ids.length) await this.sb.from("notifications").update({ read: true }).in("id", ids); }
  async borrarAviso(id: number) { await this.sb.from("notifications").delete().eq("id", id); }
  /** Cobra el premio de un aviso de rival (uno al día): devuelve lo cobrado. */
  async cobrar(id: number): Promise<number> {
    const { data, error } = await this.sb.rpc("cobrar_premio", { p_id: id });
    return error ? 0 : Number(data) || 0;
  }
  /** Cuántas cosas nuevas hay (avisos sin leer + mensajes sin leer). */
  async pendientes(): Promise<number> {
    if (!this.disponible) return 0;
    const [a, m] = await Promise.all([this.sb.from("notifications").select("id", { count: "exact", head: true }).eq("read", false), this.sb.from("messages").select("id", { count: "exact", head: true }).eq("to_id", this.yo!).is("read_at", null)]);
    return (a.count || 0) + (m.count || 0);
  }
}

export const perfiles = new Perfiles();
(window as unknown as { DFTC_PERFIL: Perfiles }).DFTC_PERFIL = perfiles;
