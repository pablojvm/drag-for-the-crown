import { describe, it, expect } from "vitest";
import { criticaFinal, decisionFinal, tipoTrayectoria, TRAYECTORIA } from "../src/core/critica-final";
import { casilla, trackSobre10 } from "../src/core/track";
import { JURADO, bancoReto } from "../src/core/textos";
import { makeRng } from "../src/core/rng";

describe("final por reto", () => {
  it("todas las valoraciones son buenas y hablan del reto, del look y del camino", () => {
    const usadas = new Set<string>(), rnd = makeRng(5);
    const L = [["WIN", "WIN", "WIN", "HIGH"], ["BTM2", "BTM2", "SAFE"], ["SAFE", "HIGH", "SAFE"], ["WIN", "BTM2"]].map((labels, i) => criticaFinal({ nombre: "Inti", tipo: "makeover", labels, pasarela: true, primera: !i, usadas, rnd }));
    L.forEach((x, i) => {
      expect(x[0][1]).toBe(i ? "Ahora hablamos con Inti." : "Hablamos con Inti.");
      expect(x.length).toBe(4);
      x.forEach(([, t]) => { expect(t).not.toMatch(/\{\w+\}/); expect(t).not.toContain("—"); });
    });
    expect(bancoReto("makeover").top.map((t) => t.replace(/\{yo\}/g, "Inti").toLowerCase())).toContain(L[0][1][1].toLowerCase());
    expect(JURADO.pasarela.top.some((t) => t.toLowerCase().includes(L[0][2][1].toLowerCase()))).toBe(true);
    expect(L[0][3][1]).toContain("3");
    // Sin repetir frase entre finalistas
    expect(new Set(L.map((x) => x[1][1])).size).toBe(4);
  });
  it("la trayectoria sale del track record", () => {
    expect(tipoTrayectoria(["WIN", "WIN", "WIN"]).k).toBe("dominio");
    expect(tipoTrayectoria(["SAFE", "BTM2", "BTM3"]).k).toBe("remontada");
    expect(tipoTrayectoria(["SAFE", "HIGH"]).k).toBe("limpia");
    expect(tipoTrayectoria(["BTM2", "SAFE", "LOW"]).k).toBe("constante");
    Object.values(TRAYECTORIA).forEach((b) => expect(b.length).toBeGreaterThan(1));
  });
  it("dice quién gana el reto, quién pasa (con pase o sin él) y quién se va", () => {
    const t = (o: Parameters<typeof decisionFinal>[0]) => decisionFinal(o).map((x) => x[1]).join(" ");
    const a = t({ ganadora: "Diamante", pasan: ["Diamante", "Estrella"], pase: "Estrella", fuera: ["Sethlas", "Juriji"] });
    expect(a).toContain("¡Diamante!"); expect(a).toContain("Estrella ya tenía su sitio"); expect(a).toContain("Sethlas y Juriji");
    expect(t({ ganadora: "Estrella", pasan: ["Diamante", "Estrella"], pase: "Estrella", fuera: ["Juriji"] })).toContain("la otra plaza es para... ¡Diamante!");
    expect(t({ ganadora: "Ana", pasan: ["Ana", "Bea"], pase: null, fuera: [] })).toContain("¡Bea!");
  });
  it("en el track record, las que no pasan salen como ELIM (también en las partidas guardadas)", () => {
    const c = { t: "3ª/4ª", c: "t-third" };
    expect(casilla(c, "Final · Makeover")).toEqual({ t: "ELIM", c: "t-elim" });
    expect(casilla(c, "Gran final · Snatch Game").t).toBe("ELIM");
    expect(casilla(c, "Final")).toBe(c);
    const h = '<small>Final · Makeover</small><td class="t-third">3ª/4ª</td>';
    expect(trackSobre10(h)).toContain('<td class="t-elim">ELIM</td>');
    expect(trackSobre10(h.replace(" · Makeover", ""))).toContain("3ª/4ª");
  });
});
