import { describe, expect, it } from "vitest";
import * as J from "../src/core/jueces";

const fijo = (v: number) => () => v;

describe("jueces como personajes", () => {
  it("cada juez mira lo suyo: Ana la pasarela, Supremme el reto", () => {
    const partes = { reto: 90, pasarela: 30 };
    const sup = J.opinionNota("host", partes, 62, fijo(0.5));
    const ana = J.opinionNota("judge", partes, 62, fijo(0.5));
    expect(sup).toBeGreaterThan(ana);
    expect(J.opinionDe(sup)).not.toBe(J.opinionDe(ana));
  });

  it("detecta cuando dos jueces no se ponen de acuerdo", () => {
    expect(J.desacuerdo({ host: "encanta", judge: "noconvence" })).toEqual(["host", "judge"]);
    expect(J.desacuerdo({ host: "gusta", judge: "dudas" })).toBeNull();
  });

  it("recuerda lo último y lo retoma la semana siguiente", () => {
    const m = J.memNueva();
    J.recordar(m, "judge", { ep: 2, op: "noconvence", t: "Ese bajo está sin rematar.", consejo: "Cuida los acabados" });
    expect(J.memoriaTxt(m, "judge", 3)).toContain("Cuida los acabados");
    expect(J.retomar(m, "judge", 3, "gusta")).toContain("Me has escuchado");
    expect(J.retomar(m, "judge", 3, "noconvence")).toContain("Sigo esperando");
    expect(J.retomar(m, "judge", 6, "gusta")).toBeNull(); // demasiado lejos
    for (let ep = 3; ep < 10; ep++) J.recordar(m, "judge", { ep, op: "gusta", t: "x" });
    expect(m.mem.judge!.length).toBe(J.MEM_MAX);
  });

  it("no le enseña a la IA las críticas de otras semanas, y pilla si las repite", () => {
    const m = J.memNueva();
    const vieja = "Tu elección del lote de materiales no me ha convencido, faltaba costura.";
    J.recordar(m, "host", { ep: 1, op: "dudas", t: vieja, consejo: "Más costura" });
    expect(J.memoriaTxt(m, "host", 2)).not.toContain("lote");
    expect(J.memoriaTxt(m, "host", 2)).toContain("Más costura");
    expect(J.memoriaTxt(m, "host", 5)).not.toContain("Más costura"); // ya queda lejos
    J.recordar(m, "host", { ep: 2, op: "dudas", t: "Otra cosa", consejo: "Más costura" });
    expect(J.memoriaTxt(m, "host", 3)).not.toContain("Más costura"); // ya se lo ha dicho dos veces
    expect(J.seRepite("La elección del lote de materiales sigue sin convencerme: faltaba costura", J.yaDicho(m, "host", 3))).toBe(true);
    expect(J.seRepite("Ese homenaje a Chanel en Eurovisión tenía baile, brillo y mucho descaro.", J.yaDicho(m, "host", 3))).toBe(false);
  });

  it("las réplicas sientan distinto a cada juez y la simpatía tiene tope", () => {
    expect(J.efectoReplica("judge", "chispa", "dudas")).toBeLessThan(0);
    expect(J.efectoReplica("calvo", "chispa", "gusta")).toBeGreaterThan(0);
    expect(J.efectoReplica("judge", "defender", "encanta")).toBe(0);
    const m = J.memNueva();
    for (let i = 0; i < 10; i++) J.cambiarSim(m, "host", 1);
    expect(m.sim.host).toBe(J.SIM_MAX);
    J.cambiarSim(m, "judge", 3);
    expect(J.bonoSim(m)).toBe(3);
    expect(J.bonoSim(null)).toBe(0);
  });

  it("contesta el juez más crítico", () => {
    expect(J.aQuienContestar({ host: "gusta", judge: "noconvence", calvo: "encanta" })).toBe("judge");
    expect(J.reaccionDe("judge", -1, fijo(0))).toMatch(/\S/);
  });
});
