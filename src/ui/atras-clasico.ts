// «Atrás» en el juego de siempre (clasico.html). Dentro de la versión nueva no toca el historial: se lo pide la de fuera.
import { armarAtras, botonAtras } from "./atras";
import { ask } from "./confirm";

const $ = (s: string) => document.querySelector<HTMLElement>(s);
const visible = (e: HTMLElement | null): e is HTMLElement => !!e && e.getClientRects().length > 0;
const activa = () => $(".screen.active")?.id || "screen-menu";
/** Una sola pantalla atrás: primero la ventana abierta, luego la pantalla. */
function volver() {
  const pregunta = document.querySelectorAll<HTMLElement>(".app-ask:not(.closing)");
  if (pregunta.length) return (pregunta[pregunta.length - 1].querySelector<HTMLElement>('[data-v="0"]') || pregunta[pregunta.length - 1].querySelector<HTMLElement>('[data-v="1"]'))?.click();
  const ventana = [...document.querySelectorAll<HTMLElement>(".track-modal, .kc-modal, .cc-modal, .shop-modal")].filter(visible).pop();
  // La ventana se cierra con su botón de cerrar; si no tiene (hay que elegir algo), se queda abierta
  if (ventana) return ventana.querySelector<HTMLElement>("#tm-close, #board-close, #cc-x, .kc-x, #news-close, [aria-label^='Cerrar']")?.click();
  const id = activa();
  if (id === "screen-story") {
    const sala = $("#screen-story")!.classList.contains("mp"); // la sala ya pregunta antes de salir
    if (sala || $("#story-continue")) return $("#story-exit")?.click();
    ask("La temporada se queda guardada y la puedes seguir cuando quieras.", { title: "¿Salir al menú?", ok: "Salir", cancel: "Seguir jugando", icon: "🚪" }).then((si) => { if (si) $("#story-exit")?.click(); });
    return;
  }
  if (id === "screen-game") return $("#btn-pause")?.click();
  if (id === "screen-end") return $("#btn-change")?.click();
  if (id === "screen-select" && visible($("#btn-unpick"))) return $("#btn-unpick")!.click();
  const boton = { "screen-franchise": "#btn-franchise-back", "screen-season": "#btn-season-back", "screen-select": "#btn-back", "screen-scores": "#btn-scores-back", "screen-cartas": "#btn-cartas-back", "screen-perfil": "#btn-perfil-back" }[id];
  if (boton) $(boton)?.click();
}

if (window.parent !== window) {
  addEventListener("message", (e) => { if (e.origin === location.origin && e.source === window.parent && e.data?.type === "dftc-atras") volver(); });
} else {
  const enCasa = () => activa() === "screen-menu";
  botonAtras(enCasa, volver);
  // Al salir de la portada se deja la entrada en el historial (después del clic, cuando ya ha cambiado la pantalla)
  addEventListener("click", () => setTimeout(() => { if (!enCasa()) armarAtras(); }, 0));
}
