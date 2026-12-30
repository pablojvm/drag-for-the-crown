// Barra del menú: tu cuenta, tus rudollars y lipsticks, Hall of Fame, logros y ajustes.
import { useEffect, useRef, useState } from "react";
// El Hall of Fame es el de la versión clásica (con sus pestañas y las Reinas reinantes), dentro de un marco
import { openHistoria, sobresInfo } from "../game/historia";
import { useGame, setMuted } from "../store";
import { signIn, signOut, refreshAcct, localBoard, worldTop, playerName, setPlayerName, storyWins, type TopRow } from "../game/cuenta";
import type { TrackSnap } from "../game/track";
import { TrackTabla } from "./Track";
import { sequins, rudollars, nivelInfo, recogerNivel, revisaMenu } from "../game/logros";
import { isMusicOn, setMusic } from "../game/music";
import { premioNivel, sobreTxt } from "../../core/nivel";
import { ppeTxt, trackSobre10 } from "../../core/track";
import { SOBRES } from "../../core/cartas";
import { LOGROS } from "../../core/logros";
import { REINAS_ES, queenImg } from "../../core/reinas";
import { seasonById, REGULARES, ALLSTARS } from "../../core/temporada";

type Panel = "nivel" | "cuenta" | "fama" | "ajustes" | null;

