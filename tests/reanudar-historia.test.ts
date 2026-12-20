import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// Regresión del issue #7: al reanudar la partida, un segundo clic en «Continuar temporada» (el botón sigue
// en pantalla durante la cortinilla) volvía a lanzar la reanudación y el episodio corría dos veces a la vez:
// la segunda copia llegaba con la fase ya avanzada («reto → taller», «criticas → llamada»).
describe("reanudar el modo historia", () => {
  const src = readFileSync(new URL("../js/historia/01-flujo-y-relaciones.js", import.meta.url), "utf8");
  it("el botón Continuar temporada solo reanuda una vez", () => {
    const m = src.match(/\$\("#story-continue"\)\.addEventListener\("click", resume(?:, (\{[^}]*\}))?\);/);
    expect(m, "no se encuentra el listener de #story-continue").not.toBeNull();
    expect(m![1] || "").toMatch(/once:\s*true/);
  });
});
