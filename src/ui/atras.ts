// Botón «atrás» del navegador (o el gesto del móvil): antes sacaba del juego, porque las pantallas no dejan historial.
// Se guarda una sola entrada en el historial mientras no estás en la portada; al pulsar atrás, el juego vuelve a la
// pantalla anterior y se repone la entrada. En la portada, atrás sale de la web como siempre.
const MARCA = "dftc";
const armado = () => !!(history.state && history.state[MARCA]);
export const armarAtras = () => { if (!armado()) history.pushState({ ...(history.state || {}), [MARCA]: 1 }, ""); };
/** enCasa: estás en la portada. volver: vuelve una pantalla (o pregunta). */
export function botonAtras(enCasa: () => boolean, volver: () => void) {
  const on = () => {
    // En la portada: la entrada que sobraba ya se ha gastado, así que se sale de verdad
    if (enCasa()) { if (!armado()) history.back(); return; }
    volver();
    if (!enCasa()) armarAtras();
  };
  addEventListener("popstate", on);
  return () => removeEventListener("popstate", on);
}