export function MenuBar() {
  const acct = useGame((s) => s.acct);
  const [panel, setPanel] = useState<Panel>(null);
  const [menu, setMenu] = useState(false);
  // Sobres por abrir y la cuenta atrás del gratis (se repinta cada segundo)
  const [, tic] = useState(0);
  useEffect(() => { const t = setInterval(() => tic((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const { pendientes: sobres, falta } = sobresInfo();
  const reloj = (ms: number) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
  useEffect(() => { refreshAcct(); }, []);
  useEffect(() => {
    let vivo = true;
    void import("../../net/cloud").then(({ cloud }) => cloud.readyPromise).catch(() => {}).then(() => { if (vivo) revisaMenu(); });
    return () => { vivo = false; };
  }, []);
  // Avisos y mensajes de tus amigas (los perfiles llegan en su propio archivo, sin retrasar la portada)
  const [avisos, setAvisos] = useState(0);
  useEffect(() => {
    let vivo = true;
    const mira = () => void import("../../net/perfil").then(({ perfiles }) => perfiles.pendientes()).then((n) => { if (vivo) setAvisos(n); }).catch(() => {});
    mira();
    const t = setInterval(mira, 60000);
    return () => { vivo = false; clearInterval(t); };
  }, [acct.google]);
  // El menú se cierra con Escape o tocando fuera
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    addEventListener("pointerdown", fuera, true);
    addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", fuera, true); removeEventListener("keydown", esc); };
  }, [menu]);
  const niv = nivelInfo();
  const premios = niv.pendientes.length;
  const total = sobres + avisos;
  const n9 = (n: number) => (n > 9 ? "9+" : n);
  const abre = (f: () => void) => () => { setMenu(false); f(); };
  return (
    <>
      <div className="nx-topbar">
        <button className={`nx-tb nx-nivel ${premios ? "ready" : ""}`} aria-label={`Nivel ${niv.nivel}: ${niv.lleva} de ${niv.pide} puntos de experiencia${premios ? `. ${premios} ${premios === 1 ? "premio" : "premios"} por recoger` : ""}`} onClick={() => { setMenu(false); setPanel("nivel"); }}>
          <span className="nx-nivel-n" aria-hidden="true">{niv.nivel}</span>
          <span className="nx-nivel-t" aria-hidden="true"><small>{premios ? "🎁 ¡Premio!" : `${niv.lleva}/${niv.pide} XP`}</small><span className="nx-barra"><i style={{ width: `${(niv.lleva / niv.pide) * 100}%` }} /></span></span>
          {premios > 0 && <span className="nx-badge" aria-hidden="true">{n9(premios)}</span>}
        </button>
        <div className="nx-topbar-r" ref={caja}>
          <div className="nx-wallet">
            <span title="Rudollars (modo normal)">💵 {rudollars().toLocaleString("es-ES")}</span>
            <span title="Lipsticks (multijugador)">💄 {sequins().toLocaleString("es-ES")}</span>
          </div>
          <button className="nx-tb icon nx-menu-btn" aria-label={`Menú${total ? ` (${total} ${total === 1 ? "cosa nueva" : "cosas nuevas"})` : ""}`} aria-expanded={menu} aria-controls="nx-menu" onClick={() => setMenu(!menu)}>
            <span aria-hidden="true">{menu ? "✕" : "☰"}</span>
            {!menu && total > 0 && <span className="nx-badge" aria-hidden="true">{n9(total)}</span>}
          </button>
          {menu && (
            <nav className="nx-dropdown" id="nx-menu" aria-label="Menú">
              <button className="nx-dd-acct" onClick={abre(() => setPanel("cuenta"))}>
                <span className={`nx-dd-av ${acct.google ? "on" : ""}`} aria-hidden="true">{acct.google ? acct.name.charAt(0).toUpperCase() : "👤"}</span>
                <span className="nx-dd-t"><b>{acct.name}</b><small>{acct.google ? "Guardado en tu cuenta" : acct.ready ? "Guardado en la nube" : "Partida en este dispositivo"}</small></span>
              </button>
              <button onClick={abre(() => openHistoria("perfil"))}><i aria-hidden="true">💄</i><span className="nx-dd-t"><b>Perfil</b><small>Tu drag</small></span></button>
              <button onClick={abre(() => openHistoria("social"))}><i aria-hidden="true">👯</i><span className="nx-dd-t"><b>Social</b><small>Amigas, mensajes y avisos</small></span>{avisos > 0 && <em>{n9(avisos)}</em>}</button>
              <button onClick={abre(() => openHistoria("cartas"))}><i aria-hidden="true">🃏</i><span className="nx-dd-t"><b>Cartas</b><small>{falta ? `Sobre gratis en ${reloj(falta)}` : "¡Sobre gratis listo!"}</small></span>{sobres > 0 && <em>{n9(sobres)}</em>}</button>
              <button onClick={abre(() => openHistoria("fama"))}><i aria-hidden="true">🏆</i><span className="nx-dd-t"><b>Hall of Fame</b><small>Logros y récords</small></span></button>
              <button onClick={abre(() => setPanel("ajustes"))}><i aria-hidden="true">⚙️</i><span className="nx-dd-t"><b>Ajustes</b><small>Sonido, música y jurado</small></span></button>
            </nav>
          )}
        </div>
      </div>
      {panel && (
        <div className="nx-center nx-dim nx-overlay" onClick={(e) => { if (e.target === e.currentTarget) setPanel(null); }}>
          <div className={`nx-panel nx-ts-panel ${panel === "fama" ? "nx-wide" : ""}`} role="dialog" aria-modal="true">
            {panel === "nivel" && <NivelPanel />}
            {panel === "cuenta" && <CuentaPanel />}
            {panel === "fama" && <Fama />}
            {panel === "ajustes" && <Ajustes />}
            <button className="nx-btn ghost" onClick={() => setPanel(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Tu nivel: lo que llevas, los premios por recoger, los que vienen y cómo se gana experiencia. */
function NivelPanel() {
  const [dado, setDado] = useState<ReturnType<typeof recogerNivel> | null>(null);
  const e = nivelInfo();
  const n = e.pendientes.length;
  return (
    <div className="nx-nivel-p">
      <p className="nx-eyebrow">Tu nivel</p>
      <h2>Nivel {e.nivel}</h2>
      <span className="nx-barra grande" role="progressbar" aria-label="Experiencia" aria-valuemin={0} aria-valuemax={e.pide} aria-valuenow={e.lleva}><i style={{ width: `${(e.lleva / e.pide) * 100}%` }} /></span>
      <p className="nx-muted nx-center-txt">{e.lleva} de {e.pide} XP. Te faltan {e.pide - e.lleva} para el nivel {e.nivel + 1}.</p>
      {n > 0 && <button className="nx-btn gold" onClick={() => setDado(recogerNivel())}>🎁 Recoger {n === 1 ? "tu premio" : `tus ${n} premios`}</button>}
      {dado && <p className="nx-nivel-dado" role="status">💵 +{dado.rudollars.toLocaleString("es-ES")} · 💄 +{dado.lipsticks}{dado.sobres.map((x, i) => <span key={i}> · {SOBRES[x].icon} {SOBRES[x].n}</span>)}</p>}
      <h3>Próximos premios</h3>
      <ul>{[1, 2, 3, 4, 5].map((k) => premioNivel(e.nivel + k)).map((p) => (
        <li key={p.nivel}><b>{p.nivel}</b><span>💵 {p.rudollars.toLocaleString("es-ES")} · 💄 {p.lipsticks}{p.sobre && <small>{sobreTxt(p.sobre)}</small>}</span></li>
      ))}</ul>
      <p className="nx-muted nx-center-txt">Ganas experiencia en cada semana del modo historia y del multijugador (más cuanto mejor quedes), con los lip syncs, los logros y el arcade.</p>
    </div>
  );
}

function CuentaPanel() {
  const acct = useGame((s) => s.acct);
  return (
    <>
      <p className="nx-eyebrow">Tu cuenta</p>
      <h2 className={acct.google ? "nx-email" : ""}>{acct.google ? <>{acct.email.split("@")[0]}<wbr />@{acct.email.split("@")[1] || ""}</> : "Juegas como invitada"}</h2>
      <p className="nx-muted nx-center-txt">
        {acct.google
          ? "Tu progreso (temporadas, armario, logros, rudollars y lipsticks) te sigue en cualquier dispositivo donde entres con esta cuenta."
          : acct.ready
            ? acct.googleOn ? "Tu progreso se guarda en la nube desde este navegador. Entra con Google para llevártelo a cualquier dispositivo." : "Tu progreso se guarda en la nube desde este navegador."
            : "Tu progreso se guarda solo en este navegador."}
      </p>
      {!acct.google && acct.ready && acct.googleOn && <button className="nx-btn" onClick={() => signIn()}>Entrar con Google</button>}
      {acct.google && <button className="nx-btn ghost" onClick={() => signOut()}>Cerrar sesión</button>}
    </>
  );
}

const queenName = (id: string) => REINAS_ES[id]?.name || id;
const seasonName = (id: string) => seasonById(id)?.name || id;
type Fila = TopRow & { trackData?: TrackSnap; track?: string; wins?: number };
const leer = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };

/** Hall of Fame como en la versión clásica: tus temporadas (pulsa una para ver su track record), tu carrera y tus coronas. */
function Fama() {
  const [tab, setTab] = useState<"mias" | "mundo" | "reinas">("mias");
  const [world, setWorld] = useState<TopRow[] | null>(null);
  const [name, setName] = useState(playerName());
  const [open, setOpen] = useState<Fila | null>(null);
  useEffect(() => { if (tab === "mundo" && !world) worldTop().then(setWorld); }, [tab, world]);
  const rows: Fila[] = tab === "mias" ? (localBoard() as Fila[]) : (world as Fila[]) || [];
  // En el mundial solo se abre el track record si viene ya calculado (nunca HTML de otras personas)
  const hasTrack = (r: Fila) => !!r.trackData || (tab === "mias" && !!r.track);
  if (open) {
    return (
      <div className="nx-hof-track">
        <p className="nx-eyebrow">{seasonName(open.season)} · {open.name || "Anónima"} con {queenName(open.queen)}</p>
        <h2>Track record</h2>
        {open.trackData ? <TrackTabla snap={open.trackData} /> : <div className="nx-legacy" dangerouslySetInnerHTML={{ __html: trackSobre10(open.track || "") }} />}
        <button className="nx-btn" onClick={() => setOpen(null)}>‹ Volver al Hall of Fame</button>
      </div>
    );
  }
  const st = leer("dftc-story-stats", { games: 0, crowns: 0, challengeWins: 0, lipsyncs: 0 });
  const wins = storyWins();
  const fr = [
    { tag: "ES", name: "Drag Race España", color: "#ff3b3b", ids: REGULARES().map((x) => x.id) },
    { tag: "AS", name: "Drag Race España All Stars", color: "#e0a400", ids: [...ALLSTARS().map((x) => x.id), "escustom", "esbr", "esaw"] },
  ];
  return (
    <div className="nx-hof">
      <h2>Hall of Fame</h2>
      <div className="nx-row">
        <button className={`nx-chip ${tab === "mias" ? "on" : ""}`} onClick={() => setTab("mias")}>📖 Modo historia</button>
        <button className={`nx-chip ${tab === "mundo" ? "on" : ""}`} onClick={() => setTab("mundo")}>🌍 Mundial</button>
        <button className={`nx-chip ${tab === "reinas" ? "on" : ""}`} onClick={() => setTab("reinas")}>👑 Reinas reinantes</button>
      </div>
      {tab === "reinas" ? <Reinantes /> : (
      <div className="nx-hof-layout">
        <div className="nx-hof-card">
          <h3>Top 20</h3>
          {tab === "mundo" && !world && <div className="nx-dots" aria-hidden="true"><i /><i /><i /></div>}
          {rows.length ? (
            <div className="nx-hof-scroll">
              <table className="nx-hof-table">
                <thead><tr><th>#</th><th>Nombre</th><th>Reina</th><th>Resultado</th><th title="PPE: media de tus resultados (WIN 10, HIGH 8, SAFE 6, LOW 4, BTM 2, ELIM 0). A igualdad, gana quien tenga más wins.">Track record</th><th>Fecha</th></tr></thead>
                <tbody>
                  {rows.slice(0, 20).map((r, i) => {
                    const can = hasTrack(r);
                    const w = r.winsT ?? r.wins ?? 0;
                    return (
                      <tr key={r.id || i} className={can ? "has-track" : ""} title={can ? "Ver su track record" : undefined} tabIndex={can ? 0 : undefined}
                        onClick={() => can && setOpen(r)} onKeyDown={(e) => { if (can && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setOpen(r); } }}>
                        <td>{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                        <td>{r.name || "Anónima"}</td>
                        <td><span className="mini" style={{ backgroundImage: `url('./${queenImg(r.queen, r.season, true)}')` }} />{queenName(r.queen)}</td>
                        <td><span className="stag">{seasonName(r.season)}</span>{r.won ? "👑 Ganadora" : `Puesto ${r.place || "?"}`}{can && <span className="trk"> 📊</span>}</td>
                        <td className="pts"><b>{ppeTxt(r.ppe)}</b> PPE · {w} {w === 1 ? "win" : "wins"}</td>
                        <td className="muted">{r.date ? new Date(r.date).toLocaleDateString("es-ES", { day: "2-digit", month: "short" }) : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (tab === "mias" || world) && <p className="nx-muted nx-center-txt">{tab === "mias" ? "Todavía no has jugado ninguna temporada en modo historia." : "No se ha podido cargar el ranking mundial."}</p>}
          {tab === "mias" && rows.some(hasTrack) && <p className="nx-muted nx-center-txt">Pulsa una partida para ver su track record.</p>}
        </div>
        <div className="nx-hof-card side">
          <h3>Tu carrera</h3>
          <div className="nx-career">
            <div><span>Temporadas jugadas</span><strong>{st.games}</strong></div>
            <div><span>Coronas</span><strong>{st.crowns}</strong></div>
            <div><span>Retos ganados</span><strong>{st.challengeWins}</strong></div>
            <div><span>Lip syncs ganados</span><strong>{st.lipsyncs}</strong></div>
          </div>
          <h3>Temporadas</h3>
          {fr.map((f) => {
            const won = f.ids.filter((x) => wins.includes(x)).length;
            return (
              <div key={f.tag + f.name} className="nx-unlock">
                <span className="tag" style={{ background: f.color }}>{f.tag}</span>
                <div><strong>{f.name}</strong><small>{won}/{f.ids.length} coronas</small><span className="bar"><i style={{ width: `${(won / f.ids.length) * 100}%` }} /></span></div>
              </div>
            );
          })}
          <label className="nx-name">Tu nombre en el Hall of Fame <input value={name} maxLength={12} onChange={(e) => { setName(e.target.value); setPlayerName(e.target.value); }} placeholder="Anónima" /></label>
        </div>
      </div>
      )}
    </div>
  );
}

// Reinas reinantes: la ganadora original de cada temporada, o la que ganó tu última partida en ella
interface Reinante { queen: string; player?: string; mine?: boolean; date?: number | string; reigns?: number }
function Reinantes() {
  const R = leer<Record<string, Reinante>>("dftc-reinantes", {});
  const fecha = (d?: number | string) => (d ? new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" }) : "");
  const card = (sid: string, qoq = false) => {
    const t = seasonById(sid);
    if (!t) return null;
    const r = R[sid];
    const orig = sid === "esaw" || t.enEmision ? null : t.cast[t.cast.length - 1] || null;
    const q = r ? r.queen : orig;
    const sub = r ? (r.mine ? "Coronada en tu partida" : `Ganó en tu partida${r.player ? ` con ${queenName(r.player)}` : ""}`) : orig ? "Ganadora original" : sid === "esaw" ? "Aún sin coronar" : "En emisión · aún sin reina";
    return (
      <div key={sid} className={`nx-reign ${qoq ? "qoq" : ""} ${r ? (r.mine ? "mine" : "played") : ""}`}>
        <i className="pic" style={q ? { backgroundImage: `url('./${queenImg(q, sid, true)}')` } : undefined} />
        <span className="crown" aria-hidden="true">{qoq ? "👑👑" : "👑"}</span>
        <strong>{q ? queenName(q) : "¿?"}</strong>
        <small className="season">{t.name}</small>
        <small className="sub">{sub}{r && (r.reigns || 0) > 1 ? ` · ${r.reigns} coronas seguidas` : ""}</small>
        {r && <small className="muted">{fecha(r.date)}{orig && orig !== r.queen ? ` · Original: ${queenName(orig)}` : ""}</small>}
      </div>
    );
  };
  return (
    <div className="nx-reigns">
      <h4>👑 Reina de reinas</h4>
      <div className="grid">{card("esaw", true)}</div>
      <h4>⭐ All Stars</h4>
      <div className="grid">{ALLSTARS().map((t) => card(t.id))}</div>
      <h4>💄 Temporadas</h4>
      <div className="grid">{REGULARES().filter((t) => t.cast.length).map((t) => card(t.id))}</div>
    </div>
  );
}

function Ajustes() {
  const muted = useGame((s) => s.muted);
  const [music, setM] = useState(isMusicOn());
  const [live, setLive] = useState(() => { try { const v = localStorage.getItem("dftc-ia-on2"); return v === null ? true : !!JSON.parse(v); } catch { return true; } });
  const setLiveOn = (on: boolean) => { setLive(on); try { localStorage.setItem("dftc-ia-on2", JSON.stringify(on)); } catch { /* sin almacenamiento */ } };
  return (
    <>
      <p className="nx-eyebrow">⚙️ Ajustes</p>
      <label className="nx-toggle"><input type="checkbox" checked={!muted} onChange={(e) => setMuted(!e.target.checked)} /> <span><b>Sonido</b><small>Efectos, Shantay y Sashay</small></span></label>
      <label className="nx-toggle"><input type="checkbox" checked={music} onChange={(e) => { setM(e.target.checked); setMusic(e.target.checked); }} /> <span><b>Música</b><small>En el menú y en el modo historia</small></span></label>
      <label className="nx-toggle"><input type="checkbox" checked={live} onChange={(e) => setLiveOn(e.target.checked)} /> <span><b>Jurado y retos en directo</b><small>Con conexión, el jurado y los retos se escriben para tu partida. Si lo apagas, salen los de siempre.</small></span></label>
    </>
  );
}
